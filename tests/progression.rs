use app::{content, models::User, progression};
use laravel::testing::prelude::*;

#[test]
fn progression_assigns_the_expected_realm_and_stage_at_level_boundaries() {
    for (exp, level, realm, stage) in [
        (0, 1, "Phàm Nhân", None),
        (280, 1, "Phàm Nhân", None),
        (281, 2, "Luyện Khí", Some("Sơ Kỳ")),
        (668, 2, "Luyện Khí", Some("Sơ Kỳ")),
        (669, 3, "Luyện Khí", Some("Trung Kỳ")),
        (1110, 4, "Luyện Khí", Some("Hậu Kỳ")),
        (1591, 5, "Luyện Khí", Some("Đại Viên Mãn")),
        (2101, 5, "Luyện Khí", Some("Đại Viên Mãn")),
        (2102, 6, "Trúc Cơ", Some("Sơ Kỳ")),
        (31723, 37, "Độ Kiếp", Some("Đại Viên Mãn")),
        (31724, 38, "Tán Tiên", Some("Sơ Kỳ")),
        (67753, 58, "Kim Tiên", Some("Sơ Kỳ")),
        (84939, 66, "Tiên Tôn", Some("Sơ Kỳ")),
        (113331, 77, "Tiên Đế", Some("Đại Viên Mãn")),
        (113332, 78, "Hạ Vị Thần", Some("Sơ Kỳ")),
        (115832, 79, "Hạ Vị Thần", Some("Trung Kỳ")),
        (118352, 80, "Hạ Vị Thần", Some("Hậu Kỳ")),
        (123450, 81, "Hạ Vị Thần", Some("Đại Viên Mãn")),
        (123451, 82, "Trung Vị Thần", Some("Sơ Kỳ")),
        (133882, 85, "Trung Vị Thần", Some("Đại Viên Mãn")),
        (133883, 86, "Thượng Vị Thần", Some("Sơ Kỳ")),
        (144619, 89, "Thượng Vị Thần", Some("Đại Viên Mãn")),
        (144620, 90, "Chân Thần", None),
        (147351, 91, "Chân Thần", Some("Sơ Kỳ")),
        (150101, 92, "Chân Thần", Some("Trung Kỳ")),
        (152869, 93, "Chân Thần", Some("Hậu Kỳ")),
        (155655, 94, "Chân Thần", Some("Đại Viên Mãn")),
        (158459, 95, "Thần Vương", None),
        (161282, 96, "Đạo Tổ", None),
        (164122, 97, "Hư Không Chân Thần", None),
        (166980, 98, "Vĩnh Hằng Chân Thần", None),
        (169856, 99, "Hỗn Độn Chúa Tể", None),
        (172749, 99, "Hỗn Độn Chúa Tể", None),
        (172750, 100, "Hồng Mông Chưởng Khống Giả", None),
        (540001, 100, "Hồng Mông Chưởng Khống Giả", None),
    ] {
        let summary = serde_json::to_value(progression::summary(exp)).unwrap();
        assert_eq!(summary["totalExp"], exp);
        assert_eq!(summary["level"], level);
        assert_eq!(summary["realmName"], realm);
        assert_eq!(summary["stageName"], json!(stage));
        assert_eq!(summary["isMaxLevel"], level == 100);
        if level == 100 {
            assert_eq!(summary["expToNextLevel"], 0);
            assert_eq!(summary["progressPercent"], 100.0);
        }
    }
}

#[laravel::test]
async fn wiki_lists_the_real_realm_thresholds(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.get("/wiki")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Wiki/Index")
        .has_count("realms", 30)
        .equals("realms.0.name", "Phàm Nhân")
        .equals("realms.0.levelFrom", 1)
        .equals("realms.0.levelTo", 1)
        .equals("realms.1.name", "Luyện Khí")
        .equals("realms.1.levelFrom", 2)
        .equals("realms.1.levelTo", 5)
        .equals("realms.1.requiredExp", 281)
        .equals("realms.2.requiredExp", 2102)
        .equals("realms.9.levelTo", 37)
        .equals("realms.10.phase", "immortal")
        .equals("realms.10.name", "Tán Tiên")
        .equals("realms.10.levelFrom", 38)
        .equals("realms.19.name", "Tiên Đế")
        .equals("realms.19.levelTo", 77)
        .equals("realms.20.phase", "divine")
        .equals("realms.20.name", "Hạ Vị Thần")
        .equals("realms.20.levelFrom", 78)
        .equals("realms.20.levelTo", 81)
        .equals("realms.21.name", "Trung Vị Thần")
        .equals("realms.21.levelFrom", 82)
        .equals("realms.21.levelTo", 85)
        .equals("realms.22.name", "Thượng Vị Thần")
        .equals("realms.22.levelFrom", 86)
        .equals("realms.22.levelTo", 89)
        .equals("realms.23.name", "Chân Thần")
        .equals("realms.23.levelFrom", 90)
        .equals("realms.23.levelTo", 94)
        .equals("realms.25.name", "Đạo Tổ")
        .equals("realms.25.levelTo", 96)
        .equals("realms.26.phase", "hong_mong")
        .equals("realms.26.name", "Hư Không Chân Thần")
        .equals("realms.26.levelFrom", 97)
        .equals("realms.29.name", "Hồng Mông Chưởng Khống Giả")
        .equals("realms.29.levelFrom", 100)
        .equals("realms.29.levelTo", 100)
        .equals("realms.29.requiredExp", 172750)
        .equals("maxLevel", 100)
        .equals("maxLevelExp", 172750)
        .equals("stages", json!(["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ", "Đại Viên Mãn"]));
    Ok(())
}

#[laravel::test]
async fn graded_vocabulary_earns_exp_once_and_updates_the_home_realm(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let lesson = content::lesson("lesson-1").unwrap();
    let answers: Vec<_> = lesson["words"]
        .as_array()
        .unwrap()
        .iter()
        .take(20)
        .map(|word| json!({ "wordId": word["id"], "direction": "en-vi", "answer": word["meaning"] }))
        .collect();
    let mut payload = json!({
        "id": "test-first-breakthrough", "lesson": "lesson-1", "mode": "test",
        "durationMs": 1500, "answers": answers, "score": 999, "exp": 99999, "userId": other.id,
    });

    app.post("/api/learning")
        .acting_as(&user)
        .json(payload.clone())
        .await
        .assert_ok()
        .assert_json_path("score", 20)
        .assert_json_path("reward.exp", 640)
        .assert_json_path("reward.baseExp", 640)
        .assert_json_path("reward.bonusExp", 0)
        .assert_json_path("progressionChange.before.level", 1)
        .assert_json_path("progressionChange.before.realmName", "Phàm Nhân")
        .assert_json_path("progressionChange.before.stageName", json!(null))
        .assert_json_path("progressionChange.after.level", 2)
        .assert_json_path("progressionChange.after.realmName", "Luyện Khí")
        .assert_json_path("progressionChange.after.stageName", "Sơ Kỳ")
        .assert_json_path("progressionChange.after.expToNextLevel", 29);

    let replay = app.post("/api/learning").acting_as(&user).json(payload.clone()).await;
    replay.assert_ok().assert_json_path("reward.exp", 640);
    assert!(replay.json().get("progressionChange").is_none());

    for (level, stage) in [(4, "Hậu Kỳ"), (5, "Đại Viên Mãn")] {
        let mut practice = payload.clone();
        practice["id"] = json!(format!("test-after-breakthrough-{level}"));
        app.post("/api/learning")
            .acting_as(&user)
            .json(practice)
            .await
            .assert_ok()
            .assert_json_path("reward.baseExp", 640)
            .assert_json_path("reward.bonusExp", 12)
            .assert_json_path("reward.exp", 652)
            .assert_json_path("progressionChange.after.level", level)
            .assert_json_path("progressionChange.after.realmName", "Luyện Khí")
            .assert_json_path("progressionChange.after.stageName", stage);
    }

    payload["durationMs"] = json!(1501);
    app.post("/api/learning")
        .acting_as(&user)
        .json(payload)
        .await
        .assert_status(409);

    app.get("/api/learning?lesson=lesson-1&view=progress")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("totalSessions", 3)
        .assert_json_path("progress.0.reviews", 3);

    app.get("/")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("progression.totalExp", 1944)
        .equals("progression.realmName", "Luyện Khí");

    app.get("/")
        .acting_as(&other)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("progression.totalExp", 0);
    Ok(())
}

#[laravel::test]
async fn essential_can_retry_wrong_answers_and_flashcards_grant_no_exp(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let id = "same-source-attempt";
    app.post("/api/learning")
        .acting_as(&user)
        .json(json!({
            "id": id, "lesson": "lesson-1", "mode": "flashcard", "durationMs": 0,
            "answers": [{ "wordId": 1, "direction": "en-vi", "answer": "known" }],
        }))
        .await
        .assert_ok()
        .assert_json_path("results.0.correct", true);

    app.post("/api/essential")
        .acting_as(&user)
        .json(json!({
            "id": id, "unitId": "essential-01-context", "durationMs": 1500,
            "answers": {
                "1": "agreement", "2": "parties", "3": "specifies", "4": "obligates",
                "5": "assurance", "6": "establishment", "7": "determine", "8": "provide",
                "9": "resolve", "10": "engaging", "11": "abide by", "12": "wrong",
            },
        }))
        .await
        .assert_ok()
        .assert_json_path("score", 11)
        .assert_json_path("reward.baseExp", 288)
        .assert_json_path("reward.exp", 290)
        .assert_json_path("progressionChange.before.totalExp", 0);

    let mut retry = json!({
        "id": "retry-essential-attempt", "unitId": "essential-01-context", "durationMs": 500,
        "retryOf": id, "answers": { "11": "abide by" },
    });
    app.post("/api/essential")
        .acting_as(&user)
        .json(retry.clone())
        .await
        .assert_status(422);

    retry["answers"] = json!({ "12": "cancel" });
    app.post("/api/essential")
        .acting_as(&user)
        .json(retry)
        .await
        .assert_ok()
        .assert_json_path("reward.exp", 32)
        .assert_json_path("progressionChange.after.totalExp", 322);

    app.get("/api/essential?unit=essential-01-context")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("sessions.0.score", 1);
    Ok(())
}
