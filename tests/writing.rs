use app::{content, models::User};
use laravel::testing::prelude::*;

#[laravel::test]
async fn writing_requires_correction_and_positive_memory_before_one_reward(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let lesson = content::lesson("lesson-1").unwrap();
    let words = lesson["words"].as_array().unwrap();
    let total = words.len();
    let payload = |n: usize, index: usize, wrong: bool| {
        let word = &words[index];
        json!({
            "id": format!("writing-step-{n}"), "lesson":"lesson-1","mode":"writing","durationMs":100,
            "writingVersion": n.checked_sub(1).map(|i| format!("writing-step-{i}")),
            "answers":[{"wordId":word["id"],"direction":"en-vi",
                "answer": if wrong { "incorrect" } else { word["meaning"].as_str().unwrap() }}]
        })
    };
    for (n, answer) in ["", "incorrect"].into_iter().enumerate() {
        let mut attempt = payload(n, 0, true);
        attempt["answers"][0]["answer"] = json!(answer);
        app.post("/api/learning")
            .acting_as(&user)
            .json(attempt)
            .await
            .assert_ok()
            .assert_json_path("writing.position", 0)
            .assert_json_path("writing.feedback.expected", words[0]["meaning"].clone())
            .assert_json_path("writing.feedback.correct", false);
    }
    app.get("/api/learning?lesson=lesson-1&view=writing")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("runs.0.version", "writing-step-1")
        .assert_json_path("runs.0.feedback.answer", "incorrect");
    app.post("/api/learning")
        .acting_as(&user)
        .json(payload(2, 1, false))
        .await
        .assert_status(422);
    for i in 0..total {
        app.post("/api/learning")
            .acting_as(&user)
            .json(payload(i + 2, i, false))
            .await
            .assert_ok()
            .assert_json_path("writing.learned", i);
    }
    app.post("/api/learning")
        .acting_as(&user)
        .json(payload(total + 2, 0, false))
        .await
        .assert_ok()
        .assert_json_path("writing.turn", 3)
        .assert_json_path("writing.length", 1);
    app.get("/api/learning?lesson=lesson-1&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 0);
    let base_exp = total * 24;
    let exp = base_exp + base_exp * 2 / 100;
    for _ in 0..2 {
        app.post("/api/learning")
            .acting_as(&user)
            .json(payload(total + 3, 0, false))
            .await
            .assert_ok()
            .assert_json_path("writing.counts.0.correct", 3)
            .assert_json_path("writing.counts.0.wrong", 2)
            .assert_json_path("score", total - 1)
            .assert_json_path("reward.baseExp", base_exp)
            .assert_json_path("reward.bonusExp", 19)
            .assert_json_path("reward.exp", exp);
    }
    app.get("/api/learning?lesson=lesson-1&view=history")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("sessions", 1)
        .assert_json_path("sessions.0.writing.counts.0.wrong", 2)
        .assert_json_path("sessions.0.durationMs", (total + 4) * 100);
    app.get("/api/learning?lesson=lesson-1&view=writing")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_count_at("runs", 0);
    app.get("/api/learning?lesson=lesson-1&view=progress")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("progress.0.status", "learned")
        .assert_json_path("progress.1.status", "learned");
    let mut retry = payload(0, 0, false);
    retry["id"] = json!("writing-review");
    retry["retryOf"] = json!(format!("writing-step-{}", total + 3));
    app.post("/api/learning")
        .acting_as(&user)
        .json(retry)
        .await
        .assert_ok()
        .assert_json_path("writing.total", 1)
        .assert_json_path("reward.exp", 0)
        .assert_json_path("progressionChange.after.totalExp", exp);
    Ok(())
}
