use std::collections::HashMap;
use std::sync::LazyLock;

use laravel::db::{self, col, values};
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::idle_combat::{self, Fighter};
use crate::idle_crafting::Stock;
use crate::idle_maps::BossReward;
use crate::{idle_realms, models::User};

pub mod crafting;
pub mod cultivation;
pub mod equipment;
pub mod farming;
pub mod shop;

pub const CAPACITY: usize = 100;
const MAX_SAFE: u64 = 9_007_199_254_740_991;

#[derive(Deserialize)]
struct Metadata {
    price: Option<u64>,
    name: Option<String>,
    kind: Option<String>,
    icon: Option<String>,
    effect: Option<u64>,
}

static ITEMS: LazyLock<HashMap<String, Metadata>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/progression/idle-inventory.v1.json"))
        .expect("valid idle inventory catalog")
});

#[derive(Deserialize, Serialize)]
struct Entry {
    id: u64,
    code: String,
    count: u64,
    locked: bool,
    enhancement: u8,
    equipped: bool,
}

impl Entry {
    fn sell_tenths(&self) -> Option<u64> {
        let price = ITEMS.get(&self.code)?.price?;
        (price > 0).then_some(price * 7)
    }

    fn details(&self) -> Value {
        let meta = &ITEMS[&self.code];
        let gear = idle_combat::by_code(&self.code);
        json!({
            "id": self.id, "code": self.code, "count": self.count, "locked": self.locked,
            "enhancement": self.enhancement, "equipped": self.equipped,
            "name": gear.map(|item| item.name.as_str()).or(meta.name.as_deref()),
            "kind": meta.kind.as_deref().unwrap_or("equipment"), "icon": meta.icon,
            "tier": gear.map(|i| i.tier), "quality": gear.map(|i| i.quality),
            "slot": gear.map(|i| &i.slot), "price": meta.price, "saleTenths": self.sell_tenths(),
            "effect": meta.effect.unwrap_or(0)
        })
    }
}

#[derive(Deserialize, Serialize)]
struct Character {
    name: String,
    avatar: String,
    level: usize,
    exp: u64,
    stone_tenths: u64,
    energy: u64,
    next_id: u64,
    items: Vec<Entry>,
    pending: Stock,
    #[serde(default)]
    pill_wins: HashMap<u32, u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    farming: Option<farming::Session>,
}

#[derive(Default, Serialize, Deserialize)]
pub struct Rewards {
    pub exp: u64,
    pub stones: u64,
    pub items: Stock,
}

#[laravel::input]
#[validate(authenticated)]
#[derive(Serialize)]
pub struct Action {
    #[validate(min_value(0))]
    pub revision: i64,
    #[validate(required, max_length(24))]
    pub action: String,
    pub target: u64,
}

fn invalid(message: &'static str) -> laravel::Error {
    laravel::abort_with(422, message)
}

fn add(a: u64, b: u64) -> laravel::Result<u64> {
    a.checked_add(b)
        .filter(|&v| v <= MAX_SAFE)
        .ok_or_else(|| invalid("Số lượng vượt giới hạn."))
}

impl Character {
    fn new(user: &User) -> Self {
        let mut character = Self {
            name: user.name.clone(),
            avatar: "/cultivation-home/assets/hero-character.webp".into(),
            level: 1,
            exp: 0,
            stone_tenths: 0,
            energy: 0,
            next_id: 1,
            items: vec![],
            pending: Stock::new(),
            pill_wins: HashMap::new(),
            farming: None,
        };
        character
            .deposit("18,1,89,1", 2)
            .expect("starter tonics fit in an empty bag");
        character
    }

    fn used(&self) -> usize {
        self.items.iter().filter(|i| !i.equipped).count()
    }

    fn full(&self) -> bool {
        self.used() >= CAPACITY || !self.pending.is_empty()
    }

    fn credit_farm(&mut self, reward: &Rewards) -> laravel::Result<()> {
        if self.full() {
            return Err(laravel::abort_with(409, "Túi đầy, đã dừng treo."));
        }
        self.earn_exp(reward.exp)?;
        let tenths = reward
            .stones
            .checked_mul(10)
            .ok_or_else(|| invalid("Số dư vượt giới hạn."))?;
        self.stone_tenths = add(self.stone_tenths, tenths)?;
        for (code, &count) in &reward.items {
            self.deposit(code, count)?;
        }
        Ok(())
    }

    fn fighter(&self) -> laravel::Result<Fighter> {
        let gear: Vec<_> = self
            .items
            .iter()
            .filter(|i| i.equipped)
            .map(|i| (i.code.as_str(), i.enhancement))
            .collect();
        idle_combat::player(self.level, &gear).map_err(|_| invalid("Trang bị chưa phù hợp với nhân vật."))
    }

    // Only the last completed encounter may spill over. No further hunt can start while full.
    fn deposit(&mut self, code: &str, mut count: u64) -> laravel::Result<()> {
        if !ITEMS.contains_key(code) || count == 0 {
            return Err(invalid("Vật phẩm không hợp lệ."));
        }
        let gear = idle_combat::by_code(code).is_some();
        if !gear && let Some(stack) = self.items.iter_mut().find(|i| i.code == code) {
            stack.count = add(stack.count, count)?;
            return Ok(());
        }
        let free = CAPACITY - self.used();
        for _ in 0..free {
            if count == 0 {
                break;
            }
            let amount = if gear { 1 } else { count };
            self.items.push(Entry {
                id: self.next_id,
                code: code.into(),
                count: amount,
                locked: false,
                enhancement: 0,
                equipped: false,
            });
            self.next_id = add(self.next_id, 1)?;
            count -= amount;
        }
        if count > 0 {
            let remaining = self.pending.entry(code.into()).or_default();
            *remaining = add(*remaining, count)?;
        }
        Ok(())
    }

    fn collect(&mut self) -> laravel::Result<()> {
        for (code, count) in std::mem::take(&mut self.pending) {
            self.deposit(&code, count)?;
        }
        Ok(())
    }

    fn sell(&mut self, target: u64, bulk: bool) -> laravel::Result<()> {
        let mut total = 0;
        self.items.retain(|i| {
            let gear = idle_combat::by_code(&i.code);
            let selected = if bulk {
                gear.is_some_and(|g| u64::from(g.quality) == target) && i.enhancement == 0
            } else {
                i.id == target
            };
            if selected
                && !i.locked
                && !i.equipped
                && let Some(value) = i.sell_tenths()
            {
                total += value;
                return false;
            }
            true
        });
        if total == 0 {
            return Err(invalid("Không có trang bị phù hợp để bán."));
        }
        self.stone_tenths = add(self.stone_tenths, total)?;
        Ok(())
    }

    fn change_item(&mut self, action: &Action) -> laravel::Result<()> {
        let target = action.target;
        if action.action == "merge" {
            return self.merge_crystals(target);
        }
        if matches!(action.action.as_str(), "sell" | "sellQuality") {
            return self.sell(target, action.action == "sellQuality");
        }
        let pos = self
            .items
            .iter()
            .position(|i| i.id == target)
            .ok_or_else(|| invalid("Không tìm thấy vật phẩm."))?;
        let item = &self.items[pos];
        match action.action.as_str() {
            "discard" if !item.locked && !item.equipped && ITEMS[&item.code].kind.as_deref() == Some("material") => {
                self.items.remove(pos);
            }
            "upgrade" => self.upgrade(pos)?,
            "lock" => self.items[pos].locked = !item.locked,
            "equip" if !item.equipped => {
                let gear = idle_combat::by_code(&item.code).ok_or_else(|| invalid("Vật phẩm không thể mặc."))?;
                if !gear.is_main_slot() {
                    return Err(invalid("Ô trang bị này chưa mở."));
                }
                for other in self.items.iter_mut().filter(|i| i.equipped) {
                    if idle_combat::by_code(&other.code).is_some_and(|g| g.slot == gear.slot) {
                        other.equipped = false;
                    }
                }
                self.items[pos].equipped = true;
                self.fighter()?;
            }
            "unequip" if item.equipped && self.used() < CAPACITY => self.items[pos].equipped = false,
            "unequip" if item.equipped => return Err(invalid("Túi đầy. Hãy dọn một ô trước khi tháo.")),
            "use" | "drink" if !item.locked => {
                let meta = &ITEMS[&item.code];
                if action.action == "drink" && meta.kind.as_deref() != Some("consumable") {
                    return Err(invalid("Hãy chọn bình Tinh Hoạt Lực."));
                }
                let effect = meta
                    .effect
                    .filter(|&n| n > 0)
                    .ok_or_else(|| invalid("Chưa có công dụng cho vật phẩm này."))?;
                if item.count == 1 {
                    self.items.remove(pos);
                } else {
                    self.items[pos].count -= 1;
                }
                match meta.kind.as_deref() {
                    Some("consumable") => self.energy = add(self.energy, effect)?,
                    Some("chest") => {
                        self.deposit(&format!("18,1,1,{effect}"), 10)?;
                        if !self.pending.is_empty() {
                            return Err(invalid("Hãy dọn túi trước khi mở rương."));
                        }
                    }
                    _ => return Err(invalid("Không thể sử dụng vật phẩm.")),
                }
            }
            _ => return Err(invalid("Không thể thực hiện thao tác trong trạng thái hiện tại.")),
        }
        Ok(())
    }
}

#[derive(db::FromRow)]
struct Row {
    revision: i64,
    state: Value,
}

async fn load(user: &User, lock: bool) -> laravel::Result<Row> {
    let row = load_row(user, lock).await?;
    if row.state["farming"]["running"] != true {
        return Ok(row);
    }
    if lock {
        return farming::update_locked(user, row, None).await;
    }
    farming::sync(user, None).await
}

async fn load_row(user: &User, lock: bool) -> laravel::Result<Row> {
    let query = db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .select(["revision", "state"]);
    let query = if lock { query.lock_for_update() } else { query };
    if let Some(row) = query.clone().first::<Row>().await? {
        return Ok(row);
    }
    let now = laravel::now().timestamp();
    db::table("idle_characters")
        .insert_or_ignore(values! {
            user_id:user.id,state:json!(Character::new(user)),created_at:now,updated_at:now
        })
        .await?;
    query
        .first::<Row>()
        .await?
        .ok_or_else(|| laravel::Error::msg("Missing idle character"))
}

#[derive(db::FromRow)]
struct Prize {
    boss_id: i32,
    win_date: Date,
    reward: Value,
}

async fn next_prize(user_id: u64) -> laravel::Result<Option<Prize>> {
    db::table("idle_boss_first_wins")
        .filter(col("user_id").eq(user_id) & col("rewarded_at").is_null() & col("reward").is_not_null())
        .select(["boss_id", "win_date", "reward"])
        .order_by("win_date")
        .order_by("boss_id")
        .first::<Prize>()
        .await
}

async fn claim_boss(user_id: u64, c: &mut Character) -> laravel::Result<()> {
    let prize = next_prize(user_id)
        .await?
        .ok_or_else(|| invalid("Đã nhận hết thưởng boss."))?;
    let reward: BossReward = serde_json::from_value(prize.reward)?;
    for code in reward.equipment_codes {
        c.deposit(&code, 1)?;
    }
    for grade in reward.crystal_grades {
        c.deposit(&format!("18,1,1,{grade}"), 1)?;
    }
    if !c.pending.is_empty() {
        return Err(invalid("Túi chưa đủ chỗ. Thưởng boss vẫn được giữ."));
    }
    let changed = db::table("idle_boss_first_wins")
        .filter(
            col("user_id").eq(user_id)
                & col("boss_id").eq(prize.boss_id)
                & col("win_date").eq(prize.win_date)
                & col("rewarded_at").is_null(),
        )
        .update(values! {rewarded_at:laravel::now().timestamp()})
        .await?;
    if changed != 1 {
        return Err(laravel::abort(409));
    }
    Ok(())
}

pub async fn snapshot(user: &User) -> laravel::Result<Value> {
    let row = load(user, false).await?;
    let c: Character = serde_json::from_value(row.state)?;
    let fighter = c.fighter()?;
    let used = c.used();
    let level = idle_realms::by_level(c.level).ok_or_else(|| invalid("Cấp nhân vật không hợp lệ."))?;
    let boss = next_prize(user.id).await?.map(|p| p.boss_id);
    Ok(json!({
        "revision":row.revision,"name":c.name,"avatar":c.avatar,"level":c.level,"exp":c.exp,
        "realm": level.realm.name,"stage":level.state,"fighter":fighter,"power":fighter.power(),
        "stoneTenths":c.stone_tenths,"energy":c.energy,"used":used,"capacity":CAPACITY,
        "stopFarming":used>=CAPACITY||!c.pending.is_empty(),"pending":c.pending,"bossId":boss,
        "items":c.items.iter().map(Entry::details).collect::<Vec<_>>()
    }))
}

enum Change<'a> {
    Craft(&'a crafting::Order, &'a mut Value),
    Purchase(&'a shop::Offer, u64),
    Action(&'a Action),
    Breakthrough(usize),
    Farm(&'a Rewards),
    Spend(u64, u64),
}

pub async fn act(user: &User, action: &Action) -> laravel::Result<Value> {
    apply_action(user, action).await?;
    snapshot(user).await
}

pub(crate) async fn apply_action(user: &User, action: &Action) -> laravel::Result<()> {
    commit(
        user,
        "inventory",
        &action.revision.to_string(),
        json!(action),
        Change::Action(action),
    )
    .await?;
    Ok(())
}

/// Called by the server once per completed encounter. True means stop before starting another fight.
pub async fn settle_farm(user: &User, encounter: &str, reward: &Rewards) -> laravel::Result<bool> {
    commit(user, "farm", encounter, json!(reward), Change::Farm(reward)).await
}

pub async fn spend(user: &User, operation: &str, stones: u64, energy: u64) -> laravel::Result<()> {
    commit(
        user,
        "spend",
        operation,
        json!([stones, energy]),
        Change::Spend(stones, energy),
    )
    .await?;
    Ok(())
}

async fn commit(
    user: &User,
    source: &str,
    operation: &str,
    mut request: Value,
    change: Change<'_>,
) -> laravel::Result<bool> {
    if operation.trim().is_empty() || operation.len() > 128 {
        return Err(invalid("Mã giao dịch không hợp lệ."));
    }
    db::transaction(async |_| {
        let row = load(user, true).await?;
        let mut c: Character = serde_json::from_value(row.state)?;
        let existing = db::table("idle_inventory_ledger")
            .filter(col("user_id").eq(user.id) & col("source").eq(source) & col("operation").eq(operation))
            .value::<Value>("request")
            .await?;
        if let Some(mut saved) = existing {
            if let Change::Craft(_, receipt) = change {
                *receipt = saved
                    .as_object_mut()
                    .and_then(|data| data.remove("receipt"))
                    .ok_or_else(|| laravel::Error::msg("Missing crafting receipt"))?;
            }
            if saved != request {
                return Err(laravel::abort_with(409, "Giao dịch đã thay đổi. Hãy tải lại túi."));
            }
            return Ok(c.used() >= CAPACITY || !c.pending.is_empty());
        }
        let before = (c.stone_tenths, c.energy);
        match change {
            Change::Craft(order, receipt) => {
                if order.revision != row.revision {
                    return Err(laravel::abort(409));
                }
                *receipt = c.craft(order)?;
                request["receipt"] = receipt.clone();
            }
            Change::Purchase(offer, quantity) => c.purchase(offer, quantity)?,
            Change::Breakthrough(realm_id) => c.break_through(realm_id)?,
            Change::Farm(reward) => c.credit_farm(reward)?,
            Change::Spend(stones, energy) => {
                c.stone_tenths = stones
                    .checked_mul(10)
                    .and_then(|n| c.stone_tenths.checked_sub(n))
                    .ok_or_else(|| invalid("Thiếu Linh Thạch."))?;
                c.energy = c
                    .energy
                    .checked_sub(energy)
                    .ok_or_else(|| invalid("Thiếu Tinh Hoạt Lực."))?;
            }
            Change::Action(action) => {
                if action.revision != row.revision {
                    return Err(laravel::abort(409));
                }
                if action.action == "claimBoss" {
                    claim_boss(user.id, &mut c).await?;
                } else {
                    c.change_item(action)?;
                }
            }
        }
        if !c.pending.is_empty() && c.used() < CAPACITY {
            c.collect()?;
        }
        if c.full()
            && let Some(session) = c.farming.as_mut()
        {
            session.stop_full();
        }
        persist(user, row.revision + 1, &c, before, source, operation, request).await?;
        Ok(c.full())
    })
    .await
}

async fn persist(
    user: &User,
    revision: i64,
    c: &Character,
    before: (u64, u64),
    source: &str,
    operation: &str,
    request: Value,
) -> laravel::Result<()> {
    let now = laravel::now().timestamp();
    db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .update(values! {revision:revision,state:json!(&c),updated_at:now})
        .await?;
    db::table("idle_inventory_ledger")
        .insert(values! {
            user_id:user.id,revision:revision,source:source,operation:operation,request:request,
            stone_delta:c.stone_tenths as i64-before.0 as i64,stone_balance:c.stone_tenths as i64,
            energy_delta:c.energy as i64-before.1 as i64,energy_balance:c.energy as i64,created_at:now
        })
        .await?;
    Ok(())
}
