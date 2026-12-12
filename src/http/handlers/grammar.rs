use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

pub async fn index() -> Page {
    let categories = content::grammar_categories();
    head::merge(Head::new().title("Ngữ pháp"));
    inertia::render("Grammar/Index", props! { categories })
}

pub async fn show(Params(slug): Params<String>) -> laravel::Result<Page> {
    let category = content::grammar_categories()
        .into_iter()
        .find(|category| category["slug"] == slug)
        .ok_or_else(|| laravel::abort(404))?;
    head::merge(Head::new().title(category["title"].as_str().unwrap_or_default()));
    Ok(inertia::render("Grammar/Category", props! { category }))
}
