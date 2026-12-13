//! Print a reproducible tuning sheet with cargo test --test idle_balance -- --nocapture.
use app::{
    idle_combat::{self, Enemy, Fighter},
    idle_crafting::{self, Workshop},
    idle_inventory::{CAPACITY, farming::WINS_PER_MATERIAL},
    idle_maps::{self, MapKind, drops},
    idle_realms,
};
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};

fn hero(level: usize, quality: u8, plus: u8) -> Fighter {
    let tier = level.div_ceil(10).min(10) as u8;
    let mut slots = BTreeSet::new();
    let gear: Vec<_> = idle_combat::items()
        .iter()
        .filter(|i| {
            i.is_main_slot() && i.tier == tier && i.set.is_none() && i.quality == quality && slots.insert(&i.slot)
        })
        .map(|i| (i.codes[0].as_str(), plus.min(i.max_enhancement())))
        .collect();
    assert_eq!(gear.len(), 10);
    idle_combat::player(level, &gear).unwrap()
}

fn ground(realm: usize) -> u32 {
    idle_maps::maps()
        .iter()
        .find(|m| m.kind == MapKind::Fight && m.required_realm_id == realm)
        .unwrap()
        .id
}

#[derive(Default)]
struct Rate {
    wins: f64,
    stones: f64,
    gear: f64,
    crystals: f64,
}

fn hourly(player: &Fighter, level: usize, realm: usize, elite: f64) -> Rate {
    let mut seconds = 0.;
    let mut result = Rate::default();
    let table = drops::table(ground(realm)).unwrap();
    for (kind, prob) in [(Enemy::Normal, 1. - elite), (Enemy::Elite, elite)] {
        let hunt = idle_combat::hunt(player, level, kind).unwrap();
        let wait = if hunt.battle.won { idle_maps::SEARCH_MS } else { 10_000 };
        seconds += prob * (hunt.battle.duration_ms + wait) as f64 / 1000.;
        if hunt.battle.won {
            let chance = table.rates(kind);
            result.wins += prob;
            result.stones += prob * f64::from(hunt.spirit_stones);
            result.gear += prob * f64::from(chance.equipment_bps) / 10000.;
            result.crystals += prob * f64::from(chance.crystal_bps) / 10000.;
        }
    }
    let factor = 3600. / seconds;
    Rate {
        wins: result.wins * factor,
        stones: result.stones * factor,
        gear: result.gear * factor,
        crystals: result.crystals * factor,
    }
}

fn average_sale(tier: u8, prices: &Value) -> f64 {
    // The drop algorithm draws a slot, then a quality, then a model uniformly.
    let mut pools = BTreeMap::new();
    for i in idle_combat::items()
        .iter()
        .filter(|i| i.tier == tier && i.set.is_none() && i.is_main_slot() && (3..=5).contains(&i.quality))
    {
        let p = pools.entry((&i.slot, i.quality)).or_insert((0., 0.));
        p.0 += prices[&i.codes[0]]["price"].as_f64().unwrap_or_default() * 0.7;
        p.1 += 1.;
    }
    assert_eq!(pools.len(), 30);
    pools.values().map(|(sum, count)| sum / count).sum::<f64>() / 30.
}

#[test]
fn cultivation_from_one_to_maximum_and_economy_at_each_ground() {
    let prices: Value =
        serde_json::from_str(include_str!("../database/content/progression/idle-inventory.v1.json")).unwrap();
    let shop: Vec<Value> =
        serde_json::from_str(include_str!("../database/content/progression/idle-shop.v1.json")).unwrap();
    let mut total = 0.;
    let mut regular = 0.;
    let mut energy = 0;
    let mut bare_losses = None;
    let mut carried = 0;
    let mut normal_seconds = 0;
    let mut set_sources = BTreeSet::new();
    for realm in idle_realms::realms() {
        let from = realm.level_from;
        let end = realm.level_to;
        let table = drops::table(ground(realm.id)).unwrap();
        let mut expected_wins = 0.;
        let start = total;
        for l in from..=end {
            let bare = idle_combat::player(l, &[]).unwrap();
            if !idle_combat::hunt(&bare, l, Enemy::Normal).unwrap().battle.won {
                bare_losses.get_or_insert(l);
            }
            let hero = if l == 1 { bare } else { hero(l, 3, 0) };
            let plain = idle_combat::hunt(&hero, l, Enemy::Normal).unwrap();
            assert!(plain.battle.won, "normal blocked at {l}");
            let Some(next) = idle_realms::by_level(l + 1) else {
                break;
            };
            let beats = (next.exp - carried + l as i64 - 1) / l as i64;
            carried += beats * l as i64;
            normal_seconds += beats * (plain.battle.duration_ms + idle_maps::SEARCH_MS) as i64 / 1000;
            let dx = (next.exp - idle_realms::by_level(l).unwrap().exp) as f64;
            let rate = hourly(&hero, l, realm.id, 0.05);
            let hours = dx * 2. / rate.stones;
            expected_wins += hours * rate.wins;
            total += hours;
            regular += 2. * dx / hourly(&hero, l, realm.id, 0.).stones;
        }
        let mut inputs = 0;
        let mut need = 0;
        if let Some(recipe) = idle_crafting::pill_for(realm.id + 1) {
            let quote = Workshop::default().quote(from, recipe.id, 1).unwrap();
            energy += quote.cost;
            inputs = quote.required.len();
            need = quote.required.values().sum::<u64>() * WINS_PER_MATERIAL;
            assert!(expected_wins >= need as f64, "{} gated by materials", realm.name);
        }
        let p = if end == 1 {
            idle_combat::player(1, &[]).unwrap()
        } else {
            hero(end, 3, 0)
        };
        let rate = hourly(&p, end, realm.id, 0.05);
        let prev = idle_realms::by_id(realm.id - 1).map_or(0., |r| hourly(&p, r.level_to, r.id, 0.05).stones);
        let tier = end.div_ceil(10).min(10) as u8;
        let cost: u64 = shop
            .iter()
            .filter(|i| i["tier"] == tier && i["setName"].is_null() && i["quality"] == 3)
            .map(|i| i["price"].as_u64().unwrap())
            .sum();
        let sale = rate.gear * average_sale(tier, &prices);
        let slots = CAPACITY - inputs - usize::from(table.max_crystal_grade) - 1;
        let max = hero(end, 5, 16);
        let boss = idle_combat::hunt(&max, end, Enemy::Boss).unwrap();
        let per_hour = if boss.battle.won {
            3_600_000. / boss.battle.duration_ms as f64
        } else {
            0.
        };
        let boss_money = per_hour * f64::from(boss.spirit_stones);
        let boss_rate = table.rates(Enemy::Boss);
        let boss_gear = per_hour * f64::from(boss_rate.equipment_bps) / 10000.;
        let boss_crystals = per_hour * f64::from(boss_rate.crystal_bps) / 10000.;
        let same = hourly(&max, end, realm.id, 0.05);
        println!(
            "PACE|{}|{}|{:.3}|{:.3}|{}|{}|{:.0}|{:.0}|{:.0}|{:.1}|{:.1}|{:.1}|{:.2}|{}|",
            realm.name,
            end,
            start,
            total,
            need,
            expected_wins.round(),
            rate.stones,
            prev,
            sale,
            rate.gear,
            rate.crystals,
            60. / rate.gear,
            slots as f64 / rate.gear,
            cost
        );
        println!(
            "BOSS|{end}|{:.0}|{boss_money:.0}|{:.1}|{boss_gear:.1}|{:.1}|{boss_crystals:.1}|",
            same.stones, same.gear, same.crystals
        );
        if let Some(id) = drops::boss_set(end) {
            let mut counts = BTreeMap::new();
            for piece in idle_combat::items()
                .iter()
                .filter(|i| i.is_main_slot() && i.set == Some(id))
            {
                *counts.entry(&piece.slot).or_insert(0u32) += 1;
            }
            assert!(!counts.is_empty());
            if boss_gear > 0. && set_sources.insert(id) {
                let n = counts.len();
                // Expected number of draws to see every slot, allowing unequal model counts.
                let count = counts.values().sum::<u32>();
                let mut draws = 0.;
                for mask in 1u32..(1 << n) {
                    let subset = counts
                        .values()
                        .enumerate()
                        .filter(|(i, _)| mask & (1 << i) != 0)
                        .map(|(_, v)| v)
                        .sum::<u32>();
                    draws += if mask.count_ones() % 2 == 1 { 1. } else { -1. } * f64::from(count) / f64::from(subset);
                }
                println!(
                    "SET|{}|{end}|{n}|{:.1}|{:.2}|",
                    idle_combat::sets()[&id].name,
                    120. / boss_gear,
                    2. * draws / boss_gear
                );
            }
        }
        if end == 127 {
            let top = rate.crystals * 0.15;
            println!("GEM rate={top:.2} per item={:.2} all ten={:.2}", 15. / top, 150. / top);
        }
    }
    assert_eq!(set_sources.len(), 8);
    assert!(carried >= idle_realms::by_level(127).unwrap().exp);
    println!(
        "TOTAL mixed={total:.3} normal={regular:.3} exact={} energy={energy} bare_loss={bare_losses:?}",
        normal_seconds - 2
    );
}
