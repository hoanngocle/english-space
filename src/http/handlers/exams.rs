use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

pub async fn index() -> Page {
    let tests = content::ets_summaries();
    inertia::render("Exams/Index", props! { tests })
}

pub async fn show(Params(id): Params<u64>) -> laravel::Result<Page> {
    let test = content::ets_summaries()
        .into_iter()
        .find(|test| test["id"] == id)
        .ok_or_else(|| laravel::abort(404))?;
    Ok(inertia::render("Exams/Show", props! { test }))
}
