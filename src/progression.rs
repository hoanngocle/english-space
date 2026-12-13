use std::{ops::Range, sync::LazyLock};

use laravel::db::{self, col};
use serde::{Deserialize, Serialize};

pub(crate) const STAGES: [&str; 4] = ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ", "Đại Viên Mãn"];

static CONFIG: LazyLock<Config> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/level-realms.v5.json"))
        .expect("valid progression config")
});

#[derive(Deserialize)]
struct Config {
    cumulative_exp: Vec<i64>,
    realms: Vec<Realm>,
}

#[derive(Deserialize)]
struct Realm {
    key: String,
    name: String,
    phase: RealmPhase,
    level_count: Option<usize>,
}

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
enum RealmPhase {
    InnerWorld,
    Immortal,
    Divine,
    HongMong,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgressionSummary {
    total_exp: i64,
    level: u32,
    realm_key: &'static str,
    realm_name: &'static str,
    stage_name: Option<&'static str>,
    current_level_exp: i64,
    exp_to_next_level: i64,
    progress_percent: f64,
    is_max_level: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct RealmMilestone {
    key: &'static str,
    name: &'static str,
    phase: RealmPhase,
    level_from: u32,
    level_to: u32,
    required_exp: i64,
}

pub async fn read(user_id: u64) -> laravel::Result<ProgressionSummary> {
    Ok(summary(total_exp(user_id).await?))
}

pub(crate) async fn total_exp(user_id: u64) -> laravel::Result<i64> {
    Ok(db::table("learning_exp_ledger")
        .filter(col("user_id").eq(user_id))
        .sum("amount")
        .await?
        .unwrap_or_default())
}

pub fn summary(total_exp: i64) -> ProgressionSummary {
    let total_exp = total_exp.max(0);
    let thresholds = &CONFIG.cumulative_exp;
    let index = thresholds.partition_point(|&threshold| threshold <= total_exp) - 1;
    let (realm, levels) = realm_ranges()
        .find(|(_, levels)| levels.contains(&index))
        .expect("configured realm for level");
    let current_level_exp = total_exp - thresholds[index];
    let next_threshold = thresholds.get(index + 1);
    // Chân Thần has an entry level before its four named stages.
    let stage_name = if levels.len() >= STAGES.len() {
        let first_stage = levels.end - STAGES.len();
        index.checked_sub(first_stage).map(|offset| STAGES[offset])
    } else {
        None
    };

    ProgressionSummary {
        total_exp,
        level: (index + 1) as u32,
        realm_key: &realm.key,
        realm_name: &realm.name,
        stage_name,
        current_level_exp,
        exp_to_next_level: next_threshold.map_or(0, |next| next - total_exp),
        progress_percent: next_threshold.map_or(100.0, |next| {
            current_level_exp as f64 / (next - thresholds[index]) as f64 * 100.0
        }),
        is_max_level: next_threshold.is_none(),
    }
}

pub(crate) fn milestones() -> Vec<RealmMilestone> {
    realm_ranges()
        .map(|(realm, levels)| RealmMilestone {
            key: &realm.key,
            name: &realm.name,
            phase: realm.phase,
            level_from: (levels.start + 1) as u32,
            level_to: levels.end as u32,
            required_exp: CONFIG.cumulative_exp[levels.start],
        })
        .collect()
}

fn realm_ranges() -> impl Iterator<Item = (&'static Realm, Range<usize>)> {
    CONFIG.realms.iter().scan(0, |start, realm| {
        let count = realm.level_count.unwrap_or(match realm.phase {
            RealmPhase::InnerWorld | RealmPhase::Immortal => STAGES.len(),
            RealmPhase::Divine | RealmPhase::HongMong => 1,
        });
        let end = *start + count;
        let levels = *start..end;
        *start = end;
        Some((realm, levels))
    })
}

pub(crate) fn maximum_level() -> (u32, i64) {
    let thresholds = &CONFIG.cumulative_exp;
    (
        thresholds.len() as u32,
        *thresholds.last().expect("maximum level in progression config"),
    )
}
