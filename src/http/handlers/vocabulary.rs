use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn index() -> Page {
    head::merge(Head::new().exact_title("Thư viện từ vựng — E. SPACE"));

    inertia::render("Vocabulary/Index", props! {})
}
