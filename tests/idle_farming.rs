use app::idle_inventory::{
    Rewards,
    farming::{Command, status},
    settle_farm, snapshot,
};
use app::models::User;
use laravel::db::{self, col, values};
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use serde_json::{Value, json};

fn cmd(action: &str, session: i64, map: u32) -> Command {
    Command {
        action: action.into(),
        session,
        map,
        elites: false,
        material: None,
    }
}

fn at(ms: i64) -> Timestamp {
    Timestamp::from_millisecond("2026-12-13T16:59:58Z".parse::<Timestamp>().unwrap().as_millisecond() + ms).unwrap()
}

async fn state(user: &User) -> laravel::Result<Value> {
    Ok(db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .value::<Value>("state")
        .await?
        .unwrap())
}

async fn save(user: &User, data: Value) -> laravel::Result<()> {
    db::table("idle_characters")
        .filter(col("user_id").eq(user.id))
        .update(values! {state:data})
        .await?;
    Ok(())
}

#[laravel::test]
async fn fresh_account_can_hunt_buy_and_equip_before_the_first_breakthrough(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let start = status(&user, Some(&cmd("start", 0, 33))).await?;
    let duration = start["session"]["duration"].as_i64().unwrap();
    app.travel_to(at(32 * duration + 31 * 2000));
    let end = status(&user, Some(&cmd("stop", 1, 33))).await?;
    assert_eq!(end["session"]["totals"]["wins"], 32);
    let bag = snapshot(&user).await?;
    assert_eq!(bag["exp"], 32);
    assert_eq!(bag["stoneTenths"], 640);
    assert_eq!(bag["level"], 1);
    app.post("/tu-tien/cua-hang")
        .acting_as(&user)
        .json(json!({"operation":"first-weapon","code":"2,1,1,1","quantity":1,"total":40}))
        .await
        .assert_redirect();
    let purchased = snapshot(&user).await?;
    assert_eq!(purchased["stoneTenths"], 240);
    let weapon = purchased["items"].as_array().unwrap().last().unwrap();
    assert_eq!(weapon["code"], "2,1,1,1");
    app.post("/tu-tien/trang-bi")
        .acting_as(&user)
        .json(json!({"revision":purchased["revision"],"action":"equip","target":weapon["id"]}))
        .await
        .assert_redirect();
    let equipped = snapshot(&user).await?;
    assert!(equipped["power"].as_u64().unwrap() > bag["power"].as_u64().unwrap());
    let progress = app::idle_inventory::cultivation::summary(&user).await?;
    assert_eq!(progress["target"]["exp"], 32);
    assert_eq!(progress["grounds"], json!(["Ngọa Hổ Lĩnh"]));
    assert_eq!(progress["pills"], 0);
    app.post("/tu-tien/dot-pha")
        .acting_as(&user)
        .json(json!({"realm_id":2}))
        .await
        .assert_unprocessable()
        .assert_invalid_messages(&[("realm_id", "Dẫn Khí Đan")]);
    assert_eq!(snapshot(&user).await?, equipped);
    assert_eq!(end["session"]["totals"]["materials"], 8);
    assert_eq!(progress["target"]["pill"], "Dẫn Khí Đan");
    app.post("/tu-tien/che-tao/dung-binh")
        .acting_as(&user)
        .json(json!({"revision":equipped["revision"],"action":"drink","target":equipped["items"][0]["id"]}))
        .await
        .assert_redirect();
    let ready = snapshot(&user).await?;
    let craft = json!({"revision":ready["revision"],"recipe":progress["target"]["recipe"],"quantity":1});
    for _ in 0..2 {
        app.post("/tu-tien/che-tao")
            .acting_as(&user)
            .json(craft.clone())
            .await
            .assert_redirect();
    }
    assert_eq!(snapshot(&user).await?["energy"], 470);
    assert_eq!(app::idle_inventory::cultivation::summary(&user).await?["pills"], 1);
    app.post("/tu-tien/dot-pha")
        .acting_as(&user)
        .json(json!({"realm_id":2}))
        .await
        .assert_redirect();
    let next = app::idle_inventory::cultivation::summary(&user).await?;
    assert_eq!(next["grounds"], json!(["Ngọa Hổ Lĩnh", "Dẫn Linh Khê"]));
    assert_eq!(next["target"]["pill"], "Trúc Cơ Đan");
    assert_eq!(next["pills"], 0);
    Ok(())
}

#[laravel::test]
async fn starter_bottle_and_three_hunting_grounds_reach_kim_dan(app: Application) -> laravel::Result<()> {
    use app::idle_inventory::{Action, act, crafting, cultivation};

    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let initial = snapshot(&user).await?;
    act(
        &user,
        &Action {
            revision: 0,
            action: "use".into(),
            target: initial["items"][0]["id"].as_u64().unwrap(),
        },
    )
    .await?;
    let mut time = 0;
    for (map, realm, min_wins) in [(33, 2, 20), (41, 3, 32), (52, 4, 28)] {
        let mut wins = 0;
        let mut bag = snapshot(&user).await?;
        let threshold = app::idle_realms::by_id(realm).unwrap().level_from;
        let exp = app::idle_realms::by_level(threshold).unwrap().exp as u64;
        for _ in 0..40 {
            if wins >= min_wins && bag["exp"].as_u64().unwrap() >= exp {
                break;
            }
            if bag["used"] == 100 {
                for quality in 3..=5 {
                    if bag["items"].as_array().unwrap().iter().any(|i| i["quality"] == quality) {
                        bag = act(
                            &user,
                            &Action {
                                revision: bag["revision"].as_i64().unwrap(),
                                action: "sellQuality".into(),
                                target: quality,
                            },
                        )
                        .await?;
                    }
                }
            }
            let previous = status(&user, None).await?["session"]["id"].as_i64().unwrap_or(0);
            let start = status(&user, Some(&cmd("start", previous, map))).await?;
            time += if map == 33 { 286_000 } else { 3_600_000 };
            app.travel_to(at(time));
            let end = status(&user, Some(&cmd("stop", start["session"]["id"].as_i64().unwrap(), map))).await?;
            wins += end["session"]["totals"]["wins"].as_u64().unwrap();
            bag = snapshot(&user).await?;
        }
        // A full bag may need a free slot before crafting the pill.
        if bag["used"] == 100 {
            let quality = bag["items"]
                .as_array()
                .unwrap()
                .iter()
                .find_map(|i| i["quality"].as_u64())
                .unwrap();
            bag = act(
                &user,
                &Action {
                    revision: bag["revision"].as_i64().unwrap(),
                    action: "sellQuality".into(),
                    target: quality,
                },
            )
            .await?;
        }
        let recipe = app::idle_crafting::pill_for(realm).unwrap();
        crafting::submit(
            &user,
            &crafting::Order {
                revision: bag["revision"].as_i64().unwrap(),
                recipe: recipe.id,
                quantity: 1,
            },
        )
        .await?;
        cultivation::advance(&user, realm).await?;
        assert_eq!(cultivation::summary(&user).await?["realm"]["id"], realm);
    }
    assert_eq!(snapshot(&user).await?["energy"], 296);
    Ok(())
}

#[laravel::test]
async fn a_win_invalidates_an_old_bag_preview_and_retry_consumes_one_bottle(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let session = status(&user, Some(&cmd("start", 0, 33))).await?;
    let before = snapshot(&user).await?;
    let bottle = &before["items"][0]["id"];
    app.travel_to(at(session["session"]["duration"].as_i64().unwrap()));
    let url = "/api/tu-tien/tui-do";
    app.post(url)
        .acting_as(&user)
        .header("Accept", "application/json")
        .json(json!({"revision":before["revision"],"action":"use","target":bottle}))
        .await
        .assert_status(409);
    let fresh = snapshot(&user).await?;
    assert_eq!(fresh["exp"], 1);
    assert_eq!(fresh["energy"], 0);
    for _ in 0..2 {
        app.post(url)
            .acting_as(&user)
            .header("Accept", "application/json")
            .json(json!({"revision":fresh["revision"],"action":"use","target":bottle}))
            .await
            .assert_ok()
            .assert_json_path("energy", 500)
            .assert_json_path("exp", 1);
    }
    assert_eq!(snapshot(&user).await?["items"][0]["count"], 1);
    Ok(())
}

#[laravel::test]
async fn farming_is_scoped_and_settles_once_across_midnight_and_tabs(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let url = "/api/tu-tien/treo-may";
    app.get("/tu-tien/treo-may").await.assert_redirect_to("/login");
    app.post(url)
        .header("Accept", "application/json")
        .json(json!({}))
        .await
        .assert_status(401);
    app.get("/tu-tien/treo-may")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Idle/Farming")
        .equals("farm.used", 1);
    for map in [4, 41, 9999] {
        assert!(status(&user, Some(&cmd("start", 0, map))).await.is_err());
    }
    for _ in 0..2 {
        app.post(url)
            .acting_as(&user)
            .header("Accept", "application/json")
            .json(json!({"action":"start","session":0,"map":33,"elites":false,"exp":99999,"elapsed":999999}))
            .await
            .assert_ok()
            .assert_json_path("session.id", 1);
    }
    let start = status(&user, None).await?;
    let duration = start["session"]["remaining"].as_i64().unwrap();
    assert!(start["session"]["enemy"].get("rewards").is_none());
    app.travel_to(at(duration - 1));
    assert_eq!(snapshot(&user).await?["exp"], 0);
    assert_eq!(status(&user, None).await?["session"]["remaining"], 1);
    app.travel_to(at(duration));
    let (a, b) = tokio::try_join!(status(&user, None), status(&user, None))?;
    assert_eq!(a, b);
    assert_eq!(a["session"]["phase"], "search");
    assert_eq!(a["session"]["totals"]["wins"], 1);
    assert_eq!(a["session"]["remaining"], 2000);
    assert_eq!(snapshot(&user).await?["exp"], 1);
    assert_eq!(snapshot(&user).await?["stoneTenths"], 20);
    app.assert_database_count("idle_inventory_ledger", 2).await;
    app.travel_to(at(duration + 2000));
    let next = status(&user, None).await?;
    assert_eq!(next["session"]["phase"], "fight");
    assert_eq!(next["session"]["remaining"], duration);
    let stopped = status(&user, Some(&cmd("stop", 1, 33))).await?;
    app.travel_to(at(90_000_000));
    assert_eq!(status(&user, None).await?, stopped);
    let other = User::factory().create().await?;
    assert!(status(&other, None).await?["session"].is_null());
    Ok(())
}

#[laravel::test]
async fn overnight_hunt_matches_the_online_cadence_and_inventory(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let start = status(&user, Some(&cmd("start", 0, 33))).await?;
    let duration = start["session"]["duration"].as_i64().unwrap();
    let away = 8 * 3_600_000;
    app.travel_to(at(away));
    let returned = status(&user, None).await?;
    let s = &returned["session"];
    let elapsed = s["elapsed"].as_i64().unwrap();
    let wins = (elapsed + 2000) / (duration + 2000);
    assert_eq!(s["totals"]["wins"], wins);
    assert_eq!(s["totals"]["losses"], 0);
    if elapsed < away {
        assert_eq!(s["reason"], "full");
        assert_eq!(returned["used"], 100);
    }
    let bag = snapshot(&user).await?;
    assert_eq!(bag["exp"], wins);
    assert_eq!(bag["stoneTenths"], wins * 20);
    assert_eq!(
        bag["items"]
            .as_array()
            .unwrap()
            .iter()
            .map(|item| item["count"].as_u64().unwrap())
            .sum::<u64>()
            + returned["pending"].as_u64().unwrap(),
        2 + s["totals"]["gear"].as_u64().unwrap()
            + s["totals"]["crystals"].as_u64().unwrap()
            + s["totals"]["materials"].as_u64().unwrap()
    );
    assert_eq!(status(&user, None).await?, returned);
    app.assert_database_count("idle_inventory_ledger", 2).await;
    Ok(())
}

#[laravel::test]
async fn offline_limit_does_not_roll_forward_or_pay_twice(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let start = status(&user, Some(&cmd("start", 0, 33))).await?;
    let duration = start["session"]["duration"].as_i64().unwrap();
    // Keep clearing loot between fights out of this test by placing the first deadline near the cap.
    let mut data = state(&user).await?;
    data["farming"]["until"] = json!(at(86_400_000 - duration - 2000).as_millisecond());
    save(&user, data).await?;
    app.travel_to(at(3 * 86_400_000));
    let end = status(&user, None).await?;
    assert_eq!(end["session"]["reason"], "limit");
    assert_eq!(end["session"]["elapsed"], 86_400_000);
    assert_eq!(end["session"]["totals"]["wins"], 2);
    assert_eq!(status(&user, None).await?, end);
    let restart = cmd("start", 1, 33);
    let fresh = status(&user, Some(&restart)).await?;
    assert_eq!(fresh["session"]["elapsed"], 0);
    assert_eq!(fresh, status(&user, Some(&restart)).await?);
    assert_eq!(snapshot(&user).await?["exp"], 2);
    Ok(())
}

#[laravel::test]
async fn last_kill_keeps_spillover_and_stops_offline_catch_up(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    let gear = "2,1,2,1";
    settle_farm(
        &user,
        "prepare",
        &Rewards {
            items: [(gear.to_owned(), 98)].into(),
            ..Default::default()
        },
    )
    .await?;
    status(&user, Some(&cmd("start", 0, 33))).await?;
    let mut data = state(&user).await?;
    data["farming"]["battle"]["rewards"]["items"] = json!({(gear):1,"18,1,1,1":1});
    save(&user, data).await?;
    app.travel_to(at(12 * 3_600_000));
    let bag = snapshot(&user).await?;
    assert_eq!(bag["used"], 100);
    assert_eq!(bag["exp"], 1);
    let end = status(&user, None).await?;
    assert_eq!(end["session"]["reason"], "full");
    assert_eq!(end["pending"], 1);
    assert_eq!(end["session"]["totals"]["gear"], 1);
    assert_eq!(end["session"]["totals"]["crystals"], 1);
    assert!(status(&user, Some(&cmd("start", 2, 33))).await.is_err());
    assert_eq!(snapshot(&user).await?, bag);
    Ok(())
}

#[laravel::test]
async fn defeat_preserves_exp_and_revival_delay_across_switch_and_restart(app: Application) -> laravel::Result<()> {
    app.travel_to(at(0));
    app.freeze_time();
    let user = User::factory().create().await?;
    status(&user, Some(&cmd("start", 0, 33))).await?;
    let mut data = state(&user).await?;
    data["level"] = json!(2);
    data["exp"] = json!(32);
    data["farming"]["battle"]["won"] = json!(false);
    let duration = data["farming"]["battle"]["duration"].as_i64().unwrap();
    save(&user, data).await?;
    app.travel_to(at(duration));
    let dead = status(&user, None).await?;
    assert_eq!(dead["session"]["phase"], "revive");
    assert_eq!(dead["session"]["remaining"], 10000);
    assert_eq!(dead["session"]["totals"]["losses"], 1);
    assert_eq!(snapshot(&user).await?["exp"], 32);
    app.travel_to(at(duration + 5000));
    let switched = status(&user, Some(&cmd("switch", 1, 41))).await?;
    assert_eq!(switched["session"]["map"], 41);
    assert_eq!(switched["session"]["remaining"], 5000);
    assert_eq!(status(&user, Some(&cmd("stop", 1, 33))).await?, switched);
    status(&user, Some(&cmd("stop", 2, 41))).await?;
    app.travel_to(at(duration + 9999));
    let resumed = status(&user, Some(&cmd("start", 3, 41))).await?;
    assert_eq!(resumed["session"]["remaining"], 1);
    app.travel_to(at(duration + 10000));
    assert_eq!(status(&user, None).await?["session"]["phase"], "fight");
    Ok(())
}
