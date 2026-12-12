use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    achievements, admin_users, exam_practice, exams, grammar, grammar_lessons, pronunciations, sessions, vocabulary,
    vocabulary_history, vocabulary_lessons, welcome,
};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
    });
    route.post("/logout", sessions::destroy);
    route.redirect("/luyen-de", "/ets-2024");

    route.middleware(Authenticate).group(|route| {
        route.get("/", welcome::show);
        route.get("/api/tts", pronunciations::show);
        route.get("/api/learning", vocabulary_history::show);
        route.get("/tu-vung", vocabulary::index);
        route.get("/vocabulary", vocabulary::index);
        route.get("/tu-vung/lesson-1/lich-su", vocabulary_history::index);
        route.get("/tu-vung/{slug}", vocabulary_lessons::show);
        route.get("/ngu-phap", grammar::index);
        route.get("/ngu-phap/{category}", grammar::show);
        route.get("/ngu-phap/{category}/{lesson}", grammar_lessons::show);
        route.get("/ets-2024", exams::index);
        route.get("/ets-2024/{test}", exams::show);
        route.get("/ets-2024/{test}/practice", exam_practice::show);
        route.get("/achievements", achievements::index);
        route.get("/admin/users", admin_users::index);
    });

    route.fallback(async || laravel::abort(404));
}
