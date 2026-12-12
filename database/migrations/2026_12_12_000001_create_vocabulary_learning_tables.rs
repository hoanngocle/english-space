use laravel::db::{Transaction, col};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("vocabulary_sessions", |table| {
            table.string("id").primary();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("lesson");
            table.string("mode");
            table.integer("duration_ms");
            table.timestamp("created_at");
            table.integer("score").nullable();
            table.integer("total");
            table.boolean("include_word_families").default(false);
            table.check(
                "vocabulary_sessions_mode_check",
                col("mode").is_in(["flashcard", "writing", "test"]),
            );
            table.index(["user_id", "lesson", "created_at", "id"]);
        })
        .await?;

    tx.schema()
        .create("vocabulary_progress", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("lesson");
            table.integer("word_id");
            table.integer("reviews");
            table.integer("correct");
            table.integer("incorrect");
            table.integer("streak");
            table.string("status");
            table.timestamp("last_reviewed_at");
            table.check(
                "vocabulary_progress_status_check",
                col("status").is_in(["learning", "learned"]),
            );
            table.primary(["user_id", "lesson", "word_id"]);
        })
        .await
}
