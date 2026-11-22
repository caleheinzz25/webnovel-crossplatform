use crate::models::LibraryNovel;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_library_novels(state: State<'_, AppState>) -> Result<Vec<LibraryNovel>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT COALESCE(json_agg(t), '[]'::json)::text FROM (
                SELECT l.novel_id AS id, n.title, n.cover, n.rating, 
                       to_char(l.last_read_at, 'YYYY-MM-DD HH24:MI') AS \"lastReadAt\",
                       COALESCE(n.updated_at_text, 'Recently') AS \"novelUpdated\",
                       l.current_chapter AS \"currentChapter\",
                       l.total_chapters AS \"totalChapters\",
                       l.folder
                FROM public.library_novels l
                JOIN public.novels n ON l.novel_id = n.id
                ORDER BY l.last_read_at DESC
            ) t"
        )
        .fetch_one(&pool)
        .await;

        if let Ok(Some(json_str)) = query_res {
            if let Ok(lib) = serde_json::from_str::<Vec<LibraryNovel>>(&json_str) {
                return Ok(lib);
            }
        }
    }

    let library = state.library.lock().map_err(|e| e.to_string())?;
    Ok(library.clone())
}

#[tauri::command]
pub async fn add_to_library(
    state: State<'_, AppState>,
    novel_id: String,
    folder: Option<String>,
) -> Result<LibraryNovel, String> {
    let folder_name = folder.unwrap_or_else(|| "Reading".to_string());
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "INSERT INTO public.library_novels (novel_id, folder, current_chapter, total_chapters)
             VALUES ($1, $2, 1, 100)
             ON CONFLICT (user_id, novel_id) DO UPDATE SET folder = $2, last_read_at = NOW()"
        )
        .bind(&novel_id)
        .bind(&folder_name)
        .execute(&pool)
        .await;
    }

    let mut library = state.library.lock().map_err(|e| e.to_string())?;
    if let Some(existing) = library.iter().find(|n| n.id == novel_id) {
        return Ok(existing.clone());
    }

    let novels = state.novels.lock().map_err(|e| e.to_string())?;
    let novel = novels
        .iter()
        .find(|n| n.id == novel_id)
        .ok_or_else(|| format!("Novel with id '{}' not found", novel_id))?;

    let new_item = LibraryNovel {
        id: novel.id.clone(),
        title: novel.title.clone(),
        cover: novel.cover.clone(),
        rating: novel.rating,
        last_read_at: "Just now".to_string(),
        novel_updated: novel.updated_at.clone().unwrap_or_else(|| "Recently".to_string()),
        current_chapter: 1,
        total_chapters: novel.chapters,
        folder: folder_name,
    };

    library.insert(0, new_item.clone());
    Ok(new_item)
}

#[tauri::command]
pub async fn update_library_progress(
    state: State<'_, AppState>,
    novel_id: String,
    current_chapter: u32,
) -> Result<LibraryNovel, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.library_novels 
             SET current_chapter = $1, last_read_at = NOW() 
             WHERE novel_id = $2"
        )
        .bind(current_chapter as i32)
        .bind(&novel_id)
        .execute(&pool)
        .await;
    }

    let mut library = state.library.lock().map_err(|e| e.to_string())?;
    if let Some(item) = library.iter_mut().find(|n| n.id == novel_id) {
        item.current_chapter = current_chapter;
        item.last_read_at = "Just now".to_string();
        return Ok(item.clone());
    }
    Err(format!("Novel '{}' is not in the library", novel_id))
}

#[tauri::command]
pub async fn update_library_folder(
    state: State<'_, AppState>,
    novel_id: String,
    folder: String,
) -> Result<LibraryNovel, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.library_novels SET folder = $1 WHERE novel_id = $2"
        )
        .bind(&folder)
        .bind(&novel_id)
        .execute(&pool)
        .await;
    }

    let mut library = state.library.lock().map_err(|e| e.to_string())?;
    if let Some(item) = library.iter_mut().find(|n| n.id == novel_id) {
        item.folder = folder;
        return Ok(item.clone());
    }
    Err(format!("Novel '{}' is not in the library", novel_id))
}

#[tauri::command]
pub async fn remove_from_library(
    state: State<'_, AppState>,
    novel_id: String,
) -> Result<bool, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query("DELETE FROM public.library_novels WHERE novel_id = $1")
            .bind(&novel_id)
            .execute(&pool)
            .await;
    }

    let mut library = state.library.lock().map_err(|e| e.to_string())?;
    let initial_len = library.len();
    library.retain(|n| n.id != novel_id);
    Ok(library.len() < initial_len)
}

#[tauri::command]
pub fn get_library_folders(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    let custom = state.custom_folders.lock().map_err(|e| e.to_string())?;
    let mut folders = vec![
        "Reading".to_string(),
        "Read Later".to_string(),
        "Completed".to_string(),
        "Trash".to_string(),
    ];
    folders.extend(custom.clone());
    Ok(folders)
}

#[tauri::command]
pub fn add_library_folder(
    state: State<'_, AppState>,
    folder_name: String,
) -> Result<Vec<String>, String> {
    let mut custom = state.custom_folders.lock().map_err(|e| e.to_string())?;
    let trimmed = folder_name.trim().to_string();
    if !trimmed.is_empty() && !custom.contains(&trimmed) {
        custom.push(trimmed);
    }
    let mut folders = vec![
        "Reading".to_string(),
        "Read Later".to_string(),
        "Completed".to_string(),
        "Trash".to_string(),
    ];
    folders.extend(custom.clone());
    Ok(folders)
}
