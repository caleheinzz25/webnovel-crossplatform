use crate::models::DatabaseStatus;
use crate::state::AppState;
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;
use tauri::State;

#[tauri::command]
pub async fn get_database_status(state: State<'_, AppState>) -> Result<DatabaseStatus, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };
    let db_url_configured = {
        let url_guard = state.database_url.lock().map_err(|e| e.to_string())?;
        url_guard.is_some()
    };

    if let Some(pool) = pool_opt {
        match sqlx::query("SELECT 1").execute(&pool).await {
            Ok(_) => Ok(DatabaseStatus {
                is_connected: true,
                provider: "Supabase PostgreSQL (Session Pooler / Direct)".to_string(),
                url_configured: true,
                message: "Successfully connected to Supabase PostgreSQL database.".to_string(),
            }),
            Err(err) => Ok(DatabaseStatus {
                is_connected: false,
                provider: "Supabase PostgreSQL (Offline / Retrying)".to_string(),
                url_configured: true,
                message: format!("Connection failed: {}", err),
            }),
        }
    } else {
        Ok(DatabaseStatus {
            is_connected: false,
            provider: "Local In-Memory / Fallback State".to_string(),
            url_configured: db_url_configured,
            message: if db_url_configured {
                "Pool not yet initialized. Will connect upon valid DATABASE_URL.".to_string()
            } else {
                "No DATABASE_URL configured in .env. Running seamlessly on local in-memory state.".to_string()
            },
        })
    }
}

#[tauri::command]
pub async fn connect_database(
    state: State<'_, AppState>,
    db_url: String,
) -> Result<DatabaseStatus, String> {
    let trimmed = db_url.trim().to_string();
    if trimmed.is_empty() {
        return Err("Database URL cannot be empty".to_string());
    }

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(8))
        .connect(&trimmed)
        .await
        .map_err(|e| format!("Failed to connect to Supabase: {}", e))?;

    sqlx::query("SELECT 1")
        .execute(&pool)
        .await
        .map_err(|e| format!("Verification failed: {}", e))?;

    {
        let mut pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        *pool_guard = Some(pool);
    }
    {
        let mut url_guard = state.database_url.lock().map_err(|e| e.to_string())?;
        *url_guard = Some(trimmed);
    }

    Ok(DatabaseStatus {
        is_connected: true,
        provider: "Supabase PostgreSQL (Session Pooler / Direct)".to_string(),
        url_configured: true,
        message: "Connected to Supabase PostgreSQL successfully!".to_string(),
    })
}
