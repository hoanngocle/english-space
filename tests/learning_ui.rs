use laravel::testing::prelude::*;
mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn home_uses_catalog_totals_without_inventing_personal_progress(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Welcome")
        .equals("catalog.lessons", 74)
        .equals("catalog.words", 1670)
        .equals("catalog.tests", 10)
        .equals("progression", serde_json::Value::Null);
}

#[laravel::test(app = ui_app)]
async fn vocabulary_uses_the_original_catalog_and_public_sections(app: Application) {
    app.get("/tu-vung")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Index")
        .has_count("lessons", 74);

    app.get("/tu-vung/lesson-1")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .equals("lesson.slug", "lesson-1")
        .missing("sections.context");

    app.get("/tu-vung/essential-01")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .has("sections.families.units.0.wordFamilies")
        .has("sections.reading.units.0.questions")
        .missing("sections.reading.units.0.questions.0.answer")
        .missing("sections.reading.units.0.questions.0.explanation")
        .missing("sections.context.units.0.passageTranslation");

    app.get("/tu-vung/unknown-lesson").await.assert_not_found();
}

#[laravel::test(app = ui_app)]
async fn grammar_keeps_the_category_and_lesson_hierarchy(app: Application) {
    app.get("/ngu-phap")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Grammar/Index")
        .has_count("categories", 9);

    app.get("/ngu-phap/listening-part-2")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Grammar/Category")
        .has("category.lessons");

    app.get("/ngu-phap/not-a-category").await.assert_not_found();
}

#[laravel::test(app = ui_app)]
async fn ets_keeps_separate_test_and_practice_pages_without_revealing_answers(app: Application) {
    app.get("/ets-2024")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Index")
        .has_count("tests", 10);

    app.get("/ets-2024/1")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Show");

    app.get("/ets-2024/1/practice?part=1")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Practice")
        .equals("part", 1)
        .missing("test.parts.0.groups.0.questions.0.answer")
        .missing("test.parts.0.groups.0.transcript")
        .equals("test.parts.0.groups.0.questions.0.prompt", "");

    app.get("/ets-2024/1/practice?part=8").await.assert_not_found();
    app.get("/ets-2024/1/practice?part=wrong").await.assert_not_found();
    app.get("/ets-2024/11").await.assert_not_found();
    app.get("/luyen-de").await.assert_redirect_to("/ets-2024");
}

#[laravel::test(app = ui_app)]
async fn the_remaining_ui_pages_do_not_expose_account_data(app: Application) {
    app.get("/achievements")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Achievements/Index");

    app.get("/admin/users")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Users")
        .missing("users");
}
