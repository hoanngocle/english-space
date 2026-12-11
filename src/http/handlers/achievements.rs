use laravel::inertia::{self, Page, props};

pub async fn index() -> Page {
    let today = laravel::now()
        .in_tz("Asia/Ho_Chi_Minh")
        .expect("valid activity timezone")
        .date()
        .to_string();
    inertia::render("Achievements/Index", props! { today })
}
