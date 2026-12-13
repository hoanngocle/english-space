use app::idle_inventory::{Action, Rewards, act, cultivation, equipment::snapshot, settle_farm};
use app::{idle_combat, idle_realms, models::User};
use laravel::testing::prelude::*;
use serde_json::{Value, json};

const PAGE: &str = "/tu-tien/trang-bi";
const WEAPON: &str = "2,1,2,1";
const STONE: &str = "18,1,1,1";

fn action(revision: i64, action: &str, target: u64) -> Action {
    Action {
        revision,
        action: action.into(),
        target,
    }
}

fn loot(stones: u64, items: &[(&str, u64)]) -> Rewards {
    Rewards {
        stones,
        items: items.iter().map(|&(k, v)| (k.to_owned(), v)).collect(),
        ..Default::default()
    }
}

fn id(item: &Value) -> u64 {
    item["id"].as_u64().unwrap()
}

#[laravel::test]
async fn equipment_requires_login_and_updates_only_the_owned_copy(app: Application) -> laravel::Result<()> {
    app.get(PAGE).await.assert_redirect();
    app.post(PAGE)
        .json(json!(action(0, "equip", 1)))
        .await
        .assert_unauthorized();
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    settle_farm(&user, "start", &loot(100, &[(WEAPON, 2), (STONE, 2)])).await?;
    let start = snapshot(&user).await?;
    let first = id(&start["pieces"][0]);
    let second = id(&start["pieces"][1]);
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Idle/Equipment")
        .has_count("equipment.pieces", 2)
        .has_count("equipment.crystals", 12)
        .equals("equipment.pieces.0.upgrade.spiritStones", 20);
    assert_eq!(start["slotIcons"].as_object().unwrap().len(), 10);
    assert_eq!(start["sets"].as_object().unwrap().len(), 15);
    for (revision, op, target) in [(0, "equip", first), (0, "sell", first), (-1, "merge", 1)] {
        app.post(PAGE)
            .acting_as(&other)
            .json(json!(action(revision, op, target)))
            .await
            .assert_unprocessable();
    }
    app.post(PAGE)
        .acting_as(&user)
        .json(json!(action(1, "equip", first)))
        .await
        .assert_redirect();
    let worn = snapshot(&user).await?;
    assert_eq!(start["pieces"][0]["after"], worn["stats"]);
    for _ in 0..2 {
        app.post(PAGE)
            .acting_as(&user)
            .json(json!(action(2, "upgrade", first)))
            .await
            .assert_redirect();
    }
    let upgraded = snapshot(&user).await?;
    assert_eq!(upgraded["stats"], worn["pieces"][0]["upgrade"]["after"]);
    assert_eq!(upgraded["stoneTenths"], 800);
    assert_eq!(upgraded["crystals"][0]["count"], 1);
    assert_eq!(upgraded["revision"], 3);
    assert!(act(&user, &action(2, "upgrade", second)).await.is_err());
    act(&user, &action(3, "equip", second)).await?;
    let changed = snapshot(&user).await?;
    assert_eq!(changed["stats"], upgraded["pieces"][1]["after"]);
    assert_eq!(changed["pieces"][0]["equipped"], false);
    assert_eq!(changed["pieces"][0]["enhancement"], 1);
    assert_eq!(changed["pieces"][1]["enhancement"], 0);
    act(&user, &action(4, "unequip", second)).await?;
    assert_eq!(snapshot(&user).await?["stats"], start["stats"]);
    assert_eq!(snapshot(&other).await?["revision"], 0);
    Ok(())
}

#[laravel::test]
async fn set_preview_includes_unlocking_and_losing_thresholds(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut reward = loot(
        0,
        &[
            ("4,10,1,10", 1),
            ("4,11,1,10", 1),
            ("alt:4,7,2,10", 1),
            (&app::idle_crafting::pill_for(2).unwrap().outputs[0].code, 1),
            (&app::idle_crafting::pill_for(3).unwrap().outputs[0].code, 1),
        ],
    );
    reward.exp = idle_realms::by_level(11).unwrap().exp as u64;
    settle_farm(&user, "set", &reward).await?;
    let start = snapshot(&user).await?;
    assert!(start["pieces"][0]["after"].is_null());
    assert!(act(&user, &action(1, "equip", id(&start["pieces"][0]))).await.is_err());
    cultivation::advance(&user, 2).await?;
    cultivation::advance(&user, 3).await?;
    let mut state = snapshot(&user).await?;
    for (revision, index) in [(3, 0), (4, 2), (5, 1)] {
        let item = &state["pieces"][index];
        assert!(item["icon"].is_string());
        act(&user, &action(revision, "equip", id(item))).await?;
        let next = snapshot(&user).await?;
        assert_eq!(next["stats"], item["after"]);
        state = next;
    }
    assert_eq!(state["stats"]["attack"], 111);
    assert_eq!(state["stats"]["defense"], 57);
    assert_eq!(state["pieces"][1]["after"]["attack"], 104);
    Ok(())
}

#[laravel::test]
async fn enhancing_to_sixteen_spends_exact_amounts_and_stops(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut reward = loot(30_000, &[("2,1,191,10", 1)]);
    for grade in 1..=12 {
        reward
            .items
            .insert(format!("18,1,1,{grade}"), if grade == 12 { 20 } else { 1 });
    }
    settle_farm(&user, "materials", &reward).await?;
    let item = id(&snapshot(&user).await?["pieces"][0]);
    for rank in 1..=16 {
        act(&user, &action(rank, "upgrade", item)).await?;
    }
    let end = snapshot(&user).await?;
    assert_eq!(end["pieces"][0]["enhancement"], 16);
    assert!(end["pieces"][0]["upgrade"].is_null());
    assert_eq!(end["stoneTenths"], 800);
    assert_eq!(end["crystals"][11]["count"], 5);
    assert!(act(&user, &action(17, "upgrade", item)).await.is_err());
    assert_eq!(snapshot(&user).await?, end);
    Ok(())
}

#[laravel::test]
async fn locked_stones_missing_costs_and_auxiliary_slots_cannot_be_used(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    settle_farm(&user, "one", &loot(19, &[(STONE, 3), (WEAPON, 1), ("1,12,50,4", 1)])).await?;
    let state = snapshot(&user).await?;
    let item = id(&state["pieces"][0]);
    let bag = app::idle_inventory::snapshot(&user).await?;
    let entry = |code: &str| {
        id(bag["items"]
            .as_array()
            .unwrap()
            .iter()
            .find(|i| i["code"] == code)
            .unwrap())
    };
    assert!(act(&user, &action(1, "equip", entry("1,12,50,4"))).await.is_err());
    assert!(act(&user, &action(1, "upgrade", item)).await.is_err());
    assert_eq!(snapshot(&user).await?, state);
    settle_farm(&user, "two", &loot(1, &[])).await?;
    act(&user, &action(2, "lock", entry(STONE))).await?;
    assert!(act(&user, &action(3, "upgrade", item)).await.is_err());
    assert!(act(&user, &action(3, "merge", 1)).await.is_err());
    act(&user, &action(3, "lock", entry(STONE))).await?;
    for grade in [0, 12, 13] {
        assert!(act(&user, &action(4, "merge", grade)).await.is_err());
    }
    let merge = action(4, "merge", 1);
    act(&user, &merge).await?;
    act(&user, &merge).await?;
    let merged = snapshot(&user).await?;
    assert_eq!(merged["crystals"][0]["count"], 0);
    assert_eq!(merged["crystals"][1]["count"], 1);
    assert_eq!(merged["stoneTenths"], 200);
    assert!(act(&user, &action(5, "upgrade", item)).await.is_err());
    assert_eq!(snapshot(&user).await?, merged);
    Ok(())
}

#[laravel::test]
async fn full_bag_can_reuse_a_consumed_stack_but_cannot_overflow(_app: Application) -> laravel::Result<()> {
    for amount in [3, 4] {
        let user = User::factory().create().await?;
        let bag = app::idle_inventory::snapshot(&user).await?;
        let remaining = bag["capacity"].as_u64().unwrap() - bag["used"].as_u64().unwrap() - 1;
        settle_farm(&user, "full", &loot(0, &[(WEAPON, remaining), ("18,1,1,11", amount)])).await?;
        assert_eq!(snapshot(&user).await?["full"], true);
        let result = act(&user, &action(1, "merge", 11)).await;
        let state = snapshot(&user).await?;
        assert_eq!(result.is_ok(), amount == 3);
        assert_eq!(state["crystals"][10]["count"], if amount == 3 { 0 } else { 4 });
        assert_eq!(state["crystals"][11]["count"], u64::from(amount == 3));
    }
    Ok(())
}

#[test]
fn every_supported_equipment_icon_is_available() {
    let items: Value =
        serde_json::from_str(include_str!("../database/content/progression/idle-inventory.v1.json")).unwrap();
    let mut paths = std::collections::HashSet::new();
    for item in idle_combat::items().iter().filter(|i| i.is_main_slot()) {
        for code in &item.codes {
            paths.insert(items[code]["icon"].as_str().expect(code));
        }
    }
    for path in paths {
        assert!(
            std::path::Path::new("public")
                .join(path.trim_start_matches('/'))
                .is_file(),
            "{path}"
        );
    }
}
