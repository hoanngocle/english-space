use laravel::testing::prelude::*;

#[laravel::test]
async fn the_lesson_history_page_renders(app: Application) {
    app.get("/tu-vung/lesson-1/lich-su")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/History");
}
