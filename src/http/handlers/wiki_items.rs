use std::sync::OnceLock;

use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Deserialize;
use serde_json::Value;

const PAGE_SIZE: usize = 60;
const CATALOG_JSON: &str = include_str!("../../../database/content/wiki/items.json");
static CATALOG: OnceLock<Catalog> = OnceLock::new();

#[derive(Deserialize)]
struct Catalog {
    items: Vec<Value>,
}

#[laravel::query]
pub struct ItemQuery {
    #[default = 1]
    page: usize,
}

pub async fn index(Query(query): Query<ItemQuery>) -> Page {
    let catalog = CATALOG.get_or_init(|| serde_json::from_str(CATALOG_JSON).expect("invalid Wiki item catalog"));
    let total = catalog.items.len();
    let page_count = total.div_ceil(PAGE_SIZE).max(1);
    let page = query.page.clamp(1, page_count);
    let start = (page - 1) * PAGE_SIZE;
    let end = (start + PAGE_SIZE).min(total);

    head::merge(Head::new().title("Wiki Vật Phẩm"));
    inertia::render(
        "Wiki/Items",
        props! { items => &catalog.items[start..end], page, total, pageCount => page_count },
    )
}
