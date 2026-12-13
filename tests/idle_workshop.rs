use app::idle_crafting::{Workshop, by_id, recipes};
use app::idle_inventory::{
    Action, Rewards, act,
    crafting::{self, Order},
    settle_farm, snapshot,
};
use app::models::User;
use laravel::testing::prelude::*;
use serde_json::json;

const PAGE: &str = "/tu-tien/che-tao";
const TONIC: &str = "/tu-tien/che-tao/dung-binh";
const QUOTE: &str = "/api/tu-tien/che-tao?recipe=101&quantity=2&revision=1";
const ORE: &str = "22,1,1,1";
const BAR: &str = "22,1,2,1";

#[test]
fn fees_are_discounted_per_step_before_batching() {
    assert_eq!(by_id(1).unwrap().cost, 5);
    assert_eq!(by_id(103).unwrap().cost, 107);
    assert_eq!(by_id(1463).unwrap().cost, 10_090);
    let bench = Workshop::default();
    assert_eq!(bench.quote(100, 1463, 2).unwrap().cost, 54_580);
    assert_eq!(recipes().iter().filter(|r| r.cost == 0).count(), 10);
}

#[laravel::test]
async fn only_bottles_add_energy_and_starter_bottles_are_granted_once(app: Application) -> laravel::Result<()> {
    app.get(PAGE).await.assert_redirect_to("/login");
    app.get(QUOTE).await.assert_redirect_to("/login");
    app.post(PAGE).json(json!({})).await.assert_unauthorized();
    app.post(TONIC).json(json!({})).await.assert_unauthorized();
    let user = User::factory().create().await?;
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Idle/Crafting")
        .equals("workshop.energy", 0)
        .has_count("workshop.recipes", 569)
        .equals("workshop.bottles.0.count", 2)
        .equals("workshop.bottles.0.effect", 500);
    let first = snapshot(&user).await?;
    let bottle = &first["items"][0]["id"];
    app.post(TONIC)
        .acting_as(&user)
        .json(json!({"action":"sell","target":bottle,"revision":0}))
        .await
        .assert_invalid(&["action"]);
    for revision in [0, 0, 1] {
        app.post(TONIC)
            .acting_as(&user)
            .json(json!({"action":"drink","target":bottle,"revision":revision}))
            .await
            .assert_redirect_to(PAGE);
    }
    let empty = snapshot(&user).await?;
    assert_eq!(empty["energy"], 1000);
    assert_eq!(empty["items"], json!([]));
    app.travel(3.days());
    assert_eq!(snapshot(&user).await?, empty);
    app.assert_database_count("idle_inventory_ledger", 2).await;
    Ok(())
}

#[laravel::test]
async fn a_retry_keeps_the_same_products_and_only_spends_once(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let loot = Rewards {
        items: [(ORE.to_owned(), 6), (BAR.to_owned(), 2)].into(),
        ..Default::default()
    };
    settle_farm(&user, "ore", &loot).await?;
    app.get(QUOTE).acting_as(&user).await.assert_ok().assert_json(json!({
        "base":40,"cost":70,"fits":true,
        "materials":[{"code":ORE,"count":6,"have":6},{"code":BAR,"count":2,"have":2}],
        "outputs":[{"chance":80},{"chance":20}]
    }));
    let before = snapshot(&user).await?;
    for (recipe, quantity, field) in [
        (101, 0, "quantity"),
        (102, 1, "quantity"),
        (101, 2, "quantity"),
        (99999, 1, "quantity"),
    ] {
        app.post(PAGE)
            .acting_as(&user)
            .json(json!({"recipe":recipe,"quantity":quantity,"revision":1}))
            .await
            .assert_invalid(&[field]);
    }
    assert_eq!(before, snapshot(&user).await?);
    act(
        &user,
        &Action {
            revision: 1,
            action: "use".into(),
            target: before["items"][0]["id"].as_u64().unwrap(),
        },
    )
    .await?;
    app.get(QUOTE)
        .acting_as(&user)
        .header("Accept", "application/json")
        .await
        .assert_status(409);
    let order = Order {
        recipe: 101,
        quantity: 2,
        revision: 2,
    };
    let (a, b) = tokio::try_join!(crafting::submit(&user, &order), crafting::submit(&user, &order))?;
    assert_eq!(a, b);
    assert_eq!(a["cost"], 70);
    assert_eq!(a["consumed"][ORE], 6);
    let made = snapshot(&user).await?;
    assert_eq!(made["energy"], 430);
    assert_eq!(made["used"], 3);
    assert_eq!(made["revision"], 3);
    for product in a["products"].as_array().unwrap() {
        let copies = made["items"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|item| item["code"] == product["code"])
            .count();
        assert_eq!(product["count"], copies);
    }
    app.post(PAGE)
        .acting_as(&user)
        .json(json!({"recipe":101,"quantity":2,"revision":2,"user_id":other.id}))
        .await
        .assert_redirect_to(PAGE);
    app.post(PAGE)
        .acting_as(&user)
        .json(json!({"recipe":101,"quantity":1,"revision":2}))
        .await
        .assert_invalid(&["revision"]);
    assert_eq!(snapshot(&user).await?, made);
    assert_eq!(snapshot(&other).await?["energy"], 0);
    app.assert_database_has(
        "idle_inventory_ledger",
        json!({"user_id":user.id,"source":"craft","energy_delta":-70,"energy_balance":430}),
    )
    .await;
    Ok(())
}

#[laravel::test]
async fn locked_materials_and_full_bags_are_protected(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let loot = Rewards {
        items: [(ORE.to_owned(), 8), ("2,1,2,1".into(), 98)].into(),
        ..Default::default()
    };
    settle_farm(&user, "full", &loot).await?;
    let start = snapshot(&user).await?;
    let ore = start["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|i| i["code"] == ORE)
        .unwrap()["id"]
        .as_u64()
        .unwrap();
    let lock = |revision| Action {
        revision,
        action: "lock".into(),
        target: ore,
    };
    act(
        &user,
        &Action {
            revision: 1,
            action: "drink".into(),
            target: start["items"][0]["id"].as_u64().unwrap(),
        },
    )
    .await?;
    let locked = act(&user, &lock(2)).await?;
    assert_eq!(crafting::preview(&user, 3, 1, 8).await?["materials"][0]["have"], 0);
    assert!(
        crafting::submit(
            &user,
            &Order {
                recipe: 1,
                quantity: 8,
                revision: 3
            }
        )
        .await
        .is_err()
    );
    assert_eq!(snapshot(&user).await?, locked);
    let full = act(&user, &lock(3)).await?;
    assert!(
        crafting::submit(
            &user,
            &Order {
                recipe: 101,
                quantity: 2,
                revision: 4
            }
        )
        .await
        .is_err()
    );
    assert_eq!(snapshot(&user).await?, full);
    app.post(PAGE)
        .acting_as(&user)
        .form([("recipe", "1"), ("quantity", "8"), ("revision", "4")])
        .await
        .assert_redirect_to(PAGE);
    let end = snapshot(&user).await?;
    assert_eq!(end["used"], 100);
    assert_eq!(end["energy"], 460);
    assert_eq!(end["pending"], json!({}));
    assert!(
        end["items"]
            .as_array()
            .unwrap()
            .iter()
            .any(|i| i["code"] == BAR && i["count"] == 8)
    );
    Ok(())
}
