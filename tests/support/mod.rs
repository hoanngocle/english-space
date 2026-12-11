use laravel::Application;

pub fn ui_app() -> Application {
    // UI-only routes have no database operations; keep the normal database test setup intact.
    app::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_envs([
            ("SESSION_DRIVER", "memory"),
            ("CACHE_STORE", "memory"),
            ("QUEUE_CONNECTION", "sync"),
            ("INERTIA_SSR", "false"),
            ("OTEL_SDK_DISABLED", "true"),
        ])
        .create()
}
