use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_vocabulary_library_renders(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let library = app.get("/tu-vung").acting_as(&user).await;
    library
        .assert_ok()
        .assert_head()
        .title("English Space - Thư viện từ vựng");
    let page = library.assert_inertia();
    page.component("Vocabulary/Index");

    let alias = app
        .get("/vocabulary")
        .acting_as(&user)
        .header("X-Inertia", "true")
        .header("X-Inertia-Version", &page.page().version)
        .await;
    alias
        .assert_ok()
        .assert_head()
        .title("English Space - Thư viện từ vựng");
    alias.assert_inertia().component("Vocabulary/Index");
    Ok(())
}
