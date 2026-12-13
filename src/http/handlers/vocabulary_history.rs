use laravel::auth::Authenticated;
use laravel::db::{self, col};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Serialize;
use serde_json::{Value, json};

use crate::models::User;

#[laravel::query]
pub struct LearningQuery {
    #[default]
    lesson: String,
    view: Option<String>,
}

#[derive(db::FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionSummary {
    id: String,
    mode: String,
    duration_ms: i32,
    created_at: Timestamp,
    score: Option<i32>,
    total: i32,
    include_word_families: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    writing: Option<Value>,
}

#[derive(db::FromRow)]
struct EssentialSession {
    attempt_id: String,
    scope: String,
    result: Value,
    created_at: Timestamp,
}

#[derive(db::FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
struct WordProgress {
    word_id: i32,
    reviews: i32,
    correct: i32,
    incorrect: i32,
    streak: i32,
    status: String,
    last_reviewed_at: Timestamp,
}

pub async fn index() -> Page {
    head::merge(Head::new().title("Lịch sử học bài · Lesson 1"));

    let lesson = crate::content::lesson("lesson-1").expect("original Lesson 1");
    let navigation: Vec<_> = crate::content::lesson_summaries()
        .into_iter()
        .filter(|item| item["source"].is_null())
        .collect();
    inertia::render(
        "Vocabulary/Lesson",
        props! { lesson, navigation, sections => serde_json::Value::Null, initialTab => "history" },
    )
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    Query(query): Query<LearningQuery>,
) -> laravel::Result<Response> {
    let Some(lesson) = crate::content::lesson(&query.lesson) else {
        return Ok(laravel::abort(404).into_response());
    };
    let slug = lesson["slug"].as_str().expect("catalog lesson slug");
    let scope = col("user_id").eq(user.id) & col("lesson").eq(slug);

    let payload = match query.view.as_deref() {
        Some("writing") => json!({ "runs": crate::learning::writing::active(user.id, slug).await? }),
        Some("history") => {
            let mut sessions = db::table("vocabulary_sessions")
                .filter(scope & col("mode").is_in(["writing", "test"]))
                .select([
                    "id",
                    "mode",
                    "duration_ms",
                    "created_at",
                    "score",
                    "total",
                    "include_word_families",
                    "writing",
                ])
                .latest("created_at")
                .order_by("id")
                .limit(50)
                .get::<SessionSummary>()
                .await?;
            if let Some(sections) = crate::content::sections(slug) {
                let listening = format!("{slug}-listening");
                let mut units = vec![(listening.as_str(), "listening")];
                for mode in ["context", "reading", "listening", "review"] {
                    for unit in sections[mode]["units"].as_array().into_iter().flatten() {
                        if let Some(id) = unit["id"].as_str() {
                            units.push((id, mode));
                        }
                    }
                }
                let records = db::table("learning_exp_ledger")
                    .filter(
                        col("user_id").eq(user.id)
                            & col("source").eq("essential")
                            & col("scope").is_in(units.iter().map(|(id, _)| *id).collect::<Vec<_>>()),
                    )
                    .select(["attempt_id", "scope", "result", "created_at"])
                    .latest("created_at")
                    .order_by("attempt_id")
                    .limit(50)
                    .get::<EssentialSession>()
                    .await?;
                for record in records {
                    let mode = units
                        .iter()
                        .find(|(id, _)| *id == record.scope)
                        .expect("selected unit")
                        .1;
                    sessions.push(SessionSummary {
                        id: format!("essential:{}", record.attempt_id),
                        mode: mode.to_owned(),
                        duration_ms: record.result["durationMs"].as_i64().unwrap_or(0) as i32,
                        created_at: record.created_at,
                        score: record.result["score"].as_i64().map(|score| score as i32),
                        total: record.result["total"].as_i64().unwrap_or(0) as i32,
                        include_word_families: false,
                        writing: None,
                    });
                }
                sessions.sort_by(|a, b| b.created_at.cmp(&a.created_at).then_with(|| a.id.cmp(&b.id)));
                sessions.truncate(50);
            }
            json!({ "sessions": sessions })
        }
        Some("progress") => {
            let progress = db::table("vocabulary_progress")
                .filter(scope.clone())
                .order_by("word_id")
                .get::<WordProgress>()
                .await?;
            let total = db::table("vocabulary_sessions")
                .filter(scope & col("mode").is_in(["writing", "test"]))
                .count()
                .await?;
            json!({ "progress": progress, "sessions": [], "totalSessions": total })
        }
        _ => return Ok(laravel::abort(400).into_response()),
    };

    Ok(Json(payload).with_header("cache-control", "private, no-store"))
}
