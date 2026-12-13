use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn home_uses_catalog_totals_and_starts_new_accounts_as_mortals(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Welcome")
        .equals("catalog.lessons", 74)
        .equals("catalog.words", 1670)
        .equals("catalog.tests", 10)
        .equals("progression.totalExp", 0)
        .equals("progression.level", 1)
        .equals("progression.realmName", "Phàm Nhân")
        .equals("progression.stageName", json!(null))
        .equals("progression.expToNextLevel", 281);
    Ok(())
}

#[laravel::test]
async fn vocabulary_uses_the_original_catalog_and_public_sections(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/tu-vung")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Index")
        .has_count("lessons", 74);

    app.get("/tu-vung/lesson-1")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .equals("lesson.slug", "lesson-1")
        .missing("sections.context");

    app.get("/tu-vung/essential-01")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .has("sections.families.units.0.wordFamilies")
        .has("sections.reading.units.0.questions")
        .missing("sections.reading.units.0.questions.0.answer")
        .missing("sections.reading.units.0.questions.0.explanation")
        .missing("sections.context.units.0.passageTranslation");

    app.get("/tu-vung/unknown-lesson")
        .acting_as(&user)
        .await
        .assert_not_found();
    Ok(())
}

#[laravel::test]
async fn grammar_keeps_the_category_and_lesson_hierarchy(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/ngu-phap")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Grammar/Index")
        .has_count("categories", 9);

    app.get("/ngu-phap/listening-part-2")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Grammar/Category")
        .has("category.lessons");

    app.get("/ngu-phap/not-a-category")
        .acting_as(&user)
        .await
        .assert_not_found();
    Ok(())
}

#[laravel::test]
async fn ets_keeps_separate_test_and_practice_pages_without_revealing_answers(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/ets-2024")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Index")
        .has_count("tests", 10);

    app.get("/ets-2024/1")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Show");

    app.get("/ets-2024/1/practice?part=1")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Exams/Practice")
        .equals("part", 1)
        .missing("test.parts.0.groups.0.questions.0.answer")
        .missing("test.parts.0.groups.0.transcript")
        .equals("test.parts.0.groups.0.questions.0.prompt", "");

    app.get("/ets-2024/1/practice?part=8")
        .acting_as(&user)
        .await
        .assert_not_found();
    app.get("/ets-2024/1/practice?part=wrong")
        .acting_as(&user)
        .await
        .assert_not_found();
    app.get("/ets-2024/11").acting_as(&user).await.assert_not_found();
    app.get("/luyen-de").await.assert_redirect_to("/ets-2024");
    Ok(())
}

#[laravel::test]
async fn the_remaining_ui_pages_do_not_expose_account_data(app: Application) -> laravel::Result<()> {
    let user = User::factory().state(|user, _| user.role("admin")).create().await?;

    app.get("/achievements")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Achievements/Index");

    app.get("/admin/users")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Users")
        .missing("users");
    Ok(())
}
