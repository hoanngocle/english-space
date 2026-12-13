use std::collections::HashMap;
use std::sync::LazyLock;

use laravel::db::{self, values};
use serde::{Deserialize, Serialize};

use crate::idle_combat::{self, Enemy, Fighter, Hunt};
use crate::idle_realms;

pub mod drops;
pub use drops::BossReward;

#[derive(Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum MapKind {
    Village,
    Fight,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all(serialize = "camelCase"))]
pub struct Map {
    pub id: u32,
    pub name: String,
    pub kind: MapKind,
    pub required_realm_id: usize,
}

#[derive(Deserialize, Serialize)]
pub struct Monster {
    pub id: u32,
    pub name: String,
}

#[derive(Deserialize, Serialize)]
pub struct Monsters {
    pub normal: [Monster; 2],
    pub elite: Monster,
    pub boss: Monster,
}

impl Monsters {
    /// Draw from 200 equally likely outcomes so each normal can have exactly 47.5%.
    pub fn farming_target(&self, elites_enabled: bool, roll: u8) -> Option<&Monster> {
        match roll {
            1..=10 if elites_enabled => Some(&self.elite),
            1..=200 => Some(&self.normal[usize::from(roll % 2)]),
            _ => None,
        }
    }
}

static MAPS: LazyLock<Vec<Map>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/idle-maps.v1.json"))
        .expect("valid idle map catalog")
});

static MONSTERS: LazyLock<HashMap<u32, Monsters>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/idle-monsters.v1.json"))
        .expect("valid idle monster catalog")
});

pub fn maps() -> &'static [Map] {
    &MAPS
}

pub fn monsters(map_id: u32) -> Option<&'static Monsters> {
    MONSTERS.get(&map_id)
}

/// Use the character's attained level, which can lag behind their accumulated EXP.
pub fn unlocked(level: usize) -> impl Iterator<Item = &'static Map> {
    let current = idle_realms::by_level(level);
    maps()
        .iter()
        .filter(move |map| current.is_some_and(|level| level.realm.id >= map.required_realm_id))
}

pub const SEARCH_MS: u64 = 2_000;

pub fn material_available(map: &Map, code: &str) -> bool {
    let Some(&level) = crate::idle_crafting::raw_sources().get(code) else {
        return false;
    };
    let Some(realm) = idle_realms::by_id(map.required_realm_id) else {
        return false;
    };
    let end = if level >= 100 { 127 } else { (level / 10 + 1) * 10 - 1 };
    map.kind == MapKind::Fight && realm.level_to >= level && realm.level_from <= end
}

#[derive(Debug, PartialEq, Eq)]
pub enum FarmPhase {
    Fighting { round: u32 },
    Searching,
    Ready,
    Defeated,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FarmEncounter {
    pub monster: &'static Monster,
    pub level: usize,
    pub is_elite: bool,
    pub hunt: Hunt,
    pub next_fight_ms: Option<u64>,
}

impl FarmEncounter {
    /// Elapsed time starts with the first round. Rewards are due before the search starts.
    pub fn phase_at(&self, elapsed_ms: u64) -> FarmPhase {
        if elapsed_ms < self.hunt.battle.duration_ms {
            return FarmPhase::Fighting {
                round: (elapsed_ms / idle_combat::ROUND_MS) as u32 + 1,
            };
        }
        match self.next_fight_ms {
            Some(start) if elapsed_ms < start => FarmPhase::Searching,
            Some(_) => FarmPhase::Ready,
            None => FarmPhase::Defeated,
        }
    }
}

pub fn farm_on_map(player: &Fighter, map_id: u32, elites_enabled: bool) -> Option<FarmEncounter> {
    let ground = hunting_ground(player, map_id)?;
    let monster = ground
        .monsters
        .farming_target(elites_enabled, rand::random_range(1..=200))?;
    let is_elite = monster.id == ground.monsters.elite.id;
    let kind = if is_elite { Enemy::Elite } else { Enemy::Normal };
    let hunt = ground.hunt(player, kind);
    Some(FarmEncounter {
        monster,
        level: ground.level,
        is_elite,
        next_fight_ms: hunt.battle.won.then_some(hunt.battle.duration_ms + SEARCH_MS),
        hunt,
    })
}

pub fn hunt_on_map(player: &Fighter, map_id: u32, monster_id: u32) -> Option<Hunt> {
    let ground = hunting_ground(player, map_id)?;
    let kind = if ground.monsters.elite.id == monster_id {
        Enemy::Elite
    } else if ground.monsters.normal.iter().any(|monster| monster.id == monster_id) {
        Enemy::Normal
    } else {
        return None;
    };
    Some(ground.hunt(player, kind))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BossChallenge {
    pub boss_id: u32,
    pub hunt: Hunt,
    pub first_win_today: bool,
    pub daily_reward: Option<BossReward>,
}

pub async fn challenge_boss(user_id: u64, player: &Fighter, map_id: u32) -> laravel::Result<Option<BossChallenge>> {
    let Some(ground) = hunting_ground(player, map_id) else {
        return Ok(None);
    };
    if ground.level < ground.boss_level {
        return Ok(None);
    }
    let hunt = ground.hunt(player, Enemy::Boss);
    let boss_id = ground.monsters.boss.id;
    let daily_reward = if hunt.battle.won {
        record_first_win(
            user_id,
            boss_id,
            ground.drops.daily_reward(ground.boss_level),
            laravel::now().timestamp(),
            false,
        )
        .await?
    } else {
        None
    };
    Ok(Some(BossChallenge {
        boss_id,
        hunt,
        first_win_today: daily_reward.is_some(),
        daily_reward,
    }))
}

pub(crate) fn boss_encounter(player: &Fighter, map: u32) -> Option<(&'static Monster, usize, Hunt)> {
    let ground = hunting_ground(player, map)?;
    if ground.level != ground.boss_level {
        return None;
    }
    Some((&ground.monsters.boss, ground.level, ground.hunt(player, Enemy::Boss)))
}

pub(crate) async fn record_first_win(
    user_id: u64,
    boss_id: u32,
    reward: BossReward,
    at: laravel::time::Timestamp,
    paid: bool,
) -> laravel::Result<Option<BossReward>> {
    let now = at.in_tz("Asia/Ho_Chi_Minh").expect("valid idle game timezone");
    let inserted = db::table("idle_boss_first_wins")
        .insert_or_ignore(values! {
            user_id: user_id,
            boss_id: boss_id,
            win_date: now.date(),
            won_at: now.timestamp(),rewarded_at:paid.then_some(laravel::now().timestamp()),
            reward: serde_json::json!(&reward),
        })
        .await?;
    Ok((inserted == 1).then_some(reward))
}

struct HuntingGround {
    monsters: &'static Monsters,
    drops: &'static drops::DropTable,
    level: usize,
    boss_level: usize,
}

impl HuntingGround {
    fn hunt(&self, player: &Fighter, kind: Enemy) -> Hunt {
        let mut hunt = idle_combat::hunt(player, self.level, kind).expect("level belongs to an unlocked idle map");
        if hunt.battle.won {
            hunt.drops = self.drops.roll_drops(self.level, kind);
        }
        hunt
    }
}

fn hunting_ground(player: &Fighter, map_id: u32) -> Option<HuntingGround> {
    let map = unlocked(player.level).find(|map| map.id == map_id && map.kind == MapKind::Fight)?;
    let realm = idle_realms::by_id(map.required_realm_id)?;
    Some(HuntingGround {
        monsters: monsters(map.id)?,
        drops: drops::table(map.id)?,
        level: player.level.min(realm.level_to),
        boss_level: realm.level_to,
    })
}
