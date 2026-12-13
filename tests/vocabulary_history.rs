use app::models::User;
use laravel::db::{self, col, values};
use laravel::model::update;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn the_lesson_history_page_renders(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/tu-vung/lesson-1/lich-su")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Vocabulary/Lesson")
        .equals("initialTab", "history")
        .equals("lesson.slug", "lesson-1");
    Ok(())
}

#[laravel::test]
async fn learning_reads_only_the_signed_in_accounts_lesson(app: Application) -> laravel::Result<()> {
    let mut admin = User::factory().create().await?;
    update!(admin { role: "admin" }).await?;
    let learner = User::factory().create().await?;
    let created_at = laravel::now();

    for (id, user_id, lesson, mode) in [
        ("admin-test", admin.id, "lesson-1", "test"),
        ("admin-writing", admin.id, "lesson-1", "writing"),
        ("admin-flashcard", admin.id, "lesson-1", "flashcard"),
        ("admin-other-lesson", admin.id, "lesson-2", "test"),
        ("learner-test", learner.id, "lesson-1", "test"),
    ] {
        db::table("vocabulary_sessions")
            .insert(values! {
                id: id, user_id: user_id, lesson: lesson, mode: mode,
                duration_ms: 1000,
                created_at: created_at.clone(),
                score: 1,
                total: 1,
            })
            .await?;
    }

    for (user_id, word_id) in [(admin.id, 1), (learner.id, 2)] {
        db::table("vocabulary_progress")
            .insert(values! {
                user_id: user_id, lesson: "lesson-1", word_id: word_id,
                reviews: 2, correct: 1, incorrect: 1, streak: 1,
                status: "learning", last_reviewed_at: laravel::now(),
            })
            .await?;
    }

    let history = "/api/learning?lesson=lesson-1&view=history";
    app.get(history)
        .header("Accept", "application/json")
        .await
        .assert_status(401);
    app.get(history)
        .header("Accept", "application/json")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_header("cache-control", "private, no-store")
        .assert_json_count_at("sessions", 2)
        .assert_json_path("sessions.0.id", "admin-test")
        .assert_json_path("sessions.1.id", "admin-writing")
        .assert_json_path("sessions.0.durationMs", 1000);

    app.get(history)
        .acting_as(&learner)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 1)
        .assert_json_path("sessions.0.id", "learner-test");

    app.get("/api/learning?lesson=lesson-1&view=progress")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_json_count_at("progress", 1)
        .assert_json_path("progress.0.wordId", 1)
        .assert_json_path("totalSessions", 2);

    app.get("/api/learning?lesson=not-a-lesson&view=history")
        .acting_as(&admin)
        .await
        .assert_status(404);
    Ok(())
}

#[laravel::test]
async fn flashcards_update_word_progress_without_creating_history(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let request = json!({
        "id": "flashcard-no-history", "lesson": "lesson-1", "mode": "flashcard", "durationMs": 1000,
        "answers": [{ "wordId": 1, "direction": "en-vi", "answer": "known" }],
    });
    for _ in 0..2 {
        app.post("/api/learning")
            .acting_as(&user)
            .json(request.clone())
            .await
            .assert_ok();
    }
    assert_eq!(
        db::table("vocabulary_sessions")
            .filter(col("user_id").eq(user.id))
            .count()
            .await?,
        0
    );
    app.get("/api/learning?lesson=lesson-1&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 0);
    app.get("/api/learning?lesson=lesson-1&view=progress")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("progress.0.status", "learned")
        .assert_json_path("progress.0.reviews", 1)
        .assert_json_path("totalSessions", 0);
    Ok(())
}

#[laravel::test]
async fn essential_lesson_history_combines_only_the_six_supported_activities(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let now = laravel::now().timestamp();
    for mode in ["writing", "test", "flashcard"] {
        db::table("vocabulary_sessions")
            .insert(values! {
                id: format!("history-{mode}"), user_id: user.id, lesson: "essential-01", mode: mode,
                duration_ms: 1000, created_at: now, score: 1, total: 1,
            })
            .await?;
    }
    for (id, scope, user_id) in [
        ("context", "essential-01-context", user.id),
        ("reading", "essential-01-reading-6", user.id),
        ("listening", "essential-01-listening-1", user.id),
        ("review", "essential-review-01", user.id),
        ("families", "essential-01-families", user.id),
        ("other-lesson", "essential-02-context", user.id),
        ("other-account", "essential-01-context", other.id),
    ] {
        db::table("learning_exp_ledger")
            .insert(values! {
                user_id: user_id, source: "essential", attempt_id: id, scope: scope,
                request: json!({}), result: json!({"durationMs": 2000, "score": 2, "total": 3}),
                amount: 0, created_at: now,
            })
            .await?;
    }
    app.get("/api/learning?lesson=essential-01&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 6)
        .assert_json_path("sessions.0.mode", "context")
        .assert_json_path("sessions.1.mode", "listening")
        .assert_json_path("sessions.2.mode", "reading")
        .assert_json_path("sessions.3.mode", "review")
        .assert_json_path("sessions.4.mode", "test")
        .assert_json_path("sessions.5.mode", "writing")
        .assert_json_path("sessions.0.durationMs", 2000)
        .assert_json_path("sessions.0.score", 2);
    Ok(())
}
