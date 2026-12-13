use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::json;

use crate::{learning::essential, models::User};

#[laravel::query]
pub struct ExerciseQuery {
    unit: String,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(query): Query<ExerciseQuery>,
) -> laravel::Result<Response> {
    let sessions = essential::history(&user, &query.unit).await?;
    Ok(Json(json!({ "sessions": sessions })).with_header("cache-control", "private, no-store"))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<essential::Submission>,
) -> laravel::Result<Response> {
    Ok(Json(essential::submit(&user, input).await?).with_header("cache-control", "private, no-store"))
}
