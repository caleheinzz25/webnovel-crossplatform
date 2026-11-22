use crate::models::ReaderSettings;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_reader_settings(state: State<'_, AppState>) -> Result<ReaderSettings, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT row_to_json(t)::text FROM (
                SELECT theme, font_family AS \"fontFamily\", font_size AS \"fontSize\", 
                       line_height AS \"lineHeight\", term_colors_enabled AS \"termColorsEnabled\", 
                       translation_mode AS \"translationMode\", web_engine AS \"webEngine\", 
                       auto_unlock AS \"autoUnlock\", target_language AS \"targetLanguage\"
                FROM public.reader_settings 
                WHERE id = 'caleheinzz'
             ) t"
        )
        .fetch_optional(&pool)
        .await
        .map(|opt| opt.flatten());

        if let Ok(Some(json_str)) = query_res {
            if let Ok(settings) = serde_json::from_str::<ReaderSettings>(&json_str) {
                return Ok(settings);
            }
        }
    }

    let settings = state.reader_settings.lock().map_err(|e| e.to_string())?;
    Ok(settings.clone())
}

#[tauri::command]
pub async fn update_reader_settings(
    state: State<'_, AppState>,
    settings: ReaderSettings,
) -> Result<ReaderSettings, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.reader_settings 
             SET theme = $1, font_family = $2, font_size = $3, line_height = $4, 
                 term_colors_enabled = $5, translation_mode = $6, web_engine = $7, 
                 auto_unlock = $8, target_language = $9, updated_at = NOW()
             WHERE id = 'caleheinzz'"
        )
        .bind(&settings.theme)
        .bind(&settings.font_family)
        .bind(settings.font_size as i32)
        .bind(&settings.line_height)
        .bind(settings.term_colors_enabled)
        .bind(&settings.translation_mode)
        .bind(&settings.web_engine)
        .bind(settings.auto_unlock)
        .bind(settings.target_language.as_deref().unwrap_or("id"))
        .execute(&pool)
        .await;
    }

    let mut current = state.reader_settings.lock().map_err(|e| e.to_string())?;
    *current = settings.clone();
    Ok(settings)
}
