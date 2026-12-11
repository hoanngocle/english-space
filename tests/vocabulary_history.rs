use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn the_lesson_history_page_renders(app: Application) {
    app.get("/tu-vung/lesson-1/lich-su")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .equals("initialTab", "history")
        .equals("lesson.slug", "lesson-1");
}
