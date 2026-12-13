use app::idle_crafting::pill_for;
use app::idle_inventory::cultivation;
use app::idle_inventory::{Action, Rewards, act, settle_farm, snapshot};
use app::{idle_combat, idle_maps, idle_realms, models::User};
use laravel::testing::prelude::*;
use serde_json::json;

const PAGE: &str = "/tu-tien/tu-luyen";
const ADVANCE: &str = "/tu-tien/dot-pha";

fn pills(count: usize) -> Rewards {
    Rewards {
        items: (2..=count + 1)
            .map(|id| (pill_for(id).unwrap().outputs[0].code.clone(), 1))
            .collect(),
        ..Default::default()
    }
}

#[laravel::test]
async fn cultivation_is_private_and_checks_both_requirements(app: Application) -> laravel::Result<()> {
    app.get(PAGE).await.assert_redirect_to("/login");
    app.post(ADVANCE).await.assert_redirect_to("/login");
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    settle_farm(&user, "fixture", &pills(1)).await?;
    settle_farm(
        &other,
        "hunt",
        &Rewards {
            exp: 32,
            ..Default::default()
        },
    )
    .await?;
    for (player, error) in [(&user, "EXP"), (&other, "Dẫn Khí Đan")] {
        let before = snapshot(player).await?;
        app.post(ADVANCE)
            .acting_as(player)
            .json(json!({"realm_id": 2, "exp": 32, "pills": 1, "user_id": user.id}))
            .await
            .assert_unprocessable()
            .assert_invalid_messages(&[("realm_id", error)]);
        assert_eq!(snapshot(player).await?, before);
    }
    app.post(ADVANCE)
        .acting_as(&user)
        .json(json!({}))
        .await
        .assert_invalid(&["realm_id"]);
    app.assert_database_count("idle_inventory_ledger", 2).await;
    Ok(())
}

#[laravel::test]
async fn first_breakthrough_spends_once_and_unlocks_the_new_ground_after_reload(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let player = idle_combat::player(1, &[]).unwrap();
    let hunt = idle_maps::farm_on_map(&player, 33, false).unwrap().hunt;
    let reward = Rewards {
        exp: u64::from(hunt.exp) * 32,
        stones: u64::from(hunt.spirit_stones) * 32,
        ..Default::default()
    };
    settle_farm(&user, "fixture", &pills(2)).await?;
    settle_farm(&user, "hunts", &reward).await?;
    settle_farm(&user, "hunts", &reward).await?;
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Idle/Cultivation")
        .equals("cultivation.level", 1)
        .equals("cultivation.totalExp", 32)
        .equals("cultivation.target.exp", 32)
        .equals("cultivation.grounds", ["Ngọa Hổ Lĩnh"]);
    app.post(ADVANCE)
        .acting_as(&user)
        .form([("realm_id", "2")])
        .follow_redirects()
        .await
        .assert_inertia()
        .flash("breakthrough", 2)
        .equals("cultivation.level", 2)
        .equals("cultivation.stage", "Tầng 1")
        .equals("cultivation.pills", 1);
    app.post(ADVANCE)
        .acting_as(&user)
        .form([("realm_id", "2")])
        .await
        .assert_redirect_to(PAGE);
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("cultivation.grounds", ["Ngọa Hổ Lĩnh", "Dẫn Linh Khê"])
        .equals("cultivation.pills", 1)
        .equals("cultivation.totalExp", 32);
    let state = snapshot(&user).await?;
    assert_eq!(state["stoneTenths"], 640);
    assert_eq!(state["fighter"]["level"], 2);
    app.assert_database_count("learning_exp_ledger", 0).await;
    app.assert_database_count("idle_inventory_ledger", 3).await;
    Ok(())
}

#[laravel::test]
async fn locked_pills_are_protected_and_excess_exp_never_skips_a_gate(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    settle_farm(&user, "fixture", &Rewards { exp: 108, ..pills(2) }).await?;
    let state = snapshot(&user).await?;
    let pill = state["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|item| item["code"] == pill_for(2).unwrap().outputs[0].code)
        .unwrap();
    let lock = |revision| Action {
        action: "lock".into(),
        revision,
        target: pill["id"].as_u64().unwrap(),
    };
    let locked = act(&user, &lock(1)).await?;
    app.post(ADVANCE)
        .acting_as(&user)
        .json(json!({"realm_id": 2}))
        .await
        .assert_invalid(&["realm_id"]);
    assert_eq!(snapshot(&user).await?, locked);
    act(&user, &lock(2)).await?;
    cultivation::advance(&user, 2).await?;
    assert_eq!(snapshot(&user).await?["level"], 3);
    settle_farm(
        &user,
        "long-hunt",
        &Rewards {
            exp: 14_000,
            ..Default::default()
        },
    )
    .await?;
    let capped = snapshot(&user).await?;
    assert_eq!(capped["level"], 10);
    app.post(ADVANCE)
        .acting_as(&user)
        .json(json!({"realm_id": 4}))
        .await
        .assert_invalid(&["realm_id"]);
    assert_eq!(snapshot(&user).await?, capped);
    tokio::try_join!(cultivation::advance(&user, 3), cultivation::advance(&user, 3))?;
    let advanced = snapshot(&user).await?;
    assert_eq!(advanced["level"], 14);
    assert_eq!(advanced["exp"], 14_108);
    assert!(
        advanced["items"]
            .as_array()
            .unwrap()
            .iter()
            .all(|item| !item["code"].as_str().unwrap().starts_with("idle:breakthrough-pill"))
    );
    assert_eq!(advanced["revision"], 6);
    Ok(())
}

#[laravel::test]
async fn spare_pills_cannot_substitute_for_the_next_recipe(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let code = &pill_for(2).unwrap().outputs[0].code;
    settle_farm(
        &user,
        "first",
        &Rewards {
            exp: 5324,
            items: [(code.clone(), 2)].into(),
            ..Default::default()
        },
    )
    .await?;
    cultivation::advance(&user, 2).await?;
    let before = snapshot(&user).await?;
    let progress = cultivation::summary(&user).await?;
    assert_eq!(progress["target"]["pill"], "Trúc Cơ Đan");
    assert_eq!(progress["pills"], 0);
    assert!(cultivation::advance(&user, 3).await.is_err());
    assert_eq!(snapshot(&user).await?, before);
    Ok(())
}

#[laravel::test]
async fn all_31_breakthroughs_reach_the_final_map_and_stop_exp_only(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let exp = idle_realms::by_level(127).unwrap().exp as u64 + 7;
    settle_farm(&user, "fixture", &Rewards { exp, ..pills(31) }).await?;
    for realm in &idle_realms::realms()[1..] {
        cultivation::advance(&user, realm.id).await?;
        let status = cultivation::summary(&user).await?;
        assert_eq!(status["level"], realm.level_to);
        assert_eq!(status["grounds"].as_array().unwrap().len(), realm.id);
        assert_eq!(status["pills"], usize::from(realm.id < 32));
    }
    assert!(cultivation::advance(&user, 33).await.is_err());
    settle_farm(
        &user,
        "max",
        &Rewards {
            exp: 127,
            stones: 254,
            ..Default::default()
        },
    )
    .await?;
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("cultivation.level", 127)
        .equals("cultivation.totalExp", exp)
        .equals("cultivation.grounds.31", "Hồng Mông Tổ Địa")
        .equals("cultivation.target", json!(null))
        .equals("cultivation.nextLevelExp", json!(null));
    assert_eq!(snapshot(&user).await?["stoneTenths"], 2540);
    Ok(())
}
