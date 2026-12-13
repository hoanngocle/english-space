use app::idle_inventory::{
    Rewards, settle_farm,
    shop::{self, Order},
    snapshot,
};
use app::models::User;
use laravel::testing::prelude::*;
use serde_json::json;

const SHOP: &str = "/tu-tien/cua-hang";
const SWORD: &str = "2,1,1,1";
const POTION: &str = "18,1,89,1";

#[laravel::test]
async fn purchases_are_private_and_retries_only_charge_once(app: Application) -> laravel::Result<()> {
    app.get(SHOP).await.assert_redirect();
    app.post(SHOP).json(json!({})).await.assert_unauthorized();
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    settle_farm(
        &user,
        "start",
        &Rewards {
            stones: 80,
            ..Default::default()
        },
    )
    .await?;
    let request = json!({"operation":"order-1","code":SWORD,"quantity":2,"total":80,"user_id":other.id});
    for _ in 0..2 {
        app.post(SHOP)
            .acting_as(&user)
            .json(request.clone())
            .await
            .assert_redirect();
    }
    let mut changed = request;
    changed["code"] = json!(POTION);
    app.post(SHOP)
        .acting_as(&user)
        .json(changed)
        .await
        .assert_invalid(&["operation"]);
    app.get(SHOP)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Idle/Shop")
        .has_count("shop.offers", 311)
        .has_count("shop.history", 1)
        .equals("shop.history.0.order.total", 80)
        .equals("shop.stoneTenths", 0)
        .equals("shop.used", 3);
    let bag = snapshot(&user).await?;
    assert_eq!(bag["items"][0]["code"], POTION);
    assert_eq!(bag["items"][1]["code"], SWORD);
    assert_eq!(bag["items"][2]["code"], SWORD);
    assert_ne!(bag["items"][1]["id"], bag["items"][2]["id"]);
    app.get(SHOP)
        .acting_as(&other)
        .await
        .assert_inertia()
        .has_count("shop.history", 0)
        .equals("shop.used", 1);
    Ok(())
}

#[laravel::test]
async fn invalid_orders_never_change_the_wallet_or_bag(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let before = snapshot(&user).await?;
    for (code, quantity, total, field) in [
        (SWORD, 0, 40, "quantity"),
        (SWORD, 100, 4000, "quantity"),
        ("18,1,1,1", 1, 40, "code"),
        ("2,1,1704,10", 1, 1_000_000, "code"),
        (SWORD, 2, 40, "total"),
        (SWORD, 1, 40, "total"),
    ] {
        app.post(SHOP)
            .acting_as(&user)
            .json(json!({"operation":"attempt","code":code,"quantity":quantity,"total":total}))
            .await
            .assert_invalid(&[field]);
    }
    assert_eq!(snapshot(&user).await?, before);
    app.assert_database_count("idle_inventory_ledger", 0).await;
    Ok(())
}

#[laravel::test]
async fn capacity_is_atomic_and_existing_stacks_can_grow_when_full(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let reward = Rewards {
        stones: 1000,
        items: [(SWORD.to_owned(), 98), (POTION.to_owned(), 1)].into(),
        ..Default::default()
    };
    settle_farm(&user, "start", &reward).await?;
    let mut order = Order {
        operation: "gear".into(),
        code: SWORD.into(),
        quantity: 2,
        total: 80,
    };
    let before = snapshot(&user).await?;
    assert!(shop::buy(&user, &order).await.is_err());
    assert_eq!(snapshot(&user).await?, before);
    order.quantity = 1;
    order.total = 40;
    shop::buy(&user, &order).await?;
    let order = Order {
        operation: "medicine".into(),
        code: POTION.into(),
        quantity: 3,
        total: 120,
    };
    tokio::try_join!(shop::buy(&user, &order), shop::buy(&user, &order))?;
    let bag = snapshot(&user).await?;
    assert_eq!(bag["used"], 100);
    assert_eq!(bag["pending"], json!({}));
    assert_eq!(bag["stoneTenths"], 8400);
    let stack = bag["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|i| i["code"] == POTION)
        .unwrap();
    assert_eq!(stack["count"], 6);
    let shop = shop::storefront(&user).await?;
    assert_eq!(shop["history"][0]["order"]["code"], POTION);
    assert_eq!(shop["history"][1]["order"]["code"], SWORD);
    Ok(())
}
