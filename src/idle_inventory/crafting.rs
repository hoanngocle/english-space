use serde::Serialize;
use serde_json::{Value, json};

use super::{CAPACITY, Change, Character, Entry, ITEMS, commit, invalid, load};
use crate::idle_combat;
use crate::idle_crafting::{self, CraftError, Quote, Recipe, Workshop};
use crate::models::User;
use crate::{idle_maps, idle_realms};

#[laravel::input]
#[validate(authenticated)]
#[derive(Serialize)]
pub struct Order {
    #[validate(min_value(0))]
    pub revision: i64,
    #[validate(min_value(1))]
    pub recipe: u32,
    #[validate(min_value(1))]
    pub quantity: u16,
}

pub async fn submit(user: &User, order: &Order) -> laravel::Result<Value> {
    let mut receipt = Value::Null;
    commit(
        user,
        "craft",
        &order.revision.to_string(),
        json!(order),
        Change::Craft(order, &mut receipt),
    )
    .await?;
    Ok(receipt)
}

pub async fn overview(user: &User) -> laravel::Result<Value> {
    let row = load(user, false).await?;
    let c: Character = serde_json::from_value(row.state)?;
    let bottles: Vec<_> = c
        .items
        .iter()
        .filter(|entry| {
            ITEMS
                .get(&entry.code)
                .is_some_and(|m| m.kind.as_deref() == Some("consumable") && m.effect.unwrap_or(0) > 0)
        })
        .map(Entry::details)
        .collect();
    let bench = c.workshop();
    let recipes: Vec<_> = idle_crafting::recipes()
        .iter()
        .map(|r| {
            let ground = if r.group == "pill" {
                let realm = idle_realms::by_level(r.level).unwrap().realm;
                idle_maps::maps()
                    .iter()
                    .find(|m| m.kind == idle_maps::MapKind::Fight && m.required_realm_id == realm.id)
                    .map(|m| &m.name)
            } else {
                None
            };
            json!({
                "id": r.id, "name": r.name, "level": bench.required_level(r, 1), "group": r.group, "event": r.event,
                "ground":ground,
                "icon": ITEMS[&r.outputs[0].code].icon
            })
        })
        .collect();
    let first = idle_crafting::recipes().first().expect("crafting catalog");
    Ok(json!({
        "revision": row.revision, "level": c.level, "energy": c.energy, "bottles": bottles,
        "recipes": recipes, "initial": c.craft_preview(first, 1)?,
    }))
}

pub async fn preview(user: &User, revision: i64, id: u32, quantity: u16) -> laravel::Result<Value> {
    let recipe = idle_crafting::by_id(id).ok_or_else(|| invalid("Không tìm thấy công thức."))?;
    let row = load(user, false).await?;
    if row.revision != revision {
        return Err(laravel::abort(409));
    }
    let c: Character = serde_json::from_value(row.state)?;
    c.craft_preview(recipe, quantity)
}

fn product(code: &str, count: u64) -> Value {
    let meta = &ITEMS[code];
    let gear = idle_combat::by_code(code);
    json!({
        "code": code, "count": count, "icon": meta.icon,
        "name": gear.map(|item| item.name.as_str()).or(meta.name.as_deref()),
        "quality": gear.map(|item| item.quality)
    })
}

impl Character {
    fn workshop(&self) -> Workshop {
        Workshop {
            tinh_hoat_luc: self.energy,
            items: self
                .items
                .iter()
                .filter(|i| !i.locked && !i.equipped && idle_crafting::ingredient_name(&i.code).is_some())
                .map(|i| (i.code.clone(), i.count))
                .collect(),
        }
    }

    fn fits_batch(&self, recipe: &Recipe, quantity: u16, quote: &Quote) -> bool {
        let freed = self
            .items
            .iter()
            .filter(|i| !i.locked && !i.equipped && quote.required.get(&i.code) == Some(&i.count))
            .count();
        let slots = if idle_combat::by_code(&recipe.outputs[0].code).is_some() {
            usize::from(quantity)
        } else {
            usize::from(!self.items.iter().any(|i| i.code == recipe.outputs[0].code))
        };
        self.pending.is_empty() && self.used() + slots <= CAPACITY + freed
    }

    fn craft_preview(&self, recipe: &Recipe, quantity: u16) -> laravel::Result<Value> {
        let bench = self.workshop();
        let mut locked = None;
        let quote = match bench.quote(self.level, recipe.id, quantity) {
            Ok(bill) => bill,
            Err(CraftError::Locked(level)) => {
                locked = Some(level);
                bench.quote(127, recipe.id, quantity).map_err(craft_error)?
            }
            Err(error) => return Err(craft_error(error)),
        };
        let materials: Vec<_> = quote
            .required
            .iter()
            .map(|(code, &count)| {
                let mut item = product(code, count);
                item["have"] = json!(bench.items.get(code).copied().unwrap_or_default());
                item["locked"] = json!(self.items.iter().any(|i| i.code == *code && i.locked));
                if let Some(map) = idle_maps::maps()
                    .iter()
                    .find(|m| idle_maps::material_available(m, code))
                {
                    item["map"] = json!({"id":map.id,"name":map.name});
                }
                item
            })
            .collect();
        let outputs: Vec<_> = recipe
            .outputs
            .iter()
            .map(|o| {
                let mut item = product(&o.code, 1);
                item["chance"] = json!(o.chance);
                item
            })
            .collect();
        Ok(json!({
            "cost": quote.cost, "base": recipe.cost * u64::from(quantity),
            "locked": locked, "materials": materials, "outputs": outputs,
            "fits": self.fits_batch(recipe, quantity, &quote)
        }))
    }

    pub(super) fn craft(&mut self, order: &Order) -> laravel::Result<Value> {
        let recipe = idle_crafting::by_id(order.recipe).ok_or_else(|| invalid("Không tìm thấy công thức."))?;
        let mut bench = self.workshop();
        let quote = bench
            .quote(self.level, recipe.id, order.quantity)
            .map_err(craft_error)?;
        if !self.fits_batch(recipe, order.quantity, &quote) {
            return Err(invalid("Hãy dọn thêm chỗ trong túi trước khi chế tạo."));
        }
        let gained = bench
            .craft(self.level, recipe.id, order.quantity, || rand::random_range(1..=100))
            .map_err(craft_error)?;
        self.energy = bench.tinh_hoat_luc;
        for entry in self.items.iter_mut().filter(|i| !i.locked && !i.equipped) {
            if let Some(count) = quote.required.get(&entry.code) {
                entry.count -= count;
            }
        }
        self.items.retain(|i| i.count > 0);
        let mut products = vec![];
        for (code, count) in gained {
            self.deposit(&code, count)?;
            products.push(product(&code, count));
        }
        if !self.pending.is_empty() {
            return Err(invalid("Túi không đủ chỗ cho thành phẩm."));
        }
        Ok(json!({"products": products, "cost":quote.cost, "consumed":quote.required}))
    }
}

fn craft_error(error: CraftError) -> laravel::Error {
    invalid(match error {
        CraftError::Locked(_) | CraftError::InvalidLevel => "Chưa đủ cấp chế tạo hoặc gia công.",
        CraftError::MissingIngredients => "Chưa đủ nguyên liệu chưa khóa.",
        CraftError::InsufficientEnergy => "Thiếu Tinh Hoạt Lực. Hãy dùng bình để bổ sung.",
        CraftError::InvalidQuantity | CraftError::StockOverflow => "Số lượng không hợp lệ.",
        CraftError::UnknownRecipe | CraftError::InvalidRoll => "Công thức không hợp lệ.",
    })
}
