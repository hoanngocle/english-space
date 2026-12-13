use laravel::db::{Transaction, col};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("idle_characters", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.primary(["user_id"]);
            table.big_integer("revision").default(0);
            table.jsonb("state");
            table.timestamps();
        })
        .await?;
    tx.schema()
        .create("idle_inventory_ledger", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("source");
            table.string("operation");
            table.big_integer("revision");
            table.big_integer("stone_delta");
            table.big_integer("stone_balance");
            table.big_integer("energy_delta");
            table.big_integer("energy_balance");
            table.jsonb("request");
            table.timestamp("created_at");
            table.primary(["user_id", "source", "operation"]);
            table.unique(["user_id", "revision"]);
            table.check("idle_stone_balance_nonnegative", col("stone_balance").ge(0));
            table.check("idle_energy_balance_nonnegative", col("energy_balance").ge(0));
        })
        .await
}
