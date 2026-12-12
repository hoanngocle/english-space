use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

pub async fn index() -> Page {
    let tests = content::ets_summaries();
    head::merge(Head::new().title("ETS 2024"));
    inertia::render("Exams/Index", props! { tests })
}

pub async fn show(Params(id): Params<u64>) -> laravel::Result<Page> {
    let test = content::ets_summaries()
        .into_iter()
        .find(|test| test["id"] == id)
        .ok_or_else(|| laravel::abort(404))?;
    head::merge(Head::new().title(test["title"].as_str().unwrap_or_default()));
    Ok(inertia::render("Exams/Show", props! { test }))
}
