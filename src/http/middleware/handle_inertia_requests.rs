use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::User;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let user = user.map(|user| {
            json!({
                "id": user.id.to_string(),
                "name": user.name,
                "email": user.email,
                "role": user.role,
            })
        });

        Ok(props! {
            auth => json!({ "user": user }),
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn configure(&self, config: inertia::Config) -> inertia::Config {
        let app = &laravel::config().app;
        // Custom local domains over HTTP cannot use Web Crypto.
        let local_http = app.env.is_local() && app.url.starts_with("http://");
        config.encrypt_history(!local_http)
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
