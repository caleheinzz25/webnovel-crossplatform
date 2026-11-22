use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TagCategory {
    pub name: String,
    pub count: usize,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimilarNovel {
    pub id: String,
    pub title: String,
    pub cover: String,
    pub genre: String,
    pub chapters: u32,
    pub rating: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Author {
    pub raw: String,
    pub pinyin: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Rankings {
    pub weekly: String,
    pub monthly: String,
    #[serde(rename = "allTime")]
    pub all_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Novel {
    pub id: String,
    pub title: String,
    #[serde(rename = "rawTitle", alias = "raw_title")]
    pub raw_title: String,
    pub cover: String,
    pub status: String, // "Completed" | "Ongoing" | "Hiatus" | "Dropped"
    pub views: String,
    pub chapters: u32,
    pub rating: f32,
    pub readers: u32,
    pub characters: String,
    pub gems: u32,
    #[serde(rename = "aiProgress", alias = "ai_progress")]
    pub ai_progress: f32,
    #[serde(rename = "unlockedChapters", alias = "unlocked_chapters")]
    pub unlocked_chapters: Option<u32>,
    #[serde(rename = "totalAiChapters", alias = "total_ai_chapters")]
    pub total_ai_chapters: Option<u32>,
    pub gender: String, // "Female" | "Male"
    pub tags: Vec<String>,
    pub synopsis: String,
    pub author: Option<Author>,
    #[serde(rename = "addedDate", alias = "added_date")]
    pub added_date: Option<String>,
    #[serde(rename = "requestedBy", alias = "requested_by")]
    pub requested_by: Option<String>,
    pub rankings: Option<Rankings>,
    #[serde(rename = "tagCategories", alias = "tag_categories")]
    pub tag_categories: Option<Vec<TagCategory>>,
    #[serde(rename = "similarNovels", alias = "similar_novels")]
    pub similar_novels: Option<Vec<SimilarNovel>>,
    #[serde(rename = "latestChapter", alias = "latest_chapter")]
    pub latest_chapter: Option<String>,
    #[serde(rename = "updatedAt", alias = "updated_at", alias = "updated_at_text")]
    pub updated_at: Option<String>,
    pub votes: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChapterContent {
    #[serde(rename = "novelId")]
    pub novel_id: String,
    #[serde(rename = "chapterNumber")]
    pub chapter_number: u32,
    pub title: String,
    #[serde(rename = "subTitle")]
    pub sub_title: String,
    pub model: String,
    pub paragraphs: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryNovel {
    pub id: String,
    pub title: String,
    pub cover: String,
    pub rating: f32,
    #[serde(rename = "lastReadAt")]
    pub last_read_at: String,
    #[serde(rename = "novelUpdated")]
    pub novel_updated: String,
    #[serde(rename = "currentChapter")]
    pub current_chapter: u32,
    #[serde(rename = "totalChapters")]
    pub total_chapters: u32,
    pub folder: String, // "Reading" | "Read Later" | "Completed" | "Trash"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReadersChoiceItem {
    pub rank: u32,
    pub title: String,
    pub points: u32,
    pub votes: String,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopSpenderItem {
    pub rank: u32,
    pub name: String,
    pub tickets: String,
    pub tier: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecentChapterItem {
    #[serde(rename = "novelId")]
    pub novel_id: String,
    pub title: String,
    pub chapter: String,
    pub time: String,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VoteCandidate {
    pub id: u32,
    pub title: String,
    #[serde(rename = "rawTitle")]
    pub raw_title: String,
    pub genre: String,
    pub votes: u32,
    pub cover: String,
    pub description: String,
    #[serde(rename = "requestedBy")]
    pub requested_by: String,
    #[serde(rename = "hasVoted")]
    pub has_voted: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NovelRequest {
    pub id: u32,
    pub title: String,
    #[serde(rename = "rawTitle")]
    pub raw_title: String,
    pub genre: String,
    #[serde(rename = "sourceUrl")]
    pub source_url: String,
    pub reason: String,
    pub upvotes: u32,
    pub status: String,
    #[serde(rename = "requestedBy")]
    pub requested_by: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommunityPost {
    pub id: u32,
    pub author: String,
    #[serde(rename = "authorAvatar")]
    pub author_avatar: String,
    #[serde(rename = "authorTier")]
    pub author_tier: String,
    pub title: String,
    pub content: String,
    pub category: String,
    pub time: String,
    pub likes: u32,
    pub replies: u32,
    #[serde(rename = "isLiked")]
    pub is_liked: bool,
    #[serde(rename = "pinnedBadge")]
    pub pinned_badge: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserProfile {
    pub username: String,
    pub email: String,
    pub avatar: String,
    pub bio: String,
    pub joined: String,
    pub role: String,
    pub level: u32,
    pub xp: u32,
    #[serde(rename = "xpToNext", alias = "xp_to_next")]
    pub xp_to_next: u32,
    pub badges: Vec<String>,
    pub apples: f32,
    pub tickets: u32,
    pub gems: u32,
    #[serde(rename = "novelsRead", alias = "novels_read")]
    pub novels_read: u32,
    #[serde(rename = "chaptersRead", alias = "chapters_read")]
    pub chapters_read: u32,
    #[serde(rename = "readingStreakDays", alias = "reading_streak_days")]
    pub reading_streak_days: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReaderSettings {
    pub theme: String,
    #[serde(rename = "fontFamily", alias = "font_family")]
    pub font_family: String,
    #[serde(rename = "fontSize", alias = "font_size")]
    pub font_size: u32,
    #[serde(rename = "lineHeight", alias = "line_height")]
    pub line_height: String,
    #[serde(rename = "termColorsEnabled", alias = "term_colors_enabled")]
    pub term_colors_enabled: bool,
    #[serde(rename = "translationMode", alias = "translation_mode")]
    pub translation_mode: String,
    #[serde(rename = "webEngine", alias = "web_engine")]
    pub web_engine: String,
    #[serde(rename = "autoUnlock", alias = "auto_unlock")]
    pub auto_unlock: bool,
    #[serde(rename = "targetLanguage", alias = "target_language", default = "default_target_lang")]
    pub target_language: Option<String>,
}

fn default_target_lang() -> Option<String> {
    Some("id".to_string())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabaseStatus {
    pub is_connected: bool,
    pub provider: String,
    pub url_configured: bool,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NovelSubmission {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub raw_title: Option<String>,
    pub author: Option<String>,
    pub genre: Option<String>,
    pub tags: Vec<String>,
    pub cover: Option<String>,
    pub synopsis: Option<String>,
    pub chapters_count: i32,
    pub words_count: i32,
    pub file_name: Option<String>,
    pub file_size: i32,
    pub status: String, // "Pending Approval" | "Approved" | "Rejected"
    pub admin_notes: Option<String>,
    pub created_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NovelUploadPayload {
    pub title: String,
    pub raw_title: Option<String>,
    pub author: Option<String>,
    pub genre: Option<String>,
    pub tags: Vec<String>,
    pub cover: Option<String>,
    pub synopsis: Option<String>,
    pub chapters_count: i32,
    pub words_count: i32,
    pub file_name: String,
    pub file_size: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadEligibility {
    pub can_upload: bool,
    pub level_required: u32,
    pub user_level: u32,
    pub is_admin: bool,
    pub days_until_next_upload: i64,
    pub last_uploaded_at: Option<String>,
    pub message: String,
}

