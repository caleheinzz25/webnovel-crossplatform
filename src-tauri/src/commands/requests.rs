use crate::models::NovelRequest;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_novel_requests(state: State<'_, AppState>) -> Result<Vec<NovelRequest>, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_res: Result<Option<String>, sqlx::Error> = sqlx::query_scalar(
            "SELECT json_agg(t)::text FROM (
                SELECT id, title, COALESCE(raw_title, '') AS \"rawTitle\", 
                       COALESCE(genre, '') AS genre, COALESCE(source_url, '') AS \"sourceUrl\", 
                       COALESCE(reason, '') AS reason, upvotes, 
                       status, requested_by AS \"requestedBy\",
                       to_char(created_at, 'YYYY-MM-DD') AS \"createdAt\"
                FROM public.novel_requests 
                ORDER BY upvotes DESC
             ) t"
        )
        .fetch_one(&pool)
        .await;

        if let Ok(Some(json_str)) = query_res {
            if let Ok(reqs) = serde_json::from_str::<Vec<NovelRequest>>(&json_str) {
                if !reqs.is_empty() {
                    return Ok(reqs);
                }
            }
        }
    }

    let requests = state.novel_requests.lock().map_err(|e| e.to_string())?;
    Ok(requests.clone())
}

#[tauri::command]
pub async fn submit_novel_request(
    state: State<'_, AppState>,
    title: String,
    raw_title: String,
    genre: String,
    source_url: String,
    reason: String,
) -> Result<NovelRequest, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "INSERT INTO public.novel_requests (title, raw_title, genre, source_url, reason, upvotes, status, requested_by)
             VALUES ($1, $2, $3, $4, $5, 1, 'Pending Review', 'caleheinzz')"
        )
        .bind(&title)
        .bind(&raw_title)
        .bind(&genre)
        .bind(&source_url)
        .bind(&reason)
        .execute(&pool)
        .await;
    }

    let mut requests = state.novel_requests.lock().map_err(|e| e.to_string())?;
    let next_id = requests.iter().map(|r| r.id).max().unwrap_or(0) + 1;
    let new_req = NovelRequest {
        id: next_id,
        title,
        raw_title,
        genre,
        source_url,
        reason,
        upvotes: 1,
        status: "Pending Review".to_string(),
        requested_by: "caleheinzz".to_string(),
        created_at: "Just now".to_string(),
    };
    requests.insert(0, new_req.clone());
    Ok(new_req)
}

#[tauri::command]
pub async fn upvote_novel_request(state: State<'_, AppState>, request_id: u32) -> Result<NovelRequest, String> {
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query("UPDATE public.novel_requests SET upvotes = upvotes + 1 WHERE id = $1")
            .bind(request_id as i64)
            .execute(&pool)
            .await;
    }

    let mut requests = state.novel_requests.lock().map_err(|e| e.to_string())?;
    if let Some(req) = requests.iter_mut().find(|r| r.id == request_id) {
        req.upvotes += 1;
        return Ok(req.clone());
    }
    Err(format!("Request {} not found", request_id))
}
