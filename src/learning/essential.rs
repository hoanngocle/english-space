use std::collections::{BTreeMap, BTreeSet};

use laravel::db::{self, col};
use serde::Serialize;
use serde_json::{Value, json};

use crate::{content, models::User};

use super::{Attempt, Graded, QuestionKind, invalid_retry, reward_exp, save, words_normalized};

#[laravel::input]
#[validate(authenticated)]
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Submission {
    id: String,
    #[validate(required, max_length(80))]
    unit_id: String,
    #[validate(min_value(0), max_value(86_400_000))]
    duration_ms: i32,
    #[validate(min_items(1), max_items(50), each(required, max_length(300)))]
    answers: BTreeMap<String, String>,
    retry_of: Option<String>,
}

pub(crate) async fn history(user: &User, unit_id: &str) -> laravel::Result<Vec<Value>> {
    let mut scopes = vec![unit_id];
    if let Some(parts) = content::listening_parts(unit_id) {
        // Include results saved before Listening became a single exercise.
        scopes.extend(parts.iter().filter_map(|part| part["id"].as_str()));
    } else {
        unit(unit_id)?;
    }
    db::table("learning_exp_ledger")
        .filter(col("user_id").eq(user.id) & col("source").eq("essential") & col("scope").is_in(scopes))
        .latest("created_at")
        .order_by("attempt_id")
        .limit(50)
        .pluck("result")
        .await
}

pub(crate) async fn submit(user: &User, input: Submission) -> laravel::Result<Value> {
    let attempt = Attempt {
        source: "essential",
        id: &input.id,
        scope: &input.unit_id,
        retry_of: input.retry_of.as_deref(),
        request: serde_json::to_value(&input)?,
    };
    save(user, attempt, async |previous, now| {
        let (parts, kind) = if let Some(parts) = content::listening_parts(&input.unit_id) {
            (parts, QuestionKind::Listening)
        } else {
            let unit = unit(&input.unit_id)?;
            if input.unit_id.contains("-listening-") {
                return Err(laravel::abort_with(422, "Hãy hoàn thành cả 4 phần nghe trước khi nộp bài."));
            }
            let kind = if input.unit_id.contains("-reading-") {
                QuestionKind::Reading
            } else {
                QuestionKind::Vocabulary
            };
            (std::slice::from_ref(unit), kind)
        };
        let questions = parts.iter().flat_map(|part| part["questions"].as_array().expect("Essential unit questions"));
        let scope: BTreeSet<_> = if let Some(previous) = &previous {
            previous["results"]
                .as_array()
                .into_iter()
                .flatten()
                .filter(|answer| answer["correct"] == false)
                .filter_map(|answer| answer["questionId"].as_str())
                .collect()
        } else {
            questions.clone().filter_map(|question| question["id"].as_str()).collect()
        };
        if scope != input.answers.keys().map(String::as_str).collect() {
            return Err(if previous.is_some() {
                invalid_retry()
            } else {
                laravel::abort_with(422, "Hãy trả lời đủ các câu trước khi nộp bài.")
            });
        }

        let mut results = Vec::with_capacity(input.answers.len());
        let mut score = 0;
        for question in questions {
            let id = question["id"].as_str().expect("Essential question ID");
            let Some(answer) = input.answers.get(id) else { continue };
            let normalized = normalize(answer);
            let choice = if let Some(choices) = question["choices"].as_array() {
                let selected = choices.iter().filter_map(Value::as_str).find(|choice| normalize(choice) == normalized);
                Some(selected.ok_or_else(|| laravel::abort_with(422, "Lựa chọn trả lời không hợp lệ."))?)
            } else {
                None
            };
            let expected = question["answer"].as_str().expect("Essential question answer");
            let correct = accepted(expected).split('/').any(|part| normalize(part) == normalized);
            score += i32::from(correct);
            let mut result = json!({
                "questionId": id, "label": question["label"], "answer": answer, "expected": expected, "correct": correct,
            });
            for field in ["prompt", "explanation", "sourceNote"] {
                if let Some(value) = question.get(field) {
                    result[field] = value.clone();
                }
            }
            if let Some(texts) = question.get("choiceTexts") {
                if let Some(value) = texts.get(choice.unwrap_or(answer)) {
                    result["answerText"] = value.clone();
                }
                if let Some(value) = texts.get(expected) {
                    result["expectedText"] = value.clone();
                }
            }
            results.push(result);
        }
        let total = results.len() as i32;
        let mut result = json!({
            "id": input.id, "unitId": input.unit_id, "durationMs": input.duration_ms,
            "createdAt": now, "score": score, "total": total, "results": results,
        });
        if let Some(translation) = parts[0].get("passageTranslation") {
            result["passageTranslation"] = translation.clone();
        }
        Ok(Graded { result, exp: reward_exp(kind, score, total) })
    })
    .await
}

fn unit(unit_id: &str) -> laravel::Result<&'static Value> {
    content::essential_unit(unit_id).ok_or_else(|| laravel::abort_with(404, "Không tìm thấy phần bài tập."))
}

fn normalize(text: &str) -> String {
    words_normalized(text, false)
}

fn accepted(mut key: &str) -> String {
    let mut answers = String::new();
    while let Some(start) = key.to_ascii_lowercase().find("(or ") {
        let Some((alternative, rest)) = key[start + 4..].split_once(')') else {
            break;
        };
        answers.push_str(&key[..start]);
        answers.push('/');
        answers.push_str(alternative);
        key = rest;
    }
    answers.push_str(key);
    answers
}
