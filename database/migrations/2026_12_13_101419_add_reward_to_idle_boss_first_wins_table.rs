use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("idle_boss_first_wins", |table| {
            table.jsonb("reward").nullable();
        })
        .await
}
