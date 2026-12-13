use super::*;

fn event(day: &str) -> Event {
    Event {
        day: day.parse().unwrap(),
        lesson: "lesson-1".into(),
        test: None,
        flashcard: false,
        answers: vec![],
    }
}

#[test]
fn achievements_counts_distinct_entries() {
    let mut state = State::default();
    let day = "2026-01-01";
    for (lesson, test) in [
        ("lesson-1", Some(("a", true))),
        ("lesson-1", Some(("a", true))),
        ("essential-01", None),
        ("essential-01", Some(("b", false))),
    ] {
        state.apply(Event {
            lesson: lesson.into(),
            test: test.map(|(id, perfect)| (id.to_owned(), perfect)),
            ..event(day)
        });
    }
    let c = state.summary(day.parse().unwrap()).collection.counts;
    assert_eq!((c.sessions, c.lessons, c.tests, c.perfect), (4, 2, 3, 1));
    for (correct, expected) in [(true, 0), (true, 0), (false, 0), (true, 0), (true, 0), (true, 1)] {
        state.apply(Event {
            answers: vec![(1, correct)],
            ..event(day)
        });
        assert_eq!(state.mastered.len(), expected);
    }
    for correct in [true, false] {
        state.apply(Event {
            flashcard: true,
            answers: (1..=10).map(|id| (id, correct)).collect(),
            ..event(day)
        });
    }
    assert_eq!(state.mastered.len(), 10);
    assert_eq!(state.awards["words:10"].to_string(), day);
}

#[test]
fn achievements_vietnam_days() {
    assert_eq!(
        activity_day("2026-10-31T16:59:59Z".parse().unwrap()).to_string(),
        "2026-10-31"
    );
    assert_eq!(
        activity_day("2026-10-31T17:00:00Z".parse().unwrap()).to_string(),
        "2026-11-01"
    );
    let mut state = State::default();
    let today = "2026-01-02".parse().unwrap();
    assert_eq!(state.summary(today).active_days, 0);
    for day in ["2025-12-30", "2025-12-31", "2025-12-31", "2026-01-01", "2026-01-05"] {
        state.apply(event(day));
    }
    let summary = state.summary(today);
    assert_eq!((summary.current, summary.longest, summary.active_days), (3, 3, 3));
    assert_eq!(state.summary("2026-01-03".parse().unwrap()).current, 0);
    assert_eq!(state.awards["streak:3"].to_string(), "2026-01-01");
    let mut leap = State::default();
    for day in ["2024-02-28", "2024-02-29", "2024-03-01"] {
        leap.apply(event(day));
    }
    assert_eq!(leap.summary("2024-03-01".parse().unwrap()).longest, 3);
}

#[test]
fn achievements_bonus_covers_all_tiers() {
    let mut state = State::default();
    let day = "2026-01-01".parse().unwrap();
    for (category, values) in MILESTONES {
        for value in *values {
            state.awards.insert(format!("{category}:{value}"), day);
        }
    }
    assert_eq!(state.awards.len(), 43);
    state.awards.insert("invalid:1".into(), day);
    assert_eq!(state.bonus_half_percent(), 154);
}

#[test]
fn achievements_round_bonus_once() {
    for (base, half, total) in [
        (640, 6, 659),
        (32, 1, 32),
        (640, 154, 1132),
        (640, 200, 1280),
        (0, 154, 0),
    ] {
        let reward = reward_with_badges(base, half).unwrap();
        assert_eq!((reward.exp, reward.bonus_exp), (total, total - base));
    }
    assert!(reward_with_badges(i32::MAX, 154).is_err());
}

#[test]
fn legacy_test_size_distinguishes_unknown_from_incomplete() {
    let at = "2026-01-01T17:00:00Z".parse().unwrap();
    let attempt = Attempt {
        source: "vocabulary",
        id: "legacy-attempt",
        scope: "essential-01",
        retry_of: None,
        request: serde_json::json!({"mode":"test"}),
    };
    let mut result =
        serde_json::json!({"score":12,"total":12,"results":[{"wordId":1,"correct":true}],"fullTest":false});
    assert!(Event::from_attempt(&attempt, &result, at).unwrap().test.is_none());
    result["fullTest"] = Value::Null;
    assert_eq!(
        Event::from_attempt(&attempt, &result, at).unwrap().test,
        Some(("vocab:essential-01".into(), true))
    );
    let missing = Attempt {
        scope: "missing-lesson",
        ..attempt
    };
    let error = Event::from_attempt(&missing, &result, at).err().unwrap().to_string();
    assert!(
        error.contains("vocabulary") && error.contains("legacy-attempt"),
        "{error}"
    );
}
