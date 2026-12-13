use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("learning_achievements", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.primary(["user_id"]);
            table.integer("version");
            table.jsonb("state");
            table.timestamp("updated_at");
        })
        .await?;
    tx.schema()
        .alter("learning_exp_ledger", |table| {
            table.big_integer("achievement_order").nullable();
            table.index(["user_id", "created_at", "source", "attempt_id"]);
        })
        .await
}
