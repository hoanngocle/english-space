use app::models::User;
use laravel::model::update;
use laravel::testing::prelude::*;
mod support;
use support::{configure_ui_app, ui_app};

fn local_http_app() -> Application {
    configure_ui_app()
        .with_envs([("APP_ENV", "local"), ("APP_URL", "http://english-space.test")])
        .create()
}

fn database_session_app() -> Application {
    app::testing::configure()
        .with_envs([("SESSION_DRIVER", "database"), ("CACHE_STORE", "database")])
        .create()
}

#[laravel::test(app = ui_app)]
async fn guests_can_view_the_login_page(app: Application) {
    let response = app.get("/login").await;
    let inertia = response.assert_ok().assert_inertia();
    inertia.component("Auth/Login");
    assert!(inertia.page().encrypt_history);
}

#[laravel::test(app = local_http_app)]
async fn inertia_navigation_on_a_local_http_domain_does_not_require_history_encryption(app: Application) {
    let initial = app.get("/login").await;
    let initial_page = initial.assert_ok().assert_inertia();
    let response = app
        .get("/login")
        .header("X-Inertia", "true")
        .header("X-Inertia-Version", &initial_page.page().version)
        .await;
    let inertia = response.assert_ok().assert_inertia();
    inertia.component("Auth/Login");
    assert!(!inertia.page().encrypt_history);
}

#[laravel::test(app = database_session_app)]
async fn login_returns_to_the_requested_page_and_logout_ends_the_session(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let destination = "/ets-2024/1/practice?part=1";
    let guest = app.get(destination).await;
    guest.assert_redirect_to("/login").assert_guest();

    let email = user.email.to_uppercase();
    let login = app
        .post("/login")
        .with_cookies_from(&guest)
        .from("/login")
        .form([("email", email.as_str()), ("password", "password")])
        .await;
    login.assert_redirect_to(destination).assert_authenticated_as(&user);

    app.get(destination)
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("auth.user.id", user.id.to_string())
        .equals("auth.user.name", &user.name)
        .equals("auth.user.role", "learner")
        .missing("auth.user.password")
        .missing("auth.user.remember_token");

    app.get("/admin/users")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/");

    let logout = app.post("/logout").with_cookies_from(&login).await;
    logout.assert_redirect_to("/login").assert_guest();
    app.get("/")
        .with_cookies_from(&logout)
        .await
        .assert_redirect_to("/login");
    Ok(())
}

#[laravel::test]
async fn provisioned_admin_can_sign_in_and_open_account_management(app: Application) {
    app.command("user:create")
        .expects_question("Tên người dùng", "Test Admin")
        .expects_question("Email", "ADMIN@example.com")
        .expects_password("Mật khẩu", "example-password")
        .expects_confirmation("Cấp quyền quản trị?", true)
        .await
        .assert_successful();

    let login = app
        .post("/login")
        .form([("email", "admin@example.com"), ("password", "example-password")])
        .await;
    login.assert_redirect_to("/").assert_authenticated();

    app.get("/admin/users")
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Users")
        .equals("auth.user.name", "Test Admin")
        .equals("auth.user.role", "admin");
}

#[laravel::test]
async fn disabled_accounts_lose_access_and_cannot_sign_in(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    login.assert_authenticated_as(&user);

    update!(user { disabled: true }).await?;

    app.get("/")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/login");

    app.post("/login")
        .from("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();
    Ok(())
}

#[laravel::test]
async fn login_rejects_wrong_passwords_and_limits_retries(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    for _ in 0..5 {
        app.post("/login")
            .from("/login")
            .form([("email", user.email.as_str()), ("password", "incorrect")])
            .await
            .assert_redirect_back_with_errors(&["email"])
            .assert_session_missing_input("password")
            .assert_guest();
    }

    let limited = app
        .post("/login")
        .from("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    limited.assert_redirect_back_with_errors(&["email"]).assert_guest();

    app.get("/login")
        .with_cookies_from(&limited)
        .await
        .assert_inertia()
        .equals("errors.email", "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.");
    Ok(())
}
