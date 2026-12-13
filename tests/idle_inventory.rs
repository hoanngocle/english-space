use app::idle_inventory::{Action, Rewards, act, settle_farm, snapshot, spend};
use app::models::User;
use laravel::testing::prelude::*;
use serde_json::json;

const SWORD: &str = "2,1,2,1";
const CRYSTAL: &str = "18,1,1,1";

fn command(revision: i64, action: &str, target: u64) -> Action {
    Action {
        revision,
        action: action.into(),
        target,
    }
}
fn loot(code: &str, count: u64) -> Rewards {
    Rewards {
        items: [(code.to_owned(), count)].into(),
        ..Default::default()
    }
}

#[laravel::test]
async fn character_creation_and_wallet_operations_are_scoped_and_idempotent(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let (first, second) = tokio::try_join!(snapshot(&user), snapshot(&user))?;
    assert_eq!(first, second);
    assert_eq!(first["name"], user.name);
    assert_eq!(first["realm"], "Phàm Nhân");
    assert_eq!(
        first["fighter"],
        json!({"level":1,"health":500,"attack":50,"defense":25})
    );
    app.assert_database_count("idle_characters", 1).await;
    let reward = Rewards {
        exp: 32,
        stones: 7,
        ..loot(CRYSTAL, 2)
    };
    tokio::try_join!(
        settle_farm(&user, "battle-1", &reward),
        settle_farm(&user, "battle-1", &reward)
    )?;
    assert!(settle_farm(&user, "battle-1", &loot(SWORD, 3)).await.is_err());
    assert!(spend(&user, "pay", 3, 1).await.is_err());
    act(&user, &command(1, "use", first["items"][0]["id"].as_u64().unwrap())).await?;
    assert!(spend(&user, "pay", 8, 1).await.is_err());
    spend(&user, "pay", 3, 1).await?;
    spend(&user, "pay", 3, 1).await?;
    let result = snapshot(&user).await?;
    assert_eq!(result["stoneTenths"], 40);
    assert_eq!(result["energy"], 499);
    assert_eq!(result["exp"], 32);
    assert_eq!(result["level"], 1);
    assert_eq!(result["items"][1]["code"], CRYSTAL);
    assert_eq!(result["items"][1]["count"], 2);
    app.assert_database_count("idle_inventory_ledger", 3).await;
    let other = User::factory().create().await?;
    assert_eq!(snapshot(&other).await?["stoneTenths"], 0);
    assert!(act(&other, &command(0, "sell", 1)).await.is_err());
    Ok(())
}

#[laravel::test]
async fn a_full_bag_stops_the_next_encounter_and_preserves_the_last_rewards(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    assert!(!settle_farm(&user, "one", &loot(SWORD, 98)).await?);
    let last = Rewards {
        stones: 7,
        exp: 12,
        ..loot(SWORD, 3)
    };
    assert!(settle_farm(&user, "two", &last).await?);
    assert!(settle_farm(&user, "two", &last).await?);
    assert!(settle_farm(&user, "three", &last).await.is_err());
    let full = snapshot(&user).await?;
    assert_eq!(full["used"], 100);
    assert_eq!(full["pending"][SWORD], 2);
    assert_eq!(full["stoneTenths"], 70);
    assert_eq!(full["exp"], 12);
    let equipped = act(&user, &command(2, "equip", 2)).await?;
    assert_eq!(equipped["pending"][SWORD], 1);
    assert_eq!(equipped["used"], 100);
    assert!(act(&user, &command(3, "unequip", 2)).await.is_err());
    let sold = act(&user, &command(3, "sell", 3)).await?;
    assert_eq!(sold["pending"], json!({}));
    assert_eq!(sold["stopFarming"], true);
    let clear = act(&user, &command(4, "sell", 4)).await?;
    assert_eq!(clear["stopFarming"], false);
    assert_eq!(clear["used"], 99);
    assert_eq!(clear["stoneTenths"], 4270);
    assert_eq!(act(&user, &command(4, "sell", 4)).await?, clear);
    assert!(act(&user, &command(4, "sell", 5)).await.is_err());
    Ok(())
}

#[laravel::test]
async fn selling_uses_exact_prices_and_skips_protected_gear(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    settle_farm(&user, "gear", &loot(SWORD, 4)).await?;
    act(&user, &command(1, "lock", 2)).await?;
    assert!(act(&user, &command(2, "sell", 2)).await.is_err());
    let dressed = act(&user, &command(2, "equip", 3)).await?;
    assert!(dressed["fighter"]["attack"].as_u64().unwrap() > 50);
    assert!(act(&user, &command(3, "sell", 3)).await.is_err());
    let sold = act(&user, &command(3, "sellQuality", 3)).await?;
    assert_eq!(sold["stoneTenths"], 4200);
    assert_eq!(sold["used"], 2);
    assert_eq!(sold["items"][1]["locked"], true);
    assert_eq!(sold["items"][2]["equipped"], true);
    settle_farm(&user, "cheap", &loot("1,1,1,1", 1)).await?;
    let sale = act(&user, &command(5, "sell", 6)).await?;
    assert_eq!(sale["stoneTenths"], 4207);
    settle_farm(&user, "zero", &loot("1,6,2,1", 1)).await?;
    assert!(act(&user, &command(7, "sell", 7)).await.is_err());
    assert_eq!(snapshot(&user).await?["stoneTenths"], 4207);
    Ok(())
}

#[laravel::test]
async fn chests_stack_and_boss_rewards_are_claimed_only_once(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    settle_farm(&user, "chests", &loot("18,1,115,1", 2)).await?;
    act(&user, &command(1, "use", 2)).await?;
    let opened = act(&user, &command(2, "use", 2)).await?;
    assert_eq!(opened["used"], 2);
    assert_eq!(opened["items"][1]["code"], CRYSTAL);
    assert_eq!(opened["items"][1]["count"], 20);
    let fighter = app::idle_combat::player(127, &[]).unwrap();
    let boss = app::idle_maps::challenge_boss(user.id, &fighter, 33).await?.unwrap();
    assert!(boss.first_win_today);
    let claim = command(3, "claimBoss", 0);
    let (left, right) = tokio::try_join!(act(&user, &claim), act(&user, &claim))?;
    assert_eq!(left, right);
    assert_eq!(left["used"], 3);
    assert_eq!(left["items"][1]["count"], 21);
    assert!(left["bossId"].is_null());
    assert!(act(&user, &command(4, "claimBoss", 0)).await.is_err());
    Ok(())
}

#[laravel::test]
async fn inventory_routes_only_accept_the_signed_in_players_actions(app: Application) -> laravel::Result<()> {
    let url = "/api/tu-tien/tui-do";
    app.get("/tu-tien").await.assert_redirect_to("/login");
    app.post(url)
        .header("Accept", "application/json")
        .json(json!({}))
        .await
        .assert_status(401);
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    app.get("/tu-tien")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Idle/Farming");
    app.get("/tu-tien/tui-do")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Idle/Inventory")
        .equals("character.capacity", 100)
        .equals("character.level", 1);
    settle_farm(&user, "gear", &loot(SWORD, 1)).await?;
    let request = json!({"action":"sell","revision":1,"target":2,"price":999999,"userId":other.id});
    for _ in 0..2 {
        app.post(url)
            .acting_as(&user)
            .header("Accept", "application/json")
            .json(request.clone())
            .await
            .assert_ok()
            .assert_json_path("stoneTenths", 2100);
    }
    assert_eq!(snapshot(&other).await?["stoneTenths"], 0);
    app.post(url)
        .acting_as(&other)
        .header("Accept", "application/json")
        .json(json!({"action":"sell","revision":0,"target":2,"userId":user.id}))
        .await
        .assert_status(422);
    app.post(url)
        .acting_as(&user)
        .header("Accept", "application/json")
        .json(json!({"action":"grant","revision":2,"target":999}))
        .await
        .assert_status(422);
    Ok(())
}
