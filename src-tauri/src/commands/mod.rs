pub mod community;
pub mod database;
pub mod leaderboards;
pub mod library;
pub mod novels;
pub mod profile;
pub mod reader_settings;
pub mod requests;
pub mod submissions;
pub mod vote;

// Re-export all commands for convenient access and Tauri handler generation
pub use community::*;
pub use database::*;
pub use leaderboards::*;
pub use library::*;
pub use novels::*;
pub use profile::*;
pub use reader_settings::*;
pub use requests::*;
pub use submissions::*;
pub use vote::*;
