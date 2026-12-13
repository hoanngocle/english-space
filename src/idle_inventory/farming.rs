use laravel::db::{self, col, values};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::LazyLock;

use super::{CAPACITY, Character, Rewards, Row, invalid, load_row, persist};
use crate::{idle_combat, idle_crafting, idle_maps, idle_realms, models::User};

const OFFLINE_MS: i64 = 86_400_000;
const REVIVE_MS: i64 = 10_000;
pub const WINS_PER_MATERIAL: u64 = 4;
const TARGET_INTERVAL: u64 = 5;

// One complete cycle supplies exactly the raw inputs of the next breakthrough.
static MATERIALS: LazyLock<HashMap<u32, Vec<String>>> = LazyLock::new(|| {
    idle_maps::maps()
        .iter()
        .filter(|m| m.kind == idle_maps::MapKind::Fight)
        .filter_map(|map| {
            let recipe = idle_crafting::pill_for(map.required_realm_id + 1)?;
            let quote = idle_crafting::Workshop::default()
                .quote(recipe.level, recipe.id, 1)
                .expect("pill can be processed on its own ground");
            let mut raw = Vec::new();
            for (code, count) in quote.required {
                raw.extend(std::iter::repeat_n(code, count as usize));
            }
            Some((map.id, raw))
        })
        .collect()
});

fn collect_material(c: &mut Character, map: u32) -> laravel::Result<bool> {
    let Some(raw) = MATERIALS.get(&map) else {
        return Ok(false);
    };
    let wins = c.pill_wins.entry(map).or_default();
    *wins += 1;
    if !wins.is_multiple_of(WINS_PER_MATERIAL) {
        return Ok(false);
    }
    let index = (*wins / WINS_PER_MATERIAL - 1) % raw.len() as u64;
    c.deposit(&raw[index as usize], 1)?;
    Ok(true)
}

#[laravel::input]
#[validate(authenticated)]
pub struct Command {
    #[validate(required, max_length(12))]
    pub action: String,
    pub session: i64,
    pub map: u32,
    pub elites: bool,
    pub material: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct Battle {
    #[serde(default)]
    damage: u32,
    #[serde(default)]
    counter: u32,
    monster: String,
    level: usize,
    elite: bool,
    duration: i64,
    won: bool,
    rewards: Rewards,
}

#[derive(Default, Serialize, Deserialize)]
struct Totals {
    wins: u64,
    losses: u64,
    streak: u64,
    elites: u64,
    exp: u64,
    stones: u64,
    gear: u64,
    crystals: u64,
    #[serde(default)]
    materials: u64,
    #[serde(default)]
    collected: u64,
}

#[derive(Serialize, Deserialize)]
pub(super) struct Session {
    id: i64,
    #[serde(default)]
    boss: bool,
    #[serde(default)]
    first_win: bool,
    #[serde(default)]
    recent: Vec<String>,
    map: u32,
    elites: bool,
    #[serde(default)]
    material: Option<String>,
    running: bool,
    reason: Option<String>,
    started: i64,
    seen: i64,
    until: i64,
    battle: Option<Battle>,
    reviving: bool,
    totals: Totals,
}

impl Session {
    fn begin(id: i64, cmd: &Command, now: i64, previous: Option<&Self>, c: &Character) -> laravel::Result<Self> {
        if c.full() {
            return Err(invalid("Hãy dọn túi trước khi treo máy."));
        }
        let Some(map) = idle_maps::unlocked(c.level).find(|m| m.id == cmd.map && m.kind == idle_maps::MapKind::Fight)
        else {
            return Err(invalid("Bãi săn chưa mở hoặc không hợp lệ."));
        };
        let material = cmd.material.as_ref().filter(|code| !code.is_empty());
        if material.is_some_and(|code| !idle_maps::material_available(map, code)) {
            return Err(invalid("Bãi này không có nguyên liệu đã chọn."));
        }
        // A map change or stop/start cannot skip the search or resurrection clock.
        let wait = previous.filter(|s| s.battle.is_none() && s.until > now);
        let boss = cmd.action == "boss";
        if boss && (c.level < idle_realms::by_id(map.required_realm_id).unwrap().level_to || wait.is_some()) {
            return Err(invalid(
                "Cần đạt cấp cuối bãi và hoàn tất thời gian chờ trước khi đánh boss.",
            ));
        }
        let mut s = Self {
            id,
            boss,
            first_win: false,
            recent: Vec::new(),
            map: cmd.map,
            elites: cmd.elites,
            material: if boss { None } else { material.cloned() },
            running: true,
            reason: None,
            started: now,
            seen: now,
            until: wait.map_or(now, |s| s.until),
            battle: None,
            reviving: wait.is_some_and(|s| s.reviving),
            totals: Totals::default(),
        };
        if wait.is_none() {
            s.spawn(c)?;
        }
        Ok(s)
    }

    fn spawn(&mut self, c: &Character) -> laravel::Result<()> {
        let player = c.fighter()?;
        let (monster, level, elite, hunt) = if self.boss {
            let (monster, level, hunt) =
                idle_maps::boss_encounter(&player, self.map).ok_or_else(|| invalid("Boss chưa mở."))?;
            (monster, level, false, hunt)
        } else {
            let Some(fight) = idle_maps::farm_on_map(&player, self.map, self.elites) else {
                self.stop("unavailable");
                return Ok(());
            };
            (fight.monster, fight.level, fight.is_elite, fight.hunt)
        };
        let duration = hunt.battle.duration_ms as i64;
        self.reviving = false;
        self.until += duration;
        self.battle = Some(Battle {
            monster: monster.name.clone(),
            level,
            elite,
            damage: hunt.battle.damage_dealt_per_hit,
            counter: hunt.battle.damage_taken_per_hit,
            duration,
            won: hunt.battle.won,
            rewards: Rewards::from(&hunt),
        });
        Ok(())
    }

    fn stop(&mut self, reason: &str) {
        self.running = false;
        self.reason = Some(reason.into());
    }

    pub(super) fn stop_full(&mut self) {
        if self.running {
            self.stop("full");
        }
    }

    fn finish(&mut self, c: &mut Character, b: Battle) -> laravel::Result<()> {
        let t = &mut self.totals;
        if !b.won {
            self.recent = vec![format!("Bại trận trước {}", b.monster)];
            t.losses += 1;
            t.streak += 1;
            if self.boss {
                self.stop("defeat");
                return Ok(());
            }
            self.reviving = true;
            self.until += REVIVE_MS;
            return Ok(());
        }
        let exp = c.exp;
        c.credit_farm(&b.rewards)?;
        self.recent = vec![format!(
            "Hạ {} · +{} EXP · +{} Linh Thạch",
            b.monster,
            c.exp - exp,
            b.rewards.stones
        )];
        if !self.boss {
            t.materials += u64::from(collect_material(c, self.map)?);
        }
        t.exp += c.exp - exp;
        t.stones += b.rewards.stones;
        t.wins += 1;
        if let Some(code) = &self.material
            && t.wins.is_multiple_of(TARGET_INTERVAL)
        {
            c.deposit(code, 1)?;
            t.collected += 1;
        }
        t.streak = 0;
        t.elites += u64::from(b.elite);
        for (code, n) in b.rewards.items {
            let item = idle_combat::by_code(&code)
                .map(|g| g.name.as_str())
                .or_else(|| super::ITEMS.get(&code).and_then(|m| m.name.as_deref()))
                .unwrap_or(&code);
            self.recent.push(format!("+{n} {item}"));
            if idle_combat::by_code(&code).is_some() {
                t.gear += n;
            } else {
                t.crystals += n;
            }
        }
        if self.boss {
            self.stop("victory");
            return Ok(());
        }
        self.until += idle_maps::SEARCH_MS as i64;
        if c.full() {
            self.stop_full();
        }
        Ok(())
    }

    fn advance(&mut self, c: &mut Character, now: i64) -> laravel::Result<()> {
        if !self.running {
            return Ok(());
        }
        let limit = self.seen + OFFLINE_MS;
        let end = now.min(limit);
        if c.full() {
            self.stop_full();
        }
        while self.running && self.until <= end {
            self.seen = self.until;
            if let Some(b) = self.battle.take() {
                self.finish(c, b)?;
            } else {
                self.spawn(c)?;
            }
        }
        if self.running {
            self.seen = end;
            if now >= limit {
                self.stop("limit");
            }
        }
        Ok(())
    }

    fn view(&self) -> Value {
        let phase = if !self.running {
            "stopped"
        } else if self.battle.is_some() {
            "fight"
        } else if self.reviving {
            "revive"
        } else {
            "search"
        };
        let duration = self.battle.as_ref().map_or(
            if self.reviving {
                REVIVE_MS
            } else {
                idle_maps::SEARCH_MS as i64
            },
            |b| b.duration,
        );
        json!({
            "id":self.id,"map":self.map,"elites":self.elites,"material":self.material,"phase":phase,"reason":self.reason,
            "elapsed":self.seen-self.started,"remaining":if self.running {self.until-self.seen} else {0},
            "duration":duration,"totals":self.totals,
            "boss":self.boss,"firstWin":self.first_win,"recent":self.recent,
            "enemy":self.battle.as_ref().filter(|_|self.running).map(|b|json!({"name":b.monster,"level":b.level,"elite":b.elite,"damage":b.damage,"counter":b.counter})),
        })
    }
}

pub(super) async fn update_locked(user: &User, row: Row, cmd: Option<&Command>) -> laravel::Result<Row> {
    let mut c: Character = serde_json::from_value(row.state)?;
    let mut session = c.farming.take();
    let before = (c.stone_tenths, c.energy);
    let now = laravel::now()
        .timestamp()
        .as_millisecond()
        .max(session.as_ref().map_or(0, |s| s.seen));
    let revision = row.revision + 1;
    let mut changed = false;
    let mut touched = false;
    if let Some(s) = session.as_mut().filter(|s| s.running) {
        let wins = s.totals.wins;
        touched = now > s.seen;
        if s.boss
            && !c.full()
            && s.until <= now.min(s.seen + OFFLINE_MS)
            && let Some(b) = s.battle.as_mut().filter(|b| b.won)
        {
            let at = laravel::time::Timestamp::from_millisecond(s.until)
                .map_err(|_| invalid("Thời gian trận không hợp lệ."))?;
            let boss_id = idle_maps::monsters(s.map)
                .ok_or_else(|| invalid("Không tìm thấy boss."))?
                .boss
                .id;
            let reward = idle_maps::drops::table(s.map)
                .ok_or_else(|| invalid("Không có bảng thưởng."))?
                .daily_reward(b.level);
            if let Some(daily) = idle_maps::record_first_win(user.id, boss_id, reward, at, true).await? {
                s.first_win = true;
                for code in daily.equipment_codes {
                    *b.rewards.items.entry(code).or_default() += 1;
                }
                for grade in daily.crystal_grades {
                    *b.rewards.items.entry(format!("18,1,1,{grade}")).or_default() += 1;
                }
            }
        }
        s.advance(&mut c, now)?;
        if !s.running && s.boss {
            s.id = revision;
        }
        changed = wins != s.totals.wins || !s.running;
    }
    // Commands from a stale tab only read back the current session.
    if let Some(cmd) = cmd.filter(|cmd| cmd.session == session.as_ref().map_or(0, |s| s.id)) {
        match (cmd.action.as_str(), session.as_mut().filter(|s| s.running)) {
            ("sync", _) => {}
            ("stop" | "switch", Some(s)) if s.boss => return Err(invalid("Hãy chờ trận boss kết thúc.")),
            ("stop", Some(s)) => {
                s.stop("manual");
                s.id = revision;
                changed = true;
            }
            ("start" | "boss", None) | ("switch", Some(_)) if !(changed && c.full()) => {
                session = Some(Session::begin(revision, cmd, now, session.as_ref(), &c)?);
                changed = true;
            }
            ("start" | "switch" | "stop" | "boss", _) => {}
            _ => return Err(invalid("Lệnh treo máy không hợp lệ.")),
        }
    }
    c.farming = session;
    if changed {
        let receipt =
            json!({"action":cmd.map_or("sync",|c|c.action.as_str()),"session":c.farming.as_ref().map(Session::view)});
        persist(user, revision, &c, before, "farming", &revision.to_string(), receipt).await?;
    } else if touched {
        // Timer-only changes do not invalidate a bag preview in another tab.
        db::table("idle_characters")
            .filter(col("user_id").eq(user.id))
            .update(values! {state:json!(&c),updated_at:laravel::now().timestamp()})
            .await?;
    }
    Ok(Row {
        revision: if changed { revision } else { row.revision },
        state: json!(c),
    })
}

pub(super) async fn sync(user: &User, cmd: Option<&Command>) -> laravel::Result<Row> {
    db::transaction(async |_| {
        let row = load_row(user, true).await?;
        update_locked(user, row, cmd).await
    })
    .await
}

pub async fn status(user: &User, cmd: Option<&Command>) -> laravel::Result<Value> {
    let row = sync(user, cmd).await?;
    let c: Character = serde_json::from_value(row.state)?;
    let level = idle_realms::by_level(c.level).ok_or_else(|| invalid("Cấp nhân vật không hợp lệ."))?;
    let fighter = c.fighter()?;
    let maps = idle_maps::maps()
        .iter()
        .filter(|m| m.kind == idle_maps::MapKind::Fight)
        .map(|m| {
            let realm = idle_realms::by_id(m.required_realm_id).unwrap();
            let drops = idle_maps::drops::table(m.id).unwrap();
            let boss = idle_combat::enemy(realm.level_to, idle_combat::Enemy::Boss).unwrap();
            let forecast = idle_combat::fight(&fighter, &boss);
            let set = idle_maps::drops::boss_set(realm.level_to).and_then(|id| idle_combat::sets().get(&id));
            let materials = idle_crafting::raw_sources()
                .keys()
                .filter(|code| idle_maps::material_available(m, code))
                .map(|code| json!({"code":code,"name":idle_crafting::ingredient_name(code)}))
                .collect::<Vec<_>>();
            json!({"id":m.id,"name":m.name,"realm":realm.name,"open":realm.id<=level.realm.id,
                "from":realm.level_from,"to":realm.level_to,"group":realm.group,"monsters":idle_maps::monsters(m.id),
                "normal":drops.rates(idle_combat::Enemy::Normal),"elite":drops.rates(idle_combat::Enemy::Elite),
                "bossRates":drops.rates(idle_combat::Enemy::Boss),"bossWin":forecast.won,"bossRounds":forecast.rounds,
                "set":set.map(|s|&s.name),"crystal":drops.max_crystal_grade,
                "pill":idle_crafting::pill_for(realm.id+1).map(|r|&r.name),
                "materials":materials,"materialEvery":WINS_PER_MATERIAL})
        })
        .collect::<Vec<_>>();
    Ok(json!({
        "maps":maps,"name":c.name,"level":c.level,"realm":level.realm.name,"used":c.used(),"capacity":CAPACITY,
        "stage":level.state,"fighter":fighter,"power":fighter.power(),"exp":c.exp,"levelExp":level.exp,
        "nextExp":idle_realms::by_level(c.level+1).map(|l|l.exp),"stones":c.stone_tenths,"energy":c.energy,
        "avatar":c.avatar,"realmIcon":level.realm.icons.as_ref().map(|i|&i.webp80),
        "pending":c.pending.values().sum::<u64>(),"session":c.farming.as_ref().map(Session::view),
        "offlineMs":OFFLINE_MS,"roundMs":idle_combat::ROUND_MS,"targetInterval":TARGET_INTERVAL,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn each_ground_supplies_a_distinct_craftable_pill_for_the_next_realm() {
        let mut codes = HashSet::new();
        let mut names = HashSet::new();
        let mut formulas = HashSet::new();
        assert_eq!(MATERIALS.len(), 31);
        assert!(idle_crafting::pill_for(1).is_none());
        for map in idle_maps::maps().iter().filter(|m| m.kind == idle_maps::MapKind::Fight) {
            let current = idle_realms::by_id(map.required_realm_id).unwrap();
            let Some(pill) = idle_crafting::pill_for(current.id + 1) else {
                assert_eq!(current.id, 32);
                assert!(!MATERIALS.contains_key(&map.id));
                continue;
            };
            assert_eq!(pill.level, current.level_from);
            assert!(names.insert(&pill.name));
            let code = &pill.outputs[0].code;
            assert!(codes.insert(code));
            assert_eq!(super::super::ITEMS[code].name.as_ref(), Some(&pill.name));
            let mut bench = idle_crafting::Workshop::default();
            for raw in &MATERIALS[&map.id] {
                assert!(super::super::ITEMS.contains_key(raw));
                *bench.items.entry(raw.clone()).or_default() += 1;
            }
            assert!(formulas.insert(bench.items.keys().cloned().collect::<Vec<_>>()));
            let bill = bench.quote(current.level_from, pill.id, 1).unwrap();
            assert_eq!(bill.required, bench.items);
            bench.tinh_hoat_luc = bill.cost;
            bench.craft(current.level_from, pill.id, 1, || 100).unwrap();
            assert_eq!(bench.items, [(code.clone(), 1)].into());
            assert_eq!(bench.tinh_hoat_luc, 0);
        }
        assert_eq!(codes.len(), 31);
    }
}
