use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    head::merge(Head::new().exact_title("E. SPACE — Con đường tu luyện tiếng Anh"));

    inertia::render("Welcome", props! {})
}
