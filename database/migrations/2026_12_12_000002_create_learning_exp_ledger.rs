use laravel::db::{Transaction, col};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("learning_exp_ledger", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("source");
            table.string("attempt_id");
            table.string("scope");
            table.integer("amount");
            table.jsonb("request");
            table.jsonb("result");
            table.timestamp("created_at");
            table.primary(["user_id", "source", "attempt_id"]);
            table.index(["user_id", "source", "scope", "created_at"]);
            table.check(
                "learning_exp_ledger_source_check",
                col("source").is_in(["vocabulary", "essential"]),
            );
            table.check("learning_exp_ledger_amount_check", col("amount").ge(0));
        })
        .await
}
