use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::{idle_inventory::cultivation, models::User};

#[laravel::input]
#[validate(authenticated)]
pub struct Breakthrough {
    #[validate(required, min_value(2))]
    realm_id: u32,
}

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let cultivation = cultivation::summary(&user).await?;
    head::merge(Head::new().title("Tu luyện và đột phá"));
    Ok(inertia::render("Idle/Cultivation", props! { cultivation }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<Breakthrough>,
) -> laravel::Result<Redirect> {
    cultivation::advance(&user, input.realm_id as usize).await?;
    inertia::flash("breakthrough", input.realm_id)?;
    Ok(Redirect::route(show, ()))
}
