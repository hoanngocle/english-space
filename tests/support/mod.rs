use laravel::Application;
use laravel::foundation::ApplicationBuilder;

pub fn ui_app() -> Application {
    configure_ui_app().create()
}

pub fn configure_ui_app() -> ApplicationBuilder {
    // UI-only routes have no database operations; keep the normal database test setup intact.
    app::configure().for_testing(env!("CARGO_MANIFEST_DIR")).with_envs([
        ("SESSION_DRIVER", "memory"),
        ("CACHE_STORE", "memory"),
        ("QUEUE_CONNECTION", "sync"),
        ("INERTIA_SSR", "false"),
        ("OTEL_SDK_DISABLED", "true"),
    ])
}
