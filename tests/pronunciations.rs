use app::models::User;
use laravel::process::{self, Invocation};
use laravel::testing::prelude::*;

mod support;
use support::ui_app;

#[laravel::test(app = ui_app)]
async fn pronunciation_requires_login_and_valid_text(app: Application) {
    let user = learner();
    let processes = process::fake();

    app.get("/api/tts?text=appointment").await.assert_redirect_to("/login");
    for url in [
        "/api/tts",
        "/api/tts?text=%20",
        "/api/tts?text=in%00advance",
        &format!("/api/tts?text={}", "a".repeat(201)),
    ] {
        app.get(url).acting_as(&user).await.assert_status(400);
    }
    processes.assert_nothing_ran();
}

#[laravel::test(app = ui_app)]
async fn pronunciation_returns_audio_and_allows_retry_after_failure(app: Application) {
    let user = learner();
    let processes = process::fake().with(
        "*tts.py*",
        process::sequence([process::result().exit_code(1), process::result().output("ID3 example")]),
    );
    let url = "/api/tts?text=%20in%20advance%20";

    app.get(url).acting_as(&user).await.assert_status(503);
    let response = app.get(url).acting_as(&user).await;
    response
        .assert_ok()
        .assert_header("content-type", "audio/mpeg")
        .assert_header("cache-control", "private, max-age=86400")
        .assert_see("ID3 example");
    processes
        .assert_ran_where(|invocation: &Invocation| invocation.arguments()[1..] == ["in advance", "en-US-JennyNeural"]);
}

fn learner() -> User {
    User {
        id: 1,
        name: "Learner".into(),
        email: "learner@example.test".into(),
        role: "learner".into(),
        disabled: false,
        email_verified_at: None,
        password: "".into(),
        remember_token: None,
        created_at: laravel::now().into(),
        updated_at: laravel::now().into(),
        __connection: Default::default(),
    }
}
