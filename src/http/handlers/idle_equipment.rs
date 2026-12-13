use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::{idle_inventory, models::User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let equipment = idle_inventory::equipment::snapshot(&user).await?;
    head::merge(Head::new().title("Tu tiên · Trang bị"));
    Ok(inertia::render("Idle/Equipment", props! { equipment }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(action): Valid<idle_inventory::Action>,
) -> laravel::Result<Redirect> {
    if !matches!(action.action.as_str(), "equip" | "unequip" | "upgrade" | "merge") {
        invalid!(action => "Thao tác trang bị không hợp lệ.");
    }
    if let Err(error) = idle_inventory::apply_action(&user, &action).await {
        match error.status().as_u16() {
            409 => invalid!(action => "Túi đã thay đổi. Hãy kiểm tra lại trước khi tiếp tục."),
            422 => invalid!(action => error.to_string()),
            _ => return Err(error),
        }
    }
    Ok(redirect!(index))
}
