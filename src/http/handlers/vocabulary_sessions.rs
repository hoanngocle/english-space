use laravel::auth::Authenticated;
use laravel::prelude::*;

use crate::{learning::vocabulary, models::User};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<vocabulary::Submission>,
) -> laravel::Result<Response> {
    Ok(Json(vocabulary::submit(&user, input).await?).with_header("cache-control", "private, no-store"))
}
