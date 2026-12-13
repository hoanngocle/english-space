use app::{
    idle_inventory::{self, Rewards},
    idle_realms,
    models::User,
};
use laravel::{
    db::{self, col, values},
    testing::prelude::*,
};
use serde_json::{Value, json};

// Opt-in, because this check requires local Chrome, Playwright and built client assets.
#[laravel::test]
#[ignore]
async fn idle_browser(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let advanced = User::factory().create().await?;
    idle_inventory::settle_farm(
        &advanced,
        "initial",
        &Rewards {
            items: [("2,1,1,1".into(), 1)].into(),
            stones: 12_345_678,
            ..Default::default()
        },
    )
    .await?;
    let mut state = db::table("idle_characters")
        .filter(col("user_id").eq(advanced.id))
        .value::<Value>("state")
        .await?
        .unwrap();
    state["level"] = json!(127);
    state["exp"] = json!(idle_realms::by_level(127).unwrap().exp);
    db::table("idle_characters")
        .filter(col("user_id").eq(advanced.id))
        .update(values! {state:state})
        .await?;
    let port = std::net::TcpListener::bind("127.0.0.1:0")
        .unwrap()
        .local_addr()
        .unwrap()
        .port();
    let check = tokio::task::spawn_blocking(move || {
        std::process::Command::new("node")
            .arg("tests/ui-fixtures/idle-browser.mjs")
            .env("IDLE_TEST_PORT", port.to_string())
            .env("IDLE_TEST_EMAIL", user.email)
            .env("IDLE_ADVANCED_EMAIL", advanced.email)
            .status()
            .unwrap()
    });
    tokio::select! {
        server=app.serve(("127.0.0.1",port))=>panic!("test server stopped: {server:?}"),
        result=check=>assert!(result.unwrap().success()),
    };
    Ok(())
}
