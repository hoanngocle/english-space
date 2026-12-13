use std::collections::{BTreeMap, HashMap};
use std::sync::LazyLock;

use serde::{Deserialize, Serialize};

use crate::idle_realms;

#[derive(Deserialize)]
struct Catalog {
    items: Vec<Item>,
    sets: HashMap<u16, Set>,
}

#[derive(Deserialize, Serialize)]
pub struct Set {
    pub name: String,
    pub bonuses: Vec<SetBonus>,
}

#[derive(Deserialize, Serialize)]
pub struct SetBonus {
    pub pieces: u8,
    pub stats: [u8; 3],
}

#[derive(Deserialize)]
pub struct Item {
    pub name: String,
    pub slot: String,
    pub tier: u8,
    pub quality: u8,
    pub set: Option<u16>,
    pub codes: Vec<String>,
}

static CATALOG: LazyLock<Catalog> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/idle-equipment.v1.json"))
        .expect("valid idle equipment catalog")
});

static ITEMS: LazyLock<HashMap<&'static str, &'static Item>> = LazyLock::new(|| {
    CATALOG
        .items
        .iter()
        .flat_map(|item| item.codes.iter().map(move |code| (code.as_str(), item)))
        .collect()
});

pub fn items() -> &'static [Item] {
    &CATALOG.items
}

pub fn sets() -> &'static HashMap<u16, Set> {
    &CATALOG.sets
}

pub fn by_code(code: &str) -> Option<&'static Item> {
    ITEMS.get(code).copied()
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpgradeCost {
    pub spirit_stones: u32,
    pub crystal_grade: u8,
    pub crystals: u8,
}

impl Item {
    pub fn required_level(&self) -> usize {
        1 + 10 * (usize::from(self.tier) - 1)
    }

    pub fn is_main_slot(&self) -> bool {
        main_weights(&self.slot).is_some()
    }

    pub fn max_enhancement(&self) -> u8 {
        if !self.is_main_slot() || self.quality == 1 {
            return 0;
        }
        match self.tier {
            1..=3 => 4,
            4..=6 => 8,
            7..=9 => 12,
            _ => 16,
        }
    }

    pub fn next_upgrade(&self, current: u8) -> Option<UpgradeCost> {
        if current >= self.max_enhancement() {
            return None;
        }
        let step = current + 1;
        Some(UpgradeCost {
            spirit_stones: 20 * u32::from(step).pow(2),
            crystal_grade: step.min(12),
            crystals: if step > 12 { step - 11 } else { 1 },
        })
    }
}

// Each column totals 100 across the ten main slots: health, attack, defense.
fn main_weights(slot: &str) -> Option<[f64; 3]> {
    Some(match slot {
        "helm" => [12., 0., 16.],
        "armor" => [25., 0., 26.],
        "belt" => [18., 0., 12.],
        "weapon" => [0., 40., 0.],
        "boots" => [10., 0., 16.],
        "cuff" => [0., 12., 14.],
        "amulet" => [15., 0., 16.],
        "ring" => [0., 22., 0.],
        "necklace" => [8., 18., 0.],
        "pendant" => [12., 8., 0.],
        _ => return None,
    })
}

#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Fighter {
    pub level: usize,
    pub health: u32,
    pub attack: u32,
    pub defense: u32,
}

impl Fighter {
    pub fn power(&self) -> u32 {
        let effective_health = f64::from(self.health) * (1. + f64::from(self.defense) / base_attack(self.level));
        (effective_health * f64::from(self.attack)).sqrt().round() as u32
    }
}

fn base_attack(level: usize) -> f64 {
    45. + 5. * level as f64
}

fn scaled(level: usize, [hp, atk, def]: [f64; 3]) -> Fighter {
    let base = base_attack(level);
    Fighter {
        level,
        health: (10. * base * hp).round() as u32,
        attack: (base * atk).round() as u32,
        defense: (0.5 * base * def).round() as u32,
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum LoadoutError {
    InvalidLevel,
    UnknownItem,
    InvalidSlot,
    DuplicateSlot,
    InvalidEnhancement,
    LevelTooLow,
}

pub fn player(level: usize, gear: &[(&str, u8)]) -> Result<Fighter, LoadoutError> {
    idle_realms::by_level(level).ok_or(LoadoutError::InvalidLevel)?;
    // A fixed slot order keeps rounding independent of the order items were equipped.
    let mut equipped = BTreeMap::new();
    for &(code, enhancement) in gear {
        let item = by_code(code).ok_or(LoadoutError::UnknownItem)?;
        if equipped.insert(item.slot.as_str(), (item, enhancement)).is_some() {
            return Err(LoadoutError::DuplicateSlot);
        }
        if enhancement > item.max_enhancement() {
            return Err(LoadoutError::InvalidEnhancement);
        }
    }
    let mut counts = BTreeMap::<u16, u8>::new();
    let mut bonus = [0.; 3];
    for (slot, (item, enhancement)) in equipped {
        if let Some(weights) = main_weights(slot) {
            if level < item.required_level() {
                return Err(LoadoutError::LevelTooLow);
            }
            let tier = 0.25 + 0.075 * f64::from(item.tier.min(10));
            let quality = 0.6 + 0.05 * f64::from(item.quality);
            let enhance = 1. + 0.04 * f64::from(enhancement + enhancement / 4);
            for (stat, weight) in bonus.iter_mut().zip(weights) {
                *stat += weight * tier * quality * enhance;
            }
            if let Some(id) = item.set {
                *counts.entry(id).or_default() += 1;
            }
        } else {
            match slot {
                "horse" | "mantle" | "zhenyuan" => bonus[0] += 2.,
                "book" | "signet" | "soulsignet" => bonus[1] += 2.,
                "zhen" | "chop" | "vnbadge" => bonus[2] += 2.,
                "mask" | "garment" | "outhat" | "wind" => (),
                _ => return Err(LoadoutError::InvalidSlot),
            }
        }
    }
    for (id, pieces) in counts {
        for effect in &sets()[&id].bonuses {
            if pieces >= effect.pieces {
                for (stat, extra) in bonus.iter_mut().zip(effect.stats) {
                    *stat += f64::from(extra);
                }
            }
        }
    }
    Ok(scaled(level, bonus.map(|value| 1. + value / 100.)))
}

#[derive(Clone, Copy)]
pub enum Enemy {
    Normal,
    Elite,
    Boss,
}

pub fn enemy(level: usize, kind: Enemy) -> Option<Fighter> {
    idle_realms::by_level(level)?;
    let ratios = match kind {
        Enemy::Normal => [0.45, 0.72, 0.70],
        Enemy::Elite => [0.78, 0.90, 0.90],
        Enemy::Boss => [1.10, 1.05, 1.00],
    };
    let growth = 1. + (level - 1) as f64 / 100.;
    Some(scaled(level, ratios.map(|value| value * growth)))
}

pub const ROUND_MS: u64 = 1_000;

#[derive(Debug, Serialize)]
pub struct Outcome {
    pub won: bool,
    pub rounds: u32,
    pub duration_ms: u64,
    pub health_left: u32,
    pub damage_dealt_per_hit: u32,
    pub damage_taken_per_hit: u32,
}

#[derive(Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Drops {
    pub equipment_code: Option<String>,
    pub crystal_grade: Option<u8>,
}

#[derive(Debug, Serialize)]
pub struct Hunt {
    pub battle: Outcome,
    pub exp: u32,
    pub spirit_stones: u32,
    pub drops: Drops,
}

pub fn hunt(player: &Fighter, enemy_level: usize, kind: Enemy) -> Option<Hunt> {
    let battle = fight(player, &enemy(enemy_level, kind)?);
    let multiplier = match kind {
        Enemy::Normal => 1,
        Enemy::Elite => 2,
        Enemy::Boss => 4,
    };
    let exp = if battle.won { enemy_level as u32 * multiplier } else { 0 };
    Some(Hunt {
        battle,
        exp,
        spirit_stones: 2 * exp,
        drops: Drops::default(),
    })
}

fn damage(attacker: &Fighter, defender: &Fighter) -> u32 {
    let base = base_attack(attacker.level);
    (f64::from(attacker.attack) * base / (base + f64::from(defender.defense)))
        .round()
        .max(1.) as u32
}

pub fn fight(player: &Fighter, enemy: &Fighter) -> Outcome {
    let dealt = damage(player, enemy);
    let taken = damage(enemy, player);
    let to_win = enemy.health.div_ceil(dealt);
    let to_lose = player.health.div_ceil(taken);
    // The player hits first, so a defeated enemy cannot retaliate.
    let won = to_win <= to_lose;
    let rounds = to_win.min(to_lose);
    Outcome {
        won,
        rounds,
        duration_ms: u64::from(rounds) * ROUND_MS,
        health_left: if won {
            player.health - to_win.saturating_sub(1) * taken
        } else {
            0
        },
        damage_dealt_per_hit: dealt,
        damage_taken_per_hit: taken,
    }
}
