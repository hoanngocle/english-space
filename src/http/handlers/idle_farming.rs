use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::{idle_inventory::farming, models::User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let farm = farming::status(&user, None).await?;
    head::merge(Head::new().title("Tu tiên · Treo máy"));
    Ok(inertia::render("Idle/Farming", props! { farm }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(cmd): Valid<farming::Command>,
) -> laravel::Result<Response> {
    Ok(Json(farming::status(&user, Some(&cmd)).await?).with_header("cache-control", "private, no-store"))
}
