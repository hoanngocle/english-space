use laravel::prelude::*;

use crate::http::handlers::{sessions, vocabulary, vocabulary_history, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/login", sessions::create);
    route.get("/tu-vung", vocabulary::index);
    route.get("/vocabulary", vocabulary::index);
    route.get("/tu-vung/lesson-1/lich-su", vocabulary_history::index);

    route.fallback(async || laravel::abort(404));
}
