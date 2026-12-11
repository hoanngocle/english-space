use laravel::prelude::*;

use crate::http::handlers::{
    achievements, admin_users, exam_practice, exams, grammar, grammar_lessons, sessions, vocabulary,
    vocabulary_history, vocabulary_lessons, welcome,
};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/login", sessions::create);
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
    route.redirect("/luyen-de", "/ets-2024");
    route.get("/achievements", achievements::index);
    route.get("/admin/users", admin_users::index);

    route.fallback(async || laravel::abort(404));
}
