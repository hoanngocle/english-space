use std::collections::{BTreeMap, HashMap};
use std::sync::LazyLock;

use serde::{Deserialize, Serialize};

use crate::idle_realms;

#[derive(Deserialize)]
struct Catalog {
    energy: String,
    ingredients: HashMap<String, String>,
    recipes: Vec<Recipe>,
}

#[derive(Deserialize)]
struct Pill {
    realm: usize,
    name: String,
    code: String,
    cost: u64,
    ingredients: Vec<Ingredient>,
}

const PILL_BASE: u32 = 10_000;

pub fn pill_for(realm: usize) -> Option<&'static Recipe> {
    idle_realms::by_id(realm)?;
    by_id(PILL_BASE + realm as u32).filter(|r| r.group == "pill")
}

#[derive(Deserialize, Serialize)]
pub struct Recipe {
    pub id: u32,
    pub name: String,
    pub group: String,
    pub level: usize,
    pub cost: u64,
    pub event: bool,
    pub ingredients: Vec<Ingredient>,
    pub outputs: Vec<Product>,
    #[serde(skip_serializing)]
    pub source_ids: Vec<u32>,
}

#[derive(Deserialize, Serialize)]
pub struct Ingredient {
    pub code: String,
    pub count: u64,
}

#[derive(Deserialize, Serialize)]
pub struct Product {
    pub code: String,
    pub chance: u8,
}

static CATALOG: LazyLock<Catalog> = LazyLock::new(|| {
    let mut catalog: Catalog =
        serde_json::from_str(include_str!("../database/content/progression/idle-crafting.v1.json"))
            .expect("valid idle crafting catalog");
    let pills: Vec<Pill> = serde_json::from_str(include_str!("../database/content/progression/idle-pills.v1.json"))
        .expect("valid breakthrough recipes");
    for pill in pills {
        let source = idle_realms::by_id(pill.realm - 1).expect("previous realm");
        for input in &pill.ingredients {
            // Some powders had no consumer in the original catalog.
            let process = catalog
                .recipes
                .iter()
                .find(|r| r.group == "material" && r.outputs[0].code == input.code)
                .expect("pill ingredient has a processing recipe");
            catalog
                .ingredients
                .entry(input.code.clone())
                .or_insert_with(|| process.name.clone());
        }
        let id = PILL_BASE + pill.realm as u32;
        catalog.recipes.push(Recipe {
            id,
            name: pill.name,
            group: "pill".into(),
            level: source.level_from,
            cost: pill.cost,
            event: false,
            ingredients: pill.ingredients,
            outputs: vec![Product {
                code: pill.code,
                chance: 100,
            }],
            source_ids: vec![id],
        });
    }
    for recipe in &mut catalog.recipes {
        recipe.cost = recipe.cost.min(100) + recipe.cost.saturating_sub(100).div_ceil(10);
    }
    catalog
});

static RECIPES: LazyLock<HashMap<u32, &'static Recipe>> = LazyLock::new(|| {
    recipes()
        .iter()
        .flat_map(|r| r.source_ids.iter().map(move |&id| (id, r)))
        .collect()
});

static PROCESSING: LazyLock<HashMap<&'static str, &'static Recipe>> = LazyLock::new(|| {
    recipes()
        .iter()
        .filter(|r| r.outputs.len() == 1 && CATALOG.ingredients.contains_key(&r.outputs[0].code))
        .map(|r| (r.outputs[0].code.as_str(), r))
        .collect()
});

pub fn energy_name() -> &'static str {
    &CATALOG.energy
}

pub fn recipes() -> &'static [Recipe] {
    &CATALOG.recipes
}

pub fn by_id(id: u32) -> Option<&'static Recipe> {
    RECIPES.get(&id).copied()
}

pub fn ingredient_name(code: &str) -> Option<&'static str> {
    CATALOG.ingredients.get(code).map(String::as_str)
}

/// Raw inputs are grouped by the first recipe using them. Later grounds of
/// the same ten-level band also supply them, so returning is always possible.
pub fn raw_sources() -> &'static BTreeMap<String, usize> {
    static SOURCES: LazyLock<BTreeMap<String, usize>> = LazyLock::new(|| {
        let mut levels = BTreeMap::new();
        for recipe in recipes() {
            for ingredient in &recipe.ingredients {
                if !PROCESSING.contains_key(ingredient.code.as_str()) {
                    let level = levels.entry(ingredient.code.clone()).or_insert(recipe.level);
                    *level = (*level).min(recipe.level);
                }
            }
        }
        levels
    });
    &SOURCES
}

pub type Stock = BTreeMap<String, u64>;

#[derive(Debug, Default, Clone, PartialEq, Eq, Deserialize, Serialize)]
pub struct Workshop {
    pub tinh_hoat_luc: u64,
    pub items: Stock,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Quote {
    pub cost: u64,
    pub required: Stock,
    pub missing: Stock,
}

#[derive(Debug, PartialEq, Eq)]
pub enum CraftError {
    UnknownRecipe,
    InvalidLevel,
    InvalidQuantity,
    Locked(usize),
    MissingIngredients,
    InsufficientEnergy,
    InvalidRoll,
    StockOverflow,
}

impl Workshop {
    /// Prepared inputs can be used even before their processing recipe unlocks.
    pub fn required_level(&self, recipe: &Recipe, quantity: u16) -> usize {
        recipe
            .ingredients
            .iter()
            .filter(|input| self.items.get(&input.code).copied().unwrap_or(0) < input.count * u64::from(quantity))
            .filter_map(|input| PROCESSING.get(input.code.as_str()))
            .fold(recipe.level, |level, process| level.max(process.level))
    }

    pub fn quote(&self, level: usize, id: u32, quantity: u16) -> Result<Quote, CraftError> {
        let recipe = by_id(id).ok_or(CraftError::UnknownRecipe)?;
        if idle_realms::by_level(level).is_none() {
            return Err(CraftError::InvalidLevel);
        }
        let required_level = self.required_level(recipe, quantity);
        if level < required_level {
            return Err(CraftError::Locked(required_level));
        }
        if quantity == 0 {
            return Err(CraftError::InvalidQuantity);
        }
        let quantity = u64::from(quantity);
        let mut cost = recipe.cost * quantity;
        let mut required = Stock::new();
        for input in &recipe.ingredients {
            let need = input.count * quantity;
            let used = required.get(&input.code).copied().unwrap_or_default();
            let available = self
                .items
                .get(&input.code)
                .copied()
                .unwrap_or_default()
                .saturating_sub(used);
            let shortage = need.saturating_sub(available);
            // The catalog has a single processing step before the final recipe.
            if shortage > 0
                && let Some(process) = PROCESSING.get(input.code.as_str())
            {
                if level < process.level {
                    return Err(CraftError::Locked(process.level));
                }
                if available > 0 {
                    *required.entry(input.code.clone()).or_default() += available;
                }
                cost += process.cost * shortage;
                for raw in &process.ingredients {
                    *required.entry(raw.code.clone()).or_default() += raw.count * shortage;
                }
            } else {
                *required.entry(input.code.clone()).or_default() += need;
            }
        }
        let mut missing = Stock::new();
        for (code, &count) in &required {
            let have = self.items.get(code).copied().unwrap_or_default();
            if count > have {
                missing.insert(code.clone(), count - have);
            }
        }
        Ok(Quote {
            cost,
            required,
            missing,
        })
    }

    /// Supply an independent server-side roll in 1..=100 for each random product.
    pub fn craft(
        &mut self,
        level: usize,
        id: u32,
        quantity: u16,
        mut roll: impl FnMut() -> u8,
    ) -> Result<Stock, CraftError> {
        let quote = self.quote(level, id, quantity)?;
        if !quote.missing.is_empty() {
            return Err(CraftError::MissingIngredients);
        }
        if self.tinh_hoat_luc < quote.cost {
            return Err(CraftError::InsufficientEnergy);
        }
        let recipe = by_id(id).ok_or(CraftError::UnknownRecipe)?;
        let mut gained = Stock::new();
        for _ in 0..quantity {
            let draw = if recipe.outputs.len() == 1 { 1 } else { roll() };
            if !(1..=100).contains(&draw) {
                return Err(CraftError::InvalidRoll);
            }
            let mut limit = 0;
            let product = recipe
                .outputs
                .iter()
                .find(|output| {
                    limit += output.chance;
                    draw <= limit
                })
                .ok_or(CraftError::InvalidRoll)?;
            *gained.entry(product.code.clone()).or_default() += 1;
        }
        for (code, &count) in &gained {
            if self
                .items
                .get(code)
                .is_some_and(|have| have.checked_add(count).is_none())
            {
                return Err(CraftError::StockOverflow);
            }
        }
        self.tinh_hoat_luc -= quote.cost;
        for (code, count) in quote.required {
            let remaining = self.items[&code] - count;
            if remaining == 0 {
                self.items.remove(&code);
            } else {
                self.items.insert(code, remaining);
            }
        }
        for (code, count) in &gained {
            *self.items.entry(code.clone()).or_default() += count;
        }
        Ok(gained)
    }
}
