use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn listening_requires_all_four_parts_and_records_one_result(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut request = json!({
        "id":"listening-first-01","unitId":"essential-01-listening-1","durationMs":12000,
        "answers":{"1":"B"}
    });
    app.post("/api/essential")
        .acting_as(&user)
        .json(request.clone())
        .await
        .assert_status(422);
    request["unitId"] = json!("essential-01-listening");
    request["answers"] = json!({"1":"B","2":"A","3":"A","4":"C","5":"A","6":"D"});
    app.post("/api/essential")
        .acting_as(&user)
        .json(request.clone())
        .await
        .assert_status(422);
    app.get("/api/essential?unit=essential-01-listening")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 0);
    request["answers"] = json!({"1":"B","2":"A","3":"A","4":"C","5":"A","6":"D","7":"A","8":"A","9":"A"});
    for _ in 0..2 {
        app.post("/api/essential")
            .acting_as(&user)
            .json(request.clone())
            .await
            .assert_ok()
            .assert_json_path("score", 8)
            .assert_json_path("total", 9)
            .assert_json_path("results.8.expected", "B")
            .assert_json_path("reward.exp", 756);
    }
    app.get("/api/learning?lesson=essential-01&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 1)
        .assert_json_path("sessions.0.mode", "listening")
        .assert_json_path("sessions.0.total", 9);
    app.get("/api/essential?unit=essential-01-listening")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 1);
    request["id"] = json!("listening-retry-01");
    request["retryOf"] = json!("listening-first-01");
    request["answers"] = json!({"9":"B"});
    app.post("/api/essential")
        .acting_as(&user)
        .json(request)
        .await
        .assert_ok()
        .assert_json_path("reward.baseExp", 240)
        .assert_json_path("reward.badgeBonusPercent", 1.5)
        .assert_json_path("reward.exp", 243)
        .assert_json_path("progressionChange.after.totalExp", 999);
    Ok(())
}

#[laravel::test]
async fn six_correct_reading_questions_earn_double_the_reading_base(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.post("/api/essential")
        .acting_as(&user)
        .json(json!({
            "id":"reading-test-01","unitId":"essential-01-reading-5","durationMs":5000,
            "answers":{"10":"A","11":"A","12":"B","13":"D","14":"B","15":"D"}
        }))
        .await
        .assert_ok()
        .assert_json_path("score", 6)
        .assert_json_path("reward.exp", 960);
    Ok(())
}
