use laravel::console::{Console, command};
use laravel::hash::MAX_PASSWORD_BYTES;
use laravel::model::create;
use laravel::validation::Validate;

use crate::models::User;

#[derive(Validate)]
struct AccountEmail {
    #[validate(email.message("Vui lòng nhập email hợp lệ."), max_length(254))]
    email: String,
}

/// Create an account for English Space.
#[command("user:create")]
async fn create_user(console: &mut Console) -> laravel::Result<()> {
    let name = console
        .ask("Tên người dùng")
        .required(true)
        .validate(|name: &String| {
            if (1..=255).contains(&name.trim().chars().count()) {
                Ok(())
            } else {
                Err("Tên cần từ 1 đến 255 ký tự.")
            }
        })
        .await?;
    let email = console.ask("Email").required(true).await?.trim().to_lowercase();
    AccountEmail { email: email.clone() }.validate().await?;
    let password = console
        .password("Mật khẩu")
        .required(true)
        .validate(|password: &String| {
            if password.chars().count() >= 12 && password.len() <= MAX_PASSWORD_BYTES {
                Ok(())
            } else {
                Err("Mật khẩu cần ít nhất 12 ký tự và tối đa 72 byte.")
            }
        })
        .await?;
    let admin = console.confirm("Cấp quyền quản trị?").default(false).await?;

    create!(User {
        name: name.trim(),
        email: &email,
        password: &password,
        role: if admin { "admin" } else { "learner" },
    })
    .await?;

    console.success("Đã tạo tài khoản.");
    Ok(())
}
