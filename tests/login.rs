use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn guests_can_view_the_login_page(app: Application) {
    app.get("/login")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Auth/Login");
}
