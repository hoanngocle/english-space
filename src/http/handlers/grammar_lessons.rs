use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

pub async fn show(Params((category, slug)): Params<(String, String)>) -> laravel::Result<Page> {
    let lesson = content::grammar_lesson(&category, &slug).ok_or_else(|| laravel::abort(404))?;
    let category = content::grammar_categories()
        .into_iter()
        .find(|item| item["slug"] == category)
        .ok_or_else(|| laravel::abort(404))?;
    head::merge(Head::new().title(lesson["title"].as_str().unwrap_or_default()));
    Ok(inertia::render("Grammar/Lesson", props! { category, lesson }))
}
