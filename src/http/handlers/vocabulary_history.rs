use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn index() -> Page {
    head::merge(Head::new().exact_title("Lịch sử học bài · Lesson 1 — E. SPACE"));

    inertia::render("Vocabulary/History", props! {})
}
