use app::models::User;
use laravel::db::{self, col, values};
use laravel::testing::prelude::*;
use serde_json::Value;

async fn state(user_id: u64) -> laravel::Result<Value> {
    Ok(db::table("learning_achievements")
        .filter(col("user_id").eq(user_id))
        .value("state")
        .await?
        .unwrap_or(Value::Null))
}

#[laravel::test]
async fn rebuild_preserves_history(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let at: laravel::time::Timestamp = "2026-01-01T17:00:00Z".parse()?;
    let receipt = json!({"exp": 32, "version": "toeic-learning-v2"});
    let answers: Vec<_> = (1..=12).map(|id| json!({"wordId": id, "correct": true})).collect();
    for start in [0, 500, 1000] {
        let rows: Vec<_> = (start..(start + 500).min(1001))
            .map(|i| {
                let (source, scope, request, result) = match i {
                    0 => (
                        "vocabulary",
                        "essential-01",
                        json!({"mode": "test"}),
                        json!({"score": 12, "total": 12, "results": answers, "reward": receipt}),
                    ),
                    1 => (
                        "essential",
                        "essential-01-listening-1",
                        json!({}),
                        json!({"score": 1, "total": 3}),
                    ),
                    2 => (
                        "essential",
                        "essential-01-listening-1",
                        json!({"retryOf": "attempt-0001"}),
                        json!({"score": 2, "total": 2}),
                    ),
                    _ => (
                        "vocabulary",
                        "essential-01",
                        json!({"mode": "flashcard"}),
                        json!({"total": 1, "results": [{"wordId": 1, "correct": true}]}),
                    ),
                };
                values! {
                    user_id: user.id, source: source, attempt_id: format!("attempt-{i:04}"), scope: scope,
                    request: request, result: result, amount: if i == 0 {32} else {0}, created_at: at
                }
            })
            .collect();
        db::table("learning_exp_ledger").insert(rows).await?;
    }
    let cmd = format!("achievements:rebuild --user={}", user.id);
    app.command(&format!("{cmd} --dry-run"))
        .await
        .assert_successful()
        .assert_output_contains("sessions=1001 changed=1");
    app.assert_database_count("learning_achievements", 0).await;
    app.command(&cmd).await.assert_successful();
    let mut first = state(user.id).await?;
    assert_eq!(first["sessions"], 1001);
    assert_eq!(first["tests"], 2);
    assert_eq!(first["perfect"].as_array().unwrap().len(), 1);
    assert_eq!(first["lessons"], json!(["essential-01"]));
    assert_eq!(first["awards"]["sessions:1000"], "2026-01-02");
    first["awards"]["sessions:1"] = json!("2025-12-31");
    db::table("learning_achievements")
        .filter(col("user_id").eq(user.id))
        .update(values! {state:first.clone()})
        .await?;
    for _ in 0..2 {
        app.command(&cmd).await.assert_successful();
        assert_eq!(state(user.id).await?, first);
    }
    assert!(state(other.id).await?.is_null());
    let result: Value = db::table("learning_exp_ledger")
        .filter(col("user_id").eq(user.id) & col("attempt_id").eq("attempt-0000"))
        .value("result")
        .await?
        .unwrap();
    assert_eq!(result["reward"], receipt);
    assert_eq!(
        db::table("learning_exp_ledger")
            .filter(col("user_id").eq(user.id))
            .sum::<i64>("amount")
            .await?,
        Some(32)
    );
    // An unreadable historical result would fail a full replay on the next save.
    db::table("learning_exp_ledger")
        .filter(col("user_id").eq(user.id) & col("attempt_id").eq("attempt-1000"))
        .update(values! {result: json!({})})
        .await?;
    app.post("/api/learning")
        .acting_as(&user)
        .json(flashcard("after-rebuild"))
        .await
        .assert_ok();
    assert_eq!(state(user.id).await?["sessions"], 1002);
    Ok(())
}

fn flashcard(id: &str) -> Value {
    json!({"id":id,"mode":"flashcard","lesson":"lesson-1","durationMs":0,
        "answers":[{"wordId":1,"direction":"en-vi","answer":"known"}]})
}

fn reading(id: &str) -> Value {
    json!({"id":id,"unitId":"essential-01-reading-5","durationMs":5000,
        "badgeBonusPercent":999,"exp":8888,"rewardCalculation":{"exp":8888},
        "answers":{"10":"A","11":"A","12":"B","13":"D","14":"B","15":"D"}})
}

#[laravel::test]
async fn new_badges_apply_from_next_attempt(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let card = app
        .post("/api/learning")
        .acting_as(&user)
        .json(flashcard("first-flashcard"))
        .await;
    card.assert_ok();
    assert!(card.json().get("reward").is_none());
    app.get("/achievements")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("data.totalSessions", 1)
        .equals("progression.totalExp", 0);
    app.post("/api/essential")
        .acting_as(&user)
        .json(reading("first-reading"))
        .await
        .assert_ok()
        .assert_json_path("reward.baseExp", 960)
        .assert_json_path("reward.bonusExp", 9)
        .assert_json_path("progressionChange.after.totalExp", 969);
    app.get("/")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("progression.totalExp", 969);
    let saved = state(user.id).await?;
    assert_eq!(saved["sessions"], 2);
    assert_eq!(saved["awards"].as_object().unwrap().len(), 4);
    app.command(&format!("achievements:rebuild --user={}", user.id))
        .await
        .assert_successful();
    assert_eq!(state(user.id).await?, saved);
    Ok(())
}

#[laravel::test]
async fn replay_keeps_original_reward(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let request = reading("first-reading");
    let first = app.post("/api/essential").acting_as(&user).json(request.clone()).await;
    first
        .assert_ok()
        .assert_json_path("reward.version", "toeic-learning-badges-v2")
        .assert_json_path("reward.exp", 960);
    app.post("/api/essential")
        .acting_as(&user)
        .json(reading("second-reading"))
        .await
        .assert_ok()
        .assert_json_path("reward.exp", 979);
    let replay = app.post("/api/essential").acting_as(&user).json(request).await;
    replay.assert_ok();
    assert_eq!(replay.json()["reward"], first.json()["reward"]);
    assert!(replay.json().get("progressionChange").is_none());
    assert_eq!(state(user.id).await?["sessions"], 2);
    app.assert_database_count("learning_exp_ledger", 2).await;
    Ok(())
}

#[laravel::test]
async fn achievements_are_private_and_read_only(app: Application) -> laravel::Result<()> {
    app.get("/achievements").await.assert_redirect_to("/login");
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    app.travel_to("2026-10-31T17:01:00Z".parse::<laravel::time::Timestamp>()?);
    let empty = json!({"sessions":0,"lessons":0,"words":0,"tests":0,"perfect":0,"days":0,"streak":0});
    app.get("/achievements")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Achievements/Index")
        .equals("data.today", "2026-11-01")
        .equals("data.collection.counts", empty.clone())
        .equals("data.days", json!([]));
    app.assert_database_count("learning_achievements", 0).await;
    app.post("/api/learning")
        .acting_as(&user)
        .json(flashcard("first-flashcard"))
        .await
        .assert_ok();
    for _ in 0..2 {
        app.get("/achievements")
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("data.totalSessions", 1)
            .equals("data.current", 1)
            .equals("data.longest", 1)
            .equals("data.activeDays", 1)
            .equals("data.collection.counts.words", 1)
            .equals("data.days", json!(["2026-11-01"]))
            .equals(
                "data.collection.awards",
                json!({"sessions:1":"2026-11-01","lessons:1":"2026-11-01"}),
            )
            .missing("data.runs")
            .missing("data.mastered")
            .missing("data.request")
            .missing("data.result");
    }
    app.get("/achievements")
        .acting_as(&other)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("data.collection.counts", empty);
    app.assert_database_count("learning_achievements", 1).await;
    app.assert_database_count("learning_exp_ledger", 1).await;
    Ok(())
}

#[laravel::test]
async fn broken_snapshot_is_not_an_empty_collection(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    db::table("learning_achievements")
        .insert(values! {
            user_id:user.id,version:1,state:json!({}),updated_at:laravel::now().timestamp()
        })
        .await?;
    app.get("/achievements")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("data", Value::Null);
    Ok(())
}

#[laravel::test]
async fn failed_snapshot_write_rolls_back_progress_and_ledger(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    db::query!("ALTER TABLE learning_achievements ADD CONSTRAINT simulate_failed_write CHECK (false) NOT VALID")
        .statement()
        .await?;
    app.post("/api/learning")
        .acting_as(&user)
        .json(flashcard("failed-flashcard"))
        .await
        .assert_internal_server_error();
    for table in ["vocabulary_progress", "learning_exp_ledger", "learning_achievements"] {
        app.assert_database_count(table, 0).await;
    }
    Ok(())
}

#[laravel::test]
async fn first_save_before_rebuild_uses_legacy_awards(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let at: laravel::time::Timestamp = "2026-01-01T00:00:00Z".parse()?;
    db::table("learning_exp_ledger")
        .insert(values! {
            user_id:user.id,source:"vocabulary",scope:"lesson-1",attempt_id:"legacy-flashcard",
            request:flashcard("legacy-flashcard"),result:json!({"total":1,"results":[{"wordId":1,"correct":true}]}),
            amount:0,created_at:at
        })
        .await?;
    app.get("/achievements")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("data.totalSessions", 1);
    app.assert_database_count("learning_achievements", 0).await;
    app.post("/api/essential")
        .acting_as(&user)
        .json(reading("after-legacy"))
        .await
        .assert_ok()
        .assert_json_path("reward.exp", 969);
    let saved = state(user.id).await?;
    assert_eq!(saved["awards"]["sessions:1"], "2026-01-01");
    app.command("achievements:rebuild")
        .await
        .assert_successful()
        .assert_output_contains("changed=0");
    assert_eq!(state(user.id).await?, saved);
    Ok(())
}

// The regular test harness wraps each test in a single transaction. This case
// requires a separate disposable database so requests can commit independently.
fn concurrent_app() -> Application {
    let url = std::env::var("ACHIEVEMENTS_TEST_DATABASE_URL").expect("set ACHIEVEMENTS_TEST_DATABASE_URL");
    assert!(url.ends_with("/achievements_concurrency_test"));
    app::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_env("DATABASE_URL", url)
        .with_env("SESSION_DRIVER", "memory")
        .with_env("CACHE_STORE", "memory")
        .create()
}

#[laravel::test(app = concurrent_app)]
#[ignore = "requires a disposable PostgreSQL database"]
async fn concurrent_learning_requests_are_serialized(app: Application) -> laravel::Result<()> {
    assert_eq!(
        db::query!("SELECT current_database()")
            .scalar::<String>()
            .await?
            .as_deref(),
        Some("achievements_concurrency_test")
    );
    app.command("migrate").await.assert_successful();
    for repeated in [true, false] {
        let user = User::factory().create().await?;
        let submit = async |id: &str| app.post("/api/essential").acting_as(&user).json(reading(id)).await;
        let (a, b) = tokio::join!(
            submit("parallel-01"),
            submit(if repeated { "parallel-01" } else { "parallel-02" })
        );
        a.assert_ok();
        b.assert_ok();
        let mut amounts = [
            a.json()["reward"]["exp"].as_i64().unwrap(),
            b.json()["reward"]["exp"].as_i64().unwrap(),
        ];
        amounts.sort();
        assert_eq!(amounts, if repeated { [960, 960] } else { [960, 979] });
        assert_eq!(state(user.id).await?["sessions"], if repeated { 1 } else { 2 });
        app.get("/")
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("progression.totalExp", if repeated { 960 } else { 1939 });
    }
    Ok(())
}

#[laravel::test]
async fn rebuild_uses_commit_order_for_ties(app: Application) -> laravel::Result<()> {
    app.freeze_second();
    let user = User::factory().create().await?;
    let lesson = app::content::lesson("lesson-1").unwrap();
    let word = &lesson["words"][0];
    for suffix in ["a", "c", "d", "b"] {
        let answer = if suffix == "b" {
            "wrong"
        } else {
            word["meaning"].as_str().unwrap()
        };
        app.post("/api/learning")
            .acting_as(&user)
            .json(json!({
                "id": format!("ordered-attempt-{suffix}"), "mode": "test", "lesson": "lesson-1", "durationMs": 1,
                "answers": [{"wordId": word["id"], "direction": "en-vi", "answer": answer}]
            }))
            .await
            .assert_ok()
            .assert_json_path("fullTest", false);
    }
    let original = state(user.id).await?;
    assert_eq!(original["mastered"].as_array().unwrap().len(), 1);
    app.command(&format!("achievements:rebuild --user={}", user.id))
        .await
        .assert_successful();
    assert_eq!(state(user.id).await?, original);
    Ok(())
}
