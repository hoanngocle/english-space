use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{User, UserPolicy};

pub async fn index(user: Authenticated<User>) -> laravel::Result<Response> {
    if !user.can(UserPolicy::manage_accounts, ()).await? {
        return Ok(Redirect::to("/").into_response());
    }

    head::merge(Head::new().title("Quản lý tài khoản"));
    let page: Page = inertia::render("Admin/Users", props! {});
    Ok(page.into_response())
}
