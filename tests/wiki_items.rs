use std::path::Path;

use app::models::User;
use laravel::testing::prelude::*;
use serde_json::Value;

mod support;

#[laravel::test(app = support::ui_app)]
async fn guests_are_redirected_from_the_items_wiki(app: Application) {
    app.get("/wiki/vat-pham").await.assert_redirect_to("/login");
    app.get("/wiki/cua-hang").await.assert_redirect_to("/login");
}

#[laravel::test(app = support::ui_app)]
async fn readers_only_see_items_with_art_and_pagination_uses_that_total(app: Application) -> laravel::Result<()> {
    let user = User {
        id: 1,
        name: "Wiki reader".into(),
        email: "wiki-reader@example.test".into(),
        role: "learner".into(),
        disabled: false,
        email_verified_at: None,
        password: laravel::hash::make("fixture-password").await?,
        remember_token: None,
        created_at: laravel::now().into(),
        updated_at: laravel::now().into(),
        __connection: Default::default(),
    };

    app.get("/wiki/cua-hang")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Wiki/Shops");

    let catalog: Value = serde_json::from_str(include_str!("../database/content/wiki/items.json")).unwrap();
    let items = catalog["items"].as_array().unwrap();
    let total = items.len();
    let public = Path::new(env!("CARGO_MANIFEST_DIR")).join("public");
    let is_asset = |value: &Value| {
        value.as_str().is_some_and(|url| {
            (url.starts_with("/wiki/items/") || url.starts_with("/item-icons/"))
                && public.join(url.trim_start_matches('/')).is_file()
        })
    };
    assert!(
        items
            .iter()
            .any(|item| item["image"].is_null() && item["icon"].is_string())
    );
    assert!(
        items
            .iter()
            .any(|item| item["image"].is_string() && item["icon"] != item["image"])
    );
    assert!(
        items
            .iter()
            .all(|item| is_asset(&item["icon"]) && (item["image"].is_null() || is_asset(&item["image"])))
    );

    let page_count = total.div_ceil(60);
    app.get("/wiki/vat-pham")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Wiki/Items")
        .equals("page", 1)
        .equals("pageCount", page_count)
        .equals("total", total)
        .equals("items", &items[..total.min(60)])
        .has("items.0.variants.0.definitions.0.facts");

    app.get("/wiki/vat-pham?page=999999")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("page", page_count)
        .equals("pageCount", page_count)
        .equals("items", &items[(page_count - 1) * 60..]);
    Ok(())
}
