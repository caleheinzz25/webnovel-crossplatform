use crate::models::CommunityPost;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_community_posts(
    state: State<'_, AppState>,
    category: Option<String>,
) -> Result<Vec<CommunityPost>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT json_agg(t)::text FROM (
                SELECT id, author, COALESCE(author_avatar, '') AS \"authorAvatar\", 
                       COALESCE(author_tier, 'Member') AS \"authorTier\", 
                       title, content, category, 
                       to_char(created_at, 'YYYY-MM-DD HH24:MI') AS time, 
                       likes, replies, false AS \"isLiked\", pinned_badge AS \"pinnedBadge\"
                FROM public.community_posts
                WHERE ($1::text IS NULL OR category = $1::text)
                ORDER BY created_at DESC
             ) t"
        )
        .bind(category.as_deref().filter(|c| *c != "All"))
        .fetch_one(&pool)
        .await;

        if let Ok(Some(json_str)) = query_res {
            if let Ok(posts) = serde_json::from_str::<Vec<CommunityPost>>(&json_str) {
                if !posts.is_empty() {
                    return Ok(posts);
                }
            }
        }
    }

    let posts = state.community_posts.lock().map_err(|e| e.to_string())?;
    if let Some(cat) = category {
        if cat != "All" {
            let filtered: Vec<CommunityPost> = posts.iter().filter(|p| p.category == cat).cloned().collect();
            return Ok(filtered);
        }
    }
    Ok(posts.clone())
}

#[tauri::command]
pub async fn create_community_post(
    state: State<'_, AppState>,
    title: String,
    content: String,
    category: String,
) -> Result<CommunityPost, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "INSERT INTO public.community_posts (author, author_tier, title, content, category)
             VALUES ('caleheinzz', 'VIP Gold', $1, $2, $3)"
        )
        .bind(&title)
        .bind(&content)
        .bind(&category)
        .execute(&pool)
        .await;
    }

    let mut posts = state.community_posts.lock().map_err(|e| e.to_string())?;
    let next_id = posts.iter().map(|p| p.id).max().unwrap_or(0) + 1;
    let new_post = CommunityPost {
        id: next_id,
        author: "caleheinzz".to_string(),
        author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80".to_string(),
        author_tier: "VIP Gold".to_string(),
        title,
        content,
        category,
        time: "Just now".to_string(),
        likes: 0,
        replies: 0,
        is_liked: false,
        pinned_badge: None,
    };
    posts.insert(0, new_post.clone());
    Ok(new_post)
}

#[tauri::command]
pub async fn like_community_post(state: State<'_, AppState>, post_id: u32) -> Result<CommunityPost, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query("UPDATE public.community_posts SET likes = likes + 1 WHERE id = $1")
            .bind(post_id as i64)
            .execute(&pool)
            .await;
    }

    let mut posts = state.community_posts.lock().map_err(|e| e.to_string())?;
    if let Some(post) = posts.iter_mut().find(|p| p.id == post_id) {
        if post.is_liked {
            post.likes = post.likes.saturating_sub(1);
            post.is_liked = false;
        } else {
            post.likes += 1;
            post.is_liked = true;
        }
        return Ok(post.clone());
    }
    Err(format!("Post {} not found", post_id))
}

#[tauri::command]
pub async fn edit_community_post(
    state: State<'_, AppState>,
    post_id: u32,
    title: String,
    content: String,
) -> Result<CommunityPost, String> {
    // Level 3 required for editing community chat/discussions
    {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        if profile.level < 3 && !profile.role.eq_ignore_ascii_case("admin") {
            return Err("Akses ditolak: Memerlukan akun Level 3 (minimal 5.000 XP) untuk mengedit chat / diskusi komunitas.".to_string());
        }
    }

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.community_posts SET title = $1, content = $2 WHERE id = $3"
        )
        .bind(&title)
        .bind(&content)
        .bind(post_id as i64)
        .execute(&pool)
        .await;
    }

    let mut posts = state.community_posts.lock().map_err(|e| e.to_string())?;
    if let Some(post) = posts.iter_mut().find(|p| p.id == post_id) {
        post.title = title;
        post.content = content;
        return Ok(post.clone());
    }
    Err(format!("Post {} not found", post_id))
}
