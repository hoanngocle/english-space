use laravel::db::{self, col, values};
use laravel::time::Timestamp;
use serde_json::Value;

use super::{Attempt, Event, State};

const VERSION: i32 = 1;

#[derive(db::FromRow)]
struct Snapshot {
    version: i32,
    state: Value,
}

#[derive(db::FromRow)]
struct Record {
    source: String,
    scope: String,
    attempt_id: String,
    request: Value,
    result: Value,
    created_at: Timestamp,
}

impl Record {
    fn event(&self) -> laravel::Result<Event> {
        let source = match self.source.as_str() {
            "vocabulary" => "vocabulary",
            "essential" => "essential",
            _ => {
                return Err(laravel::Error::msg(format!(
                    "Unknown learning source for {}",
                    self.attempt_id
                )));
            }
        };
        let attempt = Attempt {
            source,
            id: &self.attempt_id,
            scope: &self.scope,
            retry_of: self.request["retryOf"].as_str(),
            request: self.request.clone(),
        };
        Event::from_attempt(&attempt, &self.result, self.created_at)
    }
}

async fn snapshot(user_id: u64) -> laravel::Result<Option<State>> {
    let Some(row) = db::table("learning_achievements")
        .filter(col("user_id").eq(user_id))
        .select(["version", "state"])
        .first::<Snapshot>()
        .await?
    else {
        return Ok(None);
    };
    if row.version != VERSION {
        return Err(laravel::Error::msg("Unsupported achievement snapshot version"));
    }
    Ok(Some(serde_json::from_value(row.state)?))
}

pub(crate) async fn load(user_id: u64) -> laravel::Result<State> {
    match snapshot(user_id).await? {
        Some(state) => Ok(state),
        None => replay(user_id).await,
    }
}

async fn replay(user_id: u64) -> laravel::Result<State> {
    let mut state = State::default();
    let mut page = 1;
    loop {
        // Historical rows have no sequence. New ties follow the user lock's commit order.
        let rows = db::table("learning_exp_ledger")
            .filter(col("user_id").eq(user_id))
            .select(["source", "scope", "attempt_id", "request", "result", "created_at"])
            .order_by("created_at")
            .order_by(db::raw!("COALESCE(achievement_order, 0)").asc())
            .order_by("source")
            .order_by("attempt_id")
            .for_page(page, 500)
            .get::<Record>()
            .await?;
        for row in &rows {
            state.apply(row.event()?);
        }
        if rows.len() < 500 {
            break;
        }
        page += 1;
    }
    Ok(state)
}

pub(in crate::learning) async fn persist(user_id: u64, state: &State) -> laravel::Result<()> {
    db::table("learning_achievements")
        .upsert(
            values! {
                user_id: user_id, version: VERSION, state: serde_json::to_value(state)?,
                updated_at: laravel::now().timestamp()
            },
            ["user_id"],
            ["version", "state", "updated_at"],
        )
        .await?;
    Ok(())
}

pub(crate) struct Report {
    pub sessions: usize,
    pub changed: bool,
}

pub(crate) async fn rebuild(user_id: u64, dry_run: bool) -> laravel::Result<Report> {
    db::transaction(async |_| {
        db::table("users")
            .filter(col("id").eq(user_id))
            .lock_for_update()
            .value::<u64>("id")
            .await?
            .ok_or_else(|| laravel::Error::msg("Unknown user"))?;
        let previous = snapshot(user_id).await?;
        let mut state = replay(user_id).await?;
        if let Some(saved) = &previous {
            let mut days = std::mem::take(&mut state.days);
            days.extend(&saved.days);
            for day in days {
                state.record_day(day)
            }
            for (key, &day) in &saved.awards {
                state
                    .awards
                    .entry(key.clone())
                    .and_modify(|old| *old = (*old).min(day))
                    .or_insert(day);
            }
        }
        let changed = previous.as_ref() != Some(&state);
        if changed && !dry_run {
            persist(user_id, &state).await?
        }
        Ok(Report {
            sessions: state.sessions,
            changed,
        })
    })
    .await
}
