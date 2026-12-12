use laravel::auth::{Authenticatable, RememberToken, UserProvider, policy};
use laravel::container::singleton;
use laravel::hash::PasswordHash;
use laravel::model::{Faker, IntoCreate, create, factory, model, update};
use laravel::time::Timestamp;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    #[default]
    pub role: String,
    #[default]
    pub disabled: bool,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub fn manage_accounts(user: &User) -> bool {
        user.role == "admin"
    }
}

pub struct ActiveUsers;

#[singleton]
async fn active_users() -> laravel::Result<ActiveUsers> {
    Ok(ActiveUsers)
}

impl UserProvider for ActiveUsers {
    type User = User;

    async fn find(&self, id: &u64) -> laravel::Result<Option<User>> {
        User::query()
            .filter(User::id.eq(*id) & User::disabled.eq(false))
            .first()
            .await
    }

    async fn find_for_login(&self, email: &str) -> laravel::Result<Option<User>> {
        User::query()
            .filter(User::email.eq(email) & User::disabled.eq(false))
            .first()
            .await
    }

    async fn update_password(&self, user: &User, password: &PasswordHash) -> laravel::Result<()> {
        let mut user = user.clone();
        update!(user {
            password: password.clone()
        })
        .await?;
        Ok(())
    }

    async fn update_remember_token(&self, user: &User, token: &str) -> laravel::Result<()> {
        let mut user = user.clone();
        update!(user {
            remember_token: Some(RememberToken::from(token))
        })
        .await?;
        Ok(())
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}
