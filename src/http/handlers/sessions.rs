use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

#[laravel::auth::page(login)]
pub async fn create() -> Page {
    head::merge(Head::new().exact_title("Đăng nhập — English Space"));

    inertia::render("Auth/Login", props! {})
}
