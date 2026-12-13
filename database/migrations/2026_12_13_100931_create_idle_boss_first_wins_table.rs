use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("idle_boss_first_wins", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.integer("boss_id");
            table.date("win_date");
            table.timestamp("won_at");
            table.timestamp("rewarded_at").nullable();
            table.primary(["user_id", "boss_id", "win_date"]);
        })
        .await
}
