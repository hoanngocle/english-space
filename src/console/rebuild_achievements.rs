use laravel::console::{Console, command};
use laravel::db::{self, col};

use crate::learning::achievements::store;

/// Rebuild learning achievements without modifying previously granted EXP.
#[command("achievements:rebuild")]
async fn rebuild_achievements(
    #[arg(long)] user: Option<u64>,
    #[arg(long)] dry_run: bool,
    console: &mut Console,
) -> laravel::Result<()> {
    let (mut accounts, mut sessions, mut changed, mut errors) = (0, 0, 0, 0);
    let mut last = 0u64;
    loop {
        let ids = if let Some(id) = user {
            vec![id]
        } else {
            db::table("users")
                .filter(col("id").gt(last))
                .order_by("id")
                .limit(100)
                .pluck::<u64>("id")
                .await?
        };
        if ids.is_empty() {
            break;
        }
        for id in ids {
            last = id;
            accounts += 1;
            match store::rebuild(id, dry_run).await {
                Ok(report) => {
                    sessions += report.sessions;
                    changed += usize::from(report.changed);
                }
                Err(error) => {
                    errors += 1;
                    console.error(format!("User {id}: {error}"));
                }
            }
        }
        if user.is_some() {
            break;
        }
    }
    console.line(format!(
        "dry_run={dry_run} users={accounts} sessions={sessions} changed={changed} errors={errors}"
    ));
    if errors > 0 {
        return Err(laravel::Error::msg("Failed to rebuild some achievements"));
    }
    Ok(())
}
