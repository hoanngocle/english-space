use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn index() -> Page {
    head::merge(Head::new().exact_title("Lịch sử học bài · Lesson 1 — E. SPACE"));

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
