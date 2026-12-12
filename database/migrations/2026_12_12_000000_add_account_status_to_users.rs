use laravel::db::{Transaction, col};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("role").default("learner");
            table.boolean("disabled").default(false);
            table.check("users_role_check", col("role").is_in(["learner", "admin"]));
        })
        .await
}
