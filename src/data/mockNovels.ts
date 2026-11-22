export interface TagCategory {
  name: string;
  count: number;
  tags: string[];
}

export interface SimilarNovel {
  id: string;
  title: string;
  cover: string;
  genre: string;
  chapters: number;
  rating: number;
}

export interface Novel {
  id: string;
  title: string;
  rawTitle: string;
  cover: string;
  status: "Completed" | "Ongoing" | "Hiatus" | "Dropped";
  views: number | string;
  chapters: number;
  rating: number;
  readers: number;
  characters: string;
  gems: number;
  aiProgress: number; // percentage
  unlockedChapters?: number;
  totalAiChapters?: number;
  gender: "Female" | "Male";
  tags: string[];
  synopsis: string;
  author?: {
    raw: string;
    pinyin: string;
  };
  addedDate?: string;
  requestedBy?: string;
  rankings?: {
    weekly: string;
    monthly: string;
    allTime: string;
  };
  tagCategories?: TagCategory[];
  similarNovels?: SimilarNovel[];
  latestChapter?: string;
  updatedAt?: string;
  votes?: number;
}

export const MOCK_NOVELS: Novel[] = [
  {
    id: "my-roommate-turned-into-a-mermaid-girl",
    title: "My Roommate Turned Into a Mermaid Girl?!",
    rawTitle: "性转，调戏舍友被真实是什么体验",
    cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80",
    status: "Completed",
    views: "0",
    chapters: 212,
    rating: 0,
    readers: 0,
    characters: "",
    gems: 0,
    aiProgress: 100.0,
    unlockedChapters: 212,
    totalAiChapters: 212,
    gender: "Male",
    author: {
      raw: "是萌新",
      pinyin: "Shi Meng Xin",
    },
    addedDate: "20 November 2026",
    requestedBy: "Autheria",
    rankings: {
      weekly: "1",
      monthly: "1",
      allTime: "1",
    },
    tags: [
      "Urban Fantasy",
      "Fantasy",
      "Action",
      "Gender Bender",
      "Romantic Comedy",
      "Slice of Life",
      "Sci-Fi",
      "Cultivation",
      "Overpowered MC",
      "Martial Arts",
      "System",
      "Romance",
      "School Life",
      "Cute Female Lead",
      "Technology",
      "Sweet Story",
      "Shounen",
      "Ongoing",
      "Mandarin (Raw)",
    ],
    tagCategories: [
      {
        name: "GENRES",
        count: 6,
        tags: ["Urban Fantasy", "Fantasy", "Action", "Gender Bender", "Romantic Comedy", "Slice of Life"],
      },
      {
        name: "PROTAGONIST ARCHETYPES",
        count: 4,
        tags: ["Male Lead", "Cute Female Lead", "Overpowered MC", "Clever"],
      },
    ],
    similarNovels: [],
    synopsis:
      "余书, seorang mahasiswa biasa, mengalami kecelakaan tak terduga saat mandi yang nyaris merenggut nyawanya. Sistem misterius yang seharusnya menyelamatkannya justru mengaktifkan gen putri duyung dalam tubuhnya, mengubahnya menjadi seorang gadis cantik dengan rambut perak dan mata merah delima. Kini, ia harus menyembunyikan identitas barunya dari tiga teman sekamarnya, terutama 林天易...",
    latestChapter: "Bab 212",
    updatedAt: "Hari ini",
    votes: 12,
  },
];

export function getNovelById(id: string): Novel {
  const found = MOCK_NOVELS.find((n) => n.id === id);
  if (found) return found;
  // Default to first mock novel if not matched
  return MOCK_NOVELS[0];
}

export interface ReadersChoiceItem {
  rank: number;
  title: string;
  points: number;
  votes: string;
  category: string;
}

export const READERS_CHOICE: ReadersChoiceItem[] = [
  { rank: 1, title: "My Roommate Turned Into a Mermaid Girl?!", points: 120, votes: "1.5K", category: "Urban / Gender Bender" },
];

export interface TopSpenderItem {
  rank: number;
  name: string;
  tickets: string;
  tier: string;
}

export const TOP_SPENDERS: TopSpenderItem[] = [];

export interface RecentChapterItem {
  novelId: string;
  title: string;
  chapter: string;
  time: string;
  source: string;
}

export const RECENT_CHAPTERS: RecentChapterItem[] = [
  { novelId: "my-roommate-turned-into-a-mermaid-girl", title: "My Roommate Turned Into a Mermaid Girl?!", chapter: "Ch. 212", time: "Hari ini", source: "Raw Fanqie" },
];

export interface ChapterContent {
  novelId: string;
  chapterNumber: number;
  title: string;
  subTitle: string;
  model: string;
  paragraphs: string[];
}

export function getChapterContent(novelId: string, chapterNumber: number): ChapterContent {
  return {
    novelId,
    chapterNumber,
    title: `Bab ${chapterNumber}`,
    subTitle: `Chapter ${chapterNumber}`,
    model: "Google Cloud / Native AI",
    paragraphs: [],
  };
}

export interface LibraryNovel {
  id: string;
  title: string;
  cover: string;
  rating: number;
  lastReadAt: string;
  novelUpdated: string;
  currentChapter: number;
  totalChapters: number;
  folder: "Reading" | "Read Later" | "Completed" | "Trash";
}

export const MOCK_LIBRARY_NOVELS: LibraryNovel[] = [
  {
    id: "global-catastrophe-brother-reborn",
    title: "A Global Catastrophe Struck, But My Brother Was Reborn Ten...",
    cover: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300&auto=format&fit=crop&q=80",
    rating: 4.9,
    lastReadAt: "59 mins ago",
    novelUpdated: "2 hours ago",
    currentChapter: 107,
    totalChapters: 107,
    folder: "Reading",
  },
  {
    id: "undead-archmage",
    title: "I'm Really Not an Undead Archmage!",
    cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&auto=format&fit=crop&q=80",
    rating: 2.7,
    lastReadAt: "1 week ago",
    novelUpdated: "7 hours ago",
    currentChapter: 533,
    totalChapters: 593,
    folder: "Reading",
  },
  {
    id: "great-wall-eternal-night",
    title: "The Great Wall of Eternal Night: The Lord's Kindness Can Never Be...",
    cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=300&auto=format&fit=crop&q=80",
    rating: 4.1,
    lastReadAt: "1 month ago",
    novelUpdated: "1 month ago",
    currentChapter: 298,
    totalChapters: 299,
    folder: "Reading",
  },
  {
    id: "reborn-white-haired-loli",
    title: "Reborn As a White-haired Loli, Unlocking the Tsundere System",
    cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=300&auto=format&fit=crop&q=80",
    rating: 4.0,
    lastReadAt: "8 months ago",
    novelUpdated: "10 months ago",
    currentChapter: 11,
    totalChapters: 480,
    folder: "Reading",
  },
  {
    id: "fourth-natural-disaster",
    title: "Fourth Natural Disaster: Transform Into a Girl and Summon Players",
    cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&auto=format&fit=crop&q=80",
    rating: 4.0,
    lastReadAt: "8 months ago",
    novelUpdated: "10 months ago",
    currentChapter: 1,
    totalChapters: 76,
    folder: "Reading",
  },
];

export interface VoteCandidate {
  id: number;
  title: string;
  rawTitle: string;
  genre: string;
  votes: number;
  cover: string;
  description: string;
  requestedBy: string;
  hasVoted: boolean;
}

export interface NovelRequest {
  id: number;
  title: string;
  rawTitle: string;
  genre: string;
  sourceUrl: string;
  reason: string;
  upvotes: number;
  status: string;
  requestedBy: string;
  createdAt: string;
}

export interface CommunityPost {
  id: number;
  author: string;
  authorAvatar: string;
  authorTier: string;
  title: string;
  content: string;
  category: string;
  time: string;
  likes: number;
  replies: number;
  isLiked: boolean;
  pinnedBadge?: string;
}

export interface UserProfile {
  username: string;
  email: string;
  avatar: string;
  bio: string;
  joined: string;
  role: string;
  level: number;
  xp: number;
  xpToNext: number;
  badges: string[];
  apples: number;
  tickets: number;
  gems: number;
  novelsRead: number;
  chaptersRead: number;
  readingStreakDays: number;
  openrouterApiKey?: string;
  geminiApiKey?: string;
  deepseekApiKey?: string;
  aiProvider?: "gemini" | "deepseek" | "openrouter";
}

export interface ReaderSettings {
  theme: string;
  fontFamily: string;
  fontSize: number;
  lineHeight: string;
  termColorsEnabled: boolean;
  translationMode: string;
  webEngine: string;
  autoUnlock: boolean;
  targetLanguage?: string;
}
