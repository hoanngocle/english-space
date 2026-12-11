use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn the_welcome_page_renders(app: Application) {
    app.get("/").await.assert_ok();
}
