use crate::models::*;
use sqlx::PgPool;
use std::sync::Mutex;

pub fn calculate_level_from_xp(xp: u32, role: &str) -> (u32, u32) {
    if role.eq_ignore_ascii_case("admin") {
        return (3, 5000);
    }
    if xp < 2000 {
        (1, 2000)
    } else if xp < 5000 {
        (2, 5000)
    } else {
        (3, 5000)
    }
}

pub struct AppState {
    pub db_pool: Mutex<Option<PgPool>>,
    pub database_url: Mutex<Option<String>>,
    pub supabase_url: Mutex<Option<String>>,
    pub supabase_anon_key: Mutex<Option<String>>,
    pub supabase_service_role_key: Mutex<Option<String>>,
    pub novels: Mutex<Vec<Novel>>,
    pub library: Mutex<Vec<LibraryNovel>>,
    pub custom_folders: Mutex<Vec<String>>,
    pub readers_choice: Mutex<Vec<ReadersChoiceItem>>,
    pub top_spenders: Mutex<Vec<TopSpenderItem>>,
    pub recent_chapters: Mutex<Vec<RecentChapterItem>>,
    pub vote_candidates: Mutex<Vec<VoteCandidate>>,
    pub novel_requests: Mutex<Vec<NovelRequest>>,
    pub community_posts: Mutex<Vec<CommunityPost>>,
    pub novel_submissions: Mutex<Vec<NovelSubmission>>,
    pub user_profile: Mutex<UserProfile>,
    pub reader_settings: Mutex<ReaderSettings>,
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}

impl AppState {
    pub fn new() -> Self {
        dotenvy::dotenv().ok();

        let database_url = std::env::var("DATABASE_URL")
            .ok()
            .filter(|s| !s.trim().is_empty() && !s.contains("your-password"));

        let supabase_url = std::env::var("SUPABASE_URL")
            .or_else(|_| std::env::var("VITE_SUPABASE_URL"))
            .ok()
            .filter(|s| !s.trim().is_empty() && !s.contains("your-project-id"));

        let supabase_anon_key = std::env::var("SUPABASE_ANON_KEY")
            .or_else(|_| std::env::var("VITE_SUPABASE_ANON_KEY"))
            .ok()
            .filter(|s| !s.trim().is_empty());

        let supabase_service_role_key = std::env::var("SUPABASE_SERVICE_ROLE_KEY")
            .ok()
            .filter(|s| !s.trim().is_empty());

        let db_pool = None;
        let novels = vec![
            Novel {
                id: "my-roommate-turned-into-a-mermaid-girl".to_string(),
                title: "My Roommate Turned Into a Mermaid Girl?!".to_string(),
                raw_title: "性转，调戏舍友被真实是什么体验".to_string(),
                cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80".to_string(),
                status: "Ongoing".to_string(),
                views: "0".to_string(),
                chapters: 212,
                rating: 5.0,
                readers: 1,
                characters: "".to_string(),
                gems: 0,
                ai_progress: 100.0,
                unlocked_chapters: Some(212),
                total_ai_chapters: Some(212),
                gender: "Male Lead".to_string(),
                author: Some(Author {
                    raw: "是萌新".to_string(),
                    pinyin: "Shi Meng Xin".to_string(),
                }),
                added_date: Some("20 November 2026".to_string()),
                requested_by: Some("Autheria".to_string()),
                rankings: Some(Rankings {
                    weekly: "1".to_string(),
                    monthly: "1".to_string(),
                    all_time: "1".to_string(),
                }),
                tags: vec![
                    "Urban Fantasy".to_string(),
                    "Fantasy".to_string(),
                    "Action".to_string(),
                    "Gender Bender".to_string(),
                    "Romantic Comedy".to_string(),
                    "Slice of Life".to_string(),
                    "Sci-Fi".to_string(),
                    "Cultivation".to_string(),
                    "Overpowered MC".to_string(),
                    "Martial Arts".to_string(),
                    "System".to_string(),
                    "Romance".to_string(),
                    "School Life".to_string(),
                    "Cute Female Lead".to_string(),
                    "Technology".to_string(),
                    "Sweet Story".to_string(),
                    "Shounen".to_string(),
                    "Ongoing".to_string(),
                    "Mandarin (Raw)".to_string(),
                ],
                tag_categories: Some(vec![
                    TagCategory {
                        name: "GENRES".to_string(),
                        count: 6,
                        tags: vec![
                            "Urban Fantasy".to_string(),
                            "Fantasy".to_string(),
                            "Action".to_string(),
                            "Gender Bender".to_string(),
                            "Romantic Comedy".to_string(),
                            "Slice of Life".to_string(),
                        ],
                    },
                    TagCategory {
                        name: "PROTAGONIST ARCHETYPES".to_string(),
                        count: 4,
                        tags: vec![
                            "Male Lead".to_string(),
                            "Cute Female Lead".to_string(),
                            "Overpowered MC".to_string(),
                            "Clever".to_string(),
                        ],
                    },
                ]),
                similar_novels: Some(vec![]),
                synopsis: "余书, seorang mahasiswa biasa, mengalami kecelakaan tak terduga saat mandi yang nyaris merenggut nyawanya. Sistem misterius yang seharusnya menyelamatkannya justru mengaktifkan gen putri duyung dalam tubuhnya, mengubahnya menjadi seorang gadis cantik dengan rambut perak dan mata merah delima. Kini, ia harus menyembunyikan identitas barunya dari tiga teman sekamarnya, terutama 林天易...".to_string(),
                latest_chapter: Some("Bab 212".to_string()),
                updated_at: Some("Hari ini".to_string()),
                votes: Some(12),
            },
        ];

        let library = vec![
            LibraryNovel {
                id: "my-roommate-turned-into-a-mermaid-girl".to_string(),
                title: "My Roommate Turned Into a Mermaid Girl?!".to_string(),
                cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&q=80".to_string(),
                rating: 4.8,
                last_read_at: "Hari ini".to_string(),
                novel_updated: "Hari ini".to_string(),
                current_chapter: 1,
                total_chapters: 212,
                folder: "Reading".to_string(),
            },
        ];

        let readers_choice = vec![
            ReadersChoiceItem {
                rank: 1,
                title: "My Roommate Turned Into a Mermaid Girl?!".to_string(),
                points: 120,
                votes: "1.5K".to_string(),
                category: "Urban / Gender Bender".to_string(),
            },
        ];

        let top_spenders = vec![];

        let recent_chapters = vec![
            RecentChapterItem {
                novel_id: "my-roommate-turned-into-a-mermaid-girl".to_string(),
                title: "My Roommate Turned Into a Mermaid Girl?!".to_string(),
                chapter: "Ch. 212".to_string(),
                time: "Hari ini".to_string(),
                source: "Raw Fanqie".to_string(),
            },
        ];

        let vote_candidates = vec![
            VoteCandidate {
                id: 1,
                title: "I Cultivate Immortality Through Science".to_string(),
                raw_title: "我在修仙界搞科研".to_string(),
                genre: "Sci-Fi / Xianxia".to_string(),
                votes: 1840,
                cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&q=80".to_string(),
                description: "Using quantum mechanics and genetic engineering to decode ancient spiritual qi techniques.".to_string(),
                requested_by: "DaoistScientist".to_string(),
                has_voted: false,
            },
            VoteCandidate {
                id: 2,
                title: "Rebuilding the Sect in the Cyber Era".to_string(),
                raw_title: "赛博修仙：开局重构护山大阵".to_string(),
                genre: "Cyberpunk / Cultivation".to_string(),
                votes: 1420,
                cover: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=200&q=80".to_string(),
                description: "Neon lights, cybernetic meridians, and artificial intelligence sword spirits.".to_string(),
                requested_by: "NeonSword".to_string(),
                has_voted: false,
            },
            VoteCandidate {
                id: 3,
                title: "The Alchemist of the Wasteland".to_string(),
                raw_title: "废土炼金师".to_string(),
                genre: "Post-Apocalyptic / Fantasy".to_string(),
                votes: 980,
                cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=200&q=80".to_string(),
                description: "Surviving nuclear ruins by purifying radiation with forbidden ancient alchemy circles.".to_string(),
                requested_by: "RadioactiveSage".to_string(),
                has_voted: false,
            },
        ];

        let novel_requests = vec![
            NovelRequest {
                id: 1,
                title: "Lord of the Mysteries 2: Circle of Inevitability".to_string(),
                raw_title: "宿命之环".to_string(),
                genre: "Western Fantasy / Mystery".to_string(),
                source_url: "https://www.qidian.com/book/1036370336/".to_string(),
                reason: "Huge fan of Book 1, want to read high-quality translation of Klein and Lumian's journey.".to_string(),
                upvotes: 48,
                status: "Approved".to_string(),
                requested_by: "FoolFollower".to_string(),
                created_at: "2 days ago".to_string(),
            },
            NovelRequest {
                id: 2,
                title: "Deep Sea Embers".to_string(),
                raw_title: "深海余烬".to_string(),
                genre: "Lovecraftian / Steampunk".to_string(),
                source_url: "https://www.qidian.com/book/1034079410/".to_string(),
                reason: "Great worldbuilding by Yuan Shu; ghost ship captain traversing eldritch seas.".to_string(),
                upvotes: 32,
                status: "Pending Review".to_string(),
                requested_by: "CaptainDuncan".to_string(),
                created_at: "3 days ago".to_string(),
            },
        ];

        let community_posts = vec![
            CommunityPost {
                id: 1,
                author: "caleheinzz".to_string(),
                author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80".to_string(),
                author_tier: "VIP Gold".to_string(),
                title: "Cultivation Terminology Discussion: Which translations preserve esoteric Daoist terms best?".to_string(),
                content: "I've been analyzing the translations on Chapter 50 of Where Are The Magical Relics. The handling of esoteric Daoist terms is surprisingly well done, and the dialogue flow feels very natural!".to_string(),
                category: "Discussions".to_string(),
                time: "2 hours ago".to_string(),
                likes: 38,
                replies: 14,
                is_liked: false,
                pinned_badge: Some("Featured".to_string()),
            },
            CommunityPost {
                id: 2,
                author: "Daoist_Cloud".to_string(),
                author_avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&q=80".to_string(),
                author_tier: "VIP Gold".to_string(),
                title: "Best novel recommendations for lovers of historical transmigration?".to_string(),
                content: "Just finished Pampered Heiress Takes on Hong Kong in the 1960s. Need more smart female lead business-building novels in 70s-80s era!".to_string(),
                category: "Recommendations".to_string(),
                time: "5 hours ago".to_string(),
                likes: 21,
                replies: 9,
                is_liked: false,
                pinned_badge: None,
            },
        ];

        let user_profile = UserProfile {
            username: "Guest".to_string(),
            email: "".to_string(),
            avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80".to_string(),
            bio: "Guest Reader on Autheria.".to_string(),
            joined: "November 2026".to_string(),
            role: "Guest".to_string(),
            level: 1,
            xp: 0,
            xp_to_next: 2000,
            badges: vec!["Guest".to_string()],
            apples: 0.0,
            tickets: 0,
            gems: 0,
            novels_read: 0,
            chapters_read: 0,
            reading_streak_days: 0,
        };

        let reader_settings = ReaderSettings {
            theme: "navy".to_string(),
            font_family: "Nunito".to_string(),
            font_size: 16,
            line_height: "default".to_string(),
            term_colors_enabled: true,
            translation_mode: "Standard".to_string(),
            web_engine: "Google".to_string(),
            auto_unlock: true,
            target_language: Some("id".to_string()),
        };

        Self {
            db_pool: Mutex::new(db_pool),
            database_url: Mutex::new(database_url),
            supabase_url: Mutex::new(supabase_url),
            supabase_anon_key: Mutex::new(supabase_anon_key),
            supabase_service_role_key: Mutex::new(supabase_service_role_key),
            novels: Mutex::new(novels),
            library: Mutex::new(library),
            custom_folders: Mutex::new(vec!["Favorites".to_string()]),
            readers_choice: Mutex::new(readers_choice),
            top_spenders: Mutex::new(top_spenders),
            recent_chapters: Mutex::new(recent_chapters),
            vote_candidates: Mutex::new(vote_candidates),
            novel_requests: Mutex::new(novel_requests),
            community_posts: Mutex::new(community_posts),
            novel_submissions: Mutex::new(Vec::new()),
            user_profile: Mutex::new(user_profile),
            reader_settings: Mutex::new(reader_settings),
        }
    }
}
