use crate::models::{ChapterContent, Novel, RecentChapterItem};
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_novels(state: State<'_, AppState>) -> Result<Vec<Novel>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT json_agg(t)::text FROM (
                SELECT id, title, COALESCE(raw_title, '') AS \"rawTitle\", 
                       cover, status, views, chapters, rating::float4 AS rating, 
                       readers, characters, gems, ai_progress::float4 AS \"aiProgress\", 
                       unlocked_chapters AS \"unlockedChapters\", 
                       total_ai_chapters AS \"totalAiChapters\", 
                       gender, tags, synopsis, 
                       CASE 
                           WHEN author_raw IS NOT NULL THEN json_build_object('raw', author_raw, 'pinyin', COALESCE(author_pinyin, ''))
                           ELSE NULL 
                       END AS author,
                       latest_chapter AS \"latestChapter\", 
                       updated_at_text AS \"updatedAt\", 
                       votes 
                FROM public.novels 
                ORDER BY created_at DESC
             ) t"
        )
        .fetch_one(&pool)
        .await;

        if let Ok(Some(json_str)) = query_res {
            if let Ok(novels) = serde_json::from_str::<Vec<Novel>>(&json_str) {
                if !novels.is_empty() {
                    return Ok(novels);
                }
            }
        }
    }

    let novels = state.novels.lock().map_err(|e| e.to_string())?;
    Ok(novels.clone())
}

#[tauri::command]
pub async fn get_novel_by_id(state: State<'_, AppState>, id: String) -> Result<Option<Novel>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT row_to_json(t)::text FROM (
                SELECT id, title, COALESCE(raw_title, '') AS \"rawTitle\", 
                       cover, status, views, chapters, rating::float4 AS rating, 
                       readers, characters, gems, ai_progress::float4 AS \"aiProgress\", 
                       unlocked_chapters AS \"unlockedChapters\", 
                       total_ai_chapters AS \"totalAiChapters\", 
                       gender, tags, synopsis, 
                       CASE 
                           WHEN author_raw IS NOT NULL THEN json_build_object('raw', author_raw, 'pinyin', COALESCE(author_pinyin, ''))
                           ELSE NULL 
                       END AS author,
                       latest_chapter AS \"latestChapter\", 
                       updated_at_text AS \"updatedAt\", 
                       votes 
                FROM public.novels 
                WHERE id = $1
             ) t"
        )
        .bind(&id)
        .fetch_optional(&pool)
        .await
        .map(|opt| opt.flatten());

        if let Ok(Some(json_str)) = query_res {
            if let Ok(novel) = serde_json::from_str::<Novel>(&json_str) {
                return Ok(Some(novel));
            }
        }
    }

    let novels = state.novels.lock().map_err(|e| e.to_string())?;
    Ok(novels.iter().find(|n| n.id == id).cloned())
}

#[tauri::command]
pub async fn search_novels(
    state: State<'_, AppState>,
    query: Option<String>,
    status: Option<String>,
    gender: Option<String>,
    min_rating: Option<f32>,
    tags: Option<Vec<String>>,
) -> Result<Vec<Novel>, String> {
    let novels = get_novels(state).await?;
    let filtered = novels
        .into_iter()
        .filter(|n| {
            if let Some(ref q) = query {
                if !q.is_empty() {
                    let q_lower = q.to_lowercase();
                    let match_title = n.title.to_lowercase().contains(&q_lower);
                    let match_raw = n.raw_title.to_lowercase().contains(&q_lower);
                    let match_synopsis = n.synopsis.to_lowercase().contains(&q_lower);
                    if !match_title && !match_raw && !match_synopsis {
                        return false;
                    }
                }
            }
            if let Some(ref s) = status {
                if s != "All" && &n.status != s {
                    return false;
                }
            }
            if let Some(ref g) = gender {
                if g != "All" && &n.gender != g {
                    return false;
                }
            }
            if let Some(min_r) = min_rating {
                if n.rating < min_r {
                    return false;
                }
            }
            if let Some(ref t_list) = tags {
                if !t_list.is_empty() {
                    let matches_any = t_list.iter().any(|t| {
                        n.tags.iter().any(|nt| nt.eq_ignore_ascii_case(t))
                    });
                    if !matches_any {
                        return false;
                    }
                }
            }
            true
        })
        .collect();

    Ok(filtered)
}

#[tauri::command]
pub fn get_recent_chapters(state: State<'_, AppState>) -> Result<Vec<RecentChapterItem>, String> {
    let items = state.recent_chapters.lock().map_err(|e| e.to_string())?;
    Ok(items.clone())
}

#[tauri::command]
pub async fn get_chapter_content(
    state: State<'_, AppState>,
    novel_id: String,
    chapter_number: u32,
) -> Result<ChapterContent, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT row_to_json(t)::text FROM (
                SELECT novel_id AS \"novelId\", chapter_number AS \"chapterNumber\", 
                       title, COALESCE(sub_title, '') AS \"subTitle\", 
                       COALESCE(model, 'Standard') AS model, paragraphs 
                FROM public.chapters 
                WHERE novel_id = $1 AND chapter_number = $2
             ) t"
        )
        .bind(&novel_id)
        .bind(chapter_number as i32)
        .fetch_optional(&pool)
        .await
        .map(|opt| opt.flatten());

        if let Ok(Some(json_str)) = query_res {
            if let Ok(content) = serde_json::from_str::<ChapterContent>(&json_str) {
                return Ok(content);
            }
        }
    }

    Ok(ChapterContent {
        novel_id,
        chapter_number,
        title: format!("Bab {}", chapter_number),
        sub_title: format!("Chapter {}", chapter_number),
        model: "Standard".to_string(),
        paragraphs: vec![],
    })
}

#[tauri::command]
pub async fn edit_novel_tags_genre(
    state: State<'_, AppState>,
    novel_id: String,
    tags: Vec<String>,
    genre: Option<String>,
) -> Result<Novel, String> {
    // Level 3 required for editing novel genre and tags
    {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        if profile.level < 3 && !profile.role.eq_ignore_ascii_case("admin") {
            return Err("Akses ditolak: Memerlukan akun Level 3 (minimal 5.000 XP) untuk mengedit genre dan tag novel.".to_string());
        }
    }

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.novels SET tags = $1 WHERE id = $2"
        )
        .bind(&tags)
        .bind(&novel_id)
        .execute(&pool)
        .await;
    }

    let mut novels = state.novels.lock().map_err(|e| e.to_string())?;
    if let Some(n) = novels.iter_mut().find(|n| n.id == novel_id) {
        n.tags = tags;
        if let Some(g) = genre {
            if let Some(ref mut cats) = n.tag_categories {
                if let Some(first) = cats.first_mut() {
                    first.name = g;
                }
            }
        }
        return Ok(n.clone());
    }
    Err(format!("Novel '{}' not found", novel_id))
}

#[tauri::command]
pub async fn edit_novel_lore(
    state: State<'_, AppState>,
    _novel_id: String,
    _title: String,
    _description: String,
) -> Result<bool, String> {
    // Level 3 required for editing novel lore
    {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        if profile.level < 3 && !profile.role.eq_ignore_ascii_case("admin") {
            return Err("Akses ditolak: Memerlukan akun Level 3 (minimal 5.000 XP) untuk mengedit lore & karakter novel.".to_string());
        }
    }
    Ok(true)
}
