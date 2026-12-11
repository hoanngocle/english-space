use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    head::merge(Head::new().exact_title("E. SPACE — Con đường tu luyện tiếng Anh"));

    let lessons = crate::content::lesson_summaries();
    let tests = crate::content::ets_summaries();
    let questions = tests.first().map(|test| test["total"].clone());
    let catalog = serde_json::json!({
        "lessons": lessons.len(),
        "words": lessons.iter().map(|lesson| lesson["count"].as_u64().unwrap()).sum::<u64>(),
        "tests": tests.len(),
        "questionsPerTest": questions.filter(|total| tests.iter().all(|test| test["total"] == *total)),
    });
    inertia::render("Welcome", props! { catalog, progression => serde_json::Value::Null })
}
