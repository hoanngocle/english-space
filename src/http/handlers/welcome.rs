use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::{models::User, progression};

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    head::merge(Head::new().title("Con đường tu luyện tiếng Anh"));

    let lessons = crate::content::lesson_summaries();
    let tests = crate::content::ets_summaries();
    let questions = tests.first().map(|test| test["total"].clone());
    let catalog = serde_json::json!({
        "lessons": lessons.len(),
        "words": lessons.iter().map(|lesson| lesson["count"].as_u64().unwrap()).sum::<u64>(),
        "tests": tests.len(),
        "questionsPerTest": questions.filter(|total| tests.iter().all(|test| test["total"] == *total)),
    });
    let progression = progression::read(user.id).await?;
    Ok(inertia::render("Welcome", props! { catalog, progression }))
}
