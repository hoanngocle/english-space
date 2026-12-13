use laravel::validation::invalid;
use serde_json::{Value, json};

use super::{Change, Character, commit, load};
use crate::idle_maps::{self, MapKind};
use crate::idle_realms::{self, Level};
use crate::models::User;

use crate::idle_crafting::pill_for;

pub async fn summary(user: &User) -> laravel::Result<Value> {
    let character: Character = serde_json::from_value(load(user, false).await?.state)?;
    let level = character.attained()?;
    let recipe = level.next_realm().and_then(|next| pill_for(next.realm.id));
    let pill = recipe.and_then(|r| character.items.iter().find(|item| item.code == r.outputs[0].code));
    let grounds: Vec<_> = idle_maps::unlocked(level.level)
        .filter(|map| map.kind == MapKind::Fight)
        .map(|map| &map.name)
        .collect();
    let target = level.next_realm().map(|next| {
        let ground = idle_maps::maps()
            .iter()
            .find(|map| map.kind == MapKind::Fight && map.required_realm_id == next.realm.id)
            .expect("every idle realm has a hunting ground");
        let recipe = recipe.expect("every breakthrough has a recipe");
        json!({ "realm": next.realm, "exp": next.exp, "ground": ground.name,
            "pill":recipe.name, "recipe":recipe.id })
    });
    Ok(json!({
        "realm": level.realm, "level": level.level, "stage": level.state,
        "totalExp": character.exp, "levelExp": level.exp,
        "nextLevelExp": idle_realms::by_level(level.level + 1).map(|next| next.exp),
        "grounds": grounds, "target": target,
        "pills": pill.map_or(0, |item| item.count),
        "locked": pill.is_some_and(|item| item.locked),
    }))
}

pub async fn advance(user: &User, realm_id: usize) -> laravel::Result<()> {
    let Some(recipe) = pill_for(realm_id) else {
        invalid!(realm_id => "Cảnh giới đích không hợp lệ.");
    };
    // A target realm can only be entered once, including retries from an older tab.
    commit(
        user,
        "breakthrough",
        &realm_id.to_string(),
        json!({ "realmId": realm_id, "item": recipe.outputs[0].code, "count": 1 }),
        Change::Breakthrough(realm_id),
    )
    .await?;
    Ok(())
}

impl Character {
    fn attained(&self) -> laravel::Result<&'static Level> {
        idle_realms::attained(self.level, self.exp as i64)
            .ok_or_else(|| laravel::Error::msg("Invalid idle level or EXP"))
    }

    pub(super) fn earn_exp(&mut self, amount: u64) -> laravel::Result<()> {
        if self.attained()?.next_realm().is_some() {
            self.exp = super::add(self.exp, amount)?;
            self.level = self.attained()?.level;
        }
        Ok(())
    }

    pub(super) fn break_through(&mut self, realm_id: usize) -> laravel::Result<()> {
        let Some(next) = self.attained()?.next_realm() else {
            invalid!(realm_id => "Bạn đã đạt cấp tối đa.");
        };
        if realm_id != next.realm.id {
            invalid!(realm_id => "Chỉ có thể đột phá lên cảnh giới kế tiếp.");
        }
        let Some(attained) = idle_realms::attained(next.level, self.exp as i64) else {
            invalid!(realm_id => "Chưa đủ EXP để đột phá.");
        };
        let recipe = pill_for(realm_id).expect("validated breakthrough target");
        let Some(pos) = self
            .items
            .iter()
            .position(|item| item.code == recipe.outputs[0].code && item.count > 0)
        else {
            invalid!(realm_id => format!("Cần 1 viên {}.", recipe.name));
        };
        if self.items[pos].locked {
            invalid!(realm_id => format!("Hãy mở khóa {} trong túi đồ.", recipe.name));
        }
        self.items[pos].count -= 1;
        if self.items[pos].count == 0 {
            self.items.remove(pos);
            self.collect()?;
        }
        self.level = attained.level;
        Ok(())
    }
}
