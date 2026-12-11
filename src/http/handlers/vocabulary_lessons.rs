use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

pub async fn show(Params(slug): Params<String>) -> laravel::Result<Page> {
    let lesson = content::lesson(&slug).ok_or_else(|| laravel::abort(404))?;
    let navigation: Vec<_> = content::lesson_summaries()
        .into_iter()
        .filter(|item| item["source"] == lesson["source"])
        .collect();
    let sections = content::sections(&slug);
    head::merge(Head::new().exact_title(format!("{} — E. SPACE", lesson["title"].as_str().unwrap_or_default())));
    Ok(inertia::render(
        "Vocabulary/Lesson",
        props! { lesson, navigation, sections },
    ))
}
