use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn the_vocabulary_library_renders(app: Application) {
    app.get("/tu-vung")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Index");

    app.get("/vocabulary")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Index");
}
