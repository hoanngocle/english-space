use laravel::head::{self, Head};
use laravel::inertia::{self, Page};

pub async fn index() -> Page {
    head::merge(Head::new().title("Wiki · Cửa hàng"));
    inertia::render("Wiki/Shops", ())
}
