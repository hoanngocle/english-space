use std::collections::HashMap;
use std::sync::LazyLock;

use rand::seq::IndexedRandom;
use serde::{Deserialize, Serialize};

use crate::idle_combat::{self, Drops, Enemy, Hunt};
use crate::idle_inventory::Rewards;

impl From<&Hunt> for Rewards {
    fn from(hunt: &Hunt) -> Self {
        if !hunt.battle.won {
            return Self::default();
        }
        let mut rewards = Self {
            exp: u64::from(hunt.exp),
            stones: u64::from(hunt.spirit_stones),
            ..Self::default()
        };
        if let Some(code) = &hunt.drops.equipment_code {
            rewards.items.insert(code.clone(), 1);
        }
        if let Some(grade) = hunt.drops.crystal_grade {
            rewards.items.insert(format!("18,1,1,{grade}"), 1);
        }
        rewards
    }
}

#[derive(Deserialize)]
pub struct DropTable {
    equipment_bps: u16,
    crystal_bps: u16,
    pub max_crystal_grade: u8,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DropRates {
    pub equipment_bps: u16,
    pub crystal_bps: u16,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BossReward {
    pub boss_level: usize,
    pub equipment_codes: Vec<String>,
    pub crystal_grades: Vec<u8>,
}

pub fn table(map_id: u32) -> Option<&'static DropTable> {
    static TABLES: LazyLock<HashMap<u32, DropTable>> = LazyLock::new(|| {
        serde_json::from_str(include_str!("../../database/content/progression/idle-drops.v1.json"))
            .expect("valid idle drop catalog")
    });
    TABLES.get(&map_id)
}

impl DropTable {
    pub fn rates(&self, kind: Enemy) -> DropRates {
        let (equipment, crystal) = match kind {
            Enemy::Normal => (1, 1),
            Enemy::Elite => (3, 2),
            Enemy::Boss => (4, 3),
        };
        DropRates {
            equipment_bps: self.equipment_bps * equipment,
            crystal_bps: self.crystal_bps * crystal,
        }
    }

    pub(super) fn roll_drops(&self, level: usize, kind: Enemy) -> Drops {
        self.draw(
            level,
            kind,
            rand::random_range(1..=10_000),
            rand::random_range(1..=10_000),
        )
    }

    fn draw(&self, level: usize, kind: Enemy, equipment_roll: u16, crystal_roll: u16) -> Drops {
        let rates = self.rates(kind);
        Drops {
            equipment_code: (equipment_roll <= rates.equipment_bps).then(|| {
                // Split successful boss equipment rolls evenly, keeping the total rate unchanged.
                if matches!(kind, Enemy::Boss)
                    && equipment_roll.is_multiple_of(2)
                    && let Some(set) = boss_set(level)
                {
                    return set_equipment(set);
                }
                roll_equipment(level)
            }),
            crystal_grade: (crystal_roll <= rates.crystal_bps).then(|| roll_crystal(self.max_crystal_grade)),
        }
    }

    pub(crate) fn daily_reward(&self, boss_level: usize) -> BossReward {
        let count = boss_level.div_ceil(30);
        BossReward {
            boss_level,
            equipment_codes: (0..count).map(|_| roll_equipment(boss_level)).collect(),
            crystal_grades: (0..count).map(|_| roll_crystal(self.max_crystal_grade)).collect(),
        }
    }
}

pub fn boss_set(level: usize) -> Option<u16> {
    match level {
        11..=30 => Some(1),
        31..=50 => Some(3),
        51..=70 => Some(4),
        71..=90 => Some(5),
        91..=98 => Some(106),
        99..=106 => Some(110),
        107..=118 => Some(111),
        119..=127 => Some(112),
        _ => None,
    }
}

fn set_equipment(set: u16) -> String {
    static SETS: LazyLock<HashMap<u16, Vec<&'static str>>> = LazyLock::new(|| {
        let mut sets = HashMap::<u16, Vec<&str>>::new();
        for item in idle_combat::items().iter().filter(|i| i.is_main_slot()) {
            if let Some(id) = item.set {
                sets.entry(id).or_default().push(&item.codes[0]);
            }
        }
        sets
    });
    SETS[&set].choose(&mut rand::rng()).unwrap().to_string()
}

fn roll_equipment(level: usize) -> String {
    const SLOTS: [&str; 10] = [
        "weapon", "helm", "armor", "belt", "boots", "cuff", "amulet", "ring", "necklace", "pendant",
    ];
    type EquipmentPools = HashMap<(u8, &'static str, u8), Vec<&'static str>>;
    static POOLS: LazyLock<EquipmentPools> = LazyLock::new(|| {
        let mut pools = EquipmentPools::new();
        for item in idle_combat::items().iter().filter(|item| item.set.is_none()) {
            let key = (item.tier, item.slot.as_str(), item.quality);
            if let Some(code) = item.codes.first() {
                pools.entry(key).or_default().push(code);
            }
        }
        pools
    });
    let tier = level.div_ceil(10).min(10) as u8;
    let slot = SLOTS[rand::random_range(0..SLOTS.len())];
    let quality = rand::random_range(3..=5);
    POOLS[&(tier, slot, quality)]
        .choose(&mut rand::rng())
        .expect("nonempty equipment pool")
        .to_string()
}

fn roll_crystal(max_grade: u8) -> u8 {
    crystal_grade(max_grade, rand::random_range(1..=100))
}

fn crystal_grade(max_grade: u8, grade_roll: u8) -> u8 {
    let top_chance = if max_grade == 12 { 15 } else { 25 };
    if max_grade == 1 || grade_roll <= top_chance {
        max_grade
    } else {
        rand::random_range(1..max_grade)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::idle_maps::{MapKind, maps};
    use crate::idle_realms;

    #[test]
    fn independent_rolls_include_the_threshold_for_every_map_and_enemy_kind() {
        for map in maps().iter().filter(|map| map.kind == MapKind::Fight) {
            let drops = table(map.id).unwrap();
            let realm = idle_realms::by_id(map.required_realm_id).unwrap();
            for kind in [Enemy::Normal, Enemy::Elite, Enemy::Boss] {
                let rates = drops.rates(kind);
                let (e, c) = (rates.equipment_bps, rates.crystal_bps);
                assert!((1..10_000).contains(&e) && (1..10_000).contains(&c));
                for level in realm.level_from..=realm.level_to {
                    let both = drops.draw(level, kind, e, c);
                    let gear = idle_combat::by_code(both.equipment_code.as_deref().unwrap()).unwrap();
                    if let (Enemy::Boss, Some(id)) = (kind, boss_set(level)) {
                        assert!(e.is_multiple_of(2));
                        assert_eq!(gear.set, Some(id));
                        assert!(gear.is_main_slot() && gear.required_level() <= level);
                    } else {
                        assert_eq!(gear.tier as usize, level.div_ceil(10).min(10));
                        assert!(gear.set.is_none() && (3..=5).contains(&gear.quality));
                    }
                    assert!((1..=drops.max_crystal_grade).contains(&both.crystal_grade.unwrap()));
                    let equipment = drops.draw(level, kind, 1, c + 1);
                    assert!(equipment.equipment_code.is_some() && equipment.crystal_grade.is_none());
                    let ordinary = idle_combat::by_code(equipment.equipment_code.as_deref().unwrap()).unwrap();
                    assert_eq!(ordinary.tier as usize, level.div_ceil(10).min(10));
                    assert!(ordinary.set.is_none() && (3..=5).contains(&ordinary.quality));
                    let crystal = drops.draw(level, kind, e + 1, 1);
                    assert!(crystal.equipment_code.is_none() && crystal.crystal_grade.is_some());
                    assert_eq!(drops.draw(level, kind, e + 1, c + 1), Drops::default());
                }
            }
        }
    }

    #[test]
    fn highest_crystal_grade_has_the_agreed_share_of_successful_rolls() {
        for max in 1..=12 {
            let grades: Vec<_> = (1..=100).map(|roll| crystal_grade(max, roll)).collect();
            assert!(grades.iter().all(|grade| (1..=max).contains(grade)));
            let expected = match max {
                1 => 100,
                12 => 15,
                _ => 25,
            };
            assert_eq!(grades.iter().filter(|&&grade| grade == max).count(), expected);
        }
    }
}
