use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    achievements, admin_users, essential_sessions, exam_practice, exams, grammar, grammar_lessons, idle_cultivation,
    idle_inventory, pronunciations, sessions, vocabulary, vocabulary_history, vocabulary_lessons, vocabulary_sessions,
    welcome, wiki, wiki_items, wiki_shops,
};
use crate::http::handlers::{idle_crafting, idle_equipment, idle_shop};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
    });
    route.post("/logout", sessions::destroy);
    route.redirect("/luyen-de", "/ets-2024");

    route.middleware(Authenticate).group(|route| {
        route.get("/", welcome::show);
        route.get("/tu-tien", crate::http::handlers::idle_farming::index);
        route.get("/tu-tien/tui-do", idle_inventory::index);
        route.get("/tu-tien/treo-may", crate::http::handlers::idle_farming::index);
        route.post("/api/tu-tien/treo-may", crate::http::handlers::idle_farming::store);
        route.get("/tu-tien/cua-hang", idle_shop::index);
        route.post("/tu-tien/cua-hang", idle_shop::store);
        route.get("/tu-tien/che-tao", idle_crafting::index);
        route.post("/tu-tien/che-tao", idle_crafting::store);
        route.post("/tu-tien/che-tao/dung-binh", idle_crafting::tonics::store);
        route.get("/api/tu-tien/che-tao", idle_crafting::show);
        route.get("/tu-tien/tu-luyen", idle_cultivation::show);
        route.post("/tu-tien/dot-pha", idle_cultivation::store);
        route.get("/tu-tien/trang-bi", idle_equipment::index);
        route.post("/tu-tien/trang-bi", idle_equipment::store);
        route.post("/api/tu-tien/tui-do", idle_inventory::store);
        route.get("/api/tts", pronunciations::show);
        route.get("/api/learning", vocabulary_history::show);
        route.post("/api/learning", vocabulary_sessions::store);
        route.get("/api/essential", essential_sessions::index);
        route.post("/api/essential", essential_sessions::store);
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
        route.get("/wiki", wiki::index);
        route.get("/wiki/vat-pham", wiki_items::index);
        route.get("/wiki/cua-hang", wiki_shops::index);
        route.get("/admin/users", admin_users::index);
    });

    route.fallback(async || laravel::abort(404));
}
