use laravel::config::Section;
use laravel::prelude::*;
use laravel::process::Process;
use serde_json::json;
use tokio::sync::Semaphore;

use crate::config::services::Pronunciation;

const VOICE: &str = "en-US-JennyNeural";
const MAX_AUDIO_BYTES: usize = 2 * 1024 * 1024;
static SYNTHESIS_SLOTS: Semaphore = Semaphore::const_new(4);

#[laravel::query]
pub struct PronunciationQuery {
    pub text: Option<String>,
}

pub async fn show(config: Section<Pronunciation>, Query(query): Query<PronunciationQuery>) -> Response {
    let text = query.text.as_deref().unwrap_or_default().trim();
    if text.is_empty() || text.encode_utf16().count() > 200 || text.chars().any(|c| c.is_ascii_control()) {
        return error(StatusCode::BAD_REQUEST, "Từ vựng phải có từ 1 đến 200 ký tự.");
    }

    let Ok(_permit) = SYNTHESIS_SLOTS.try_acquire() else {
        return error(StatusCode::TOO_MANY_REQUESTS, "Đang bận, vui lòng thử lại.");
    };

    match synthesize(&config, text).await {
        Ok(audio) => audio.with_headers([
            ("content-type", "audio/mpeg"),
            ("cache-control", "private, max-age=86400"),
        ]),
        Err(err) => {
            tracing::warn!(error = %err, "Pronunciation synthesis failed");
            error(
                StatusCode::SERVICE_UNAVAILABLE,
                "Chưa đọc được từ này. Vui lòng thử lại.",
            )
        }
    }
}

async fn synthesize(config: &Pronunciation, text: &str) -> laravel::Result<Vec<u8>> {
    let default_python = if cfg!(windows) {
        ".venv/Scripts/python.exe"
    } else {
        ".venv/bin/python"
    };
    let base = &laravel::config().app.base_path;
    let python = base.join(
        config
            .python
            .as_deref()
            .filter(|path| !path.is_empty())
            .unwrap_or(default_python),
    );
    let script = base.join("scripts/tts.py");
    let result = Process::new([python.as_os_str(), script.as_os_str(), text.as_ref(), VOICE.as_ref()])
        .timeout(20.seconds())
        .run()
        .await?
        .ensure_successful()?;
    let audio = result.output_bytes();
    if audio.is_empty() || audio.len() > MAX_AUDIO_BYTES {
        return Err(std::io::Error::other("Invalid pronunciation audio length").into());
    }

    Ok(audio.to_vec())
}

fn error(status: StatusCode, message: &str) -> Response {
    Json(json!({ "error": message })).with_status(status)
}
