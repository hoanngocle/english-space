use app::{content, models::User};
use laravel::testing::prelude::*;

#[laravel::test]
async fn essential_test_replays_once_and_retries_missed_family_words(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let lesson = content::lesson("essential-03").unwrap();
    let words = lesson["words"].as_array().unwrap();
    let mut answers: Vec<_> = words
        .iter()
        .map(|w| {
            json!({
                "wordId":w["id"],"direction":"en-vi","answer":w["meaning"]
            })
        })
        .collect();
    for (index, row) in lesson["wordFamilies"].as_array().unwrap().iter().enumerate() {
        if words.iter().any(|w| w["spokenText"] == row["word"]) {
            continue;
        }
        answers.push(json!({"wordId":1001+index,"direction":"vi-en","answer":row["word"]}));
        if answers.len() == 20 {
            break;
        }
    }
    let correction = answers[12].clone();
    answers[12]["answer"] = json!("wrong");
    let request = json!({"id":"essential-test-03","lesson":"essential-03","includeWordFamilies":true,
        "mode":"test","durationMs":23000,"answers":answers});
    for _ in 0..2 {
        app.post("/api/learning")
            .acting_as(&user)
            .json(request.clone())
            .await
            .assert_ok()
            .assert_json_path("score", 19)
            .assert_json_path("total", 20)
            .assert_json_path("results.12.correct", false);
    }
    app.get("/api/learning?lesson=essential-03&view=progress")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("progress", 20)
        .assert_json_path("totalSessions", 1)
        .assert_json_path("progress.12.incorrect", 1)
        .assert_json_path("progress.0.correct", 1);
    app.post("/api/learning")
        .acting_as(&user)
        .json(json!({
            "id":"essential-test-03-retry","lesson":"essential-03","includeWordFamilies":true,
            "mode":"test","durationMs":1000,"retryOf":"essential-test-03","answers":[correction]
        }))
        .await
        .assert_ok()
        .assert_json_path("score", 1);
    app.get("/api/learning?lesson=essential-03&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 2);
    Ok(())
}
