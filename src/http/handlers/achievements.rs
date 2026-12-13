use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::{learning::achievements, models::User, progression};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let today = achievements::activity_day(laravel::now().timestamp());
    head::merge(Head::new().title("Thành tích"));
    let data = match achievements::store::load(user.id).await {
        Ok(state) => Some(state.summary(today)),
        Err(error) => {
            tracing::error!(user_id = user.id, %error, "Could not load achievements");
            None
        }
    };
    let progression = progression::read(user.id)
        .await
        .inspect_err(|error| {
            tracing::error!(user_id = user.id, %error, "Could not load progression");
        })
        .ok();
    Ok(inertia::render(
        "Achievements/Index",
        props! { today, progression, data },
    ))
}
