use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::progression;

pub async fn index() -> Page {
    head::merge(Head::new().title("Wiki · Cảnh giới"));
    let realms = progression::milestones();
    let (max_level, max_level_exp) = progression::maximum_level();
    inertia::render(
        "Wiki/Index",
        props! { realms, maxLevel => max_level, maxLevelExp => max_level_exp, stages => progression::STAGES },
    )
}
