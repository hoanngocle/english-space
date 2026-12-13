use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::{idle_inventory, models::User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let character = idle_inventory::snapshot(&user).await?;
    head::merge(Head::new().title("Tu tiên · Nhân vật và túi đồ"));
    Ok(inertia::render("Idle/Inventory", props! { character }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(action): Valid<idle_inventory::Action>,
) -> laravel::Result<Response> {
    if !matches!(
        action.action.as_str(),
        "lock" | "equip" | "unequip" | "use" | "sell" | "sellQuality" | "claimBoss" | "discard"
    ) {
        return Err(laravel::abort_with(422, "Thao tác túi đồ không hợp lệ."));
    }
    Ok(Json(idle_inventory::act(&user, &action).await?).with_header("cache-control", "private, no-store"))
}
