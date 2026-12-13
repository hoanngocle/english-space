use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::{idle_inventory::shop, models::User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let shop = shop::storefront(&user).await?;
    head::merge(Head::new().title("Tu tiên · Kỳ Trân Các"));
    Ok(inertia::render("Idle/Shop", props! { shop }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(order): Valid<shop::Order>,
) -> laravel::Result<Redirect> {
    if let Err(error) = shop::buy(&user, &order).await {
        if error.status().as_u16() == 409 {
            invalid!(operation => "Giao dịch này đã hoàn tất với nội dung khác. Hãy kiểm tra lịch sử mua.");
        }
        return Err(error);
    }
    inertia::flash("purchased", order.quantity)?;
    Ok(redirect!(index))
}
