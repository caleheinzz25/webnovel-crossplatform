use crate::models::VoteCandidate;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_vote_candidates(state: State<'_, AppState>) -> Result<Vec<VoteCandidate>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT json_agg(t)::text FROM (
                SELECT id, title, COALESCE(raw_title, '') AS \"rawTitle\", 
                       COALESCE(genre, '') AS genre, votes, 
                       COALESCE(cover, '') AS cover, 
                       COALESCE(description, '') AS description, 
                       COALESCE(requested_by, '') AS \"requestedBy\",
                       false AS \"hasVoted\"
                FROM public.vote_candidates 
                ORDER BY votes DESC
             ) t"
        )
        .fetch_one(&pool)
        .await;

        if let Ok(Some(json_str)) = query_res {
            if let Ok(candidates) = serde_json::from_str::<Vec<VoteCandidate>>(&json_str) {
                if !candidates.is_empty() {
                    return Ok(candidates);
                }
            }
        }
    }

    let candidates = state.vote_candidates.lock().map_err(|e| e.to_string())?;
    Ok(candidates.clone())
}

#[tauri::command]
pub async fn vote_candidate(state: State<'_, AppState>, candidate_id: u32) -> Result<VoteCandidate, String> {
    // Level 2 required for voting novel release
    {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        if profile.level < 2 && !profile.role.eq_ignore_ascii_case("admin") {
            return Err("Akses ditolak: Memerlukan akun Level 2 (minimal 2.000 XP) untuk melakukan voting novel rilis.".to_string());
        }
    }

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query("UPDATE public.vote_candidates SET votes = votes + 1 WHERE id = $1")
            .bind(candidate_id as i64)
            .execute(&pool)
            .await;
    }

    let mut candidates = state.vote_candidates.lock().map_err(|e| e.to_string())?;
    if let Some(candidate) = candidates.iter_mut().find(|c| c.id == candidate_id) {
        if !candidate.has_voted {
            candidate.votes += 1;
            candidate.has_voted = true;
        }
        return Ok(candidate.clone());
    }
    Err(format!("Candidate {} not found", candidate_id))
}
