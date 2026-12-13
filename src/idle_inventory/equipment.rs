use std::collections::BTreeMap;
use std::sync::LazyLock;

use serde_json::{Value, json};

use super::{CAPACITY, Character, Entry, ITEMS, invalid, load};
use crate::idle_combat::{self, Fighter, Item};
use crate::{idle_realms, models::User};

const MAX_GRADE: u64 = 12;

fn crystal(grade: u64) -> String {
    format!("18,1,1,{grade}")
}

impl Character {
    pub(super) fn upgrade(&mut self, pos: usize) -> laravel::Result<()> {
        let entry = &self.items[pos];
        let cost = idle_combat::by_code(&entry.code)
            .and_then(|item| item.next_upgrade(entry.enhancement))
            .ok_or_else(|| invalid("Không thể cường hóa thêm."))?;
        let remaining = self
            .stone_tenths
            .checked_sub(u64::from(cost.spirit_stones) * 10)
            .ok_or_else(|| invalid("Thiếu Linh Thạch."))?;
        let stack = self.crystal_stack(u64::from(cost.crystal_grade), u64::from(cost.crystals))?;
        self.items[pos].enhancement += 1;
        self.stone_tenths = remaining;
        self.consume(stack, u64::from(cost.crystals));
        Ok(())
    }

    pub(super) fn merge_crystals(&mut self, grade: u64) -> laravel::Result<()> {
        if !(1..MAX_GRADE).contains(&grade) {
            return Err(invalid("Chỉ ghép được Huyền Tinh cấp 1 đến 11."));
        }
        let stack = self.crystal_stack(grade, 3)?;
        let output = crystal(grade + 1);
        if self.used() >= CAPACITY && self.items[stack].count > 3 && !self.items.iter().any(|i| i.code == output) {
            return Err(invalid("Hãy dọn một ô cho Huyền Tinh cấp mới."));
        }
        self.consume(stack, 3);
        self.deposit(&output, 1)
    }

    fn crystal_stack(&self, grade: u64, count: u64) -> laravel::Result<usize> {
        let code = crystal(grade);
        self.items
            .iter()
            .position(|i| i.code == code && !i.locked && i.count >= count)
            .ok_or_else(|| invalid("Không đủ Huyền Tinh chưa khóa."))
    }

    fn consume(&mut self, pos: usize, count: u64) {
        self.items[pos].count -= count;
        if self.items[pos].count == 0 {
            self.items.remove(pos);
        }
    }

    fn preview(&self, entry: &Entry, item: &Item, enhancement: Option<u8>) -> Option<Value> {
        let mut loadout: Vec<_> = self
            .items
            .iter()
            .filter(|i| i.equipped && idle_combat::by_code(&i.code).is_some_and(|g| g.slot != item.slot))
            .map(|i| (i.code.as_str(), i.enhancement))
            .collect();
        if let Some(rank) = enhancement {
            loadout.push((&entry.code, rank));
        }
        idle_combat::player(self.level, &loadout).ok().map(stats)
    }

    fn piece(&self, entry: &Entry) -> Option<Value> {
        let item = idle_combat::by_code(&entry.code).filter(|i| i.is_main_slot())?;
        let after = self.preview(entry, item, (!entry.equipped).then_some(entry.enhancement));
        let upgrade = item.next_upgrade(entry.enhancement).map(|cost| {
            let mut quote = json!(cost);
            quote["after"] = json!(self.preview(entry, item, Some(entry.enhancement + 1)));
            quote
        });
        Some(json!({
            "id":entry.id, "equipped":entry.equipped, "enhancement":entry.enhancement,
            "name":item.name, "slot":item.slot, "icon":ITEMS[&entry.code].icon,
            "tier":item.tier, "quality":item.quality, "requiredLevel":item.required_level(),
            "set":item.set, "cap": item.max_enhancement(), "after":after, "upgrade":upgrade
        }))
    }
}

fn stats(fighter: Fighter) -> Value {
    json!({"health":fighter.health,"attack":fighter.attack,"defense":fighter.defense,"power":fighter.power()})
}

pub async fn snapshot(user: &User) -> laravel::Result<Value> {
    static SLOT_ICONS: LazyLock<BTreeMap<&str, &str>> = LazyLock::new(|| {
        let mut icons = BTreeMap::new();
        for item in idle_combat::items()
            .iter()
            .filter(|item| item.is_main_slot() && item.tier == 1)
        {
            if let Some(icon) = ITEMS[&item.codes[0]].icon.as_deref() {
                icons.entry(item.slot.as_str()).or_insert(icon);
            }
        }
        icons
    });
    let row = load(user, false).await?;
    let c: Character = serde_json::from_value(row.state)?;
    let level = idle_realms::by_level(c.level).ok_or_else(|| invalid("Cấp nhân vật không hợp lệ."))?;
    let crystals: Vec<_> = (1..=MAX_GRADE).map(|grade| {
        let code = crystal(grade);
        let stack = c.items.iter().find(|i| i.code == code);
        json!({"icon":ITEMS[&code].icon, "count":stack.map_or(0, |i| i.count), "locked":stack.is_some_and(|i| i.locked)})
    }).collect();
    Ok(json!({
        "revision":row.revision, "level":c.level, "realm":level.realm.name, "avatar":c.avatar,
        "stoneTenths":c.stone_tenths, "full":c.used() >= CAPACITY, "stats":stats(c.fighter()?),
        "pieces":c.items.iter().filter_map(|entry| c.piece(entry)).collect::<Vec<_>>(),
        "crystals":crystals, "sets":idle_combat::sets(), "slotIcons":*SLOT_ICONS
    }))
}
