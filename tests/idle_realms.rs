use std::{collections::HashSet, path::Path};

use app::idle_realms::{attained, by_exp, by_id, by_level, realms};

#[test]
fn hunt_exp_advances_stages_but_never_crosses_a_realm_boundary() {
    for realm in realms() {
        let start = by_level(realm.level_from).unwrap();
        for n in realm.level_from..=realm.level_to {
            let level = by_level(n).unwrap();
            assert_eq!(attained(start.level, level.exp).unwrap().level, n);
            assert_eq!(attained(n, i64::MAX).unwrap().level, realm.level_to);
            assert_eq!(
                level.next_realm().map(|l| l.level),
                (realm.level_to < 127).then_some(realm.level_to + 1)
            );
            if n > start.level {
                assert_eq!(attained(start.level, level.exp - 1).unwrap().level, n - 1);
            }
        }
    }
    assert!(attained(0, 0).is_none());
    assert!(attained(128, i64::MAX).is_none());
    assert!(attained(2, 31).is_none());
}

#[test]
fn idle_levels_cover_every_threshold_and_stage() {
    assert!(by_level(0).is_none());
    assert!(by_level(128).is_none());
    assert_eq!(by_exp(-1).level, 1);
    assert_eq!(by_exp(i64::MAX).level, 127);

    for n in 1..=127 {
        let level = by_level(n).unwrap();
        let exp = if n == 1 { 0 } else { 4 * (n as i64).pow(3) };
        assert_eq!(level.level, n);
        assert_eq!(level.exp, exp);
        assert_eq!(by_exp(exp).level, n);
        if n > 1 {
            assert_eq!(by_exp(exp - 1).level, n - 1);
        }
        let group = match n {
            1..=42 => "Phàm Cảnh",
            43..=86 => "Tiên Cảnh",
            87..=114 => "Thần Cảnh",
            115..=126 => "Hỗn Độn Cảnh",
            _ => "Hồng Mông Cảnh",
        };
        assert_eq!(level.realm.group, group);
        match n {
            1 | 127 => assert_eq!(level.state, None),
            2..=10 => assert_eq!(level.state.unwrap(), format!("Tầng {}", n - 1)),
            _ => assert_eq!(
                level.state.unwrap(),
                ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ", "Viên Mãn"][(n - 11) % 4]
            ),
        }
    }
    assert_eq!(by_level(75).unwrap().realm.name, "Tiên Tôn");
    assert_eq!(by_level(127).unwrap().realm.name, "Hồng Mông Chưởng Khống Giả");
}

#[test]
fn idle_realms_match_the_asset_manifest_and_files() {
    let manifest: serde_json::Value =
        serde_json::from_str(include_str!("../public/realm-icons/manifest.json")).unwrap();
    let assets = manifest["realms"].as_array().unwrap();
    let public = Path::new(env!("CARGO_MANIFEST_DIR")).join("public");
    assert_eq!(realms().len(), 32);
    assert_eq!(assets.len(), 32);
    assert!(by_id(0).is_none());
    assert!(by_id(33).is_none());
    let mut keys = HashSet::new();
    for (index, asset) in assets.iter().enumerate() {
        let realm = by_id(index + 1).unwrap();
        assert_eq!(realm.id, index + 1);
        assert!(keys.insert(&realm.key));
        assert_eq!(asset["id"], realm.id);
        assert_eq!(asset["key"], realm.key);
        assert_eq!(asset["name"], realm.name);
        assert_eq!(asset["group"], realm.group);
        if realm.key == "mortal" {
            assert!(realm.icons.is_none());
            continue;
        }
        let icons = realm.icons.as_ref().unwrap();
        for (field, url) in [
            ("webp80", &icons.webp80),
            ("webp256", &icons.webp256),
            ("png", &icons.png),
        ] {
            assert_eq!(url, &format!("/realm-icons/{}", asset[field].as_str().unwrap()));
            let file = public.join(url.strip_prefix('/').unwrap());
            assert!(file.metadata().unwrap().len() > 0, "empty icon {url}");
        }
    }
}
