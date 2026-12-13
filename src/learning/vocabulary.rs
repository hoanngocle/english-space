use std::collections::HashSet;

use laravel::db::{self, col, values};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::{content, models::User};

use super::{Attempt, Graded, QuestionKind, invalid_retry, reward_exp, save, words_normalized};

#[derive(Debug, Deserialize, Serialize, PartialEq, Clone, Copy, Enum)]
#[serde(rename_all = "lowercase")]
enum Mode {
    Flashcard,
    Writing,
    Test,
}

impl Mode {
    fn name(self) -> &'static str {
        match self {
            Self::Flashcard => "flashcard",
            Self::Writing => "writing",
            Self::Test => "test",
        }
    }
}

#[derive(Debug, Deserialize, Serialize, PartialEq, Clone, Copy, Enum)]
#[serde(rename_all = "kebab-case")]
enum Direction {
    EnVi,
    ViEn,
}

#[laravel::input]
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Answer {
    word_id: i32,
    direction: Direction,
    #[serde(default)]
    #[validate(max_length(2000))]
    answer: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Submission {
    id: String,
    #[validate(required, max_length(32))]
    lesson: String,
    mode: Mode,
    #[validate(min_value(0), max_value(86_400_000))]
    duration_ms: i32,
    #[validate(min_items(1), max_items(20))]
    answers: Vec<Answer>,
    retry_of: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    writing_version: Option<String>,
    #[serde(default)]
    include_word_families: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Lesson {
    words: Vec<Word>,
    #[serde(default)]
    word_families: Vec<FamilyRow>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Word {
    id: i32,
    spoken_text: String,
    meaning: String,
    part_of_speech: Option<String>,
    #[serde(default)]
    family: bool,
    #[serde(default)]
    accepted_forms: Vec<String>,
    example: Option<Value>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct FamilyRow {
    word: String,
    meaning: String,
    part_of_speech: String,
    example: String,
    translation: String,
}

#[derive(db::FromRow, Default)]
struct WordProgress {
    word_id: i32,
    reviews: i32,
    correct: i32,
    incorrect: i32,
    streak: i32,
    status: String,
}

fn test_size<'a>(eligible: impl Iterator<Item = &'a Word>) -> usize {
    eligible
        .map(|word| normalize(&word.spoken_text))
        .collect::<HashSet<_>>()
        .len()
        .min(20)
}

pub(super) fn lesson_test_size(slug: &str, families: bool) -> laravel::Result<usize> {
    let lesson = serde_json::from_value(
        content::lesson(slug).ok_or_else(|| laravel::Error::msg(format!("Missing lesson {slug}")))?,
    )?;
    let words = family_words(lesson);
    Ok(test_size(words.iter().filter(|word| families || !word.family)))
}

pub(crate) async fn submit(user: &User, input: Submission) -> laravel::Result<Value> {
    let attempt = Attempt {
        source: "vocabulary",
        id: &input.id,
        scope: &input.lesson,
        retry_of: input.retry_of.as_deref(),
        request: serde_json::to_value(&input)?,
    };
    save(user, attempt, async |previous, now| {
        let lesson: Lesson = serde_json::from_value(
            content::lesson(&input.lesson).ok_or_else(|| laravel::abort_with(404, "Không tìm thấy bài học."))?,
        )?;
        let words = family_words(lesson);
        if (input.mode != Mode::Test && input.answers.len() != 1)
            || (input.retry_of.is_some() && input.mode == Mode::Flashcard)
            || (input.include_word_families && (input.mode == Mode::Flashcard || !words.iter().any(|word| word.family)))
        {
            return Err(laravel::abort_with(422, "Dữ liệu lượt học không hợp lệ."));
        }
        let eligible = words.iter().filter(|word| input.include_word_families || !word.family);
        let test_size = test_size(eligible.clone());
        let ids: HashSet<_> = input.answers.iter().map(|answer| answer.word_id).collect();
        if ids.len() != input.answers.len() {
            return Err(invalid_answer());
        }
        if input.mode == Mode::Test
            && let Some(previous) = &previous
        {
            let wrong = previous["results"]
                .as_array()
                .into_iter()
                .flatten()
                .filter(|answer| answer["correct"] == false)
                .filter_map(|answer| answer["wordId"].as_i64().and_then(|id| i32::try_from(id).ok()))
                .collect::<HashSet<_>>();
            if previous["mode"] != "test" || wrong != ids {
                return Err(invalid_retry());
            }
        }

        let flashcard = input.mode == Mode::Flashcard;
        let mut results = Vec::with_capacity(input.answers.len());
        let mut correct = 0;
        for answer in &input.answers {
            let word = eligible
                .clone()
                .find(|word| word.id == answer.word_id)
                .ok_or_else(invalid_answer)?;
            let text = answer.answer.as_deref().unwrap_or_default();
            let right = if flashcard {
                match text {
                    "known" => true,
                    "learning" => false,
                    _ => return Err(invalid_answer()),
                }
            } else {
                matches_answer(word, answer.direction, text)
            };
            let expected = match answer.direction {
                Direction::EnVi => word.meaning.clone(),
                Direction::ViEn if !word.accepted_forms.is_empty() => word.accepted_forms.join(" / "),
                Direction::ViEn => word.spoken_text.clone(),
            };
            let mut result = json!({
                "wordId": answer.word_id, "direction": answer.direction, "answer": text,
                "term": word.spoken_text, "meaning": word.meaning, "expected": expected, "correct": right,
            });
            if let Some(part) = &word.part_of_speech {
                result["partOfSpeech"] = json!(part);
            }
            if word.family
                && let Some(example) = &word.example
            {
                result["example"] = example.clone();
            }
            correct += i32::from(right);
            results.push(result);
        }
        if input.mode == Mode::Writing {
            let (graded, learned) = super::writing::submit(
                super::writing::Step {
                    user_id: user.id,
                    lesson: &input.lesson,
                    id: &input.id,
                    version: input.writing_version.as_deref(),
                    families: input.include_word_families,
                    duration_ms: input.duration_ms,
                    words: eligible.map(|w| w.id).collect(),
                },
                results.remove(0),
                previous,
                now,
            )
            .await?;
            record_words(user.id, &input, &[correct == 1], Some(learned), now).await?;
            return Ok(graded);
        }
        let total = results.len() as i32;
        let score = (!flashcard).then_some(correct);

        if !flashcard {
            let inserted = db::table("vocabulary_sessions")
                .insert_or_ignore(values! {
                    id: &input.id, user_id: user.id, lesson: &input.lesson, mode: input.mode.name(),
                    duration_ms: input.duration_ms, created_at: now, score: score, total: total,
                    include_word_families: input.include_word_families,
                })
                .await?;
            if inserted == 0 {
                return Err(laravel::abort_with(409, "Mã lượt học đã được sử dụng."));
            }
        }
        let outcomes: Vec<_> = results.iter().map(|result| result["correct"] == true).collect();
        record_words(user.id, &input, &outcomes, None, now).await?;

        Ok(Graded {
            result: json!({
                "id": input.id, "lesson": input.lesson, "mode": input.mode, "durationMs": input.duration_ms,
                "createdAt": now, "score": score, "total": total, "results": results,
                "fullTest": input.mode == Mode::Test && previous.is_none() && results.len() == test_size,
                "includeWordFamilies": input.include_word_families,
            }),
            exp: if flashcard {
                0
            } else {
                reward_exp(QuestionKind::Vocabulary, correct, total)
            },
        })
    })
    .await
}

async fn record_words(
    user_id: u64,
    input: &Submission,
    outcomes: &[bool],
    writing_learned: Option<bool>,
    now: Timestamp,
) -> laravel::Result<()> {
    let flashcard = input.mode == Mode::Flashcard;
    let ids: Vec<_> = input.answers.iter().map(|answer| answer.word_id).collect();
    let progress = db::table("vocabulary_progress")
        .filter(col("user_id").eq(user_id) & col("lesson").eq(&input.lesson) & col("word_id").is_in(ids))
        .select(["word_id", "reviews", "correct", "incorrect", "streak", "status"])
        .get::<WordProgress>()
        .await?;
    let empty = WordProgress::default();
    let mut rows = Vec::with_capacity(input.answers.len());
    for (answer, &right) in input.answers.iter().zip(outcomes) {
        let word_id = answer.word_id;
        let previous = progress.iter().find(|row| row.word_id == word_id).unwrap_or(&empty);
        let streak = if right {
            previous.streak + i32::from(!flashcard)
        } else {
            0
        };
        let status = if writing_learned.unwrap_or(right && (flashcard || streak >= 3 || previous.status == "learned")) {
            "learned"
        } else {
            "learning"
        };
        rows.push(values! {
            user_id: user_id, lesson: &input.lesson, word_id: word_id,
            reviews: previous.reviews + 1, correct: previous.correct + i32::from(!flashcard && right),
            incorrect: previous.incorrect + i32::from(!flashcard && !right), streak: streak,
            status: status, last_reviewed_at: now,
        });
    }
    db::table("vocabulary_progress")
        .upsert(
            rows,
            ["user_id", "lesson", "word_id"],
            [
                "reviews",
                "correct",
                "incorrect",
                "streak",
                "status",
                "last_reviewed_at",
            ],
        )
        .await?;
    Ok(())
}

fn invalid_answer() -> laravel::Error {
    laravel::abort_with(422, "Câu trả lời không hợp lệ.")
}

fn family_words(lesson: Lesson) -> Vec<Word> {
    let Lesson {
        mut words,
        word_families,
    } = lesson;
    let mut seen: HashSet<_> = words.iter().map(|word| normalize(&word.spoken_text)).collect();
    let mut families: Vec<_> = word_families
        .into_iter()
        .enumerate()
        .filter(|(_, row)| seen.insert(normalize(&row.word)))
        .map(|(index, row)| Word {
            id: 1001 + index as i32,
            spoken_text: row.word,
            meaning: row.meaning,
            part_of_speech: Some(row.part_of_speech),
            family: true,
            accepted_forms: Vec::new(),
            example: Some(json!({ "english": row.example, "vietnamese": row.translation })),
        })
        .collect();
    let forms: Vec<Vec<_>> = families
        .iter()
        .map(|word| {
            families
                .iter()
                .filter(|other| {
                    other.part_of_speech == word.part_of_speech && normalize(&other.meaning) == normalize(&word.meaning)
                })
                .map(|other| other.spoken_text.clone())
                .collect()
        })
        .collect();
    for (word, forms) in families.iter_mut().zip(forms) {
        if forms.len() > 1 {
            word.accepted_forms = forms;
        }
    }
    words.extend(families);
    words
}

fn matches_answer(word: &Word, direction: Direction, text: &str) -> bool {
    let answer_text = normalize(text);
    if answer_text.is_empty() {
        return false;
    }
    match direction {
        Direction::ViEn if word.accepted_forms.is_empty() => answer_text == normalize(&word.spoken_text),
        Direction::ViEn => word.accepted_forms.iter().any(|form| answer_text == normalize(form)),
        Direction::EnVi => {
            if normalize(&word.meaning) == answer_text {
                return true;
            }
            let mut depth = 0usize;
            word.meaning
                .split(|character| match character {
                    '(' => {
                        depth += 1;
                        false
                    }
                    ')' => {
                        depth = depth.saturating_sub(1);
                        false
                    }
                    ',' | ';' | '/' => depth == 0,
                    _ => false,
                })
                .any(|meaning| {
                    normalize(meaning) == answer_text || normalize(&without_parentheses(meaning)) == answer_text
                })
        }
    }
}

fn without_parentheses(mut text: &str) -> String {
    let mut plain = String::new();
    while let Some((before, after)) = text.split_once('(') {
        let Some((_, rest)) = after.split_once(')') else { break };
        plain.push_str(before);
        text = rest;
    }
    plain.push_str(text);
    plain
}

fn normalize(text: &str) -> String {
    words_normalized(text, true)
}
