use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::head::{self, Head};
use laravel::inertia::{self, Inertia, Page, props};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::http::handlers::welcome;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[transform(lowercase)]
    #[validate(
        required.message("Vui lòng nhập email."),
        email.message("Vui lòng nhập email hợp lệ."),
        max_length(254).message("Email không được dài quá 254 ký tự.")
    )]
    email: String,
    #[validate(required.message("Vui lòng nhập mật khẩu."))]
    password: Password,
}

#[laravel::auth::page(login)]
pub async fn create() -> Page {
    head::merge(Head::new().title("Đăng nhập"));

    inertia::render("Auth/Login", props! {})
}

pub async fn store(auth: Auth<User>, form: ValidRequest<Login>) -> laravel::Result<Redirect> {
    let key = format!("login:{}", form.request().ip());
    if rate_limit::attempt(&key, Limit::per_minute(5)).await?.is_err() {
        invalid!(email => "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.");
    }

    let Some(user) = auth.validate(&form.email, &form.password).await? else {
        invalid!(email => "Email hoặc mật khẩu không đúng, hoặc tài khoản không khả dụng.");
    };

    auth.login(&user).await?;
    Ok(Redirect::intended(welcome::show, ()))
}

pub async fn destroy(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();
    Ok(Redirect::route(create, ()))
}
