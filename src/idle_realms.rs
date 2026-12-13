use std::sync::LazyLock;

use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
struct Master {
    layers: [String; 9],
    stages: [String; 4],
    cumulative_exp: Vec<i64>,
    realms: Vec<Realm>,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all(serialize = "camelCase"))]
pub struct Realm {
    pub id: usize,
    pub key: String,
    pub name: String,
    pub group: String,
    pub level_from: usize,
    pub level_to: usize,
    pub icons: Option<Icons>,
}

#[derive(Deserialize, Serialize)]
pub struct Icons {
    pub webp80: String,
    pub webp256: String,
    pub png: String,
}

#[derive(Serialize)]
pub struct Level {
    pub level: usize,
    pub exp: i64,
    pub realm: &'static Realm,
    pub state: Option<&'static str>,
}

static MASTER: LazyLock<Master> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/idle-realms.v1.json"))
        .expect("valid idle realm master")
});

static LEVELS: LazyLock<Vec<Level>> = LazyLock::new(|| {
    let mut levels = Vec::with_capacity(MASTER.cumulative_exp.len());
    for realm in realms() {
        assert_eq!(realm.level_from, levels.len() + 1, "non-contiguous realm {}", realm.key);
        let thresholds = &MASTER.cumulative_exp[realm.level_from - 1..realm.level_to];
        let states: &[String] = match thresholds.len() {
            1 => &[],
            9 => &MASTER.layers,
            4 => &MASTER.stages,
            _ => panic!("invalid level range for {}", realm.key),
        };
        for (index, &exp) in thresholds.iter().enumerate() {
            levels.push(Level {
                level: realm.level_from + index,
                exp,
                realm,
                state: states.get(index).map(String::as_str),
            });
        }
    }
    assert_eq!(levels.len(), MASTER.cumulative_exp.len());
    levels
});

pub fn realms() -> &'static [Realm] {
    &MASTER.realms
}

pub fn by_id(id: usize) -> Option<&'static Realm> {
    realms().get(id.checked_sub(1)?)
}

pub fn by_level(level: usize) -> Option<&'static Level> {
    LEVELS.get(level.checked_sub(1)?)
}

/// Highest level allowed by EXP, before applying any breakthrough cap.
pub fn by_exp(exp: i64) -> &'static Level {
    let end = LEVELS.partition_point(|level| level.exp <= exp);
    &LEVELS[end.saturating_sub(1)]
}

/// EXP advances stages within the last realm the player actually entered.
pub fn attained(level: usize, total_exp: i64) -> Option<&'static Level> {
    let current = by_level(level)?;
    if total_exp < current.exp {
        return None;
    }
    by_level(by_exp(total_exp).level.min(current.realm.level_to))
}

impl Level {
    pub fn next_realm(&self) -> Option<&'static Level> {
        by_level(self.realm.level_to + 1)
    }
}
