use laravel::db::{self, col, values};
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use super::{Graded, QuestionKind, invalid_retry, reward_exp};

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Count {
    word_id: i32,
    correct: i32,
    wrong: i32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Run {
    version: String,
    direction: String,
    families: bool,
    review: bool,
    duration_ms: i32,
    counts: Vec<Count>,
    queue: Vec<i32>,
    position: usize,
    turn: i32,
    feedback: Option<Value>,
}

impl Run {
    fn answer(&mut self, result: &Value) -> laravel::Result<bool> {
        let id = self.queue[self.position];
        if result["wordId"] != id {
            return Err(laravel::abort_with(422, "Hãy trả lời đúng câu đang học."));
        }
        let count = self.counts.iter_mut().find(|c| c.word_id == id).expect("queued word");
        if result["correct"] == false {
            count.wrong += 1;
            self.feedback = Some(result.clone());
            return Ok(false);
        }
        count.correct += 1;
        let learned = count.correct > count.wrong;
        self.feedback = None;
        self.position += 1;
        if self.position == self.queue.len() {
            self.queue = self
                .counts
                .iter()
                .filter(|c| c.correct <= c.wrong)
                .map(|c| c.word_id)
                .collect();
            self.position = 0;
            if !self.queue.is_empty() {
                self.turn += 1;
            }
        }
        Ok(learned)
    }

    fn progress(&self) -> Value {
        json!({
            "version": self.version, "direction": self.direction, "families": self.families,
            "review": self.review, "turn": self.turn, "position": self.position, "length": self.queue.len(),
            "wordId": self.queue.get(self.position), "feedback": self.feedback, "total": self.counts.len(),
            "learned": self.counts.iter().filter(|c| c.correct > c.wrong).count(),
        })
    }
}

#[derive(db::FromRow)]
struct SavedRun {
    state: Value,
}

pub(crate) async fn active(user_id: u64, lesson: &str) -> laravel::Result<Vec<Value>> {
    let rows = db::table("writing_runs")
        .filter(col("user_id").eq(user_id) & col("lesson").eq(lesson))
        .select(["state"])
        .latest("updated_at")
        .get::<SavedRun>()
        .await?;
    let mut runs = Vec::new();
    for row in rows {
        runs.push(serde_json::from_value::<Run>(row.state)?.progress());
    }
    Ok(runs)
}

pub(super) struct Step<'a> {
    pub user_id: u64,
    pub lesson: &'a str,
    pub id: &'a str,
    pub version: Option<&'a str>,
    pub families: bool,
    pub duration_ms: i32,
    pub words: Vec<i32>,
}

pub(super) async fn submit(
    step: Step<'_>,
    result: Value,
    previous: Option<Value>,
    now: Timestamp,
) -> laravel::Result<(Graded, bool)> {
    let direction = result["direction"].as_str().expect("graded direction");
    let scope = col("user_id").eq(step.user_id)
        & col("lesson").eq(step.lesson)
        & col("direction").eq(direction)
        & col("families").eq(step.families);
    let saved = db::table("writing_runs")
        .filter(scope.clone())
        .value::<Value>("state")
        .await?;
    let mut run = if let Some(state) = saved {
        let run: Run = serde_json::from_value(state)?;
        if previous.is_some() || Some(run.version.as_str()) != step.version {
            return Err(stale());
        }
        run
    } else {
        if step.version.is_some() {
            return Err(stale());
        }
        let mut queue = step.words;
        if let Some(prior) = &previous {
            let summary = &prior["writing"];
            if !summary["counts"].is_array()
                || summary["direction"] != direction
                || summary["families"] != step.families
            {
                return Err(invalid_retry());
            }
            let counts: Vec<Count> = serde_json::from_value(summary["counts"].clone())?;
            queue.retain(|id| counts.iter().any(|c| c.word_id == *id && c.wrong > 0));
            if queue.is_empty() {
                return Err(invalid_retry());
            }
        }
        Run {
            version: String::new(),
            direction: direction.to_owned(),
            families: step.families,
            review: previous.is_some(),
            duration_ms: 0,
            turn: 1,
            position: 0,
            feedback: None,
            counts: queue
                .iter()
                .map(|&word_id| Count {
                    word_id,
                    correct: 0,
                    wrong: 0,
                })
                .collect(),
            queue,
        }
    };
    let learned = run.answer(&result)?;
    run.version = step.id.to_owned();
    run.duration_ms = run.duration_ms.saturating_add(step.duration_ms);
    let mut writing = run.progress();
    let total = run.counts.len() as i32;
    let score = run.counts.iter().filter(|c| c.wrong == 0 && c.correct > 0).count() as i32;
    let mut exp = 0;
    if run.queue.is_empty() {
        writing["counts"] = json!(run.counts);
        db::table("writing_runs").filter(scope).delete().await?;
        let inserted = db::table("vocabulary_sessions")
            .insert_or_ignore(values! {
                id: step.id, user_id: step.user_id, lesson: step.lesson, mode: "writing",
                duration_ms: run.duration_ms, created_at: now, score: score, total: total,
                include_word_families: step.families, writing: writing.clone(),
            })
            .await?;
        if inserted == 0 {
            return Err(stale());
        }
        if !run.review {
            exp = reward_exp(QuestionKind::Vocabulary, score, total);
        }
    } else {
        db::table("writing_runs")
            .upsert(
                values! {
                    user_id: step.user_id, lesson: step.lesson, direction: direction, families: step.families,
                    state: serde_json::to_value(&run)?, updated_at: now,
                },
                ["user_id", "lesson", "direction", "families"],
                ["state", "updated_at"],
            )
            .await?;
    }
    Ok((
        Graded {
            result: json!({
                "id": step.id, "lesson": step.lesson, "mode": "writing", "durationMs": run.duration_ms,
                "createdAt": now, "score": score, "total": total, "results": [result],
                "includeWordFamilies": step.families, "writing": writing,
            }),
            exp,
        },
        learned,
    ))
}

fn stale() -> laravel::Error {
    laravel::abort_with(409, "Tiến trình đã thay đổi. Tải lại bài để tiếp tục.")
}
