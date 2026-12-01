import type {
  Novel,
  LibraryNovel,
  ChapterContent,
  ReadersChoiceItem,
  TopSpenderItem,
  RecentChapterItem,
  VoteCandidate,
  NovelRequest,
  CommunityPost,
  UserProfile,
  ReaderSettings,
} from "../data/mockNovels";

export type {
  Novel,
  LibraryNovel,
  ChapterContent,
  ReadersChoiceItem,
  TopSpenderItem,
  RecentChapterItem,
  VoteCandidate,
  NovelRequest,
  CommunityPost,
  UserProfile,
  ReaderSettings,
};

export interface DatabaseStatus {
  is_connected: boolean;
  provider: string;
  url_configured: boolean;
  message: string;
}

export interface SearchFilterParams {
  query?: string;
  status?: string;
  gender?: string;
  minRating?: number;
  tags?: string[];
}

export interface AuthResponse {
  success: boolean;
  user?: any;
  message?: string;
}

export interface UpdateAiSettingsParams {
  provider?: "gemini" | "deepseek" | "openrouter";
  geminiApiKey?: string;
  deepseekApiKey?: string;
  openrouterApiKey?: string;
}

export interface LevelInfo {
  level: number;
  xpToNext: number;
  canVote: boolean;
  canEditChatLoreGenreTag: boolean;
  roleLabel: string;
  nextUnlock: string;
}

export interface NovelSubmission {
  id: string;
  userId: string;
  title: string;
  rawTitle?: string;
  author?: string;
  genre?: string;
  tags: string[];
  cover?: string;
  synopsis?: string;
  chaptersCount: number;
  wordsCount: number;
  fileName?: string;
  fileSize: number;
  status: "Pending Approval" | "Approved" | "Rejected";
  adminNotes?: string;
  reviewedBy?: string;
  createdAt?: string;
}

export interface NovelUploadPayload {
  title: string;
  rawTitle?: string;
  author?: string;
  genre?: string;
  tags: string[];
  cover?: string;
  synopsis?: string;
  chaptersCount: number;
  wordsCount: number;
  fileName: string;
  fileSize: number;
  publicationStatus?: "Ongoing" | "Completed" | string;
  chapters?: Array<{
    title: string;
    content: string;
    wordCount?: number;
  }>;
}

export interface UploadEligibility {
  canUpload: boolean;
  levelRequired: number;
  userLevel: number;
  isAdmin: boolean;
  daysUntilNextUpload: number;
  lastUploadedAt?: string;
  message: string;
}

export interface NovelTitleCheckResult {
  exists: boolean;
  existingTitle?: string;
  matchType?: "exact" | "case_insensitive" | "raw_title" | "slug";
  source?: "catalog" | "submission" | "mock";
  novelId?: string;
  message?: string;
}
