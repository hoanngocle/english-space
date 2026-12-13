use laravel::db::{self, col, values};
use laravel::time::Timestamp;
use serde_json::{Value, json};
use unicode_normalization::UnicodeNormalization;

use crate::{models::User, progression};

pub(crate) mod achievements;
pub(crate) mod essential;
pub(crate) mod vocabulary;
pub(crate) mod writing;

struct Attempt<'a> {
    source: &'static str,
    id: &'a str,
    scope: &'a str,
    retry_of: Option<&'a str>,
    request: Value,
}

struct Graded {
    result: Value,
    exp: i32,
}

#[derive(db::FromRow)]
struct SavedAttempt {
    request: Value,
    result: Value,
}

async fn save(
    user: &User,
    attempt: Attempt<'_>,
    grade: impl AsyncFnOnce(Option<Value>, Timestamp) -> laravel::Result<Graded>,
) -> laravel::Result<Value> {
    if !valid_attempt_id(attempt.id) || attempt.retry_of.is_some_and(|id| !valid_attempt_id(id)) {
        return Err(laravel::abort_with(422, "Mã lượt học không hợp lệ."));
    }
    db::transaction(async |_| {
        // Serialize both learning sources so each response sees the correct before/after EXP.
        let active: Option<u64> = db::table("users")
            .filter(col("id").eq(user.id) & col("disabled").eq(false))
            .lock_for_update()
            .value("id")
            .await?;
        if active.is_none() {
            return Err(laravel::abort(401));
        }

        let scope = col("user_id").eq(user.id) & col("source").eq(attempt.source);
        let saved = db::table("learning_exp_ledger")
            .filter(scope.clone() & col("attempt_id").eq(attempt.id))
            .select(["request", "result"])
            .first::<SavedAttempt>()
            .await?;
        if let Some(saved) = saved {
            return if saved.request == attempt.request {
                Ok(saved.result)
            } else {
                Err(laravel::abort_with(
                    409,
                    "Mã lượt học đã được sử dụng cho dữ liệu khác.",
                ))
            };
        }
        let previous = if let Some(id) = attempt.retry_of {
            let result = db::table("learning_exp_ledger")
                .filter(scope & col("scope").eq(attempt.scope) & col("attempt_id").eq(id))
                .value::<Value>("result")
                .await?;
            Some(result.ok_or_else(invalid_retry)?)
        } else {
            None
        };

        let now = laravel::now().timestamp();
        let Graded {
            mut result,
            exp: base_exp,
        } = grade(previous, now).await?;
        let mut state = achievements::store::load(user.id).await?;
        // Newly earned badges affect the next submission.
        let reward = achievements::reward_with_badges(base_exp, state.bonus_half_percent())?;
        let exp = reward.exp;
        state.apply(achievements::Event::from_attempt(&attempt, &result, now)?);
        let before = progression::total_exp(user.id).await?;
        let after = before
            .checked_add(i64::from(exp))
            .filter(|&total| total <= 9_007_199_254_740_991)
            .ok_or_else(|| laravel::Error::msg("Learning EXP overflow"))?;
        if attempt.request["mode"] != "flashcard"
            && (attempt.request["mode"] != "writing" || result["writing"]["counts"].is_array())
        {
            result["reward"] = json!(reward);
        }

        db::table("learning_exp_ledger")
            .insert(values! {
                user_id: user.id, source: attempt.source, attempt_id: attempt.id,
                scope: attempt.scope, request: attempt.request, result: result.clone(),
                amount: exp, created_at: now, achievement_order: state.sessions as i64,
            })
            .await?;

        achievements::store::persist(user.id, &state).await?;
        if result.get("reward").is_some() {
            result["progressionChange"] = json!({
                "before": progression::summary(before),
                "after": progression::summary(after),
            });
        }
        Ok(result)
    })
    .await
}

fn invalid_retry() -> laravel::Error {
    laravel::abort_with(422, "Lượt ôn lại phải gồm các câu trả lời sai của lượt trước.")
}

fn valid_attempt_id(id: &str) -> bool {
    (10..=80).contains(&id.len())
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'_' || byte == b'-')
}

enum QuestionKind {
    Vocabulary,
    Reading,
    Listening,
}

fn reward_exp(kind: QuestionKind, correct: i32, total: i32) -> i32 {
    let base = match kind {
        QuestionKind::Vocabulary => 16,
        QuestionKind::Reading => 80,
        QuestionKind::Listening => 120,
    };
    let tenths = match correct {
        0 => 0,
        correct if correct == total => 20,
        correct if correct * 10 >= total * 9 => 15,
        correct if correct * 2 >= total => 7,
        _ => 5,
    };
    base * total * tenths / 10
}

fn words_normalized(text: &str, trim_punctuation: bool) -> String {
    let normalized = text.nfc().collect::<String>().to_lowercase();
    let trimmed = normalized.trim();
    let text = if trim_punctuation {
        trimmed.trim_end_matches(['.', '!', '?', '。'])
    } else {
        trimmed
    };
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}
