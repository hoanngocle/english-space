use laravel::testing::prelude::*;

#[laravel::test]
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
