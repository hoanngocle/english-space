use app::{
    idle_crafting::{self, Workshop},
    idle_inventory::{
        self, Rewards, crafting,
        farming::{Command, status},
        snapshot,
    },
    idle_maps, idle_realms,
    models::User,
};
use laravel::{
    db::{self, col, values},
    testing::prelude::*,
    time::Timestamp,
};
use serde_json::{Value, json};

fn at(offset: i64) -> Timestamp {
    Timestamp::from_millisecond("2026-12-13T16:59:50Z".parse::<Timestamp>().unwrap().as_millisecond() + offset).unwrap()
}
fn command(action: &str, session: i64, map: u32) -> Command {
    Command {
        action: action.into(),
        map,
        session,
        elites: false,
        material: None,
    }
}
async fn save_state(user: &User, data: Value) -> laravel::Result<()> {
    db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .update(values! {state:data})
        .await?;
    Ok(())
}
async fn read_state(user: &User) -> laravel::Result<Value> {
    Ok(db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .value::<Value>("state")
        .await?
        .unwrap())
}
async fn veteran() -> laravel::Result<User> {
    let user = User::factory().create().await?;
    snapshot(&user).await?;
    let mut data = read_state(&user).await?;
    data["level"] = json!(127);
    data["exp"] = json!(idle_realms::by_level(127).unwrap().exp);
    save_state(&user, data).await?;
    Ok(user)
}

#[test]
fn all_formulas_have_an_accessible_material_source_before_crafting() {
    assert_eq!(idle_crafting::raw_sources().len(), 132);
    for r in idle_crafting::recipes() {
        let bench = Workshop::default();
        let level = bench.required_level(r, 1);
        assert_eq!(
            level,
            match r.id {
                1024 => 80,
                1025 => 90,
                _ => r.level,
            }
        );
        let bill = bench.quote(level, r.id, 1).unwrap();
        for code in bill.required.keys() {
            assert!(
                idle_maps::unlocked(level).any(|m| idle_maps::material_available(m, code)),
                "{} missing {code}",
                r.name
            );
        }
    }
    for (code, &level) in idle_crafting::raw_sources() {
        assert!(
            idle_maps::unlocked(level).any(|m| idle_maps::material_available(m, code)),
            "{level}: {code}"
        );
    }
}

#[laravel::test]
async fn older_character_and_in_progress_battle_resume_once(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    snapshot(&user).await?;
    let mut save = read_state(&user).await?;
    save.as_object_mut().unwrap().remove("pill_wins");
    save["items"][0]["count"] = json!(1);
    save["items"][0]["code"] = json!("idle:breakthrough-pill");
    save_state(&user, save).await?;
    status(&user, Some(&command("start", 0, 33))).await?;
    let mut old = read_state(&user).await?;
    old.as_object_mut().unwrap().remove("pill_wins");
    let session = &mut old["farming"];
    for key in ["material", "boss", "first_win", "recent"] {
        session.as_object_mut().unwrap().remove(key);
    }
    for key in ["materials", "collected"] {
        session["totals"].as_object_mut().unwrap().remove(key);
    }
    for key in ["damage", "counter"] {
        session["battle"].as_object_mut().unwrap().remove(key);
    }
    save_state(&user, old).await?;
    app.travel_to(at(286_000));
    let settled = status(&user, None).await?;
    assert_eq!(settled["session"]["totals"]["wins"], 32);
    assert_eq!(settled["session"]["totals"]["materials"], 8);
    assert_eq!(status(&user, None).await?, settled);
    idle_inventory::cultivation::advance(&user, 2).await?;
    let state = read_state(&user).await?;
    assert_eq!(state["level"], 2);
    assert_eq!(state["stone_tenths"], 640);
    assert!(
        !state["items"]
            .as_array()
            .unwrap()
            .iter()
            .any(|i| matches!(i["code"].as_str(), Some("18,1,89,1" | "idle:breakthrough-pill")))
    );
    Ok(())
}

#[laravel::test]
async fn new_player_can_target_ore_and_craft_a_weapon(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let mut hunt = command("start", 0, 33);
    for invalid in ["2,1,1,1", "22,1,1,10", "idle:breakthrough-pill", "22,1,2,1"] {
        hunt.material = Some(invalid.into());
        assert!(status(&user, Some(&hunt)).await.is_err());
    }
    hunt.material = Some("22,1,1,1".into());
    let session = status(&user, Some(&hunt)).await?;
    assert_eq!(session["session"]["material"], "22,1,1,1");
    app.travel_to(at(180000));
    let result = status(&user, Some(&command("stop", 1, 33))).await?;
    assert_eq!(result["session"]["totals"]["collected"], 4);
    let bag = snapshot(&user).await?;
    let bag = idle_inventory::act(
        &user,
        &idle_inventory::Action {
            revision: bag["revision"].as_i64().unwrap(),
            action: "use".into(),
            target: 1,
        },
    )
    .await?;
    let crafted = crafting::submit(
        &user,
        &crafting::Order {
            revision: bag["revision"].as_i64().unwrap(),
            recipe: 101,
            quantity: 1,
        },
    )
    .await?;
    assert_eq!(crafted["cost"], 40);
    assert_eq!(crafted["products"][0]["count"], 1);
    assert_eq!(snapshot(&user).await?["energy"], 460);
    Ok(())
}

#[laravel::test]
async fn boss_requires_last_level_and_settles_once_even_with_two_tabs(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let novice = User::factory().create().await?;
    assert!(status(&novice, Some(&command("boss", 0, 41))).await.is_err());
    let first = status(&novice, Some(&command("boss", 0, 33))).await?;
    assert_eq!(first["session"]["boss"], true);
    app.travel_to(at(30000));
    assert_eq!(status(&novice, None).await?["session"]["reason"], "defeat");
    app.assert_database_count("idle_boss_first_wins", 0).await;
    let user = veteran().await?;
    let op = command("boss", 0, 33);
    let start = status(&user, Some(&op)).await?;
    assert_eq!(start["session"]["enemy"]["name"], "Bạch Hổ Một Mắt");
    assert_eq!(status(&user, Some(&op)).await?, start);
    assert!(status(&user, Some(&command("stop", 1, 33))).await.is_err());
    let end = 30000 + start["session"]["duration"].as_i64().unwrap();
    app.travel_to(at(end - 1));
    assert_eq!(snapshot(&user).await?["stoneTenths"], 0);
    app.travel_to(at(end));
    let (a, b) = tokio::try_join!(status(&user, None), status(&user, None))?;
    assert_eq!(a, b);
    assert_eq!(a["session"]["reason"], "victory");
    assert_eq!(a["session"]["firstWin"], true);
    assert!(a["session"]["totals"]["gear"].as_u64().unwrap() >= 1);
    assert!(a["session"]["totals"]["crystals"].as_u64().unwrap() >= 1);
    let bag = snapshot(&user).await?;
    assert!(bag["bossId"].is_null());
    assert_eq!(bag["stoneTenths"], 80);
    let replay = command("boss", a["session"]["id"].as_i64().unwrap(), 33);
    status(&user, Some(&replay)).await?;
    app.travel_to(at(end + 86_400_000));
    let next = status(&user, None).await?;
    assert_eq!(next["session"]["firstWin"], false);
    assert_eq!(snapshot(&user).await?["stoneTenths"], 160);
    app.assert_database_count("idle_boss_first_wins", 1).await;
    let url = "/api/tu-tien/treo-may";
    app.post(url)
        .acting_as(&user)
        .header("Accept", "application/json")
        .json(json!({
            "action":"boss","session":next["session"]["id"],"map":33,"elites":false
        }))
        .await
        .assert_ok()
        .assert_json_path("session.boss", true);
    app.travel_to(at(end + 86_410_000));
    assert_eq!(status(&user, None).await?["session"]["firstWin"], true);
    app.assert_database_count("idle_boss_first_wins", 2).await;
    Ok(())
}

#[laravel::test]
async fn failed_boss_payout_rolls_back_then_full_bag_keeps_overflow(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = veteran().await?;
    idle_inventory::settle_farm(
        &user,
        "fill",
        &Rewards {
            items: [("2,1,1,1".into(), 98)].into(),
            ..Default::default()
        },
    )
    .await?;
    status(&user, Some(&command("boss", 0, 33))).await?;
    let data = read_state(&user).await?;
    let mut broken = data.clone();
    broken["farming"]["battle"]["rewards"]["items"]["missing"] = json!(1);
    save_state(&user, broken).await?;
    app.travel_to(at(10000));
    assert!(status(&user, None).await.is_err());
    app.assert_database_count("idle_boss_first_wins", 0).await;
    save_state(&user, data).await?;
    let paid = status(&user, None).await?;
    assert_eq!(paid["used"], 100);
    assert!(paid["pending"].as_u64().unwrap() >= 1);
    assert_eq!(paid, status(&user, None).await?);
    app.assert_database_count("idle_boss_first_wins", 1).await;
    Ok(())
}

async fn bag_action(user: &User, bag: &Value, action: &str, target: u64) -> laravel::Result<Value> {
    idle_inventory::act(
        user,
        &idle_inventory::Action {
            revision: bag["revision"].as_i64().unwrap(),
            action: action.into(),
            target,
        },
    )
    .await
}

async fn sell_drops(user: &User, mut bag: Value) -> laravel::Result<Value> {
    for quality in 3..=5 {
        if bag["items"]
            .as_array()
            .unwrap()
            .iter()
            .any(|i| i["equipped"] == false && i["quality"] == quality && i["saleTenths"].is_number())
        {
            bag = bag_action(user, &bag, "sellQuality", quality).await?;
        }
    }
    Ok(bag)
}

// Only the clock is advanced. No direct updates, grants or predetermined drops.
#[laravel::test]
async fn fresh_character_can_craft_every_pill_and_enter_the_last_realm(app: Application) -> laravel::Result<()> {
    use idle_inventory::{cultivation, shop};
    let offers: Vec<Value> =
        serde_json::from_str(include_str!("../database/content/progression/idle-shop.v1.json")).unwrap();
    let mut time = 0;
    app.travel_to(at(time));
    app.freeze_time();
    let user = User::factory().create().await?;
    let mut bag = snapshot(&user).await?;
    let mut tier = 0;
    for realm in &idle_realms::realms()[..31] {
        let map = idle_maps::unlocked(realm.level_from)
            .find(|m| m.kind == idle_maps::MapKind::Fight && m.required_realm_id == realm.id)
            .unwrap();
        let next = idle_realms::by_level(realm.level_to + 1).unwrap();
        let recipe = idle_crafting::pill_for(next.realm.id).unwrap();
        let quote = Workshop::default().quote(realm.level_from, recipe.id, 1).unwrap();
        let required = quote.required.values().sum::<u64>() * idle_inventory::farming::WINS_PER_MATERIAL;
        let desired = match realm.level_from {
            91.. => 10,
            61.. => 7,
            31.. => 4,
            _ => 0,
        };
        if tier != desired {
            tier = desired;
            for offer in offers
                .iter()
                .filter(|o| o["tier"] == tier && o["quality"] == 3 && o["setName"].is_null())
            {
                let code = offer["code"].as_str().unwrap();
                shop::buy(
                    &user,
                    &shop::Order {
                        operation: format!("equip-{code}"),
                        code: code.into(),
                        quantity: 1,
                        total: offer["price"].as_u64().unwrap(),
                    },
                )
                .await?;
                bag = snapshot(&user).await?;
                let id = bag["items"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .find(|i| i["code"] == code)
                    .unwrap()["id"]
                    .as_u64()
                    .unwrap();
                bag = bag_action(&user, &bag, "equip", id).await?;
            }
            assert_eq!(
                bag["items"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .filter(|i| i["equipped"] == true)
                    .count(),
                10
            );
        }
        let mut wins = 0;
        for _ in 0..20 {
            let previous = status(&user, None).await?["session"]["id"].as_i64().unwrap_or_default();
            let start = status(&user, Some(&command("start", previous, map.id))).await?;
            time += if realm.id == 1 { 286_000 } else { 21_600_000 };
            app.travel_to(at(time));
            let end = status(
                &user,
                Some(&command("stop", start["session"]["id"].as_i64().unwrap(), map.id)),
            )
            .await?;
            wins += end["session"]["totals"]["wins"].as_u64().unwrap();
            bag = sell_drops(&user, snapshot(&user).await?).await?;
            if wins >= required && bag["exp"].as_i64().unwrap() >= next.exp {
                break;
            }
        }
        assert!(wins >= required, "cannot farm {}", realm.name);
        while bag["energy"].as_u64().unwrap() < quote.cost {
            let bottle = bag["items"]
                .as_array()
                .unwrap()
                .iter()
                .find(|i| i["kind"] == "consumable");
            if let Some(bottle) = bottle {
                bag = bag_action(&user, &bag, "drink", bottle["id"].as_u64().unwrap()).await?;
            } else {
                shop::buy(
                    &user,
                    &shop::Order {
                        operation: format!("tonics-{}", realm.id),
                        code: "18,1,89,1".into(),
                        quantity: 10,
                        total: 400,
                    },
                )
                .await?;
                bag = snapshot(&user).await?;
            }
        }
        crafting::submit(
            &user,
            &crafting::Order {
                revision: bag["revision"].as_i64().unwrap(),
                recipe: recipe.id,
                quantity: 1,
            },
        )
        .await?;
        cultivation::advance(&user, next.realm.id).await?;
        bag = snapshot(&user).await?;
        assert_eq!(bag["realm"], next.realm.name);
        while let Some(item) = bag["items"]
            .as_array()
            .unwrap()
            .iter()
            .find(|i| i["kind"] == "material")
        {
            bag = bag_action(&user, &bag, "discard", item["id"].as_u64().unwrap()).await?;
        }
    }
    assert_eq!(bag["level"], 127);
    assert_eq!(cultivation::summary(&user).await?["target"], Value::Null);
    Ok(())
}
