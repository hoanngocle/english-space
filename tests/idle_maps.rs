use std::collections::HashSet;

use app::idle_combat::{Drops, Enemy, Hunt, hunt, player};
use app::idle_inventory::{self, Rewards};
use app::idle_maps::drops::{DropRates, table};
use app::idle_maps::{FarmPhase, MapKind, challenge_boss, farm_on_map, hunt_on_map, maps, monsters, unlocked};
use app::idle_realms;
use app::models::User;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

fn accessible_ids(level: usize) -> Vec<u32> {
    unlocked(level).map(|map| map.id).collect()
}

#[test]
fn one_village_and_one_hunting_ground_per_realm() {
    let (village, grounds) = maps().split_first().unwrap();
    assert_eq!(
        (village.id, village.name.as_str(), village.required_realm_id),
        (4, "Vọng Tinh Thôn", 1)
    );
    assert!(village.kind == MapKind::Village);
    assert_eq!(grounds.len(), idle_realms::realms().len());
    assert_eq!(grounds.first().unwrap().name, "Ngọa Hổ Lĩnh");
    assert_eq!(grounds.last().unwrap().name, "Hồng Mông Tổ Địa");
    for (ground, realm) in grounds.iter().zip(idle_realms::realms()) {
        assert!(ground.kind == MapKind::Fight);
        assert_eq!(ground.required_realm_id, realm.id);
    }
    let mut ids = HashSet::new();
    let mut names = HashSet::new();
    for map in maps() {
        assert!(ids.insert(map.id));
        assert!(!map.name.trim().is_empty() && names.insert(map.name.trim()));
        let realm = idle_realms::by_id(map.required_realm_id).unwrap();
        assert!(accessible_ids(realm.level_from).contains(&map.id));
        assert!(!accessible_ids(realm.level_from - 1).contains(&map.id));
    }
}

#[test]
fn maps_open_at_realm_boundaries_even_when_skipping_levels() {
    assert!(accessible_ids(0).is_empty());
    assert!(accessible_ids(128).is_empty());
    let ids = [
        4, 33, 41, 52, 53, 51, 56, 58, 63, 72, 69, 89, 91, 93, 96, 98, 100, 104, 107, 109, 111, 112, 116, 117, 118,
        123, 124, 127, 128, 131, 132, 134, 137,
    ];
    for level in 1..=127 {
        let realm = idle_realms::by_level(level).unwrap().realm;
        assert_eq!(accessible_ids(level), &ids[..=realm.id], "level {level}");
    }
}

#[test]
fn each_ground_has_two_normals_one_elite_and_one_boss_with_distinct_ids() {
    let mut ids = HashSet::new();
    let mut names = HashSet::new();
    for map in maps() {
        if map.kind == MapKind::Village {
            assert!(monsters(map.id).is_none());
            continue;
        }
        let group = monsters(map.id).unwrap();
        for monster in group.normal.iter().chain([&group.elite, &group.boss]) {
            assert!(monster.id > 0 && ids.insert(monster.id));
            assert!(!monster.name.trim().is_empty() && names.insert(monster.name.trim()));
        }
    }
    assert_eq!(ids.len(), 128);
    assert_eq!(monsters(33).unwrap().boss.name, "Bạch Hổ Một Mắt");
    assert_eq!(monsters(137).unwrap().boss.name, "Bản Ngã Hồng Mông");
}

#[laravel::test]
async fn hunts_reject_villages_locked_maps_and_monsters_from_other_grounds(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mortal = player(1, &[]).unwrap();
    let tiger = monsters(33).unwrap().normal[1].id;
    let serpent = monsters(41).unwrap().normal[0].id;
    for id in [4, 999] {
        assert!(hunt_on_map(&mortal, id, tiger).is_none());
        assert!(challenge_boss(user.id, &mortal, id).await?.is_none());
    }
    assert!(hunt_on_map(&mortal, 41, serpent).is_none());
    assert!(challenge_boss(user.id, &mortal, 41).await?.is_none());
    assert!(hunt_on_map(&mortal, 33, 0).is_none());
    assert!(hunt_on_map(&player(127, &[]).unwrap(), 33, serpent).is_none());
    assert!(hunt_on_map(&mortal, 33, tiger).unwrap().battle.won);
    let loss = challenge_boss(user.id, &mortal, 33).await?.unwrap();
    assert!(!loss.hunt.battle.won);
    assert_eq!(loss.hunt.drops, Drops::default());
    assert!(Rewards::from(&loss.hunt).items.is_empty());
    assert!(!loss.first_win_today);
    assert!(loss.daily_reward.is_none());
    assert_eq!((loss.hunt.exp, loss.hunt.spirit_stones), (0, 0));
    assert!(
        challenge_boss(user.id, &player(127, &[]).unwrap(), 33)
            .await?
            .unwrap()
            .first_win_today
    );
    Ok(())
}

#[test]
fn map_drop_rates_use_basis_points_and_the_correct_enemy_multipliers() {
    assert!(table(4).is_none());
    assert!(table(999).is_none());
    let expected = [
        (1000, 1000, 1),
        (400, 600, 2),
        (200, 400, 3),
        (200, 400, 4),
        (180, 350, 5),
        (160, 300, 6),
        (140, 300, 7),
        (120, 280, 8),
        (120, 280, 8),
        (100, 250, 9),
        (100, 250, 9),
        (90, 240, 10),
        (90, 240, 10),
        (80, 220, 11),
        (80, 220, 12),
        (70, 200, 12),
        (70, 200, 12),
        (65, 200, 12),
        (65, 200, 12),
        (60, 200, 12),
        (60, 200, 12),
        (55, 180, 12),
        (55, 180, 12),
        (55, 180, 12),
        (50, 160, 12),
        (50, 160, 12),
        (50, 160, 12),
        (50, 160, 12),
        (50, 160, 12),
        (50, 160, 12),
        (50, 160, 12),
        (60, 200, 12),
    ];
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let drops = table(map.id).unwrap();
        let (equipment, crystal, max_grade) = expected[map.required_realm_id - 1];
        assert_eq!(drops.max_crystal_grade, max_grade);
        for (kind, e, c) in [(Enemy::Normal, 1, 1), (Enemy::Elite, 3, 2), (Enemy::Boss, 4, 3)] {
            assert_eq!(
                drops.rates(kind),
                DropRates {
                    equipment_bps: equipment * e,
                    crystal_bps: crystal * c,
                },
                "map {}",
                map.id
            );
        }
    }
}

#[laravel::test]
async fn settling_the_same_hunt_twice_only_credits_one_pair_of_drops(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let before = idle_inventory::snapshot(&user).await?;
    let mut win = hunt_on_map(&player(1, &[]).unwrap(), 33, monsters(33).unwrap().normal[0].id).unwrap();
    let code = app::idle_combat::items()
        .iter()
        .find(|item| item.slot == "weapon" && item.tier == 1 && item.quality == 3 && item.set.is_none())
        .unwrap()
        .codes[0]
        .clone();
    win.drops = Drops {
        equipment_code: Some(code.clone()),
        crystal_grade: Some(1),
    };
    let reward = Rewards::from(&win);
    for _ in 0..2 {
        idle_inventory::settle_farm(&user, "first-farm-encounter", &reward).await?;
    }
    let state = idle_inventory::snapshot(&user).await?;
    assert_eq!(state["exp"], 1);
    assert_eq!(state["stoneTenths"], 20);
    let items = state["items"].as_array().unwrap();
    assert_eq!(items.len(), before["items"].as_array().unwrap().len() + 2);
    for expected in [code.as_str(), "18,1,1,1"] {
        assert!(items.iter().any(|item| item["code"] == expected && item["count"] == 1));
    }
    Ok(())
}

#[test]
fn farming_draws_split_normals_evenly_and_never_include_bosses() {
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let group = monsters(map.id).unwrap();
        for (enabled, expected) in [(true, [95, 95, 10]), (false, [100, 100, 0])] {
            let mut counts = [0; 3];
            for roll in 1..=200 {
                let target = group.farming_target(enabled, roll).unwrap();
                let index = [group.normal[0].id, group.normal[1].id, group.elite.id]
                    .iter()
                    .position(|&id| id == target.id)
                    .expect("the target must be a normal or elite on this ground");
                counts[index] += 1;
            }
            assert_eq!(counts, expected, "map {} elites {enabled}", map.id);
            assert!(group.farming_target(enabled, 0).is_none());
            assert!(group.farming_target(enabled, 201).is_none());
        }
    }
}

#[test]
fn farming_finishes_the_last_round_before_searching_for_two_seconds() {
    let start = farm_on_map(&player(1, &[]).unwrap(), 33, false).unwrap();
    assert_eq!(start.hunt.battle.rounds, 7);
    assert_eq!(start.hunt.battle.duration_ms, 7_000);
    assert_eq!(start.phase_at(0), FarmPhase::Fighting { round: 1 });
    assert_eq!(start.phase_at(999), FarmPhase::Fighting { round: 1 });
    assert_eq!(start.phase_at(1_000), FarmPhase::Fighting { round: 2 });
    assert_eq!(start.phase_at(6_999), FarmPhase::Fighting { round: 7 });
    assert_eq!(start.phase_at(7_000), FarmPhase::Searching);
    assert_eq!(start.phase_at(8_999), FarmPhase::Searching);
    assert_eq!(start.phase_at(9_000), FarmPhase::Ready);
    assert_eq!(start.next_fight_ms, Some(9_000));

    let veteran = player(127, &[]).unwrap();
    let quick = farm_on_map(&veteran, 33, false).unwrap();
    assert_eq!(quick.hunt.battle.health_left, veteran.health);
    assert_eq!(quick.hunt.battle.duration_ms, 1_000);
    assert_eq!(quick.next_fight_ms, Some(3_000));

    let loss = farm_on_map(&veteran, 137, false).unwrap();
    assert!(!loss.hunt.battle.won);
    assert_eq!(loss.next_fight_ms, None);
    assert_eq!(loss.phase_at(loss.hunt.battle.duration_ms), FarmPhase::Defeated);
    assert_eq!(loss.phase_at(u64::MAX), FarmPhase::Defeated);
}

#[test]
fn automatic_farming_respects_access_level_and_the_selected_monster() {
    let mortal = player(1, &[]).unwrap();
    for map_id in [4, 41, 999] {
        assert!(farm_on_map(&mortal, map_id, true).is_none());
    }
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let realm = idle_realms::by_id(map.required_realm_id).unwrap();
        let group = monsters(map.id).unwrap();
        for level in [realm.level_from, 127] {
            let fighter = player(level, &[]).unwrap();
            for enabled in [true, false] {
                let encounter = farm_on_map(&fighter, map.id, enabled).unwrap();
                assert_eq!(encounter.level, level.min(realm.level_to));
                assert_eq!(encounter.is_elite, encounter.monster.id == group.elite.id);
                assert!(enabled || !encounter.is_elite);
                let expected = hunt_on_map(&fighter, map.id, encounter.monster.id).unwrap();
                assert_same_hunt(encounter.hunt, expected);
            }
        }
    }
}

#[test]
fn farming_scales_to_the_player_and_stops_at_the_ground_cap() {
    let veteran = player(127, &[]).unwrap();
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let realm = idle_realms::by_id(map.required_realm_id).unwrap();
        let group = monsters(map.id).unwrap();
        for level in realm.level_from..=realm.level_to {
            let fighter = player(level, &[]).unwrap();
            for normal in &group.normal {
                let result = hunt_on_map(&fighter, map.id, normal.id).unwrap();
                assert_same_hunt(result, hunt(&fighter, level, Enemy::Normal).unwrap());
            }
            let result = hunt_on_map(&fighter, map.id, group.elite.id).unwrap();
            assert_same_hunt(result, hunt(&fighter, level, Enemy::Elite).unwrap());
        }
        for (id, kind) in [(group.normal[0].id, Enemy::Normal), (group.elite.id, Enemy::Elite)] {
            let result = hunt_on_map(&veteran, map.id, id).unwrap();
            assert_same_hunt(result, hunt(&veteran, realm.level_to, kind).unwrap());
        }
    }
}

#[laravel::test]
async fn bosses_only_allow_manual_challenges_from_the_last_level_of_each_ground(
    _app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let veteran = player(127, &[]).unwrap();
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let boss_level = idle_realms::by_id(map.required_realm_id).unwrap().level_to;
        let boss = &monsters(map.id).unwrap().boss;
        if boss_level > 1 {
            let before = player(boss_level - 1, &[]).unwrap();
            assert!(challenge_boss(user.id, &before, map.id).await?.is_none());
        }
        let ready = player(boss_level, &[]).unwrap();
        for fighter in [&ready, &veteran] {
            assert!(hunt_on_map(fighter, map.id, boss.id).is_none());
            let result = challenge_boss(user.id, fighter, map.id).await?.unwrap();
            assert_eq!(result.boss_id, boss.id);
            assert_same_hunt(result.hunt, hunt(fighter, boss_level, Enemy::Boss).unwrap());
        }
    }
    Ok(())
}

#[laravel::test]
async fn unlimited_boss_wins_only_earn_one_daily_bonus_per_user_and_boss(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let veteran = player(127, &[]).unwrap();
    app.travel_to("2026-12-13T16:59:00Z".parse::<Timestamp>().unwrap());
    app.freeze_time();
    let mut first_reward = None;
    for attempt in 0..10 {
        let result = challenge_boss(user.id, &veteran, 33).await?.unwrap();
        assert!(result.hunt.battle.won);
        assert_eq!(result.first_win_today, attempt == 0);
        assert_eq!(result.daily_reward.is_some(), attempt == 0);
        if let Some(reward) = result.daily_reward {
            assert_eq!(reward.boss_level, 1);
            assert_eq!(reward.equipment_codes.len(), 1);
            assert_eq!(reward.crystal_grades, [1]);
            first_reward = Some(serde_json::json!(reward));
        }
        assert_eq!((result.hunt.exp, result.hunt.spirit_stones), (4, 8));
    }
    let saved = laravel::db::table("idle_boss_first_wins")
        .value::<serde_json::Value>("reward")
        .await?;
    assert_eq!(saved, first_reward);
    assert!(challenge_boss(user.id, &veteran, 41).await?.unwrap().first_win_today);
    assert!(challenge_boss(other.id, &veteran, 33).await?.unwrap().first_win_today);
    app.assert_database_count("idle_boss_first_wins", 3).await;

    app.travel_to("2026-12-13T17:00:00Z".parse::<Timestamp>().unwrap());
    let (left, right) = tokio::try_join!(
        challenge_boss(user.id, &veteran, 33),
        challenge_boss(user.id, &veteran, 33)
    )?;
    let (left, right) = (left.unwrap(), right.unwrap());
    assert_ne!(left.first_win_today, right.first_win_today);
    assert_ne!(left.daily_reward.is_some(), right.daily_reward.is_some());
    app.assert_database_count("idle_boss_first_wins", 4).await;
    Ok(())
}

fn assert_same_hunt(actual: Hunt, expected: Hunt) {
    assert_eq!(actual.battle.duration_ms, u64::from(expected.battle.rounds) * 1_000);
    assert_eq!(actual.battle.damage_taken_per_hit, expected.battle.damage_taken_per_hit);
    assert_eq!(actual.battle.rounds, expected.battle.rounds);
    assert_eq!(actual.battle.won, expected.battle.won);
    assert_eq!(
        (actual.exp, actual.spirit_stones),
        (expected.exp, expected.spirit_stones)
    );
}
