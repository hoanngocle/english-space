use std::collections::HashSet;

use app::idle_combat::{Enemy, LoadoutError, by_code, enemy, fight, hunt, items, player, sets};
use app::idle_maps::{MapKind, SEARCH_MS, challenge_boss, drops, farm_on_map, maps};
use app::{idle_realms, models::User};
use laravel::testing::prelude::*;

const SLOTS: [&str; 10] = [
    "weapon", "helm", "armor", "belt", "boots", "cuff", "amulet", "ring", "necklace", "pendant",
];

fn outfit(tier: u8, set: Option<u16>, upgrade: u8) -> Vec<(&'static str, u8)> {
    SLOTS
        .iter()
        .map(|&slot| {
            let target = if slot == "weapon" { None } else { set };
            let item = items()
                .iter()
                .filter(|i| i.tier == tier && i.slot == slot && i.set == target)
                .max_by_key(|i| i.quality)
                .unwrap();
            (item.codes[0].as_str(), upgrade)
        })
        .collect()
}

#[test]
fn equal_round_counts_favor_the_player_and_skip_the_last_counterattack() {
    let mut fighter = player(1, &[]).unwrap();
    fighter.health = 100;
    let outcome = fight(&fighter, &fighter);
    assert!(outcome.won);
    assert_eq!(outcome.rounds, 4);
    assert_eq!(outcome.duration_ms, 4_000);
    assert_eq!(outcome.health_left, 1);
}

#[test]
fn hourly_farming_estimates_use_combat_time_and_the_search_between_fights() {
    const HOUR_MS: u64 = 3_600_000;
    for (level, map_id) in [(1usize, 33), (10, 41), (30, 58), (60, 98), (90, 116), (127, 137)] {
        let gear = if level == 1 {
            Vec::new()
        } else {
            outfit(level.div_ceil(10).min(10) as u8, None, 0)
        };
        let hero = player(level, &gear).unwrap();
        let normal = farm_on_map(&hero, map_id, false).unwrap();
        assert_eq!(normal.level, level);
        let cycle = normal.next_fight_ms.unwrap();
        let wins = (HOUR_MS + SEARCH_MS) / cycle;
        assert!(wins * cycle - SEARCH_MS <= HOUR_MS);
        assert!((wins + 1) * cycle - SEARCH_MS > HOUR_MS);
        if level == 1 {
            assert_eq!(wins, 400);
        }
        let rates = drops::table(map_id).unwrap().rates(Enemy::Normal);
        let expected = |bps: u16| wins as f64 * f64::from(bps) / 10_000.;
        println!(
            "level {level}: {} rounds, {wins} wins, {} EXP, {} stones, {:.2} items, {:.2} crystals",
            normal.hunt.battle.rounds,
            wins * u64::from(normal.hunt.exp),
            wins * u64::from(normal.hunt.spirit_stones),
            expected(rates.equipment_bps),
            expected(rates.crystal_bps)
        );
    }
}

#[test]
fn every_daily_reward_slot_has_equipment_in_all_rollable_tiers_and_qualities() {
    let available: HashSet<_> = items()
        .iter()
        .filter(|item| item.set.is_none() && !item.codes.is_empty())
        .map(|item| (item.slot.as_str(), item.tier, item.quality))
        .collect();
    for tier in 1..=10 {
        for slot in SLOTS {
            for quality in 3..=5 {
                assert!(available.contains(&(slot, tier, quality)), "{slot} {tier} {quality}");
            }
        }
    }
}

#[laravel::test]
async fn daily_rewards_follow_each_boss_level_even_when_revisiting_at_level_127(
    _app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let hero = player(127, &outfit(10, Some(6), 16)).unwrap();
    let mut total = 0;
    for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
        let realm = idle_realms::by_id(map.required_realm_id).unwrap();
        let result = challenge_boss(user.id, &hero, map.id).await?.unwrap();
        let reward = result.daily_reward.unwrap();
        assert_eq!(reward.boss_level, realm.level_to);
        let count = match realm.level_to {
            1..=30 => 1,
            31..=60 => 2,
            61..=90 => 3,
            91..=120 => 4,
            _ => 5,
        };
        assert_eq!(reward.equipment_codes.len(), count);
        assert_eq!(reward.crystal_grades.len(), count);
        for code in reward.equipment_codes {
            let item = by_code(&code).unwrap();
            assert_eq!(item.tier as usize, realm.level_to.div_ceil(10).min(10));
            assert!(SLOTS.contains(&item.slot.as_str()));
            assert!(item.set.is_none() && (3..=5).contains(&item.quality));
        }
        let max_grade = [1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11]
            .get(realm.id - 1)
            .copied()
            .unwrap_or(12);
        assert!(
            reward
                .crystal_grades
                .iter()
                .all(|grade| (1..=max_grade).contains(grade))
        );
        total += count;
    }
    assert_eq!(total, 88);
    Ok(())
}

#[test]
fn equipment_codes_are_unique_and_all_sets_are_completable() {
    let mut codes = HashSet::new();
    for item in items() {
        assert!((1..=12).contains(&item.tier));
        assert!((1..=8).contains(&item.quality));
        for code in &item.codes {
            assert!(codes.insert(code));
            assert!(std::ptr::eq(item, by_code(code).unwrap()));
        }
        let result = player(127, &[(&item.codes[0], item.max_enhancement())]);
        if item.slot.starts_with("partner") {
            assert_eq!(result, Err(LoadoutError::InvalidSlot));
        } else {
            assert!(result.is_ok(), "{}", item.name);
        }
    }
    assert_eq!(sets().len(), 15);
    for (&id, set) in sets() {
        let slots: HashSet<_> = items().iter().filter(|i| i.set == Some(id)).map(|i| &i.slot).collect();
        assert_eq!(slots.len(), usize::from(set.bonuses.last().unwrap().pieces));
        assert!(!slots.iter().any(|s| s.as_str() == "weapon"));
    }
}

#[test]
fn upgrades_and_slots_are_checked_before_combat() {
    assert_eq!(player(1, &[("missing", 0)]), Err(LoadoutError::UnknownItem));
    assert_eq!(player(1, &[("2,1,1,1", 0); 2]), Err(LoadoutError::DuplicateSlot));
    assert_eq!(player(1, &[("2,1,1,1", 5)]), Err(LoadoutError::InvalidEnhancement));
    assert_eq!(player(10, &[("4,10,1,10", 0)]), Err(LoadoutError::LevelTooLow));
    for (tier, cap) in [(1, 4), (3, 4), (4, 8), (6, 8), (7, 12), (9, 12), (10, 16)] {
        let item = by_code(outfit(tier, None, 0)[0].0).unwrap();
        assert_eq!(item.max_enhancement(), cap);
        assert!(item.next_upgrade(cap).is_none());
        let cost = item.next_upgrade(cap - 1).unwrap();
        assert_eq!(cost.spirit_stones, 20 * u32::from(cap).pow(2));
        assert_eq!(cost.crystal_grade, cap.min(12));
    }
}

#[test]
fn tieu_dao_adds_defense_then_attack_and_never_counts_a_slot_twice() {
    let gear = [("4,10,1,10", 0), ("4,7,2,10", 0), ("4,11,1,10", 0)];
    let two = player(11, &gear[..2]).unwrap();
    let three = player(11, &gear).unwrap();
    // The pendant has no defense. Both builds retain the two-piece defense bonus.
    assert_eq!(two.defense, 57);
    assert_eq!(three.defense, two.defense);
    assert_eq!(two.attack, 104);
    assert_eq!(three.attack, 111);
    assert!(three.power() > two.power());
    assert_eq!(
        player(11, &[gear[0], ("4,10,2,10", 0)]),
        Err(LoadoutError::DuplicateSlot)
    );
}

#[test]
fn only_victories_grant_exp_and_spirit_stones() {
    let starter = player(1, &[]).unwrap();
    let win = hunt(&starter, 1, Enemy::Normal).unwrap();
    assert!(win.battle.won);
    assert_eq!((win.exp, win.spirit_stones), (1, 2));
    let loss = hunt(&starter, 1, Enemy::Boss).unwrap();
    assert!(!loss.battle.won);
    assert_eq!((loss.exp, loss.spirit_stones), (0, 0));
    assert!(hunt(&starter, 128, Enemy::Normal).is_none());
}

#[test]
fn all_levels_have_a_farmable_enemy_and_a_beatable_boss() {
    for level in 1usize..=127 {
        let tier = level.div_ceil(10).min(10) as u8;
        let base = player(level, &outfit(tier, None, 0)).unwrap();
        let normal = enemy(level, Enemy::Normal).unwrap();
        let elite = enemy(level, Enemy::Elite).unwrap();
        let boss = enemy(level, Enemy::Boss).unwrap();
        let max = by_code(outfit(tier, None, 0)[0].0).unwrap().max_enhancement();
        let geared = player(level, &outfit(tier, (tier == 10).then_some(6), max)).unwrap();
        let farm = fight(&base, &normal);
        let challenge = fight(&geared, &boss);
        assert!(farm.won && (3..=16).contains(&farm.rounds), "farm {level} {farm:?}");
        assert!(challenge.won, "boss {level} {challenge:?}");
        assert!(fight(&geared, &elite).rounds <= challenge.rounds);
        if [1, 10, 30, 60, 90, 91, 127].contains(&level) {
            println!(
                "Level {level}: normal {} rounds, boss +0 {:?}, +{max} {challenge:?}",
                farm.rounds,
                fight(&base, &boss)
            );
        }
    }
}

#[test]
fn every_nine_piece_set_can_clear_the_final_boss_at_plus_eight() {
    let boss = enemy(127, Enemy::Boss).unwrap();
    for (&id, set) in sets() {
        if set.bonuses.len() != 4 {
            continue;
        }
        let mut gear = outfit(10, Some(id), 8);
        let hero = player(127, &gear).unwrap();
        gear.reverse();
        assert_eq!(hero, player(127, &gear).unwrap());
        let outcome = fight(&hero, &boss);
        assert!(outcome.won, "{}", set.name);
        assert!(!fight(&player(127, &outfit(10, Some(id), 0)).unwrap(), &boss).won);
    }
}

#[test]
fn boss_requires_both_damage_and_survivability() {
    let boss = enemy(127, Enemy::Boss).unwrap();
    let gear = outfit(10, Some(6), 16);
    let full = player(127, &gear).unwrap();
    let victory = fight(&full, &boss);
    assert!(victory.won);
    let weapon_only = player(127, &gear[..1]).unwrap();
    assert!(!fight(&weapon_only, &boss).won);
    assert!(fight(&weapon_only, &boss).damage_taken_per_hit > victory.damage_taken_per_hit);
    let defensive = player(127, &gear[1..]).unwrap();
    assert!(fight(&defensive, &boss).damage_dealt_per_hit < victory.damage_dealt_per_hit);
    for rank in [0, 4, 8, 12, 16] {
        let hero = player(127, &outfit(10, Some(6), rank)).unwrap();
        let result = fight(&hero, &boss);
        println!("Kim Long +{rank} {hero:?} {result:?}");
        assert_eq!(result.won, rank >= 8);
    }
}
