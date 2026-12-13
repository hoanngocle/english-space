mod app;
pub mod config;
mod console;
pub mod content;
pub mod events;
pub mod http;
pub mod idle_combat;
pub mod idle_crafting;
pub mod idle_inventory;
pub mod idle_maps;
pub mod idle_realms;
mod learning;
pub mod listeners;
pub mod models;
pub mod progression;
pub mod routes;
#[path = "../database/seeders/mod.rs"]
pub mod seeders;
pub mod testing;

pub use app::{configure, create};
