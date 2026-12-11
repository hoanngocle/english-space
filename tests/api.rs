use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn the_api_reports_laravels_version(app: Application) {
    app.get("/api/version")
        .await
        .assert_ok()
        .assert_json(json!({ "laravel": laravel::VERSION }));
}
