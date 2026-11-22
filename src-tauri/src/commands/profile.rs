use crate::models::UserProfile;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_user_profile(state: State<'_, AppState>) -> Result<UserProfile, String> {
    let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
    Ok(profile.clone())
}

#[tauri::command]
pub async fn update_user_profile(
    state: State<'_, AppState>,
    username: String,
    bio: String,
) -> Result<UserProfile, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.profiles SET username = $1, bio = $2, updated_at = NOW() WHERE id = 'caleheinzz'"
        )
        .bind(&username)
        .bind(&bio)
        .execute(&pool)
        .await;
    }

    let mut profile = state.user_profile.lock().map_err(|e| e.to_string())?;
    profile.username = username;
    profile.bio = bio;
    Ok(profile.clone())
}

#[tauri::command]
pub async fn add_reading_xp(
    state: State<'_, AppState>,
    _novel_id: String,
    _chapter_number: u32,
) -> Result<UserProfile, String> {
    let (profile_clone, username) = {
        let mut profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        profile.xp += 1;
        profile.chapters_read += 1;

        let (lvl, next_xp) = crate::state::calculate_level_from_xp(profile.xp, &profile.role);
        if !profile.role.eq_ignore_ascii_case("admin") {
            profile.level = lvl;
            profile.xp_to_next = next_xp;
        }
        (profile.clone(), profile.username.clone())
    };

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.profiles 
             SET xp = xp + 1, 
                 chapters_read = chapters_read + 1,
                 level = CASE 
                     WHEN role = 'Admin' THEN level
                     WHEN xp + 1 >= 5000 THEN 3
                     WHEN xp + 1 >= 2000 THEN 2
                     ELSE 1
                 END,
                 xp_to_next = CASE 
                     WHEN role = 'Admin' THEN xp_to_next
                     WHEN xp + 1 >= 5000 THEN 10000
                     WHEN xp + 1 >= 2000 THEN 5000
                     ELSE 2000
                 END,
                 updated_at = NOW()
             WHERE id = 'caleheinzz' OR id = $1"
        )
        .bind(&username)
        .execute(&pool)
        .await;
    }

    Ok(profile_clone)
}
