use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::content;

#[laravel::query]
pub struct PracticeQuery {
    part: Option<String>,
}

pub async fn show(Params(id): Params<u64>, Query(query): Query<PracticeQuery>) -> laravel::Result<Page> {
    let part = match query.part.as_ref() {
        None => 0_u8,
        Some(value) if matches!(value.as_str(), "1" | "2" | "3" | "4" | "5" | "6" | "7") => {
            value.parse::<u8>().unwrap()
        }
        _ => return Err(laravel::abort(404)),
    };
    let test = content::ets_test(id).ok_or_else(|| laravel::abort(404))?;
    let test_title = test["title"].as_str().unwrap_or_default();
    let title = if part == 0 {
        test_title.to_owned()
    } else {
        format!("{test_title} · Part {part}")
    };
    head::merge(Head::new().title(title));
    Ok(inertia::render("Exams/Practice", props! { test, part }))
}
