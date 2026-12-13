use std::sync::LazyLock;

use laravel::db::{self, col};
use laravel::time::Timestamp;
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use super::{CAPACITY, Change, Character, commit, load};
use crate::models::User;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Offer {
    code: String,
    name: String,
    level: usize,
    price: u64,
    icon: String,
    slot: Option<String>,
    tier: Option<u8>,
    quality: Option<u8>,
    set_name: Option<String>,
    effect: Option<u64>,
}

static OFFERS: LazyLock<Vec<Offer>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../database/content/progression/idle-shop.v1.json"))
        .expect("valid idle shop catalog")
});

#[laravel::input]
#[validate(authenticated)]
pub struct Order {
    #[validate(required, max_length(64))]
    pub operation: String,
    #[validate(required, max_length(40))]
    pub code: String,
    #[validate(required, min_value(1), max_value(99))]
    pub quantity: u64,
    #[validate(required, min_value(1))]
    pub total: u64,
}

pub async fn buy(user: &User, order: &Order) -> laravel::Result<()> {
    let Some(offer) = OFFERS.iter().find(|offer| offer.code == order.code) else {
        invalid!(code => "Món này không có trong Kỳ Trân Các.");
    };
    if !(1..=99).contains(&order.quantity) {
        invalid!(quantity => "Mỗi lần mua từ 1 đến 99 món.");
    }
    let total = offer.price * order.quantity;
    if order.total != total {
        invalid!(total => "Giá đã thay đổi. Hãy chọn lại món để xác nhận giá mới.");
    }
    let receipt = json!({
        "name": offer.name, "code": offer.code, "quantity": order.quantity, "price": offer.price, "total": total
    });
    commit(
        user,
        "shop",
        &order.operation,
        receipt,
        Change::Purchase(offer, order.quantity),
    )
    .await?;
    Ok(())
}

impl Character {
    pub(super) fn purchase(&mut self, offer: &Offer, quantity: u64) -> laravel::Result<()> {
        if self.level < offer.level {
            invalid!(code => "Bạn chưa đủ cấp để mua món này.");
        }
        let Some(balance) = self.stone_tenths.checked_sub(offer.price * quantity * 10) else {
            invalid!(total => "Bạn không đủ Linh Thạch.");
        };
        if !self.pending.is_empty() {
            invalid!(quantity => "Hãy nhận hết đồ đang chờ trước khi mua.");
        }
        self.deposit(&offer.code, quantity)?;
        if !self.pending.is_empty() {
            invalid!(quantity => "Túi không đủ chỗ cho số lượng này.");
        }
        self.stone_tenths = balance;
        Ok(())
    }
}

pub async fn storefront(user: &User) -> laravel::Result<Value> {
    let character: Character = serde_json::from_value(load(user, false).await?.state)?;
    let history = db::table("idle_inventory_ledger")
        .filter(col("user_id").eq(user.id) & col("source").eq("shop"))
        .select(["revision", "created_at", "request"])
        .order_by(col("revision").desc())
        .limit(20)
        .get::<(i64, Timestamp, Value)>()
        .await?;
    let receipts: Vec<_> = history
        .into_iter()
        .map(|(id, at, request)| json!({"id": id, "at": at, "order": request}))
        .collect();
    let stacks: Vec<_> = character.items.iter().map(|item| &item.code).collect();
    Ok(json!({
        "offers": &*OFFERS, "history": receipts, "level": character.level,
        "stoneTenths": character.stone_tenths, "used": character.used(), "capacity": CAPACITY,
        "pending": !character.pending.is_empty(), "stacks": stacks,
    }))
}
