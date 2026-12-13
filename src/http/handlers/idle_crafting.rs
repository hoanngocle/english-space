use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::{idle_inventory::crafting, models::User};

#[laravel::query]
pub struct Preview {
    #[validate(min_value(0))]
    revision: i64,
    #[validate(min_value(1))]
    recipe: u32,
    #[validate(min_value(1))]
    quantity: u16,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let workshop = crafting::overview(&user).await?;
    head::merge(Head::new().title("Tu tiên · Chế tạo"));
    Ok(inertia::render("Idle/Crafting", props! { workshop }))
}

pub async fn show(Authenticated(user): Authenticated<User>, Query(input): Query<Preview>) -> laravel::Result<Response> {
    let bill = crafting::preview(&user, input.revision, input.recipe, input.quantity).await?;
    Ok(Json(bill).with_header("cache-control", "private, no-store"))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(order): Valid<crafting::Order>,
) -> laravel::Result<Redirect> {
    let receipt = form_result(crafting::submit(&user, &order).await)?;
    inertia::flash("crafted", receipt)?;
    Ok(redirect!(index))
}

fn form_result<T>(result: laravel::Result<T>) -> laravel::Result<T> {
    match result {
        Err(e) if e.status().as_u16() == 409 => {
            invalid!(revision => "Túi đã thay đổi. Hãy kiểm tra lại trước khi tiếp tục.")
        }
        Err(e) if e.status().as_u16() == 422 => invalid!(quantity => e.to_string()),
        other => other,
    }
}

pub mod tonics {
    use super::*;
    use crate::idle_inventory::{Action, apply_action};

    pub async fn store(
        Authenticated(user): Authenticated<User>,
        Valid(action): Valid<Action>,
    ) -> laravel::Result<Redirect> {
        if action.action != "drink" {
            invalid!(action => "Hãy chọn bình Tinh Hoạt Lực.");
        }
        form_result(apply_action(&user, &action).await)?;
        Ok(redirect!(index))
    }
}
