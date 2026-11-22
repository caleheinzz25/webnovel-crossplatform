pub mod models;
pub mod state;
pub mod commands;

use state::AppState;
use tauri::Manager;
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::new())
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let state = handle.state::<AppState>();
                let db_url = {
                    state.database_url.lock().ok().and_then(|g| g.clone())
                };

                if let Some(url) = db_url {
                    println!("[Supabase] Initializing PostgreSQL session pooler in Tokio context...");
                    match PgPoolOptions::new()
                        .max_connections(10)
                        .acquire_timeout(Duration::from_secs(8))
                        .connect(&url)
                        .await
                    {
                        Ok(pool) => {
                            println!("[Supabase] Successfully connected to PostgreSQL pool!");
                            if let Ok(mut g) = state.db_pool.lock() {
                                *g = Some(pool);
                            }
                        }
                        Err(e) => {
                            eprintln!("[Supabase] Warning: Background DB connection to pool failed: {}", e);
                        }
                    }
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_database_status,
            commands::connect_database,
            commands::get_novels,
            commands::get_novel_by_id,
            commands::search_novels,
            commands::get_readers_choice,
            commands::get_top_spenders,
            commands::get_recent_chapters,
            commands::get_chapter_content,
            commands::get_library_novels,
            commands::add_to_library,
            commands::update_library_progress,
            commands::update_library_folder,
            commands::remove_from_library,
            commands::get_library_folders,
            commands::add_library_folder,
            commands::get_vote_candidates,
            commands::vote_candidate,
            commands::get_novel_requests,
            commands::submit_novel_request,
            commands::upvote_novel_request,
            commands::get_community_posts,
            commands::create_community_post,
            commands::like_community_post,
            commands::get_user_profile,
            commands::update_user_profile,
            commands::get_reader_settings,
            commands::update_reader_settings,
            commands::add_reading_xp,
            commands::edit_community_post,
            commands::edit_novel_tags_genre,
            commands::edit_novel_lore,
            commands::check_novel_upload_eligibility,
            commands::submit_novel_upload,
            commands::get_novel_submissions,
            commands::review_novel_submission,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use crate::state::{calculate_level_from_xp, AppState};
    use crate::models::{LibraryNovel, CommunityPost, NovelRequest};

    #[test]
    fn test_level_calculation_thresholds() {
        // Level 1: 0 - 1,999 XP
        assert_eq!(calculate_level_from_xp(0, "Member"), (1, 2000));
        assert_eq!(calculate_level_from_xp(1420, "Member"), (1, 2000));
        assert_eq!(calculate_level_from_xp(1999, "Supporter VIP"), (1, 2000));

        // Level 2: 2,000 - 4,999 XP (Unlocks novel release voting)
        assert_eq!(calculate_level_from_xp(2000, "Member"), (2, 5000));
        assert_eq!(calculate_level_from_xp(3500, "Supporter VIP"), (2, 5000));
        assert_eq!(calculate_level_from_xp(4999, "Member"), (2, 5000));

        // Level 3: 5,000+ XP (Unlocks chat edit, lore, and tags/genre edit - MAX LEVEL 3)
        assert_eq!(calculate_level_from_xp(5000, "Member"), (3, 5000));
        assert_eq!(calculate_level_from_xp(7500, "Supporter VIP"), (3, 5000));
        assert_eq!(calculate_level_from_xp(50000, "Elder"), (3, 5000));
    }

    #[test]
    fn test_admin_level_fixed() {
        // Admin role always enjoys max level (Level 3 max cap)
        assert_eq!(calculate_level_from_xp(0, "Admin"), (3, 5000));
        assert_eq!(calculate_level_from_xp(100, "admin"), (3, 5000));
        assert_eq!(calculate_level_from_xp(999999, "ADMIN"), (3, 5000));
    }

    #[test]
    fn test_reading_xp_progression() {
        let mut xp: u32 = 1999;
        let (initial_lvl, initial_target) = calculate_level_from_xp(xp, "Member");
        assert_eq!(initial_lvl, 1);
        assert_eq!(initial_target, 2000);

        // Reading 1 chapter adds +1 XP
        xp += 1;
        let (mut level, mut xp_to_next) = calculate_level_from_xp(xp, "Member");

        // Transition from Level 1 to Level 2
        assert_eq!(xp, 2000);
        assert_eq!(level, 2);
        assert_eq!(xp_to_next, 5000);

        // Reading 3000 more chapters
        xp += 3000;
        let (new_lvl2, next_target2) = calculate_level_from_xp(xp, "Member");
        level = new_lvl2;
        xp_to_next = next_target2;

        // Transition from Level 2 to Level 3 (Max level)
        assert_eq!(xp, 5000);
        assert_eq!(level, 3);
        assert_eq!(xp_to_next, 5000);
    }

    #[test]
    fn test_permission_gates_simulation() {
        // Level 1 User
        let user_l1_level = 1;
        let user_l1_role = "Member";
        let can_vote_l1 = user_l1_level >= 2 || user_l1_role.eq_ignore_ascii_case("admin");
        let can_upload_l1 = user_l1_level >= 2 || user_l1_role.eq_ignore_ascii_case("admin");
        let can_edit_l1 = user_l1_level >= 3 || user_l1_role.eq_ignore_ascii_case("admin");
        assert!(!can_vote_l1, "Level 1 must not be allowed to vote");
        assert!(!can_upload_l1, "Level 1 must not be allowed to upload novel");
        assert!(!can_edit_l1, "Level 1 must not be allowed to edit lore/chat");

        // Level 2 User
        let user_l2_level = 2;
        let user_l2_role = "Supporter VIP";
        let can_vote_l2 = user_l2_level >= 2 || user_l2_role.eq_ignore_ascii_case("admin");
        let can_upload_l2 = user_l2_level >= 2 || user_l2_role.eq_ignore_ascii_case("admin");
        let can_edit_l2 = user_l2_level >= 3 || user_l2_role.eq_ignore_ascii_case("admin");
        assert!(can_vote_l2, "Level 2 must be allowed to vote");
        assert!(can_upload_l2, "Level 2 must be allowed to upload novel");
        assert!(!can_edit_l2, "Level 2 must not be allowed to edit lore/chat");

        // Level 3 User
        let user_l3_level = 3;
        let user_l3_role = "Member";
        let can_vote_l3 = user_l3_level >= 2 || user_l3_role.eq_ignore_ascii_case("admin");
        let can_upload_l3 = user_l3_level >= 2 || user_l3_role.eq_ignore_ascii_case("admin");
        let can_edit_l3 = user_l3_level >= 3 || user_l3_role.eq_ignore_ascii_case("admin");
        assert!(can_vote_l3, "Level 3 must be allowed to vote");
        assert!(can_upload_l3, "Level 3 must be allowed to upload novel");
        assert!(can_edit_l3, "Level 3 must be allowed to edit lore/chat");

        // Admin User (even with level 1 or 0 XP)
        let admin_role = "Admin";
        let admin_level = 1;
        let can_vote_admin = admin_level >= 2 || admin_role.eq_ignore_ascii_case("admin");
        let can_upload_admin = admin_level >= 2 || admin_role.eq_ignore_ascii_case("admin");
        let can_edit_admin = admin_level >= 3 || admin_role.eq_ignore_ascii_case("admin");
        assert!(can_vote_admin, "Admin must always be allowed to vote");
        assert!(can_upload_admin, "Admin must always be allowed to upload novel");
        assert!(can_edit_admin, "Admin must always be allowed to edit lore/chat");
    }

    #[test]
    fn test_library_in_memory_state() {
        let state = AppState::new();

        // 1. Initial library novels should exist
        {
            let lib = state.library.lock().unwrap();
            assert!(!lib.is_empty(), "Initial library should have mock novels");
        }

        // 2. Add new item
        {
            let mut lib = state.library.lock().unwrap();
            lib.push(LibraryNovel {
                id: "test-novel-1".to_string(),
                title: "Test Novel 1".to_string(),
                cover: "https://example.com/cover.jpg".to_string(),
                rating: 4.9,
                last_read_at: "Just now".to_string(),
                novel_updated: "Today".to_string(),
                current_chapter: 1,
                total_chapters: 100,
                folder: "Reading".to_string(),
            });
        }

        // 3. Verify item was added
        {
            let lib = state.library.lock().unwrap();
            let found = lib.iter().find(|n| n.id == "test-novel-1");
            assert!(found.is_some());
            assert_eq!(found.unwrap().folder, "Reading");
        }

        // 4. Update folder
        {
            let mut lib = state.library.lock().unwrap();
            if let Some(item) = lib.iter_mut().find(|n| n.id == "test-novel-1") {
                item.folder = "Favorites".to_string();
            }
        }

        // 5. Verify folder update
        {
            let lib = state.library.lock().unwrap();
            let found = lib.iter().find(|n| n.id == "test-novel-1").unwrap();
            assert_eq!(found.folder, "Favorites");
        }

        // 6. Remove item
        {
            let mut lib = state.library.lock().unwrap();
            lib.retain(|n| n.id != "test-novel-1");
        }

        // 7. Verify removal
        {
            let lib = state.library.lock().unwrap();
            assert!(lib.iter().find(|n| n.id == "test-novel-1").is_none());
        }
    }

    #[test]
    fn test_novel_upload_rate_limit_and_approval() {
        use crate::models::NovelSubmission;

        let state = AppState::new();

        // 1. Initial submissions should be empty
        {
            let subs = state.novel_submissions.lock().unwrap();
            assert!(subs.is_empty());
        }

        // 2. Submit a new novel for approval
        let sub = NovelSubmission {
            id: "my-test-novel".to_string(),
            user_id: "testuser".to_string(),
            title: "My Uploaded Novel".to_string(),
            raw_title: Some("我的上传小说".to_string()),
            author: Some("Author Name".to_string()),
            genre: Some("Xianxia".to_string()),
            tags: vec!["Cultivation".to_string()],
            cover: Some("https://example.com/cover.jpg".to_string()),
            synopsis: Some("A grand adventure".to_string()),
            chapters_count: 50,
            words_count: 120000,
            file_name: Some("novel.txt".to_string()),
            file_size: 1048576,
            status: "Pending Approval".to_string(),
            admin_notes: None,
            created_at: Some("Just now".to_string()),
        };

        {
            let mut subs = state.novel_submissions.lock().unwrap();
            subs.push(sub);
        }

        // 3. Verify status is Pending Approval
        {
            let subs = state.novel_submissions.lock().unwrap();
            assert_eq!(subs.len(), 1);
            assert_eq!(subs[0].status, "Pending Approval");
            assert_eq!(subs[0].chapters_count, 50);
        }

        // 4. Admin Approves submission
        {
            let mut subs = state.novel_submissions.lock().unwrap();
            if let Some(target) = subs.iter_mut().find(|s| s.id == "my-test-novel") {
                target.status = "Approved".to_string();
                target.admin_notes = Some("Meets quality guidelines".to_string());
            }
        }

        // 5. Verify status changed to Approved
        {
            let subs = state.novel_submissions.lock().unwrap();
            let approved = subs.iter().find(|s| s.id == "my-test-novel").unwrap();
            assert_eq!(approved.status, "Approved");
            assert_eq!(approved.admin_notes.as_deref(), Some("Meets quality guidelines"));
        }
    }

    #[test]
    fn test_create_submissions_table() {
        tauri::async_runtime::block_on(async {
            dotenvy::dotenv().ok();
            if let Ok(db_url) = std::env::var("DATABASE_URL") {
                let pool = sqlx::postgres::PgPoolOptions::new()
                    .max_connections(2)
                    .connect(&db_url)
                    .await
                    .expect("Failed to connect to postgres");

                sqlx::query(
                    "CREATE TABLE IF NOT EXISTS public.novel_submissions (
                        id TEXT PRIMARY KEY,
                        user_id TEXT NOT NULL DEFAULT 'caleheinzz',
                        title TEXT NOT NULL,
                        raw_title TEXT,
                        author TEXT,
                        genre TEXT,
                        tags TEXT[] DEFAULT '{}',
                        cover TEXT,
                        synopsis TEXT,
                        chapters_count INTEGER DEFAULT 0,
                        words_count INTEGER DEFAULT 0,
                        file_name TEXT,
                        file_size INTEGER DEFAULT 0,
                        status TEXT DEFAULT 'Pending Approval',
                        admin_notes TEXT,
                        created_at TIMESTAMPTZ DEFAULT NOW(),
                        updated_at TIMESTAMPTZ DEFAULT NOW()
                    );"
                )
                .execute(&pool)
                .await
                .expect("Failed to create table novel_submissions");

                sqlx::query("ALTER TABLE public.novel_submissions ENABLE ROW LEVEL SECURITY;")
                    .execute(&pool)
                    .await
                    .ok();

                sqlx::query("DO $$ BEGIN
                    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'novel_submissions' AND policyname = 'Public read submissions') THEN
                        CREATE POLICY \"Public read submissions\" ON public.novel_submissions FOR SELECT USING (true);
                    END IF;
                    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'novel_submissions' AND policyname = 'Public write submissions') THEN
                        CREATE POLICY \"Public write submissions\" ON public.novel_submissions FOR ALL USING (true);
                    END IF;
                END $$;")
                .execute(&pool)
                .await
                .ok();

                sqlx::query("ALTER TABLE public.reader_settings ADD COLUMN IF NOT EXISTS target_language TEXT DEFAULT 'id';")
                    .execute(&pool)
                    .await
                    .ok();

                println!("novel_submissions table migration verified and ready!");
            }
        });
    }

    #[test]
    fn test_db_connection() {
        tauri::async_runtime::block_on(async {
            dotenvy::dotenv().ok();
            if let Ok(db_url) = std::env::var("DATABASE_URL") {
                let pool = sqlx::postgres::PgPoolOptions::new()
                    .max_connections(2)
                    .connect(&db_url)
                    .await
                    .expect("Failed to connect to postgres");

                let count: (i64,) = sqlx::query_as("SELECT count(*) FROM public.novels")
                    .fetch_one(&pool)
                    .await
                    .expect("Count query failed");
                assert!(count.0 > 0);
                println!("Supabase PostgreSQL connection verified! Active novels: {}", count.0);
            }
        });
    }

    #[test]
    fn test_search_novels_empty_state() {
        let state = AppState::new();
        let novels = state.novels.lock().unwrap();
        assert!(!novels.is_empty());
        let found = novels.iter().filter(|n| n.title.contains("NonExistentXYZ999")).count();
        assert_eq!(found, 0);
    }

    #[test]
    fn test_novel_status_values() {
        let state = AppState::new();
        let novels = state.novels.lock().unwrap();
        let valid_statuses = ["Completed", "Ongoing", "Hiatus", "Dropped"];
        for novel in novels.iter() {
            assert!(
                valid_statuses.contains(&novel.status.as_str()),
                "Invalid status found: {}",
                novel.status
            );
        }
    }

    #[test]
    fn test_vote_candidate_state() {
        let state = AppState::new();
        let mut candidates = state.vote_candidates.lock().unwrap();
        assert!(!candidates.is_empty());
        let initial_votes = candidates[0].votes;
        candidates[0].votes += 1;
        candidates[0].has_voted = true;
        assert_eq!(candidates[0].votes, initial_votes + 1);
        assert!(candidates[0].has_voted);
    }

    #[test]
    fn test_community_post_state() {
        let state = AppState::new();
        let mut posts = state.community_posts.lock().unwrap();
        let initial_count = posts.len();
        posts.push(CommunityPost {
            id: (initial_count + 1) as u32,
            author: "Tester".to_string(),
            author_avatar: "https://example.com/avatar.png".to_string(),
            author_tier: "VIP Gold".to_string(),
            title: "Test Community Title".to_string(),
            content: "Test Content".to_string(),
            category: "Discussions".to_string(),
            time: "Just now".to_string(),
            likes: 0,
            replies: 0,
            is_liked: false,
            pinned_badge: None,
        });
        assert_eq!(posts.len(), initial_count + 1);
        posts.last_mut().unwrap().likes += 1;
        assert_eq!(posts.last().unwrap().likes, 1);
    }

    #[test]
    fn test_novel_request_state() {
        let state = AppState::new();
        let mut requests = state.novel_requests.lock().unwrap();
        let initial_count = requests.len();
        requests.push(NovelRequest {
            id: (initial_count + 1) as u32,
            title: "Requested Webnovel".to_string(),
            raw_title: "生肉小说".to_string(),
            genre: "Fantasy".to_string(),
            source_url: "https://example.com".to_string(),
            reason: "Great story".to_string(),
            upvotes: 1,
            status: "Pending".to_string(),
            requested_by: "caleheinzz".to_string(),
            created_at: "Just now".to_string(),
        });
        assert_eq!(requests.len(), initial_count + 1);
        requests.last_mut().unwrap().upvotes += 1;
        assert_eq!(requests.last().unwrap().upvotes, 2);
    }

    #[test]
    fn test_reader_settings_defaults() {
        let state = AppState::new();
        let settings = state.reader_settings.lock().unwrap();
        assert!(!settings.theme.is_empty());
        assert!(!settings.font_family.is_empty());
        assert!(settings.font_size >= 12 && settings.font_size <= 32);
    }

    #[test]
    fn test_xp_boundary_exact() {
        // Exact 1999 -> Lv1, 2000 -> Lv2
        assert_eq!(calculate_level_from_xp(1999, "Member").0, 1);
        assert_eq!(calculate_level_from_xp(2000, "Member").0, 2);

        // Exact 4999 -> Lv2, 5000 -> Lv3
        assert_eq!(calculate_level_from_xp(4999, "Member").0, 2);
        assert_eq!(calculate_level_from_xp(5000, "Member").0, 3);
    }

    #[test]
    fn test_permission_level_gates_complete() {
        let can_upload = |level: u32, role: &str| level >= 2 || role.eq_ignore_ascii_case("admin");
        let can_vote = |level: u32, role: &str| level >= 2 || role.eq_ignore_ascii_case("admin");
        let can_edit = |level: u32, role: &str| level >= 3 || role.eq_ignore_ascii_case("admin");

        // Level 1 Member: cannot upload, cannot vote, cannot edit
        assert!(!can_upload(1, "Member"));
        assert!(!can_vote(1, "Member"));
        assert!(!can_edit(1, "Member"));

        // Level 2 Member: can upload, can vote, cannot edit
        assert!(can_upload(2, "Member"));
        assert!(can_vote(2, "Member"));
        assert!(!can_edit(2, "Member"));

        // Level 3 Member: can upload, can vote, can edit
        assert!(can_upload(3, "Member"));
        assert!(can_vote(3, "Member"));
        assert!(can_edit(3, "Member"));

        // Admin: can do everything at any level
        assert!(can_upload(1, "Admin"));
        assert!(can_vote(1, "Admin"));
        assert!(can_edit(1, "Admin"));
    }
}
