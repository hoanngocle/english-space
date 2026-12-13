use std::collections::HashSet;

use app::idle_combat;
use app::idle_crafting::{CraftError, Stock, Workshop, by_id, energy_name, ingredient_name, recipes};

const ORE: &str = "22,1,1,1";
const BAR: &str = "22,1,2,1";

fn workshop(energy: u64, items: &[(&str, u64)]) -> Workshop {
    Workshop {
        tinh_hoat_luc: energy,
        items: items.iter().map(|&(code, count)| (code.to_owned(), count)).collect(),
    }
}

#[test]
fn catalog_resolves_variants_and_all_recipes_can_be_crafted() {
    assert_eq!(energy_name(), "Tinh Hoạt Lực");
    assert_eq!(recipes().len(), 538 + 31);
    assert_eq!(recipes().iter().filter(|r| r.event).count(), 17);
    assert_eq!(by_id(141).unwrap().id, 101);
    let mut ids = HashSet::new();
    let mut processed = HashSet::new();
    for r in recipes() {
        assert_eq!(r.source_ids[0], r.id);
        for &id in &r.source_ids {
            assert!(ids.insert(id));
            assert_eq!(by_id(id).unwrap().id, r.id);
        }
        assert_eq!(r.outputs.iter().map(|o| u32::from(o.chance)).sum::<u32>(), 100);
        for output in &r.outputs {
            if ingredient_name(&output.code).is_some() {
                assert_eq!(r.outputs.len(), 1);
                assert!(processed.insert(&output.code));
            }
            if matches!(r.group.as_str(), "weapon" | "armor" | "jewelry") {
                let item = idle_combat::by_code(&output.code).unwrap();
                assert_eq!(item.codes[0], output.code);
            }
        }
        assert!(!r.ingredients.is_empty());
        let mut bench = workshop(r.cost, &[]);
        for input in &r.ingredients {
            assert!(ingredient_name(&input.code).is_some());
            assert!(input.count > 0);
            assert!(bench.items.insert(input.code.clone(), input.count).is_none());
        }
        let result = bench.craft(r.level, r.id, 1, || 100).unwrap();
        assert_eq!(result.values().sum::<u64>(), 1);
        assert_eq!(bench.items, result);
        assert_eq!(bench.tinh_hoat_luc, 0);
    }
    assert_eq!(ids.len(), 1689 + 31);
    for r in recipes() {
        let bill = Workshop::default().quote(127, r.id, 1).unwrap();
        assert!(!bill.missing.is_empty());
        assert!(bill.missing.keys().all(|code| !processed.contains(code)));
    }
}

#[test]
fn auto_processing_only_charges_for_missing_bars() {
    for (bars, cost) in [(0, 40), (2, 30), (4, 20), (5, 20)] {
        let mut bench = workshop(40, &[(ORE, 4)]);
        if bars > 0 {
            bench.items.insert(BAR.into(), bars);
        }
        let bill = bench.quote(1, 101, 1).unwrap();
        assert_eq!(bill.cost, cost);
        assert!(bill.missing.is_empty());
        let made = bench.craft(1, 101, 1, || 80).unwrap();
        assert_eq!(made["2,1,2,1"], 1);
        assert_eq!(bench.tinh_hoat_luc, 40 - cost);
        assert_eq!(bench.items.get(ORE).copied().unwrap_or(0), bars.min(4));
        assert_eq!(bench.items.get(BAR).copied().unwrap_or(0), bars.saturating_sub(4));
    }
}

#[test]
fn manual_and_automatic_processing_share_the_same_pool() {
    let mut bench = workshop(80, &[(ORE, 8)]);
    bench.craft(1, 1, 3, || panic!("processing is deterministic")).unwrap();
    assert_eq!(bench.tinh_hoat_luc, 65);
    assert_eq!(bench.quote(1, 101, 2).unwrap().cost, 65);
    let mut rolls = [80, 81].into_iter();
    let made = bench.craft(1, 101, 2, || rolls.next().unwrap()).unwrap();
    assert_eq!(made["2,1,2,1"], 1);
    assert_eq!(made["2,1,182,1"], 1);
    assert_eq!(bench.items, made);
    assert_eq!(bench.tinh_hoat_luc, 0);
}

#[test]
fn three_quality_tiers_keep_their_original_odds() {
    let mut bench = workshop(17_000, &[("22,1,2,3", 400), ("22,1,2,2", 500)]);
    let mut rolls = 1..=100;
    let made = bench.craft(21, 103, 100, || rolls.next().unwrap()).unwrap();
    assert_eq!(made["2,1,4,3"], 76);
    assert_eq!(made["2,1,184,3"], 20);
    assert_eq!(made["2,1,544,3"], 4);
}

#[test]
fn locked_processing_requires_prepared_materials() {
    let mut bench = workshop(1, &[("22,1,10,9", 2), ("22,1,10,8", 1)]);
    assert_eq!(bench.quote(30, 1024, 1).unwrap().cost, 1);
    bench.items.clear();
    assert_eq!(bench.quote(30, 1024, 1), Err(CraftError::Locked(80)));
    assert_eq!(bench.quote(10, 102, 1), Err(CraftError::Locked(11)));
    assert_eq!(bench.quote(128, 101, 1), Err(CraftError::InvalidLevel));
    assert_eq!(bench.quote(1, 0, 1), Err(CraftError::UnknownRecipe));
    assert_eq!(bench.quote(1, 101, 0), Err(CraftError::InvalidQuantity));
}

#[test]
fn failed_batches_never_change_inventory_or_energy() {
    let short = workshop(79, &[(ORE, 7)]);
    assert_eq!(short.quote(1, 101, 2).unwrap().missing, Stock::from([(ORE.into(), 1)]));
    for (before, second_roll, error) in [
        (short, 100, CraftError::MissingIngredients),
        (workshop(79, &[(ORE, 8)]), 100, CraftError::InsufficientEnergy),
        (workshop(80, &[(ORE, 8)]), 0, CraftError::InvalidRoll),
        (workshop(80, &[(ORE, 8)]), 101, CraftError::InvalidRoll),
        (
            workshop(80, &[(ORE, 8), ("2,1,182,1", u64::MAX)]),
            100,
            CraftError::StockOverflow,
        ),
    ] {
        let mut bench = before.clone();
        let mut rolls = [1, second_roll].into_iter();
        assert_eq!(bench.craft(1, 101, 2, || rolls.next().unwrap()), Err(error));
        assert_eq!(bench, before);
    }
}
