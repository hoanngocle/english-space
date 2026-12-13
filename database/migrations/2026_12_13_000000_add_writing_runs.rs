use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("vocabulary_sessions", |table| {
            table.jsonb("writing").nullable();
        })
        .await?;
    tx.schema()
        .create("writing_runs", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("lesson");
            table.string("direction");
            table.boolean("families");
            table.jsonb("state");
            table.timestamp("updated_at");
            table.primary(["user_id", "lesson", "direction", "families"]);
        })
        .await
}
