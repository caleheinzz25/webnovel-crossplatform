use crate::models::{Author, Novel, NovelSubmission, NovelUploadPayload, UploadEligibility};
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn check_novel_upload_eligibility(
    state: State<'_, AppState>,
) -> Result<UploadEligibility, String> {
    let (username, level, role) = {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        (profile.username.clone(), profile.level, profile.role.clone())
    };

    let is_admin = role.eq_ignore_ascii_case("admin");

    if level < 2 && !is_admin {
        return Ok(UploadEligibility {
            can_upload: false,
            level_required: 2,
            user_level: level,
            is_admin: false,
            days_until_next_upload: 0,
            last_uploaded_at: None,
            message: "Akses ditolak: Fitur unggah novel memerlukan akun minimal Level 2 (2.000 XP). Baca chapter untuk naik level!".to_string(),
        });
    }

    if is_admin {
        return Ok(UploadEligibility {
            can_upload: true,
            level_required: 2,
            user_level: level,
            is_admin: true,
            days_until_next_upload: 0,
            last_uploaded_at: None,
            message: "Hak akses Admin aktif: Kuota tidak terbatas untuk mempublikasikan novel.".to_string(),
        });
    }

    // Check 7-day rate limit (1 upload per week)
    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let last_record: Result<Option<(i64, String)>, sqlx::Error> = sqlx::query_as(
            "SELECT EXTRACT(EPOCH FROM (NOW() - created_at))::int8 AS seconds_elapsed,
                    to_char(created_at, 'YYYY-MM-DD HH24:MI') AS created_at_str
             FROM public.novel_submissions 
             WHERE user_id = $1 
             ORDER BY created_at DESC 
             LIMIT 1"
        )
        .bind(&username)
        .fetch_optional(&pool)
        .await;

        if let Ok(Some((seconds, date_str))) = last_record {
            let one_week_seconds = 7 * 24 * 3600;
            if seconds < one_week_seconds {
                let remaining_seconds = one_week_seconds - seconds;
                let remaining_days = (remaining_seconds + 86399) / 86400;
                return Ok(UploadEligibility {
                    can_upload: false,
                    level_required: 2,
                    user_level: level,
                    is_admin: false,
                    days_until_next_upload: remaining_days,
                    last_uploaded_at: Some(date_str.clone()),
                    message: format!(
                        "Batas mingguan tercapai: Anda hanya dapat mengunggah 1 novel setiap 7 hari. Pengunggahan terakhir Anda pada {}. Coba lagi dalam {} hari.",
                        date_str, remaining_days
                    ),
                });
            }
        }
    } else {
        // In-memory fallback check
        let subs = state.novel_submissions.lock().map_err(|e| e.to_string())?;
        if let Some(last) = subs.iter().filter(|s| s.user_id == username).last() {
            return Ok(UploadEligibility {
                can_upload: false,
                level_required: 2,
                user_level: level,
                is_admin: false,
                days_until_next_upload: 6,
                last_uploaded_at: last.created_at.clone(),
                message: "Batas mingguan tercapai: Anda sudah memiliki pengunggahan aktif minggu ini.".to_string(),
            });
        }
    }

    Ok(UploadEligibility {
        can_upload: true,
        level_required: 2,
        user_level: level,
        is_admin: false,
        days_until_next_upload: 0,
        last_uploaded_at: None,
        message: "Memenuhi syarat: Kuota unggah 1 novel minggu ini tersedia.".to_string(),
    })
}

#[tauri::command]
pub async fn submit_novel_upload(
    state: State<'_, AppState>,
    payload: NovelUploadPayload,
) -> Result<NovelSubmission, String> {
    // 1. Check eligibility
    let eligibility = check_novel_upload_eligibility(state.clone()).await?;
    if !eligibility.can_upload {
        return Err(eligibility.message);
    }

    let username = {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        profile.username.clone()
    };

    let title_slug = payload.title
        .to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-");

    let sub_id = format!("{}-{}", title_slug, std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs() % 100000);

    let default_cover = payload.cover.clone().unwrap_or_else(|| {
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80".to_string()
    });

    let submission = NovelSubmission {
        id: sub_id.clone(),
        user_id: username.clone(),
        title: payload.title.clone(),
        raw_title: payload.raw_title.clone(),
        author: payload.author.clone(),
        genre: payload.genre.clone(),
        tags: payload.tags.clone(),
        cover: Some(default_cover.clone()),
        synopsis: payload.synopsis.clone(),
        chapters_count: payload.chapters_count,
        words_count: payload.words_count,
        file_name: Some(payload.file_name.clone()),
        file_size: payload.file_size,
        status: "Pending Approval".to_string(),
        admin_notes: None,
        created_at: Some("Just now".to_string()),
    };

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "INSERT INTO public.novel_submissions 
             (id, user_id, title, raw_title, author, genre, tags, cover, synopsis, chapters_count, words_count, file_name, file_size, status) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'Pending Approval')"
        )
        .bind(&sub_id)
        .bind(&username)
        .bind(&payload.title)
        .bind(&payload.raw_title)
        .bind(&payload.author)
        .bind(&payload.genre)
        .bind(&payload.tags)
        .bind(&default_cover)
        .bind(&payload.synopsis)
        .bind(payload.chapters_count)
        .bind(payload.words_count)
        .bind(&payload.file_name)
        .bind(payload.file_size)
        .execute(&pool)
        .await;
    }

    {
        let mut subs = state.novel_submissions.lock().map_err(|e| e.to_string())?;
        subs.push(submission.clone());
    }

    Ok(submission)
}

#[tauri::command]
pub async fn get_novel_submissions(
    state: State<'_, AppState>,
) -> Result<Vec<NovelSubmission>, String> {
    let (username, role) = {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        (profile.username.clone(), profile.role.clone())
    };

    let is_admin = role.eq_ignore_ascii_case("admin");

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let query_sql = if is_admin {
            "SELECT json_agg(t)::text FROM (
                SELECT id, user_id AS \"userId\", title, raw_title AS \"rawTitle\", 
                       author, genre, tags, cover, synopsis, 
                       chapters_count AS \"chaptersCount\", words_count AS \"wordsCount\", 
                       file_name AS \"fileName\", file_size AS \"fileSize\", 
                       status, admin_notes AS \"adminNotes\", 
                       to_char(created_at, 'YYYY-MM-DD HH24:MI') AS \"createdAt\"
                FROM public.novel_submissions 
                ORDER BY created_at DESC
             ) t"
        } else {
            "SELECT json_agg(t)::text FROM (
                SELECT id, user_id AS \"userId\", title, raw_title AS \"rawTitle\", 
                       author, genre, tags, cover, synopsis, 
                       chapters_count AS \"chaptersCount\", words_count AS \"wordsCount\", 
                       file_name AS \"fileName\", file_size AS \"fileSize\", 
                       status, admin_notes AS \"adminNotes\", 
                       to_char(created_at, 'YYYY-MM-DD HH24:MI') AS \"createdAt\"
                FROM public.novel_submissions 
                WHERE user_id = $1 
                ORDER BY created_at DESC
             ) t"
        };

        let query_res: Result<Option<String>, sqlx::Error> = if is_admin {
            sqlx::query_scalar(query_sql).fetch_one(&pool).await
        } else {
            sqlx::query_scalar(query_sql).bind(&username).fetch_one(&pool).await
        };

        if let Ok(Some(json_str)) = query_res {
            if let Ok(subs) = serde_json::from_str::<Vec<NovelSubmission>>(&json_str) {
                return Ok(subs);
            }
        }
    }

    let subs = state.novel_submissions.lock().map_err(|e| e.to_string())?;
    if is_admin {
        Ok(subs.clone())
    } else {
        Ok(subs.iter().filter(|s| s.user_id == username).cloned().collect())
    }
}

#[tauri::command]
pub async fn review_novel_submission(
    state: State<'_, AppState>,
    submission_id: String,
    action: String,
    admin_notes: Option<String>,
) -> Result<NovelSubmission, String> {
    // Only Admin can review submissions
    {
        let profile = state.user_profile.lock().map_err(|e| e.to_string())?;
        if !profile.role.eq_ignore_ascii_case("admin") {
            return Err("Akses ditolak: Hanya Admin yang dapat memoderasi antrean unggahan novel.".to_string());
        }
    }

    let is_approve = action.eq_ignore_ascii_case("approve");
    let new_status = if is_approve { "Approved" } else { "Rejected" };

    let pool_opt = {
        let pool_guard = state.db_pool.lock().map_err(|e| e.to_string())?;
        pool_guard.clone()
    };

    if let Some(pool) = pool_opt {
        let _ = sqlx::query(
            "UPDATE public.novel_submissions 
             SET status = $1, admin_notes = $2, updated_at = NOW() 
             WHERE id = $3"
        )
        .bind(new_status)
        .bind(&admin_notes)
        .bind(&submission_id)
        .execute(&pool)
        .await;

        if is_approve {
            // Publish the approved submission into public.novels
            let _ = sqlx::query(
                "INSERT INTO public.novels 
                 (id, title, raw_title, cover, status, chapters, characters, author_raw, synopsis, tags)
                 SELECT id, title, COALESCE(raw_title, ''), COALESCE(cover, ''), 'Ongoing', 
                        chapters_count, (words_count / 1000)::text || 'K', author, synopsis, tags
                 FROM public.novel_submissions 
                 WHERE id = $1
                 ON CONFLICT (id) DO UPDATE 
                 SET status = 'Ongoing', updated_at_text = 'Recently Approved'"
            )
            .bind(&submission_id)
            .execute(&pool)
            .await;
        }
    }

    let mut subs = state.novel_submissions.lock().map_err(|e| e.to_string())?;
    if let Some(sub) = subs.iter_mut().find(|s| s.id == submission_id) {
        sub.status = new_status.to_string();
        sub.admin_notes = admin_notes;

        if is_approve {
            // Also add to in-memory novels list
            let mut novels = state.novels.lock().map_err(|e| e.to_string())?;
            if !novels.iter().any(|n| n.id == sub.id) {
                novels.insert(0, Novel {
                    id: sub.id.clone(),
                    title: sub.title.clone(),
                    raw_title: sub.raw_title.clone().unwrap_or_default(),
                    cover: sub.cover.clone().unwrap_or_default(),
                    status: "Ongoing".to_string(),
                    views: "0".to_string(),
                    chapters: sub.chapters_count as u32,
                    rating: 0.0,
                    readers: 0,
                    characters: format!("{}K", sub.words_count / 1000),
                    gems: 0,
                    ai_progress: 100.0,
                    unlocked_chapters: Some(sub.chapters_count as u32),
                    total_ai_chapters: Some(sub.chapters_count as u32),
                    gender: "General".to_string(),
                    author: sub.author.clone().map(|a| Author { raw: a, pinyin: "".to_string() }),
                    added_date: Some("Today".to_string()),
                    requested_by: Some(sub.user_id.clone()),
                    rankings: None,
                    tags: sub.tags.clone(),
                    tag_categories: None,
                    similar_novels: None,
                    synopsis: sub.synopsis.clone().unwrap_or_default(),
                    latest_chapter: Some(format!("Chapter {}", sub.chapters_count)),
                    updated_at: Some("Recently Approved".to_string()),
                    votes: Some(0),
                });
            }
        }

        return Ok(sub.clone());
    }

    Ok(NovelSubmission {
        id: submission_id,
        user_id: "unknown".to_string(),
        title: "Reviewed Novel".to_string(),
        raw_title: None,
        author: None,
        genre: None,
        tags: vec![],
        cover: None,
        synopsis: None,
        chapters_count: 0,
        words_count: 0,
        file_name: None,
        file_size: 0,
        status: new_status.to_string(),
        admin_notes,
        created_at: Some("Recently".to_string()),
    })
}
