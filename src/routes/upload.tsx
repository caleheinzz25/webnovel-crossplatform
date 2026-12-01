import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, createEffect, For, Show, createMemo, onCleanup, Switch, Match } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Lock,
  Layers,
  BookOpen,
  Info,
  Send,
  Loader2,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  LogIn,
  RefreshCw,
  Sliders,
  Check,
  X,
  FileCode,
  ShieldAlert,
  Search,
  Tag,
  BookMarked,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Hash,
  Globe,
  User,
  Edit3,
  Bookmark,
  Calendar,
  Languages,
  ShieldCheck,
  Flame,
  Filter,
  Bot,
  Key,
  Cpu,
  Users,
  Wand2,
  ExternalLink,
  CheckCheck,
  Database,
  Download,
  HardDrive,
  FolderDown,
} from "lucide-solid";
import {
  checkNovelUploadEligibilityApi,
  submitNovelUploadApi,
  checkNovelTitleExistsApi,
  saveOfflineNovel,
  downloadAllNovelsExport,
  getOfflineNovels,
  getUserProfileApi,
  updateUserOpenRouterKeyApi,
  updateUserAiSettingsApi,
  UploadEligibility,
  UserProfile,
} from "../services/api";
import {
  splitNovelIntoChapters,
  HeadingPreset,
  ProcessedChapter,
  formatTitleFromFilename,
} from "../lib/textProcessor";
import { parseEpubArrayBuffer } from "../lib/epubProcessor";
import {
  analyzeNovelUniversal,
  analyzeNovelWithOpenRouter,
  getSavedOpenRouterKey,
  saveOpenRouterKey,
  getSavedGeminiKey,
  saveGeminiKey,
  getSavedDeepSeekKey,
  saveDeepSeekKey,
  getSavedAiProvider,
  saveAiProvider,
  getSavedOpenRouterModel,
  saveOpenRouterModel,
  FREE_MODELS_FALLBACK_LIST,
  NovelAnalysisResult,
  NovelCharacter,
  OPENROUTER_MODEL,
  AIProvider,
} from "../services/openrouter";

export const Route = createFileRoute("/upload")({
  component: UploadNovelPage,
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

async function decodeFileToText(file: File, encoding: string): Promise<string> {
  const buffer = await file.arrayBuffer();

  if (encoding === "auto" || encoding === "utf-8") {
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      return decoder.decode(buffer);
    } catch {
      // Fallback for Chinese web novel raw files (GBK/GB18030)
      try {
        const decoder = new TextDecoder("gb18030");
        return decoder.decode(buffer);
      } catch {
        return new TextDecoder().decode(buffer);
      }
    }
  }

  try {
    const decoder = new TextDecoder(encoding);
    return decoder.decode(buffer);
  } catch {
    return new TextDecoder().decode(buffer);
  }
}

// 70+ Categorized Genres
const GENRE_CATEGORIES = [
  {
    category: "Eastern Cultivation & Martial Arts (Kultivasi & Dunia Silat)",
    items: [
      "Xianxia",
      "Wuxia",
      "Xuanhuan",
      "Eastern Fantasy",
      "Cultivation World",
      "Daoism / Alchemy",
      "Danmei / BL Xianxia",
    ],
  },
  {
    category: "High Fantasy & LitRPG (Fantasi Barat & Game)",
    items: [
      "Fantasy",
      "High Fantasy",
      "Dark Fantasy",
      "LitRPG / GameLit",
      "Progression Fantasy",
      "Isekai / Portal Fantasy",
      "Dungeon Crawler",
      "Sword & Sorcery",
      "Epic Fantasy",
      "Urban Fantasy",
      "Mythological Fantasy",
      "Magic & Spells",
      "Steampunk Fantasy",
    ],
  },
  {
    category: "Sci-Fi & Modern Speculative (Fiksi Ilmiah & Masa Depan)",
    items: [
      "Sci-Fi",
      "Space Opera",
      "Cyberpunk",
      "Mecha",
      "Post-Apocalyptic",
      "Dystopian",
      "Time Travel",
      "Hard Sci-Fi",
      "AI & Androids",
      "Galactic Empire",
      "Alien Invasion",
    ],
  },
  {
    category: "Urban, Modern & Real World (Kehidupan Urban & Modern)",
    items: [
      "Urban-Life",
      "Modern Fiction",
      "Supernatural",
      "School-Life / Campus",
      "Magic Academy",
      "Business & Tycoon",
      "Entertainment & Celebrity",
      "Medical & Doctor",
      "Sports & Athletics",
      "Military & Warfare",
      "Espionage & Spies",
    ],
  },
  {
    category: "Mystery, Thriller, Horror & Psychological (Misteri, Horor & Psikologis)",
    items: [
      "Mystery",
      "Thriller",
      "Psychological",
      "Horror",
      "Cosmic Horror / Lovecraftian",
      "Crime & Detective",
      "Suspense",
      "Supernatural Mystery",
      "Tragedy",
      "Survival Game",
    ],
  },
  {
    category: "Romance, Drama & Relationship (Romansa & Hubungan)",
    items: [
      "Romance",
      "Slow Burn Romance",
      "Romantic Comedy",
      "Historical Romance",
      "Enemies to Lovers",
      "Drama",
      "Slice of Life",
      "Harem",
      "Reverse Harem",
      "Monogamy",
      "Josei",
      "Shoujo",
      "Shoujo-Ai / Yuri",
      "Shounen-Ai / Yaoi",
      "Mature / Smut",
    ],
  },
  {
    category: "Demographic, Satire & Kingdom Building (Demografis & Khusus)",
    items: [
      "Shounen",
      "Seinen",
      "Comedy",
      "Parody & Satire",
      "Historical",
      "Kingdom Building",
      "Reincarnation / Transmigration",
      "Fan-Fiction",
      "Second Chance",
    ],
  },
];

const ALL_GENRES = Array.from(new Set(GENRE_CATEGORIES.flatMap((c) => c.items)));

// 150+ Categorized Popular Tropes & Tags
const TAG_GROUPS = [
  {
    group: "Mekanik & Kiasan Inti (Core Mechanics & Tropes)",
    tags: [
      "System",
      "Level Up",
      "Status Screen",
      "Cultivation",
      "Immortality",
      "Reincarnation",
      "Transmigration (Isekai)",
      "Regression (Time Loop)",
      "Possession",
      "Overpowered MC (OP)",
      "Weak to Strong",
      "Cheat Ability",
      "Limitless Potential",
      "Fast Leveling",
      "Evolution",
      "Bloodline Awakening",
      "Unique Skill",
      "Skill Tree",
      "Gacha Elements",
      "Game Elements",
      "Dungeon Master",
      "Tower Climbing",
      "Monster Taming",
      "Pet / Beast Companion",
      "Necromancy",
      "Summoning Magic",
    ],
  },
  {
    group: "Karakter & Kepribadian Protagonis (Protagonist Archetypes)",
    tags: [
      "Smart MC",
      "Ruthless MC",
      "Calm Protagonist",
      "Villain Protagonist",
      "Antihero",
      "Cold Protagonist",
      "Scheming Protagonist",
      "Genius MC",
      "Hardworking MC",
      "Cautious MC",
      "Solo Protagonist",
      "Female Protagonist",
      "Male Protagonist",
      "Dual Protagonists",
      "Non-Human Protagonist",
      "Monster MC",
      "Dragon MC",
      "Undead Protagonist",
      "Lazy MC",
      "Dense Protagonist",
      "Charismatic Leader",
      "Pacifist Protagonist",
    ],
  },
  {
    group: "Latar Dunia & Suasana (World & Atmosphere)",
    tags: [
      "Ancient China",
      "Medieval Europe",
      "Modern Day",
      "Post-Apocalyptic Earth",
      "Cyberpunk City",
      "Magic Academy",
      "Sect / Clan System",
      "Imperial Court / Palace",
      "Dark Atmosphere",
      "Grimdark",
      "Cozy & Wholesome",
      "Comedic & Lighthearted",
      "Epic Scale",
      "Survival Struggle",
      "Interstellar Universe",
      "Parallel Dimensions",
      "Underworld / Netherworld",
      "Hidden Realm",
    ],
  },
  {
    group: "Elemen Alur & Konflik (Plot Elements & Quests)",
    tags: [
      "Kingdom Building",
      "Farming & Crafting",
      "Alchemy & Pills",
      "Blacksmithing & Forging",
      "Business Management",
      "Warfare & Army Battles",
      "Guild Building",
      "Revenge Quest",
      "Face Slapping",
      "Hiding True Identity",
      "Secret Identity",
      "Misunderstandings",
      "Tournament Arc",
      "Exploration & Ruin Diving",
      "Secret Organization",
      "Betrayal & Treachery",
      "Fate vs Free Will",
      "Netorare Avoided / Pure Love",
      "Debt Repayment",
      "Artifact Hunt",
    ],
  },
  {
    group: "Dinamika Hubungan & Romansa (Romance & Social)",
    tags: [
      "Slow Burn",
      "Fast Romance",
      "Childhood Friends",
      "Arranged Marriage",
      "Enemies to Lovers",
      "Master-Disciple",
      "Doting Partner",
      "Power Couple",
      "Yandere",
      "Tsundere",
      "Kuudere",
      "Loyal Subordinates",
      "Found Family",
      "Sibling Dynamic",
      "Parent & Child",
      "No Romance",
      "True Harem",
      "Polygamy",
      "Pure Monogamy",
      "Forbidden Love",
      "Second Chance Romance",
    ],
  },
  {
    group: "Sistem Kekuatan & Seni Beladiri (Combat & Power Arts)",
    tags: [
      "Sword Dao",
      "Martial Arts",
      "Spear Mastery",
      "Archery",
      "Qi & Internal Energy",
      "Mana & Spells",
      "Elemental Magic",
      "Spatial Magic",
      "Time Manipulation",
      "Forbidden Arts",
      "Body Cultivation",
      "Divine Tribulation",
      "Soul Cultivation",
      "Arrays & Formations",
      "Talisman Crafting",
      "Cursed Power",
      "Artifact Spirits",
      "Heavenly Dao",
      "Aura & Domain",
      "Poison Mastery",
      "Divine Beasts",
    ],
  },
  {
    group: "Kecepatan & Nada Cerita (Pacing & Tone)",
    tags: [
      "Fast Paced",
      "Slow Paced",
      "Detailed Worldbuilding",
      "Action Packed",
      "Slice of Life Moments",
      "Heavy Dialogue",
      "Philosophical Themes",
      "Satirical & Parodic",
      "Heartwarming",
      "Dark & Brutal",
      "Suspenseful & Tense",
      "Mystery Unraveling",
      "Tragic Undertones",
      "Triumphant Climax",
    ],
  },
  {
    group: "Subkultur Web Novel Populer (Web Novel Subcultures)",
    tags: [
      "Royal Road LitRPG",
      "Qidian Cultivation Classic",
      "Korean Hunter / Gate Style",
      "Constellations / Streamer",
      "Narou Web Novel Style",
      "Otome Game World",
      "Villainess Reincarnation",
      "Virtual Reality MMO",
      "Historical Reincarnation",
      "Modern Urban Cultivator",
    ],
  },
];

const ALL_TAGS = Array.from(new Set(TAG_GROUPS.flatMap((g) => g.tags)));

function UploadNovelPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Queries
  const eligibilityQuery = createQuery(() => ({
    queryKey: ["uploadEligibility"],
    queryFn: checkNovelUploadEligibilityApi,
  }));

  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));

  const eligibility = () => eligibilityQuery.data;
  const userProfile = () => profileQuery.data;

  // File & Parsing state
  const [selectedFile, setSelectedFile] = createSignal<File | null>(null);
  const [isDragActive, setIsDragActive] = createSignal(false);
  const [isParsing, setIsParsing] = createSignal(false);
  const [parsedChapters, setParsedChapters] = createSignal<ProcessedChapter[]>([]);
  const [totalWords, setTotalWords] = createSignal(0);

  // Split settings (Adapted from txt-to-webnovel)
  const [splitMode, setSplitMode] = createSignal<"fixed_words" | "auto_heading">("auto_heading");
  const [wordsPerChapter, setWordsPerChapter] = createSignal(2000);
  const [headingPreset, setHeadingPreset] = createSignal<HeadingPreset>("auto");
  const [customPattern, setCustomPattern] = createSignal("");
  const [encoding, setEncoding] = createSignal("auto");

  // Novel metadata form (Extensive)
  const [title, setTitle] = createSignal("");
  const [lastAutoTitle, setLastAutoTitle] = createSignal("");
  const [rawTitle, setRawTitle] = createSignal("");
  const [author, setAuthor] = createSignal("");
  const [primaryGenre, setPrimaryGenre] = createSignal("Xianxia");
  const [selectedSubGenres, setSelectedSubGenres] = createSignal<string[]>(["Fantasy", "Action"]);
  const [selectedTags, setSelectedTags] = createSignal<string[]>([
    "Cultivation",
    "Overpowered MC",
    "Martial Arts",
  ]);
  const [customTagsInput, setCustomTagsInput] = createSignal("");
  const [publicationStatus, setPublicationStatus] = createSignal("Ongoing");
  const [targetAudience, setTargetAudience] = createSignal("Shounen");
  const [sourceLanguage, setSourceLanguage] = createSignal("Mandarin (Raw)");
  const [contentRating, setContentRating] = createSignal("Remaja (13+)");
  const [coverUrl, setCoverUrl] = createSignal("");
  const [synopsis, setSynopsis] = createSignal("");

  // Duplicate title checking state
  const [duplicateTitleWarning, setDuplicateTitleWarning] = createSignal<string | null>(null);
  const [isCheckingTitle, setIsCheckingTitle] = createSignal(false);

  // Target Upload Mode: SQLite Offline Pribadi vs Publik Cloud
  const [uploadMode, setUploadMode] = createSignal<"offline" | "cloud">(
    (typeof window !== "undefined" && (localStorage.getItem("autheria_upload_mode") as "offline" | "cloud")) || "cloud"
  );

  const handleSelectMode = (mode: "offline" | "cloud") => {
    setUploadMode(mode);
    try {
      localStorage.setItem("autheria_upload_mode", mode);
    } catch (_) {}
  };

  // Debounced search for identical novel titles in catalog or pending queue
  createEffect(() => {
    const curTitle = title().trim();
    const curRaw = rawTitle().trim();
    const curMode = uploadMode();
    if (!curTitle || curTitle.length < 2) {
      setDuplicateTitleWarning(null);
      setIsCheckingTitle(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingTitle(true);
      try {
        const res = await checkNovelTitleExistsApi(curTitle, curRaw, undefined, curMode);
        if (res.exists) {
          setDuplicateTitleWarning(
            res.message ||
              `Novel dengan judul "${res.existingTitle || curTitle}" sudah ada di sistem. Upload akan dibatalkan jika menggunakan judul yang sama.`
          );
        } else {
          setDuplicateTitleWarning(null);
        }
      } catch (err) {
        console.warn("[upload] check title error:", err);
      } finally {
        setIsCheckingTitle(false);
      }
    }, 400);

    onCleanup(() => clearTimeout(timer));
  });

  // Search/Filter state for Genres and Tags
  const [genreSearchInput, setGenreSearchInput] = createSignal("");
  const [tagSearchInput, setTagSearchInput] = createSignal("");

  // Chapter Preview specific state
  const [previewChapterIndex, setPreviewChapterIndex] = createSignal(0);
  const [chapterSearchQuery, setChapterSearchQuery] = createSignal("");
  const [isEditingChapterTitle, setIsEditingChapterTitle] = createSignal(false);
  const [editedTitleInput, setEditedTitleInput] = createSignal("");

  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [submitSuccess, setSubmitSuccess] = createSignal(false);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);

  // Offline SQLite Mode & Export State
  const [offlineSavedNovelId, setOfflineSavedNovelId] = createSignal<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = createSignal(false);
  const [exportLoadingFormat, setExportLoadingFormat] = createSignal<string | null>(null);
  const [exportToastMessage, setExportToastMessage] = createSignal<string | null>(null);

  const handleExportAll = async (format: "sqlite" | "zip" | "json") => {
    setExportLoadingFormat(format);
    try {
      const res = await downloadAllNovelsExport(format);
      if (res.success) {
        setExportToastMessage(res.message);
        setTimeout(() => setExportToastMessage(null), 4000);
      } else {
        alert(res.message);
      }
    } catch (e: any) {
      alert("Gagal melakukan export: " + (e?.message || e));
    } finally {
      setExportLoadingFormat(null);
    }
  };

  // Multi-Provider AI Novel Analysis State (Google Gemini, DeepSeek, OpenRouter)
  const [activeAiProvider, setActiveAiProvider] = createSignal<AIProvider>(getSavedAiProvider());
  const [geminiKey, setGeminiKey] = createSignal(getSavedGeminiKey());
  const [deepseekKey, setDeepseekKey] = createSignal(getSavedDeepSeekKey());
  const [openRouterKey, setOpenRouterKey] = createSignal(getSavedOpenRouterKey());
  const [isApiKeyVisible, setIsApiKeyVisible] = createSignal(false);
  const [isEditingApiKey, setIsEditingApiKey] = createSignal(false);
  const [keySavedToast, setKeySavedToast] = createSignal(false);

  // Sync with user profile database when loaded
  createEffect(() => {
    const p = userProfile();
    if (p?.aiProvider) setActiveAiProvider(p.aiProvider);
    if (p?.geminiApiKey) setGeminiKey(p.geminiApiKey);
    if (p?.deepseekApiKey) setDeepseekKey(p.deepseekApiKey);
    if (p?.openrouterApiKey) setOpenRouterKey(p.openrouterApiKey);
  });

  // Derive effective API key for the active provider
  const effectiveApiKey = () => {
    const prov = activeAiProvider();
    if (prov === "gemini") {
      return userProfile()?.geminiApiKey || geminiKey() || getSavedGeminiKey();
    } else if (prov === "deepseek") {
      return userProfile()?.deepseekApiKey || deepseekKey() || getSavedDeepSeekKey();
    } else {
      return userProfile()?.openrouterApiKey || openRouterKey() || getSavedOpenRouterKey();
    }
  };

  const [selectedAiModel, setSelectedAiModel] = createSignal(getSavedOpenRouterModel());
  const [isAnalyzingNovel, setIsAnalyzingNovel] = createSignal(false);
  const [analysisStep, setAnalysisStep] = createSignal<string>("");
  const [analysisResult, setAnalysisResult] = createSignal<NovelAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = createSignal<string | null>(null);
  const [detectedCharacters, setDetectedCharacters] = createSignal<NovelCharacter[]>([]);
  const [worldLore, setWorldLore] = createSignal<string>("");
  const [appliedAiToast, setAppliedAiToast] = createSignal(false);

  let fileInputRef: HTMLInputElement | undefined;

  const PRESETS: { id: HeadingPreset; label: string; desc: string }[] = [
    { id: "auto", label: "Auto-Detect (Multi-Bahasa)", desc: "Mendeteksi Bab / Chapter / 第X章 / EP secara cerdas" },
    { id: "episode", label: "Episode / EP (EP0001, EP.01)", desc: "Format serial web novel Korea / Modern" },
    { id: "chinese", label: "Chinese (第X章)", desc: "Format naskah raw Mandarin (第一章, 第1章)" },
    { id: "japanese", label: "Japanese (第X話)", desc: "Format syosetu / narou Jepang (第1話, 第1章)" },
    { id: "korean", label: "Korean (제X화)", desc: "Format Munpia / KakaoPage (제1화, 1화)" },
    { id: "indonesian", label: "Bab (Indonesia)", desc: "Format Bab 1, Bab I, Bagian, Prolog, Epilog" },
    { id: "english", label: "Chapter (English)", desc: "Format Chapter 1, Ch. 1, Act, Volume" },
    { id: "numeric", label: "Numeric (1., 001)", desc: "Pola angka di awal baris" },
    { id: "custom", label: "Custom Regex...", desc: "Masukkan pola penanda bab sendiri" },
  ];

  const ENCODINGS = [
    { id: "auto", label: "Auto (Rekomendasi Auto-Detect)" },
    { id: "utf-8", label: "UTF-8 (Standar Global)" },
    { id: "gb18030", label: "GB18030 / GBK (Mandarin Raw)" },
    { id: "big5", label: "Big5 (Tradisional Chinese / Taiwan)" },
    { id: "shift_jis", label: "Shift-JIS (Jepang / Syosetu)" },
    { id: "euc-kr", label: "EUC-KR (Korea / Munpia)" },
  ];

  const parseTextFile = async (file: File) => {
    setIsParsing(true);
    setErrorMessage(null);
    try {
      const text = await decodeFileToText(file, encoding());
      const isFixed = splitMode() === "fixed_words";
      const chapters = splitNovelIntoChapters(
        text,
        wordsPerChapter(),
        isFixed,
        headingPreset(),
        customPattern().trim()
      );

      setParsedChapters(chapters);
      const words = chapters.reduce((acc, c) => acc + c.wordCount, 0);
      setTotalWords(words);
      setPreviewChapterIndex(0);
    } catch (err: any) {
      setErrorMessage("Gagal memproses berkas teks: " + (err.message || String(err)));
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileSelect = async (file: File) => {
    const isTxt = file.name.toLowerCase().endsWith(".txt");
    const isEpub = file.name.toLowerCase().endsWith(".epub");

    if (!isTxt && !isEpub) {
      setErrorMessage("Format berkas tidak didukung. Harap pilih berkas berekstensi .txt atau .epub.");
      return;
    }

    setSelectedFile(file);
    setErrorMessage(null);

    // Auto populate title cleanly from file name
    const autoTitle = formatTitleFromFilename(file.name);
    if (!title().trim() || title() === lastAutoTitle()) {
      setTitle(autoTitle);
      setLastAutoTitle(autoTitle);
    }

    // Auto extract Hanzi / CJK raw title if detected in file name
    const cjkMatch = file.name.match(/[\u4e00-\u9fa5\u3400-\u4dbf]{2,}/);
    if (cjkMatch && !rawTitle().trim()) {
      setRawTitle(cjkMatch[0]);
    }

    if (isTxt) {
      await parseTextFile(file);
    } else {
      // Real EPUB parser extracting ALL chapters, titles, author & content
      setIsParsing(true);
      setErrorMessage(null);
      try {
        const buffer = await file.arrayBuffer();
        const epubData = await parseEpubArrayBuffer(buffer);

        // Auto-fill title & author if extracted from EPUB metadata
        if (epubData.title && epubData.title !== "Untitled Novel") {
          setTitle(epubData.title);
          setLastAutoTitle(epubData.title);
        }
        if (epubData.author && !author().trim()) {
          setAuthor(epubData.author);
        }

        setParsedChapters(epubData.chapters);
        setTotalWords(epubData.totalWords);
        setPreviewChapterIndex(0);
      } catch (err: any) {
        setErrorMessage("Gagal memproses berkas EPUB: " + (err.message || String(err)));
      } finally {
        setIsParsing(false);
      }
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setParsedChapters([]);
    setTotalWords(0);
    setErrorMessage(null);
    setPreviewChapterIndex(0);
    setLastAutoTitle("");
    if (fileInputRef) {
      fileInputRef.value = "";
    }
  };

  const reparseCurrentFile = () => {
    const file = selectedFile();
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".txt")) {
      parseTextFile(file);
    } else if (file.name.toLowerCase().endsWith(".epub")) {
      handleFileSelect(file);
    }
  };

  const isEpubFile = () => {
    const file = selectedFile();
    return file ? file.name.toLowerCase().endsWith(".epub") : false;
  };

  // Tag & Genre toggle helpers
  const toggleSubGenre = (genre: string) => {
    const current = selectedSubGenres();
    if (current.includes(genre)) {
      setSelectedSubGenres(current.filter((g) => g !== genre));
    } else {
      setSelectedSubGenres([...current, genre]);
    }
  };

  const toggleTag = (tag: string) => {
    const current = selectedTags();
    if (current.includes(tag)) {
      setSelectedTags(current.filter((t) => t !== tag));
    } else {
      setSelectedTags([...current, tag]);
    }
  };

  const handleAddCustomTag = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = customTagsInput().replace(/,/g, "").trim();
      if (val && !selectedTags().includes(val)) {
        setSelectedTags([...selectedTags(), val]);
        setCustomTagsInput("");
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags().filter((t) => t !== tagToRemove));
  };

  // Filtered sub-genres based on search input
  const filteredGenreCategories = createMemo(() => {
    const q = genreSearchInput().toLowerCase().trim();
    if (!q) return GENRE_CATEGORIES;
    return GENRE_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => item.toLowerCase().includes(q)),
    })).filter((cat) => cat.items.length > 0);
  });

  // Filtered tag groups based on search input
  const filteredTagGroups = createMemo(() => {
    const q = tagSearchInput().toLowerCase().trim();
    if (!q) return TAG_GROUPS;
    return TAG_GROUPS.map((grp) => ({
      ...grp,
      tags: grp.tags.filter((t) => t.toLowerCase().includes(q)),
    })).filter((grp) => grp.tags.length > 0);
  });

  // Chapter Preview filtered list
  const filteredChapters = createMemo(() => {
    const query = chapterSearchQuery().toLowerCase().trim();
    const list = parsedChapters();
    if (!query) return list.map((c, i) => ({ ...c, originalIndex: i }));
    return list
      .map((c, i) => ({ ...c, originalIndex: i }))
      .filter(
        (c) =>
          c.title.toLowerCase().includes(query) ||
          String(c.originalIndex + 1).includes(query)
      );
  });

  const currentPreviewChapter = createMemo(() => {
    const chapters = parsedChapters();
    const idx = previewChapterIndex();
    if (idx >= 0 && idx < chapters.length) {
      return chapters[idx];
    }
    return chapters[0] || null;
  });

  const saveEditedChapterTitle = () => {
    const trimmed = editedTitleInput().trim();
    if (trimmed && currentPreviewChapter()) {
      const idx = previewChapterIndex();
      const updated = [...parsedChapters()];
      updated[idx] = { ...updated[idx], title: trimmed };
      setParsedChapters(updated);
      setIsEditingChapterTitle(false);
    }
  };

  // Multi-Provider AI Settings Management (Synced with Profile Database)
  const handleSaveAiSettings = async () => {
    const prov = activeAiProvider();
    const gKey = geminiKey().trim();
    const dKey = deepseekKey().trim();
    const oKey = openRouterKey().trim();

    saveAiProvider(prov);
    if (gKey) saveGeminiKey(gKey);
    if (dKey) saveDeepSeekKey(dKey);
    if (oKey) saveOpenRouterKey(oKey);

    try {
      await updateUserAiSettingsApi({
        provider: prov,
        geminiApiKey: gKey,
        deepseekApiKey: dKey,
        openrouterApiKey: oKey,
      });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    } catch (e) {
      console.warn("Failed to update profile AI settings:", e);
    }
    setIsEditingApiKey(false);
    setKeySavedToast(true);
    setTimeout(() => setKeySavedToast(false), 3000);
  };

  const handleRemoveActiveKey = async () => {
    const prov = activeAiProvider();
    if (prov === "gemini") {
      saveGeminiKey("");
      setGeminiKey("");
      try {
        await updateUserAiSettingsApi({ geminiApiKey: "" });
        queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      } catch (e) {
        console.warn(e);
      }
    } else if (prov === "deepseek") {
      saveDeepSeekKey("");
      setDeepseekKey("");
      try {
        await updateUserAiSettingsApi({ deepseekApiKey: "" });
        queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      } catch (e) {
        console.warn(e);
      }
    } else {
      saveOpenRouterKey("");
      setOpenRouterKey("");
      try {
        await updateUserAiSettingsApi({ openrouterApiKey: "" });
        queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      } catch (e) {
        console.warn(e);
      }
    }
    setIsEditingApiKey(false);
  };

  // Run AI Novel Analysis with Universal Provider (Google Gemini, DeepSeek, or OpenRouter)
  const handleRunAiAnalysis = async () => {
    const prov = activeAiProvider();
    const key = effectiveApiKey().trim();
    if (!key) {
      const provName =
        prov === "gemini" ? "Google Gemini" : prov === "deepseek" ? "DeepSeek" : "OpenRouter";
      setAnalysisError(
        `API Key untuk ${provName} belum diatur di Profil Anda. Silakan masukkan API Key di bawah atau atur di halaman Profil.`
      );
      setIsEditingApiKey(true);
      return;
    }

    const chapters = parsedChapters();
    if (chapters.length === 0) {
      setAnalysisError("Naskah belum dipilih atau bab belum selesai dibedah. Silakan unggah berkas .txt atau .epub di Bagian 1.");
      return;
    }

    setIsAnalyzingNovel(true);
    setAnalysisError(null);
    setAnalysisStep("Mempersiapkan sampel bab naskah...");

    try {
      // Collect sample text from beginning chapters AND last chapter for status detection
      const lastCh = chapters[chapters.length - 1];
      let sampleText = `Total Bab: ${chapters.length}\nBab Terakhir: ${lastCh?.title || "Unknown"}\n\n[BAGIAN AWAL NASKAH]:\n`;
      let beginText = "";
      for (const ch of chapters) {
        beginText += `\n\n### ${ch.title}\n${ch.content}`;
        if (beginText.length >= 3500) break;
      }
      sampleText += beginText;

      if (chapters.length > 1 && lastCh) {
        sampleText += `\n\n---\n[BAGIAN AKHIR / BAB PENUTUP]:\n### ${lastCh.title}\n${(lastCh.content || "").slice(-2000)}`;
      }

      const provLabel =
        prov === "gemini"
          ? "Google Gemini 2.5 Flash (Bebas Rate Limit)"
          : prov === "deepseek"
          ? "DeepSeek-Chat"
          : `OpenRouter (${selectedAiModel()})`;

      setAnalysisStep(`Menghubungi ${provLabel}...`);

      const result = await analyzeNovelUniversal({
        provider: prov,
        apiKey: key,
        sampleText,
        fileName: selectedFile()?.name,
        availableGenres: ALL_GENRES,
        availableTags: ALL_TAGS,
        model: prov === "openrouter" ? selectedAiModel() : undefined,
        onStatusUpdate: (msg) => setAnalysisStep(msg),
      });

      setAnalysisStep("Menyusun ringkasan, karakter, genre & tags...");
      setAnalysisResult(result);
      setDetectedCharacters(result.characters || []);
      setWorldLore(result.worldLore || "");

      // Ensure key is saved in localStorage and synced
      if (prov === "gemini") saveGeminiKey(key);
      else if (prov === "deepseek") saveDeepSeekKey(key);
      else saveOpenRouterKey(key);
      saveAiProvider(prov);
      setIsEditingApiKey(false);
    } catch (err: any) {
      setAnalysisError(err.message || String(err));
    } finally {
      setIsAnalyzingNovel(false);
      setAnalysisStep("");
    }
  };

  // Apply AI Results to Form
  const applyAiAnalysisToForm = (appendCharactersToSynopsis: boolean = false) => {
    const res = analysisResult();
    if (!res) return;

    if (res.suggestedTitle) setTitle(res.suggestedTitle);
    if (res.rawTitle) setRawTitle(res.rawTitle);
    if (res.author) setAuthor(res.author);
    if (res.primaryGenre) setPrimaryGenre(res.primaryGenre);

    if (res.subGenres && res.subGenres.length > 0) {
      const merged = Array.from(new Set([...selectedSubGenres(), ...res.subGenres]));
      setSelectedSubGenres(merged);
    }

    if (res.tags && res.tags.length > 0) {
      const merged = Array.from(new Set([...selectedTags(), ...res.tags]));
      setSelectedTags(merged);
    }

    if (res.targetAudience) setTargetAudience(res.targetAudience);
    if (res.contentRating) setContentRating(res.contentRating);
    if (res.sourceLanguage) setSourceLanguage(res.sourceLanguage);
    if (res.publicationStatus) setPublicationStatus(res.publicationStatus);

    let finalSynopsis = res.synopsis || "";
    if (appendCharactersToSynopsis && res.characters && res.characters.length > 0) {
      finalSynopsis += "\n\n【 Tokoh Utama & Karakter 】\n" + res.characters.map((c) => `• ${c.name} (${c.role}): ${c.description}`).join("\n");
    }
    if (res.worldLore && !finalSynopsis.includes(res.worldLore)) {
      finalSynopsis += "\n\n【 Latar & Sistem Dunia 】\n" + res.worldLore;
    }
    if (finalSynopsis) setSynopsis(finalSynopsis);

    setAppliedAiToast(true);
    setTimeout(() => setAppliedAiToast(false), 4000);

    // Scroll to Section 3 smoothly
    const sec3 = document.getElementById("section-metadata-form");
    if (sec3) {
      sec3.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const insertCharactersIntoSynopsis = () => {
    const chars = detectedCharacters();
    if (chars.length === 0) return;
    const textToAdd = "\n\n【 Tokoh & Karakter Terdeteksi 】\n" + chars.map((c) => `• ${c.name} (${c.role}): ${c.description}`).join("\n");
    setSynopsis((prev) => prev.trim() + textToAdd);
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    const file = selectedFile();
    if (!file) {
      setErrorMessage("Silakan pilih berkas novel (.txt atau .epub) terlebih dahulu.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!title().trim()) {
      setErrorMessage("Judul novel wajib diisi.");
      return;
    }

    if (uploadMode() === "cloud" && eligibility() && !eligibility()!.canUpload) {
      setErrorMessage(
        eligibility()!.message ||
          "Akses unggah terkunci. Fitur ini memerlukan minimal Level 2 (2.000 XP) atau kuota mingguan Anda sedang berjalan."
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    // Lakukan pencarian judul sebelum upload; jika ada judul yang sama maka batalkan upload
    try {
      const titleCheck = await checkNovelTitleExistsApi(
        title().trim(),
        rawTitle().trim(),
        undefined,
        uploadMode()
      );
      if (titleCheck.exists) {
        setErrorMessage(
          titleCheck.message ||
            `Upload dibatalkan: Novel dengan judul "${titleCheck.existingTitle || title().trim()}" sudah ada di sistem. Pengunggahan dibatalkan untuk menghindari duplikasi judul.`
        );
        setDuplicateTitleWarning(
          titleCheck.message ||
            `Judul "${titleCheck.existingTitle || title().trim()}" sudah ada di sistem. Upload dibatalkan.`
        );
        setIsSubmitting(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    } catch (checkErr: any) {
      console.warn("[upload] Duplicate title search warning:", checkErr);
    }

    // Combine all selected tags, sub-genres, audience, status into tags array
    const compiledTags = [
      primaryGenre(),
      ...selectedSubGenres(),
      ...selectedTags(),
      targetAudience(),
      publicationStatus(),
      sourceLanguage(),
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    // 1. OFFLINE SQLITE UPLOAD MODE: Simpan secara offline ke database SQLite lokal
    if (uploadMode() === "offline") {
      try {
        const res = await saveOfflineNovel(
          {
            title: title().trim(),
            rawTitle: rawTitle().trim() || undefined,
            author: author().trim() || undefined,
            genre: primaryGenre(),
            tags: compiledTags,
            cover: coverUrl().trim() || undefined,
            synopsis: synopsis().trim() || undefined,
            publicationStatus: publicationStatus(),
            chaptersCount: parsedChapters().length || 1,
            wordsCount: totalWords() || 1000,
            fileName: file.name,
            fileSize: file.size,
            chapters: parsedChapters(),
          },
          true
        );

        if (!res.success) {
          setErrorMessage(res.error || "Gagal menyimpan novel secara offline ke SQLite.");
          setIsSubmitting(false);
          return;
        }

        setOfflineSavedNovelId(res.novelId);
        setSubmitSuccess(true);
        queryClient.invalidateQueries({ queryKey: ["novels"] });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err: any) {
        setErrorMessage(err?.message || "Gagal menyimpan ke database SQLite lokal.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // 2. CLOUD PUBLIC UPLOAD MODE: Kirim ke database kurasi publik Supabase
    try {
      await submitNovelUploadApi({
        title: title().trim(),
        rawTitle: rawTitle().trim() || undefined,
        author: author().trim() || undefined,
        genre: primaryGenre(),
        tags: compiledTags,
        cover: coverUrl().trim() || undefined,
        synopsis: synopsis().trim() || undefined,
        publicationStatus: publicationStatus(),
        chaptersCount: parsedChapters().length || 1,
        wordsCount: totalWords() || 1000,
        fileName: file.name,
        fileSize: file.size,
        chapters: parsedChapters(),
      });

      setSubmitSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["uploadEligibility"] });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
      queryClient.invalidateQueries({ queryKey: ["novelSubmissions"] });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setErrorMessage(typeof err === "string" ? err : err.message || "Gagal mengunggah novel.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Breadcrumb Navigation */}
      <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 sm:pb-4">
        <div class="flex items-center gap-2 text-xs text-[#94a3b8]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate({ to: "/" as any });
            }}
            class="hover:text-white transition-colors"
          >
            Beranda
          </a>
          <ChevronRight size={13} />
          <span class="text-white font-semibold">Studio Unggah Web Novel</span>
        </div>

        <button
          onClick={() => navigate({ to: "/" as any })}
          class="flex items-center gap-1.5 text-xs text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Kembali</span>
        </button>
      </div>

      {/* Hero Header */}
      <div class="bg-gradient-to-r from-blue-950/40 via-[#161c27] to-indigo-950/30 border border-[#232d3f] rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xl relative overflow-hidden">
        <div class="space-y-1.5 relative z-10">
          <div class="flex items-center gap-2.5 flex-wrap">
            <div class="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <Upload size={19} />
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-white tracking-wide">
              Unggah & Bedah Novel (.TXT / .EPUB)
            </h1>
            <Show
              when={uploadMode() === "offline"}
              fallback={
                <Show
                  when={eligibility()?.isAdmin}
                  fallback={
                    <span class="text-[11px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full font-mono font-bold">
                      LEVEL 2+ CLOUD
                    </span>
                  }
                >
                  <span class="text-[11px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2.5 py-0.5 rounded-full font-mono font-bold">
                    ADMIN UNLIMITED
                  </span>
                </Show>
              }
            >
              <span class="text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full font-mono font-bold flex items-center gap-1">
                <Database size={11} />
                SQLITE OFFLINE AKTIF
              </span>
            </Show>
          </div>
          <p class="text-xs text-[#94a3b8] max-w-2xl leading-relaxed">
            Mendukung penyimpanan offline ke database SQLite lokal (privat & hanya Anda yang tahu) atau pengajuan publik ke katalog Autheria.
          </p>
        </div>

        <div class="flex items-center gap-2.5 relative z-10 flex-wrap">
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            class="px-4 py-2 rounded-xl bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] hover:border-blue-500/50 text-[#cbd5e1] hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-sm"
          >
            <Download size={15} class="text-blue-400" />
            <span>Export Semua Novel</span>
          </button>

          <Show when={eligibility()?.isAdmin}>
            <button
              onClick={() => navigate({ to: "/admin" as any })}
              class="px-4 py-2 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/40 text-purple-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <ShieldAlert size={14} />
              <span>Panel Moderasi Admin</span>
            </button>
          </Show>
        </div>
      </div>

      {/* Target Upload Mode Selector: SQLite Offline Pribadi vs Publik Cloud */}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-2 bg-[#121824] border border-[#232d3f] rounded-2xl shadow-sm">
        <button
          type="button"
          onClick={() => handleSelectMode("offline")}
          class={`flex items-start gap-3.5 p-4 rounded-xl text-left transition-all cursor-pointer relative ${
            uploadMode() === "offline"
              ? "bg-gradient-to-r from-blue-950/70 to-indigo-950/60 border border-blue-500/60 text-white shadow-md ring-1 ring-blue-500/30"
              : "hover:bg-[#161c27] text-[#94a3b8] hover:text-white border border-transparent"
          }`}
        >
          <div
            class={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              uploadMode() === "offline" ? "bg-blue-600 text-white shadow-md shadow-blue-500/30" : "bg-[#1a2332] text-[#64748b]"
            }`}
          >
            <Database size={20} />
          </div>
          <div class="space-y-1 flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="font-bold text-xs sm:text-sm text-white">Simpan Offline (SQLite Lokal)</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <Lock size={10} />
                  Pribadi
                </span>
              </div>
              <Show when={uploadMode() === "offline"}>
                <span class="text-[10px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                  <Check size={11} /> Aktif
                </span>
              </Show>
            </div>
            <p class="text-[11px] text-[#94a3b8] leading-relaxed">
              Disimpan ke database SQLite di perangkat ini. Hanya Anda yang dapat membaca dan mengakses, tanpa batas level ataupun koneksi internet.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSelectMode("cloud")}
          class={`flex items-start gap-3.5 p-4 rounded-xl text-left transition-all cursor-pointer relative ${
            uploadMode() === "cloud"
              ? "bg-gradient-to-r from-purple-950/70 to-blue-950/60 border border-purple-500/60 text-white shadow-md ring-1 ring-purple-500/30"
              : "hover:bg-[#161c27] text-[#94a3b8] hover:text-white border border-transparent"
          }`}
        >
          <div
            class={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              uploadMode() === "cloud" ? "bg-purple-600 text-white shadow-md shadow-purple-500/30" : "bg-[#1a2332] text-[#64748b]"
            }`}
          >
            <Upload size={20} />
          </div>
          <div class="space-y-1 flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="font-bold text-xs sm:text-sm text-white">Unggah Publik (Katalog Cloud)</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Publik
                </span>
              </div>
              <Show when={uploadMode() === "cloud"}>
                <span class="text-[10px] font-bold text-purple-400 bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                  <Check size={11} /> Aktif
                </span>
              </Show>
            </div>
            <p class="text-[11px] text-[#94a3b8] leading-relaxed">
              Diajukan ke antrean kurasi katalog komunitas Autheria. Memerlukan minimal Level 2 (2.000 XP) atau akun Admin.
            </p>
          </div>
        </button>
      </div>

      {/* Access Locked Notice (Hanya muncul jika memilih mode Cloud) */}
      <Show
        when={
          uploadMode() === "cloud" &&
          !eligibilityQuery.isLoading &&
          eligibility() &&
          !eligibility()!.canUpload &&
          eligibility()!.userLevel < 2 &&
          !eligibility()!.isAdmin
        }
      >
        <div class="bg-[#161c27] border border-amber-500/40 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-xl">
          <div class="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
            <Lock size={24} />
          </div>
          <div class="space-y-1.5">
            <h2 class="text-lg sm:text-xl font-bold text-white">
              Akses Unggah Cloud Terkunci (Level 2 Diperlukan)
            </h2>
            <p class="text-xs sm:text-sm text-[#94a3b8] max-w-lg mx-auto leading-relaxed">
              Akun Anda saat ini memiliki <strong class="text-white">Level {eligibility()?.userLevel || 1}</strong>.
              Pengajuan ke katalog publik memerlukan minimal{" "}
              <strong class="text-amber-400">Level 2 (2.000 XP)</strong>.
            </p>
          </div>

          <div class="p-3 bg-blue-500/10 border border-blue-500/25 rounded-xl max-w-md mx-auto text-xs text-blue-300 flex items-center justify-center gap-2">
            <Sparkles size={16} class="text-blue-400 shrink-0" />
            <span>💡 Anda tetap dapat mengunggah dan membaca secara bebas dengan memilih <strong>Mode Offline (SQLite)</strong> di atas!</span>
          </div>

          <div class="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => handleSelectMode("offline")}
              class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Database size={14} />
              <span>Gunakan Mode Offline (SQLite)</span>
            </button>
            <button
              onClick={() => navigate({ to: "/login" as any })}
              class="px-4 py-2 bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <LogIn size={14} />
              <span>Masuk sebagai Admin</span>
            </button>
          </div>
        </div>
      </Show>

      {/* Success View */}
      <Show when={submitSuccess()}>
        <div class="bg-[#161c27] border border-emerald-500/40 rounded-2xl p-8 sm:p-12 text-center space-y-5 shadow-2xl">
          <div class="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 size={36} />
          </div>
          <div class="space-y-2">
            <h2 class="text-2xl font-bold text-white">
              {uploadMode() === "offline"
                ? "Novel Berhasil Disimpan di SQLite Lokal!"
                : "Karya Novel Berhasil Diajukan!"}
            </h2>
            <p class="text-sm text-[#94a3b8] max-w-lg mx-auto leading-relaxed">
              Karya novel <strong class="text-white">"{title()}"</strong> dengan{" "}
              <strong class="text-emerald-400">{parsedChapters().length} bab</strong> telah berhasil{" "}
              {uploadMode() === "offline"
                ? "tersimpan secara pribadi di database SQLite lokal perangkat Anda."
                : eligibility()?.isAdmin
                ? "disimpan langsung ke katalog dan siap dibaca publik."
                : "masuk ke antrean moderasi staf admin sebelum tayang di katalog utama."}
            </p>

            <Show when={uploadMode() === "offline"}>
              <div class="mt-3 p-3 bg-blue-500/10 border border-blue-500/25 rounded-xl text-xs text-blue-300 max-w-md mx-auto flex items-center justify-center gap-2">
                <Lock size={15} class="text-blue-400 shrink-0" />
                <span>Privasi Terjamin: Hanya akun Anda pada perangkat ini yang dapat membaca & mengekspor novel ini.</span>
              </div>
            </Show>
          </div>

          <div class="pt-4 flex items-center justify-center gap-3 flex-wrap">
            <Show when={uploadMode() === "offline"}>
              <button
                type="button"
                onClick={() =>
                  navigate({
                    to: `/read/${offlineSavedNovelId() || "offline-" + title().toLowerCase().replace(/[^a-z0-9]+/g, "-")}` as any,
                  })
                }
                class="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
              >
                <BookOpen size={15} />
                <span>Mulai Baca Offline</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportAll("sqlite")}
                class="px-5 py-2.5 bg-[#10151f] hover:bg-[#1e2736] border border-blue-500/30 text-blue-300 hover:text-blue-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-2"
              >
                <Download size={15} />
                <span>Export SQLite (.sqlite)</span>
              </button>
            </Show>
            <button
              onClick={() => navigate({ to: "/library" as any })}
              class="px-5 py-2.5 bg-[#10151f] hover:bg-[#1e2736] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-2"
            >
              <BookMarked size={15} />
              <span>Buka Perpustakaan</span>
            </button>
            <Show when={uploadMode() === "cloud" && eligibility()?.isAdmin}>
              <button
                onClick={() => navigate({ to: "/admin" as any })}
                class="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-2"
              >
                <ShieldAlert size={15} />
                <span>Buka Panel Admin</span>
              </button>
            </Show>
            <button
              onClick={() => {
                setSubmitSuccess(false);
                handleRemoveFile();
                setTitle("");
                setRawTitle("");
                setAuthor("");
                setSynopsis("");
              }}
              class="px-5 py-2.5 bg-[#10151f] hover:bg-[#1e2736] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Unggah Novel Lainnya
            </button>
            <button
              onClick={() => navigate({ to: "/" as any })}
              class="px-5 py-2.5 bg-transparent hover:bg-white/5 text-[#94a3b8] hover:text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </Show>

      {/* Main Single-Page Unified Form Flow */}
      <Show when={!submitSuccess()}>
        <form onSubmit={handleSubmit} class="space-y-8">
          {/* Error Banner */}
          <Show when={errorMessage()}>
            <div class="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm rounded-xl flex items-center gap-3">
              <AlertTriangle size={18} class="shrink-0" />
              <span>{errorMessage()}</span>
            </div>
          </Show>

          {/* ========================================================================= */}
          {/* BAGIAN 1: BERKAS NASKAH & SEGMENTASI BAB                                  */}
          {/* ========================================================================= */}
          <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <div class="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <span class="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                  1
                </span>
                <span>Pilih Berkas Naskah (.TXT / .EPUB) & Segmentasi Bab</span>
              </div>
              <span class="text-xs text-[#94a3b8]">Mendukung naskah .txt dan e-book .epub</span>
            </div>

            {/* Dropzone Container */}
            <Show
              when={selectedFile()}
              fallback={
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragActive(false);
                    const droppedFile = e.dataTransfer?.files?.[0];
                    if (droppedFile) handleFileSelect(droppedFile);
                  }}
                  class={`relative border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all cursor-pointer group ${
                    isDragActive()
                      ? "border-blue-500 bg-blue-950/20 shadow-lg shadow-blue-500/10"
                      : "border-[#232d3f] hover:border-blue-500/50 bg-[#10151f] hover:bg-[#121926]"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.epub"
                    onChange={(e) => {
                      const file = e.currentTarget.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                    class="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div class="flex flex-col items-center justify-center space-y-3">
                    <div class="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/25 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Upload size={30} />
                    </div>
                    <div>
                      <p class="text-sm sm:text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                        Klik atau seret file <span class="text-blue-400">.txt</span> /{" "}
                        <span class="text-purple-400">.epub</span> ke sini
                      </p>
                      <p class="text-xs text-[#94a3b8] mt-1.5 max-w-md mx-auto">
                        Mendukung novel bahasa Indonesia, Inggris, Mandarin (Raw GBK/UTF-8), Jepang (Syosetu), dan Korea (Munpia).
                      </p>
                    </div>
                  </div>
                </div>
              }
            >
              {/* Selected File Card */}
              <div class="bg-[#10151f] border border-[#232d3f] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-inner">
                <div class="flex items-center gap-3.5 min-w-0">
                  <div
                    class={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                      isEpubFile()
                        ? "bg-purple-600/15 border-purple-500/30 text-purple-400"
                        : "bg-blue-600/15 border-blue-500/30 text-blue-400"
                    }`}
                  >
                    <Show when={isEpubFile()} fallback={<FileText size={24} />}>
                      <BookOpen size={24} />
                    </Show>
                  </div>
                  <div class="min-w-0 space-y-1">
                    <p class="text-sm font-bold text-white truncate max-w-sm sm:max-w-md">
                      {selectedFile()!.name}
                    </p>
                    <div class="flex items-center gap-2 flex-wrap text-xs">
                      <span class="text-[#94a3b8] font-mono">
                        {formatFileSize(selectedFile()!.size)}
                      </span>
                      <span class="text-[#475569]">•</span>
                      <span class="font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        {parsedChapters().length} Bab Terdeteksi
                      </span>
                      <span class="text-[#475569]">•</span>
                      <span class="font-mono text-[#cbd5e1]">
                        {totalWords().toLocaleString()} Kata
                      </span>
                      <Show when={title()}>
                        <span class="text-[#475569]">•</span>
                        <span class="text-blue-400 font-semibold truncate max-w-[200px]" title={title()}>
                          Judul: "{title()}"
                        </span>
                      </Show>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  title="Hapus berkas dan pilih lainnya"
                  class="w-9 h-9 rounded-xl bg-[#161c27] hover:bg-rose-950/40 border border-[#232d3f] hover:border-rose-500/40 text-[#94a3b8] hover:text-rose-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </Show>

            {/* EPUB Info Card */}
            <Show when={selectedFile() && isEpubFile()}>
              <div class="bg-gradient-to-r from-purple-950/30 to-[#161c27] border border-purple-500/30 rounded-2xl p-5 sm:p-6 flex items-start gap-4 shadow-lg">
                <div class="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen size={20} />
                </div>
                <div class="space-y-1">
                  <h3 class="text-sm font-bold text-white flex items-center gap-2">
                    <span>Format EPUB Terdeteksi</span>
                    <span class="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.2 rounded font-mono">
                      AUTO-EXTRACT
                    </span>
                  </h3>
                  <p class="text-xs text-[#94a3b8] leading-relaxed">
                    Struktur bab, judul bawaan buku, dan urutan baca novel diekstrak secara otomatis dari daftar isi berkas EPUB. Seluruh bab langsung muncul pada bagian pratinjau di bawah.
                  </p>
                </div>
              </div>
            </Show>

            {/* Splitting Logic Controls (For TXT files) */}
            <Show when={selectedFile() && !isEpubFile()}>
              <div class="space-y-4 pt-2 border-t border-[#232d3f]">
                <label class="block text-xs font-bold text-[#cbd5e1]">
                  Pilih Logika Pemecah Bab:
                </label>

                <div class="grid grid-cols-2 gap-2 bg-[#10151f] p-1.5 rounded-xl border border-[#232d3f]">
                  <button
                    type="button"
                    onClick={() => {
                      setSplitMode("fixed_words");
                      reparseCurrentFile();
                    }}
                    class={`py-2.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      splitMode() === "fixed_words"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                        : "text-[#94a3b8] hover:text-white"
                    }`}
                  >
                    <Sliders size={14} />
                    <span>Fixed Word Count</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSplitMode("auto_heading");
                      reparseCurrentFile();
                    }}
                    class={`py-2.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      splitMode() === "auto_heading"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                        : "text-[#94a3b8] hover:text-white"
                    }`}
                  >
                    <FileCode size={14} />
                    <span>Deteksi Heading (Pola Bab)</span>
                  </button>
                </div>

                {/* Mode A: Fixed Words */}
                <Show when={splitMode() === "fixed_words"}>
                  <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-4 space-y-3">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-bold text-[#cbd5e1]">Target Kata per Bab:</span>
                      <div class="flex items-center gap-2">
                        <input
                          type="number"
                          min={200}
                          max={50000}
                          step={500}
                          value={wordsPerChapter()}
                          onInput={(e) => {
                            const val = Math.max(100, parseInt(e.currentTarget.value, 10) || 100);
                            setWordsPerChapter(val);
                            reparseCurrentFile();
                          }}
                          class="w-24 bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1 text-xs text-white text-center font-mono font-bold focus:outline-none focus:border-blue-500"
                        />
                        <span class="text-[#94a3b8]">kata</span>
                      </div>
                    </div>

                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-[11px] text-[#64748b] mr-1">Rekomendasi Cepat:</span>
                      <For each={[1000, 2000, 3000, 5000]}>
                        {(preset) => (
                          <button
                            type="button"
                            onClick={() => {
                              setWordsPerChapter(preset);
                              reparseCurrentFile();
                            }}
                            class={`px-3 py-1 rounded-md text-xs font-mono font-bold transition-all cursor-pointer border ${
                              wordsPerChapter() === preset
                                ? "bg-blue-600 text-white border-blue-500"
                                : "bg-[#161c27] text-[#94a3b8] border-[#232d3f] hover:text-white"
                            }`}
                          >
                            {preset.toLocaleString()}
                          </button>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>

                {/* Mode B: Deteksi Heading */}
                <Show when={splitMode() === "auto_heading"}>
                  <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-4 space-y-4">
                    <div class="space-y-1.5">
                      <label class="block text-xs font-bold text-[#cbd5e1]">
                        Pola Penanda Judul Bab (Preset):
                      </label>
                      <select
                        value={headingPreset()}
                        onChange={(e) => {
                          setHeadingPreset(e.currentTarget.value as HeadingPreset);
                          reparseCurrentFile();
                        }}
                        class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <For each={PRESETS}>
                          {(p) => <option value={p.id}>{p.label}</option>}
                        </For>
                      </select>
                      <p class="text-[11px] text-[#64748b]">
                        Gunakan Auto-Detect untuk multi-bahasa, atau pilih pola spesifik sesuai bahasa asli naskah.
                      </p>
                    </div>

                    <Show when={headingPreset() === "custom"}>
                      <div class="space-y-1.5 pt-1">
                        <label class="block text-xs font-bold text-[#cbd5e1]">
                          Pola Regex Khusus (Custom Pattern):
                        </label>
                        <input
                          type="text"
                          placeholder="misal: Arc \\d+|STAGE \\d+|Kasus \\d+"
                          value={customPattern()}
                          onInput={(e) => {
                            setCustomPattern(e.currentTarget.value);
                            reparseCurrentFile();
                          }}
                          class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </Show>
                  </div>
                </Show>

                {/* Encoding Selector Row */}
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-dashed border-[#232d3f]">
                  <div class="space-y-0.5">
                    <span class="text-xs font-bold text-[#cbd5e1]">Encoding Karakter File:</span>
                    <p class="text-[11px] text-[#64748b]">
                      Pilih GB18030 jika teks naskah raw Mandarin tampak berantakan atau acak.
                    </p>
                  </div>
                  <select
                    value={encoding()}
                    onChange={(e) => {
                      setEncoding(e.currentTarget.value);
                      reparseCurrentFile();
                    }}
                    class="bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer shrink-0"
                  >
                    <For each={ENCODINGS}>
                      {(enc) => <option value={enc.id}>{enc.label}</option>}
                    </For>
                  </select>
                </div>
              </div>
            </Show>
          </div>

          {/* ========================================================================= */}
          {/* ASISTEN AI ANALISIS NASKAH (Multi-Provider: Gemini, DeepSeek, OpenRouter) */}
          {/* ========================================================================= */}
          <div class="relative overflow-hidden bg-gradient-to-br from-[#121927] via-[#161c28] to-[#1a1c2e] border border-indigo-500/30 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            {/* Ambient Top Glow */}
            <div class="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232d3f] pb-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                  <Bot size={22} />
                </div>
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="text-sm sm:text-base font-bold text-white">
                      Asisten Analisis Naskah AI
                    </h3>
                    <Show when={activeAiProvider() === "gemini"}>
                      <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        Google Gemini (Bebas Rate Limit)
                      </span>
                    </Show>
                    <Show when={activeAiProvider() === "deepseek"}>
                      <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        DeepSeek (Penalaran Sastra)
                      </span>
                    </Show>
                    <Show when={activeAiProvider() === "openrouter"}>
                      <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        OpenRouter ({selectedAiModel()})
                      </span>
                    </Show>
                  </div>
                  <p class="text-xs text-[#94a3b8] mt-0.5">
                    Ekstraksi otomatis Judul, Genre, Tags, Tokoh/Karakter, dan Sinopsis dari intisari bab naskah.
                  </p>
                </div>
              </div>

              {/* API Key Status Pill & Global Profile Shortcut */}
              <div class="flex items-center gap-2 shrink-0 flex-wrap">
                <Show
                  when={effectiveApiKey()}
                  fallback={
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate({ to: "/profile" as any })}
                        class="px-3.5 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all cursor-pointer"
                      >
                        <Key size={13} />
                        <span>Atur Kunci di Profil</span>
                        <ExternalLink size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingApiKey(!isEditingApiKey())}
                        class="px-2.5 py-1.5 bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#94a3b8] hover:text-white rounded-xl text-xs cursor-pointer transition-colors"
                        title="Atur Kunci Cepat"
                      >
                        <Sliders size={13} />
                      </button>
                    </div>
                  }
                >
                  <div class="flex items-center gap-2">
                    <span class="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
                      <CheckCircle2 size={13} class="text-emerald-400" />
                      <span>Kunci Database Profil: {effectiveApiKey().slice(0, 7)}•••</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate({ to: "/profile" as any })}
                      class="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold cursor-pointer underline"
                      title="Buka Pengaturan Profil Pengguna"
                    >
                      <span>Ubah di Profil</span>
                      <ExternalLink size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingApiKey(!isEditingApiKey())}
                      class="px-2 py-1 bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#94a3b8] hover:text-white rounded-lg text-xs cursor-pointer"
                      title="Buka / Tutup Pengaturan Cepat"
                    >
                      <Sliders size={12} />
                    </button>
                  </div>
                </Show>
              </div>
            </div>

            {/* Provider Selector Quick Tabs */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0f1420]/80 p-2 rounded-xl border border-[#232d3f]">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-[#cbd5e1] px-2">
                <span>Pilih Provider AI:</span>
              </div>
              <div class="grid grid-cols-3 gap-1.5 sm:w-auto w-full">
                <button
                  type="button"
                  onClick={() => {
                    setActiveAiProvider("gemini");
                    saveAiProvider("gemini");
                  }}
                  class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeAiProvider() === "gemini"
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1f2737]"
                  }`}
                >
                  <Sparkles size={12} />
                  <span>Google Gemini</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAiProvider("deepseek");
                    saveAiProvider("deepseek");
                  }}
                  class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeAiProvider() === "deepseek"
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1f2737]"
                  }`}
                >
                  <Bot size={12} />
                  <span>DeepSeek</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAiProvider("openrouter");
                    saveAiProvider("openrouter");
                  }}
                  class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeAiProvider() === "openrouter"
                      ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1f2737]"
                  }`}
                >
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                  <span>OpenRouter</span>
                </button>
              </div>
            </div>

            {/* Quick API Key Drawer (collapsible) */}
            <Show when={isEditingApiKey()}>
              <div class="bg-[#0f1420] border border-indigo-500/20 rounded-xl p-4 sm:p-5 space-y-3">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2 text-xs font-bold text-white">
                    <Key size={14} class="text-indigo-400" />
                    <span>
                      Sinkronisasi Kunci {activeAiProvider() === "gemini" ? "Google Gemini" : activeAiProvider() === "deepseek" ? "DeepSeek" : "OpenRouter"} ke Database Profil
                    </span>
                  </div>
                  <div class="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate({ to: "/profile" as any })}
                      class="text-[11px] text-[#94a3b8] hover:text-white underline cursor-pointer"
                    >
                      Buka Halaman Profil
                    </button>
                    <Show when={activeAiProvider() === "gemini"}>
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors underline"
                      >
                        <span>Dapatkan Kunci Gratis di Google AI Studio</span>
                        <ExternalLink size={11} />
                      </a>
                    </Show>
                    <Show when={activeAiProvider() === "deepseek"}>
                      <a
                        href="https://platform.deepseek.com/api_keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors underline"
                      >
                        <span>Dapatkan Kunci di DeepSeek Platform</span>
                        <ExternalLink size={11} />
                      </a>
                    </Show>
                    <Show when={activeAiProvider() === "openrouter"}>
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors underline"
                      >
                        <span>Dapatkan Kunci di OpenRouter</span>
                        <ExternalLink size={11} />
                      </a>
                    </Show>
                  </div>
                </div>

                <Show when={activeAiProvider() === "gemini"}>
                  <p class="text-[11px] text-[#94a3b8] leading-relaxed">
                    <strong class="text-blue-300">Google Gemini (gemini-2.5-flash / gemini-1.5-flash)</strong> menyediakan kuota gratis hingga 15 Request/menit & 1 Juta Token/menit tanpa perlu kartu kredit. Sangat cepat, stabil, dan terbebas dari antrean rate limit 429.
                  </p>
                  <div class="flex flex-col sm:flex-row gap-2">
                    <div class="relative flex-1">
                      <input
                        type={isApiKeyVisible() ? "text" : "password"}
                        value={geminiKey()}
                        onInput={(e) => setGeminiKey(e.currentTarget.value)}
                        placeholder="AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setIsApiKeyVisible(!isApiKeyVisible())}
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-white p-1 cursor-pointer transition-colors"
                        title={isApiKeyVisible() ? "Sembunyikan" : "Tampilkan"}
                      >
                        <Show when={isApiKeyVisible()} fallback={<Eye size={14} />}>
                          <EyeOff size={14} />
                        </Show>
                      </button>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAiSettings}
                        disabled={!geminiKey().trim()}
                        class="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check size={14} />
                        <span>Simpan ke Database</span>
                      </button>
                      <Show when={geminiKey()}>
                        <button
                          type="button"
                          onClick={handleRemoveActiveKey}
                          class="px-3 py-2 bg-[#161c27] hover:bg-rose-500/20 text-[#94a3b8] hover:text-rose-300 border border-[#232d3f] text-xs rounded-xl transition-all cursor-pointer"
                        >
                          Hapus
                        </button>
                      </Show>
                    </div>
                  </div>
                </Show>

                <Show when={activeAiProvider() === "deepseek"}>
                  <p class="text-[11px] text-[#94a3b8] leading-relaxed">
                    <strong class="text-cyan-300">DeepSeek (deepseek-flash, thinking: medium)</strong> unggul dalam penalaran sastra, mendeteksi kiasan xianxia/fantasy, dan menyusun sinopsis yang memikat.
                  </p>
                  <div class="flex flex-col sm:flex-row gap-2">
                    <div class="relative flex-1">
                      <input
                        type={isApiKeyVisible() ? "text" : "password"}
                        value={deepseekKey()}
                        onInput={(e) => setDeepseekKey(e.currentTarget.value)}
                        placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setIsApiKeyVisible(!isApiKeyVisible())}
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-white p-1 cursor-pointer transition-colors"
                        title={isApiKeyVisible() ? "Sembunyikan" : "Tampilkan"}
                      >
                        <Show when={isApiKeyVisible()} fallback={<Eye size={14} />}>
                          <EyeOff size={14} />
                        </Show>
                      </button>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAiSettings}
                        disabled={!deepseekKey().trim()}
                        class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check size={14} />
                        <span>Simpan ke Database</span>
                      </button>
                      <Show when={deepseekKey()}>
                        <button
                          type="button"
                          onClick={handleRemoveActiveKey}
                          class="px-3 py-2 bg-[#161c27] hover:bg-rose-500/20 text-[#94a3b8] hover:text-rose-300 border border-[#232d3f] text-xs rounded-xl transition-all cursor-pointer"
                        >
                          Hapus
                        </button>
                      </Show>
                    </div>
                  </div>
                </Show>

                <Show when={activeAiProvider() === "openrouter"}>
                  <p class="text-[11px] text-[#94a3b8] leading-relaxed">
                    Model <strong class="text-indigo-300">{OPENROUTER_MODEL}</strong> adalah model gratis (0 credit) di OpenRouter. Kunci disimpan permanen di database profil akun Anda.
                  </p>
                  <div class="flex flex-col sm:flex-row gap-2">
                    <div class="relative flex-1">
                      <input
                        type={isApiKeyVisible() ? "text" : "password"}
                        value={openRouterKey()}
                        onInput={(e) => setOpenRouterKey(e.currentTarget.value)}
                        placeholder="sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxx"
                        class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-indigo-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setIsApiKeyVisible(!isApiKeyVisible())}
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-white p-1 cursor-pointer transition-colors"
                        title={isApiKeyVisible() ? "Sembunyikan" : "Tampilkan"}
                      >
                        <Show when={isApiKeyVisible()} fallback={<Eye size={14} />}>
                          <EyeOff size={14} />
                        </Show>
                      </button>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAiSettings}
                        disabled={!openRouterKey().trim()}
                        class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check size={14} />
                        <span>Simpan ke Database</span>
                      </button>
                      <Show when={openRouterKey()}>
                        <button
                          type="button"
                          onClick={handleRemoveActiveKey}
                          class="px-3 py-2 bg-[#161c27] hover:bg-rose-500/20 text-[#94a3b8] hover:text-rose-300 border border-[#232d3f] text-xs rounded-xl transition-all cursor-pointer"
                        >
                          Hapus
                        </button>
                      </Show>
                    </div>
                  </div>

                  {/* Model Selector & Failover Option for OpenRouter */}
                  <div class="pt-3 border-t border-[#232d3f] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div class="space-y-0.5">
                      <span class="text-xs font-bold text-white">Model AI OpenRouter:</span>
                      <p class="text-[11px] text-[#94a3b8]">
                        Dilengkapi auto-failover ke model cadangan gratis jika antrean padat.
                      </p>
                    </div>
                    <select
                      value={selectedAiModel()}
                      onChange={(e) => {
                        setSelectedAiModel(e.currentTarget.value);
                        saveOpenRouterModel(e.currentTarget.value);
                      }}
                      class="bg-[#161c27] border border-[#232d3f] text-indigo-300 text-xs px-3 py-1.5 rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer shrink-0"
                    >
                      <option value="particle-ai/particle-1:free">particle-ai/particle-1:free (Pilihan Anda)</option>
                      <option value="openrouter/free">openrouter/free (Meta-Router Bebas Antrean)</option>
                      <option value="google/gemma-4-31b-it:free">google/gemma-4-31b-it:free</option>
                      <option value="nvidia/nemotron-3.5-lightning:free">nvidia/nemotron-3.5-lightning:free</option>
                      <option value="baidu/ernie-5.5-flash-preview:free">baidu/ernie-5.5-flash-preview:free</option>
                    </select>
                  </div>
                </Show>

                <Show when={keySavedToast()}>
                  <div class="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <CheckCheck size={13} />
                    <span>Pengaturan AI berhasil disinkronkan ke database profil Anda!</span>
                  </div>
                </Show>
              </div>
            </Show>

            {/* Error Message with Quick Failover to Gemini */}
            <Show when={analysisError()}>
              <div class="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                <div class="flex items-center gap-2.5">
                  <AlertTriangle size={18} class="shrink-0 text-rose-400" />
                  <div>
                    <p class="font-bold">Kendala Saat Memproses AI Terdeteksi</p>
                    <p class="text-[11px] text-rose-200/90 leading-relaxed mt-0.5">{analysisError()}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <Show when={activeAiProvider() !== "gemini"}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAiProvider("gemini");
                        saveAiProvider("gemini");
                        setIsEditingApiKey(true);
                      }}
                      class="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles size={13} />
                      <span>Gunakan Google Gemini (Bebas Rate Limit)</span>
                    </button>
                  </Show>
                  <Show when={activeAiProvider() === "openrouter"}>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedAiModel() === "particle-ai/particle-1:free") {
                          setSelectedAiModel("openrouter/free");
                          saveOpenRouterModel("openrouter/free");
                        }
                        handleRunAiAnalysis();
                      }}
                      disabled={isAnalyzingNovel()}
                      class="px-3 py-2 bg-[#161c27] hover:bg-[#20293a] border border-[#232d3f] text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw size={13} class={isAnalyzingNovel() ? "animate-spin" : ""} />
                      <span>Coba Model Alternatif</span>
                    </button>
                  </Show>
                </div>
              </div>
            </Show>

            {/* Trigger & Progress Area */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0f1420]/60 border border-[#232d3f] rounded-xl p-4">
              <div class="space-y-1">
                <div class="flex items-center gap-2 text-xs font-bold text-white">
                  <Sparkles size={14} class="text-amber-400" />
                  <span>
                    {parsedChapters().length > 0
                      ? `Sampel Naskah Siap (${parsedChapters().length} bab, ~${totalWords().toLocaleString()} kata)`
                      : "Menunggu Berkas Naskah"}
                  </span>
                </div>
                <p class="text-[11px] text-[#94a3b8]">
                  {parsedChapters().length > 0
                    ? `Sistem akan membaca intisari 1-3 bab pertama menggunakan ${activeAiProvider() === "gemini" ? "Google Gemini" : activeAiProvider() === "deepseek" ? "DeepSeek" : "OpenRouter"} untuk mendeteksi penokohan, alur, genre, dan blurb.`
                    : "Pilih atau letakkan berkas .txt atau .epub di Bagian 1 di atas untuk mengaktifkan analisis otomatis."}
                </p>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isAnalyzingNovel() || parsedChapters().length === 0}
                  onClick={handleRunAiAnalysis}
                  class={`w-full sm:w-auto px-5 py-2.5 text-white font-bold text-xs rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeAiProvider() === "gemini"
                      ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-blue-500/25"
                      : activeAiProvider() === "deepseek"
                      ? "bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 shadow-cyan-500/25"
                      : "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 shadow-indigo-500/25"
                  }`}
                >
                  <Show
                    when={isAnalyzingNovel()}
                    fallback={
                      <>
                        <Wand2 size={15} />
                        <span>
                          ✨ Analisis Naskah ({activeAiProvider() === "gemini" ? "Gemini" : activeAiProvider() === "deepseek" ? "DeepSeek" : "OpenRouter"})
                        </span>
                      </>
                    }
                  >
                    <Loader2 size={15} class="animate-spin" />
                    <span>Menganalisis...</span>
                  </Show>
                </button>
              </div>
            </div>

            {/* Analyzing Progress Banner */}
            <Show when={isAnalyzingNovel()}>
              <div class="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-4 flex items-center gap-3 animate-pulse">
                <Loader2 size={18} class="animate-spin text-indigo-400 shrink-0" />
                <div class="space-y-0.5">
                  <p class="text-xs font-bold text-white">
                    Memproses Naskah dengan {activeAiProvider() === "gemini" ? "Google Gemini 2.5 Flash" : activeAiProvider() === "deepseek" ? "DeepSeek-Chat" : selectedAiModel()}...
                  </p>
                  <p class="text-[11px] text-indigo-300 font-mono">{analysisStep()}</p>
                </div>
              </div>
            </Show>

            {/* Analysis Result Card */}
            <Show when={analysisResult()}>
              <div class="bg-[#0f1420] border border-indigo-500/40 rounded-xl p-5 sm:p-6 space-y-5 shadow-2xl">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232d3f] pb-3">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs flex items-center justify-center font-bold border border-emerald-500/30">
                      ✓
                    </span>
                    <h4 class="text-sm font-bold text-white">
                      Hasil Analisis AI Berhasil Diekstrak
                    </h4>
                    <Show when={analysisResult()!.usedProvider}>
                      <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        {analysisResult()!.usedProvider}
                      </span>
                    </Show>
                    <Show when={analysisResult()!.usedModel}>
                      <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        Model: {analysisResult()!.usedModel}
                      </span>
                    </Show>
                  </div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => applyAiAnalysisToForm(false)}
                      class="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles size={13} />
                      <span>✨ Terapkan ke Formulir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyAiAnalysisToForm(true)}
                      title="Terapkan semua bidang dan sisipkan daftar tokoh ke sinopsis"
                      class="px-3 py-2 bg-[#161c27] hover:bg-[#1e2736] border border-indigo-500/30 text-indigo-300 hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Users size={13} />
                      <span>Terapkan + Tokoh di Sinopsis</span>
                    </button>
                  </div>
                </div>

                {/* Grid Overview */}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Titles & Author */}
                  <div class="bg-[#161c27] p-3.5 rounded-xl border border-[#232d3f] space-y-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-indigo-400">
                      Rekomendasi Judul & Penulis
                    </span>
                    <div class="space-y-1">
                      <div class="text-white font-bold text-sm">
                        {analysisResult()!.suggestedTitle}
                      </div>
                      <Show when={analysisResult()!.rawTitle}>
                        <div class="text-[#94a3b8] text-[11px]">
                          Judul Asli (Raw): <span class="font-mono text-amber-300">{analysisResult()!.rawTitle}</span>
                        </div>
                      </Show>
                      <Show when={analysisResult()!.author}>
                        <div class="text-[#94a3b8] text-[11px]">
                          Penulis: <span class="text-[#cbd5e1] font-semibold">{analysisResult()!.author}</span>
                        </div>
                      </Show>
                      <div class="text-[#94a3b8] text-[11px]">
                        Bahasa Sumber: <span class="text-blue-400 font-semibold">{analysisResult()!.sourceLanguage}</span>
                      </div>
                    </div>
                  </div>

                  {/* Genre & Target Audience */}
                  <div class="bg-[#161c27] p-3.5 rounded-xl border border-[#232d3f] space-y-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-indigo-400">
                      Klasifikasi Genre & Pembaca
                    </span>
                    <div class="space-y-1.5">
                      <div class="flex items-center gap-2">
                        <span class="text-[11px] text-[#94a3b8]">Genre Utama:</span>
                        <span class="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">
                          {analysisResult()!.primaryGenre}
                        </span>
                      </div>
                      <div class="flex items-center gap-2 flex-wrap text-[11px]">
                        <span class="text-[#94a3b8]">Sub-Genre:</span>
                        <For each={analysisResult()!.subGenres}>
                          {(sg) => (
                            <span class="px-2 py-0.5 rounded-md bg-[#10151f] text-[#cbd5e1] border border-[#232d3f]">
                              {sg}
                            </span>
                          )}
                        </For>
                      </div>
                      <div class="flex items-center gap-3 pt-1 text-[11px]">
                        <span class="text-[#94a3b8]">Target: <strong class="text-purple-300">{analysisResult()!.targetAudience}</strong></span>
                        <span class="text-[#94a3b8]">Rating: <strong class="text-amber-300">{analysisResult()!.contentRating}</strong></span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tags & Tropes */}
                <div class="space-y-1.5">
                  <span class="text-[10px] font-bold tracking-wider uppercase text-[#94a3b8]">
                    Tags & Tropes Teridentifikasi:
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    <For each={analysisResult()!.tags}>
                      {(t) => (
                        <span class="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] font-medium">
                          #{t}
                        </span>
                      )}
                    </For>
                  </div>
                </div>

                {/* Characters Detected */}
                <Show when={analysisResult()!.characters.length > 0}>
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-bold tracking-wider uppercase text-[#94a3b8] flex items-center gap-1.5">
                        <Users size={12} class="text-indigo-400" />
                        <span>Karakter & Tokoh Utama yang Terdeteksi ({analysisResult()!.characters.length}):</span>
                      </span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      <For each={analysisResult()!.characters}>
                        {(char) => (
                          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-3 space-y-1">
                            <div class="flex items-center justify-between gap-1">
                              <span class="font-bold text-white text-xs">{char.name}</span>
                              <span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold shrink-0">
                                {char.role}
                              </span>
                            </div>
                            <p class="text-[11px] text-[#94a3b8] line-clamp-2 leading-relaxed">
                              {char.description}
                            </p>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>

                {/* World Lore */}
                <Show when={analysisResult()!.worldLore}>
                  <div class="bg-[#161c27]/70 border border-[#232d3f] rounded-xl p-3 text-xs space-y-1">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-purple-400">
                      Latar Dunia & Sistem Kekuatan:
                    </span>
                    <p class="text-[#cbd5e1] text-[11px] leading-relaxed">
                      {analysisResult()!.worldLore}
                    </p>
                  </div>
                </Show>

                {/* Synopsis Preview */}
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-[#94a3b8]">
                      Sinopsis Rekomendasi AI:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSynopsis(analysisResult()!.synopsis)}
                      class="text-[11px] text-blue-400 hover:text-blue-300 underline cursor-pointer"
                    >
                      Salin Hanya Sinopsis
                    </button>
                  </div>
                  <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 text-xs text-[#cbd5e1] whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                    {analysisResult()!.synopsis}
                  </div>
                </div>
              </div>
            </Show>
          </div>

          {/* ========================================================================= */}
          {/* BAGIAN 2: PRATINJAU BAB (READER SIMULATOR VIEW)                          */}
          {/* ========================================================================= */}
          <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 flex-wrap gap-2">
              <div class="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <span class="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                  2
                </span>
                <span>Pratinjau Bab (Reader Simulator View)</span>
              </div>
              <Show when={parsedChapters().length > 0}>
                <div class="flex items-center gap-2 text-xs">
                  <span class="font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">
                    {parsedChapters().length} Bab Terdeteksi
                  </span>
                  <span class="font-mono text-[#cbd5e1]">
                    ({totalWords().toLocaleString()} Kata)
                  </span>
                </div>
              </Show>
            </div>

            <Show
              when={parsedChapters().length > 0}
              fallback={
                <div class="p-8 text-center bg-[#10151f] border border-[#232d3f] rounded-2xl space-y-3">
                  <div class="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/25 text-blue-400 flex items-center justify-center mx-auto">
                    <BookOpen size={24} />
                  </div>
                  <div>
                    <h3 class="text-sm font-bold text-white">Belum Ada Berkas Naskah yang Dipilih</h3>
                    <p class="text-xs text-[#94a3b8] max-w-sm mx-auto mt-1">
                      Pilih berkas novel .txt atau .epub pada bagian di atas untuk melihat pratinjau bab dan simulasi pembaca di sini.
                    </p>
                  </div>
                </div>
              }
            >
              {/* Stats Bar */}
              <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-2.5 text-xs">
                  <span class="text-white font-bold">{title() || "Judul Belum Diisi"}</span>
                  <span class="text-[#64748b]">•</span>
                  <span class="text-[#94a3b8]">
                    Rata-rata ~{Math.round(totalWords() / Math.max(1, parsedChapters().length))} kata/bab
                  </span>
                </div>
                <span class="text-xs bg-blue-500/10 border border-blue-500/30 text-blue-300 px-2.5 py-1 rounded-lg font-mono font-bold">
                  Menampilkan Bab {previewChapterIndex() + 1} dari {parsedChapters().length}
                </span>
              </div>

              {/* Master-Detail Split Grid */}
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Chapter List Navigation */}
                <div class="lg:col-span-4 bg-[#10151f] border border-[#232d3f] rounded-2xl p-4 space-y-3 shadow-inner">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                      <Layers size={14} class="text-blue-400" />
                      <span>Daftar Bab Terbedah</span>
                    </span>
                    <span class="text-[11px] text-[#64748b] font-mono">
                      {filteredChapters().length} / {parsedChapters().length}
                    </span>
                  </div>

                  {/* Chapter Search Input */}
                  <div class="relative">
                    <Search size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
                    <input
                      type="text"
                      placeholder="Cari judul bab atau nomor..."
                      value={chapterSearchQuery()}
                      onInput={(e) => setChapterSearchQuery(e.currentTarget.value)}
                      class="w-full bg-[#161c27] border border-[#232d3f] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Chapter Index List */}
                  <div class="max-h-[460px] overflow-y-auto space-y-1 divide-y divide-[#1e2736]/40 pr-1">
                    <For each={filteredChapters()}>
                      {(ch) => {
                        const isActive = () => previewChapterIndex() === ch.originalIndex;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewChapterIndex(ch.originalIndex);
                              setIsEditingChapterTitle(false);
                            }}
                            class={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              isActive()
                                ? "bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20"
                                : "text-[#cbd5e1] hover:bg-[#161c27] hover:text-white"
                            }`}
                          >
                            <div class="min-w-0">
                              <p class="truncate text-xs">
                                #{ch.originalIndex + 1}. {ch.title}
                              </p>
                            </div>
                            <span
                              class={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                                isActive()
                                  ? "bg-blue-700 text-white"
                                  : "bg-[#161c27] text-[#64748b] border border-[#232d3f]"
                              }`}
                            >
                              {ch.wordCount.toLocaleString()} kata
                            </span>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </div>

                {/* Right Column: Full Chapter Reader Preview */}
                <div class="lg:col-span-8 bg-[#10151f] border border-[#232d3f] rounded-2xl p-5 sm:p-6 space-y-4 shadow-inner">
                  <Show when={currentPreviewChapter()}>
                    {/* Reader Header */}
                    <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 flex-wrap gap-3">
                      <div class="min-w-0 flex-1">
                        <span class="text-[10px] font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                          BAB {previewChapterIndex() + 1}
                        </span>

                        <Show
                          when={isEditingChapterTitle()}
                          fallback={
                            <div class="flex items-center gap-2 mt-1">
                              <h2 class="text-sm sm:text-base font-bold text-white truncate">
                                {currentPreviewChapter()!.title}
                              </h2>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditedTitleInput(currentPreviewChapter()!.title);
                                  setIsEditingChapterTitle(true);
                                }}
                                title="Ubah judul bab"
                                class="text-[#64748b] hover:text-blue-400 transition-colors cursor-pointer"
                              >
                                <Edit3 size={14} />
                              </button>
                            </div>
                          }
                        >
                          <div class="flex items-center gap-2 mt-1">
                            <input
                              type="text"
                              value={editedTitleInput()}
                              onInput={(e) => setEditedTitleInput(e.currentTarget.value)}
                              class="bg-[#161c27] border border-blue-500 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={saveEditedChapterTitle}
                              class="px-2.5 py-1 bg-blue-600 text-white text-xs rounded-lg font-bold"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsEditingChapterTitle(false)}
                              class="px-2 py-1 text-xs text-[#94a3b8] hover:text-white"
                            >
                              Batal
                            </button>
                          </div>
                        </Show>

                        <div class="flex items-center gap-2 text-xs text-[#94a3b8] mt-1">
                          <span>{currentPreviewChapter()!.wordCount.toLocaleString()} kata</span>
                          <span>•</span>
                          <span>
                            Estimasi baca ~{Math.max(1, Math.round(currentPreviewChapter()!.wordCount / 250))} menit
                          </span>
                        </div>
                      </div>

                      {/* Prev & Next Chapter Navigation */}
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={previewChapterIndex() <= 0}
                          onClick={() => {
                            setPreviewChapterIndex((p) => Math.max(0, p - 1));
                            setIsEditingChapterTitle(false);
                          }}
                          class="px-2.5 py-1.5 rounded-lg bg-[#161c27] hover:bg-[#1f293b] border border-[#232d3f] text-[#cbd5e1] hover:text-white text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
                        >
                          <ChevronLeft size={14} />
                          <span>Sebelumnya</span>
                        </button>

                        <button
                          type="button"
                          disabled={previewChapterIndex() >= parsedChapters().length - 1}
                          onClick={() => {
                            setPreviewChapterIndex((p) => Math.min(parsedChapters().length - 1, p + 1));
                            setIsEditingChapterTitle(false);
                          }}
                          class="px-2.5 py-1.5 rounded-lg bg-[#161c27] hover:bg-[#1f293b] border border-[#232d3f] text-[#cbd5e1] hover:text-white text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
                        >
                          <span>Berikutnya</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Web Novel Reader Surface (Formatted Content) */}
                    <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 sm:p-6 max-h-[500px] overflow-y-auto space-y-4 font-serif text-sm sm:text-base leading-relaxed text-[#e2e8f0] shadow-inner select-text">
                      <For each={currentPreviewChapter()!.content.split("\n\n")}>
                        {(paragraph) => {
                          const trimmed = paragraph.trim();
                          if (!trimmed) return null;
                          return (
                            <p class="indent-6 sm:indent-8 text-justify leading-7 sm:leading-8 text-[#cbd5e1]">
                              {trimmed}
                            </p>
                          );
                        }}
                      </For>
                    </div>

                    {/* Footer Chapter Details */}
                    <div class="flex items-center justify-between text-xs text-[#64748b] pt-1">
                      <span>Simulasi pembaca Autheria</span>
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={previewChapterIndex() <= 0}
                          onClick={() => setPreviewChapterIndex((p) => Math.max(0, p - 1))}
                          class="hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          ← Bab Sebelumnya
                        </button>
                        <span>|</span>
                        <button
                          type="button"
                          disabled={previewChapterIndex() >= parsedChapters().length - 1}
                          onClick={() => setPreviewChapterIndex((p) => Math.min(parsedChapters().length - 1, p + 1))}
                          class="hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          Bab Berikutnya →
                        </button>
                      </div>
                    </div>
                  </Show>
                </div>
              </div>
            </Show>
          </div>

          {/* ========================================================================= */}
          {/* BAGIAN 3: INFORMASI NOVEL, GENRE LUAS (70+) & TAGS (150+)                */}
          {/* ========================================================================= */}
          <div id="section-metadata-form" class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 sm:p-8 space-y-7 shadow-sm scroll-mt-6">
            <Show when={appliedAiToast()}>
              <div class="p-3.5 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center justify-between gap-3 animate-fadeIn">
                <div class="flex items-center gap-2">
                  <Sparkles size={16} class="text-amber-400 shrink-0" />
                  <span>
                    <strong>Analisis AI Diterapkan!</strong> Judul, genre, tags, dan sinopsis telah disalin otomatis ke formulir ini.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAppliedAiToast(false)}
                  class="text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </Show>

            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <div class="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <span class="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                  3
                </span>
                <span>Kelengkapan Informasi, Genre Luas & Klasifikasi Tags</span>
              </div>
              <span class="text-xs text-[#94a3b8]">Standar Katalog Autheria</span>
            </div>

            {/* Core Titles & Authors */}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div class="space-y-1.5 sm:col-span-2">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-bold text-[#cbd5e1]">
                    Judul Novel (English / Terjemahan) <span class="text-rose-400">*</span>
                  </label>
                  <Show when={selectedFile()}>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedFile()) {
                          const auto = formatTitleFromFilename(selectedFile()!.name);
                          setTitle(auto);
                          setLastAutoTitle(auto);
                        }
                      }}
                      class="text-[11px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      title="Ambil dan format ulang judul dari nama berkas yang dipilih"
                    >
                      <Sparkles size={12} class="text-amber-400" />
                      <span>Ambil dari nama file</span>
                    </button>
                  </Show>
                </div>
                <input
                  type="text"
                  required
                  value={title()}
                  onInput={(e) => setTitle(e.currentTarget.value)}
                  placeholder="Contoh: Lord of the Mysteries"
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />

                <Show when={isCheckingTitle()}>
                  <p class="text-[11px] text-[#94a3b8] flex items-center gap-1.5 pt-0.5">
                    <span class="inline-block w-2.5 h-2.5 rounded-full border border-blue-400 border-t-transparent animate-spin" />
                    <span>Memeriksa ketersediaan judul di sistem...</span>
                  </p>
                </Show>

                <Show when={duplicateTitleWarning()}>
                  <div class="mt-2 flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs">
                    <AlertTriangle size={16} class="shrink-0 text-amber-400 mt-0.5" />
                    <div class="space-y-0.5">
                      <p class="font-bold text-amber-200">Judul Sudah Terdaftar (Duplikasi Terdeteksi)</p>
                      <p class="text-amber-300/90 leading-relaxed">{duplicateTitleWarning()}</p>
                      <p class="text-[11px] text-amber-400/80 font-medium">⚠️ Sesuai kebijakan sistem, proses upload akan otomatis dibatalkan jika menggunakan judul yang sama.</p>
                    </div>
                  </div>
                </Show>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-bold text-[#cbd5e1]">
                    Judul Asli (Raw Title / Hanzi / Hangul / Kanji)
                  </label>
                  <Show when={selectedFile() && /[\u4e00-\u9fa5\u3400-\u4dbf]/.test(selectedFile()!.name)}>
                    <button
                      type="button"
                      onClick={() => {
                        const m = selectedFile()!.name.match(/[\u4e00-\u9fa5\u3400-\u4dbf]{2,}/);
                        if (m) setRawTitle(m[0]);
                      }}
                      class="text-[11px] text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      title="Ambil teks Hanzi dari nama berkas"
                    >
                      <span>Ambil dari nama file</span>
                    </button>
                  </Show>
                </div>
                <input
                  type="text"
                  value={rawTitle()}
                  onInput={(e) => setRawTitle(e.currentTarget.value)}
                  placeholder="Contoh: 诡秘之主"
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-[#cbd5e1]">
                  Penulis (Author)
                </label>
                <input
                  type="text"
                  value={author()}
                  onInput={(e) => setAuthor(e.currentTarget.value)}
                  placeholder="Contoh: Cuttlefish That Loves Diving"
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Publication Specs: Status, Demographic, Language, Rating */}
            <div class="p-4 bg-[#10151f] border border-[#232d3f] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div class="space-y-1.5">
                <label class="block text-[11px] font-bold text-[#94a3b8] flex items-center gap-1.5">
                  <Bookmark size={13} class="text-blue-400" />
                  <span>Status Publikasi</span>
                </label>
                <select
                  value={publicationStatus()}
                  onChange={(e) => setPublicationStatus(e.currentTarget.value)}
                  class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Ongoing">Ongoing (Berjalan)</option>
                  <option value="Completed">Completed (Tamat)</option>
                  <option value="Hiatus">Hiatus (Jeda)</option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[11px] font-bold text-[#94a3b8] flex items-center gap-1.5">
                  <User size={13} class="text-indigo-400" />
                  <span>Target Pembaca</span>
                </label>
                <select
                  value={targetAudience()}
                  onChange={(e) => setTargetAudience(e.currentTarget.value)}
                  class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Shounen">Shounen (Laki-laki)</option>
                  <option value="Shoujo">Shoujo (Perempuan)</option>
                  <option value="Seinen">Seinen (Dewasa Muda Pria)</option>
                  <option value="Josei">Josei (Dewasa Muda Wanita)</option>
                  <option value="General">General (Semua Kalangan)</option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[11px] font-bold text-[#94a3b8] flex items-center gap-1.5">
                  <Languages size={13} class="text-emerald-400" />
                  <span>Bahasa Sumber</span>
                </label>
                <select
                  value={sourceLanguage()}
                  onChange={(e) => setSourceLanguage(e.currentTarget.value)}
                  class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Mandarin (Raw)">Mandarin / Chinese (Raw)</option>
                  <option value="Korean (Hangul)">Korean (Munpia/Kakao)</option>
                  <option value="Japanese (Raw)">Japanese (Syosetu)</option>
                  <option value="English">English Web Novel</option>
                  <option value="Indonesian">Bahasa Indonesia</option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[11px] font-bold text-[#94a3b8] flex items-center gap-1.5">
                  <ShieldCheck size={13} class="text-amber-400" />
                  <span>Rating Konten</span>
                </label>
                <select
                  value={contentRating()}
                  onChange={(e) => setContentRating(e.currentTarget.value)}
                  class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Semua Umur">Semua Umur (All Ages)</option>
                  <option value="Remaja (13+)">Remaja (13+)</option>
                  <option value="Dewasa (17+)">Dewasa (17+) / Mature</option>
                </select>
              </div>
            </div>

            {/* Genre Section: Primary Genre & Multi Sub-Genres (70+ Genres) */}
            <div class="space-y-4">
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-2 flex-wrap gap-2">
                <div class="space-y-0.5">
                  <label class="block text-xs font-bold text-white flex items-center gap-1.5">
                    <Flame size={15} class="text-rose-400" />
                    <span>Genre Utama (Primary Genre)</span>
                  </label>
                  <p class="text-[11px] text-[#64748b]">
                    Pilih genre pokok penempatan novel di katalog utama.
                  </p>
                </div>
                <select
                  value={primaryGenre()}
                  onChange={(e) => setPrimaryGenre(e.currentTarget.value)}
                  class="bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer font-bold"
                >
                  <For each={ALL_GENRES}>
                    {(g) => <option value={g}>{g}</option>}
                  </For>
                </select>
              </div>

              {/* Sub-Genres Pill Chips (Multi-Select with Search) */}
              <div class="space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <label class="block text-xs font-bold text-[#cbd5e1]">
                    Sub-Genre & Kategori Tambahan (70+ Pilihan - Klik untuk memilih):
                  </label>
                  <div class="relative w-full sm:w-64">
                    <Search size={13} class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                    <input
                      type="text"
                      placeholder="Cari genre (e.g. Xianxia, LitRPG, Mecha)..."
                      value={genreSearchInput()}
                      onInput={(e) => setGenreSearchInput(e.currentTarget.value)}
                      class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg pl-7 pr-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div class="space-y-3 max-h-64 overflow-y-auto p-3 bg-[#10151f] rounded-xl border border-[#232d3f]">
                  <For each={filteredGenreCategories()}>
                    {(cat) => (
                      <div class="space-y-1.5">
                        <span class="text-[10px] uppercase font-bold text-blue-400/90 tracking-wide">
                          {cat.category}
                        </span>
                        <div class="flex flex-wrap gap-1.5">
                          <For each={cat.items}>
                            {(g) => {
                              const isSelected = () => selectedSubGenres().includes(g);
                              return (
                                <button
                                  type="button"
                                  onClick={() => toggleSubGenre(g)}
                                  class={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                                    isSelected()
                                      ? "bg-blue-600 text-white border-blue-500 shadow-xs"
                                      : "bg-[#161c27] text-[#94a3b8] border-[#232d3f] hover:text-white hover:border-[#334155]"
                                  }`}
                                >
                                  {isSelected() ? "✓ " : "+ "}
                                  {g}
                                </button>
                              );
                            }}
                          </For>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>

            {/* Categorized Popular Tropes & Tags (150+ Tags with Search) */}
            <div class="space-y-4 pt-2">
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-2 flex-wrap gap-2">
                <div class="space-y-0.5">
                  <label class="block text-xs font-bold text-white flex items-center gap-1.5">
                    <Hash size={15} class="text-amber-400" />
                    <span>Klasifikasi Tags & Kategori Trope (150+ Pilihan)</span>
                  </label>
                  <p class="text-[11px] text-[#64748b]">
                    Pilih trope dan kata kunci yang sesuai untuk meningkatkan pencarian pembaca.
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs text-amber-400 font-mono font-bold bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-500/20">
                    {selectedTags().length} Tag Dipilih
                  </span>
                  <div class="relative w-full sm:w-60">
                    <Search size={13} class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                    <input
                      type="text"
                      placeholder="Cari tag (e.g. System, Overpowered)..."
                      value={tagSearchInput()}
                      onInput={(e) => setTagSearchInput(e.currentTarget.value)}
                      class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg pl-7 pr-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div class="space-y-3.5 max-h-80 overflow-y-auto p-3 bg-[#10151f] rounded-xl border border-[#232d3f]">
                <For each={filteredTagGroups()}>
                  {(group) => (
                    <div class="space-y-1.5">
                      <span class="text-[11px] font-bold text-[#94a3b8] flex items-center gap-1">
                        <span class="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        <span>{group.group}</span>
                      </span>
                      <div class="flex flex-wrap gap-1.5">
                        <For each={group.tags}>
                          {(tag) => {
                            const isSelected = () => selectedTags().includes(tag);
                            return (
                              <button
                                type="button"
                                onClick={() => toggleTag(tag)}
                                class={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                                  isSelected()
                                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs font-bold"
                                    : "bg-[#161c27] text-[#94a3b8] border-[#232d3f] hover:text-white hover:border-[#334155]"
                                }`}
                              >
                                {isSelected() ? "✓ " : "# "}
                                {tag}
                              </button>
                            );
                          }}
                        </For>
                      </div>
                    </div>
                  )}
                </For>
              </div>

              {/* Custom Tags Input & Active Selected Tags */}
              <div class="space-y-2 pt-2">
                <label class="block text-xs font-bold text-[#cbd5e1]">
                  Tambah Tag Kustom Bebas (Ketik lalu tekan Enter atau koma):
                </label>
                <div class="flex items-center gap-2">
                  <input
                    type="text"
                    value={customTagsInput()}
                    onInput={(e) => setCustomTagsInput(e.currentTarget.value)}
                    onKeyDown={handleAddCustomTag}
                    placeholder="Contoh: Heavenly Dragon, Star Forging, Ancient Domain"
                    class="flex-1 bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customTagsInput().replace(/,/g, "").trim();
                      if (val && !selectedTags().includes(val)) {
                        setSelectedTags([...selectedTags(), val]);
                        setCustomTagsInput("");
                      }
                    }}
                    class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer"
                  >
                    + Tambah
                  </button>
                </div>

                {/* Active tags badges */}
                <div class="flex flex-wrap gap-1.5 pt-1">
                  <For each={selectedTags()}>
                    {(tag) => (
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium bg-[#10151f] border border-[#232d3f] text-[#cbd5e1]">
                        <span class="text-amber-400">#</span>
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          class="hover:text-rose-400 text-[#64748b] transition-colors cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    )}
                  </For>
                </div>
              </div>
            </div>

            {/* Cover & Synopsis */}
            <div class="space-y-5 pt-2 border-t border-[#232d3f]">
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-[#cbd5e1]">
                  URL Gambar Cover (Opsional)
                </label>
                <input
                  type="url"
                  value={coverUrl()}
                  onInput={(e) => setCoverUrl(e.currentTarget.value)}
                  placeholder="https://images.unsplash.com/..."
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <Show when={coverUrl().trim()}>
                  <div class="mt-2 flex items-center gap-3 p-2 bg-[#10151f] rounded-xl border border-[#232d3f] max-w-sm">
                    <img
                      src={coverUrl()}
                      alt="Preview Cover"
                      class="w-12 h-16 object-cover rounded-lg border border-[#232d3f]"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                    <span class="text-xs text-emerald-400 flex items-center gap-1">
                      <Check size={14} /> Pratinjau cover valid
                    </span>
                  </div>
                </Show>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-bold text-[#cbd5e1]">Sinopsis Lengkap Novel</label>
                  <Show when={detectedCharacters().length > 0}>
                    <button
                      type="button"
                      onClick={insertCharactersIntoSynopsis}
                      class="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer font-semibold transition-colors"
                    >
                      <Users size={12} />
                      <span>Sisipkan Ringkasan Tokoh AI ke Sinopsis</span>
                    </button>
                  </Show>
                </div>
                <textarea
                  rows={5}
                  value={synopsis()}
                  onInput={(e) => setSynopsis(e.currentTarget.value)}
                  placeholder="Tuliskan gambaran alur cerita, daya tarik konflik utama, latar belakang tokoh, dan world-building novel..."
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl p-3.5 text-xs text-white focus:outline-none focus:border-blue-500 resize-y leading-relaxed"
                />

                {/* Detected Characters Quick Pills */}
                <Show when={detectedCharacters().length > 0}>
                  <div class="pt-2 space-y-1.5">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                      Tokoh Cerita yang Dikenali AI ({detectedCharacters().length}):
                    </span>
                    <div class="flex flex-wrap gap-2">
                      <For each={detectedCharacters()}>
                        {(c) => (
                          <div class="bg-[#10151f] border border-[#232d3f] rounded-lg px-2.5 py-1 text-[11px] text-[#cbd5e1] flex items-center gap-1.5">
                            <span class="font-bold text-white">{c.name}</span>
                            <span class="text-[10px] text-indigo-400 font-mono">({c.role})</span>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* FINAL SUBMIT BAR                                                          */}
          {/* ========================================================================= */}
          <div class="flex items-center justify-between pt-4 border-t border-[#232d3f] flex-wrap gap-4">
            <button
              type="button"
              onClick={() => navigate({ to: "/" as any })}
              class="px-5 py-2.5 rounded-xl border border-[#232d3f] text-[#cbd5e1] hover:text-white hover:bg-[#1a2332] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              <span>Batal</span>
            </button>

            <div class="flex flex-col sm:flex-row items-end sm:items-center gap-3">
              <Show when={!selectedFile() || !title().trim()}>
                <div class="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm">
                  <AlertTriangle size={13} class="shrink-0 text-amber-400" />
                  <span>
                    {!selectedFile()
                      ? "Pilih berkas (.txt / .epub) di Bagian 1 untuk mengaktifkan tombol"
                      : "Isi Judul Novel di Bagian 3 untuk mengaktifkan tombol"}
                  </span>
                </div>
              </Show>

              <button
                type="submit"
                disabled={isSubmitting() || !selectedFile() || !title().trim()}
                title={
                  !selectedFile()
                    ? "Pilih berkas naskah novel terlebih dahulu di Bagian 1"
                    : !title().trim()
                    ? "Judul novel wajib diisi di Bagian 3"
                    : uploadMode() === "offline"
                    ? "Simpan secara pribadi ke database SQLite lokal"
                    : eligibility()?.isAdmin
                    ? "Terbitkan novel langsung ke katalog publik (Akses Admin)"
                    : "Kirim novel ke antrean moderasi kurasi katalog publik"
                }
                class={`px-7 py-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer ${
                  uploadMode() === "offline"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-500/25"
                    : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-500/25"
                }`}
              >
                <Switch>
                  <Match when={isSubmitting()}>
                    <span class="inline-flex items-center gap-2">
                      <Loader2 size={15} class="animate-spin" />
                      <span>Menyimpan Novel...</span>
                    </span>
                  </Match>
                  <Match when={uploadMode() === "offline"}>
                    <span class="inline-flex items-center gap-2">
                      <Database size={15} />
                      <span>Simpan ke SQLite Lokal (Pribadi)</span>
                    </span>
                  </Match>
                  <Match when={eligibility()?.isAdmin}>
                    <span class="inline-flex items-center gap-2">
                      <Send size={15} />
                      <span>Terbitkan Novel Sekarang (Admin)</span>
                    </span>
                  </Match>
                  <Match when={true}>
                    <span class="inline-flex items-center gap-2">
                      <Send size={15} />
                      <span>Kirim Novel untuk Moderasi Admin</span>
                    </span>
                  </Match>
                </Switch>
              </button>
            </div>
          </div>
        </form>
      </Show>

      {/* ========================================================================= */}
      {/* MODAL: EXPORT SEMUA NOVEL (EXPORT ALL THE NOVEL)                          */}
      {/* ========================================================================= */}
      <Show when={isExportModalOpen()}>
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div class="flex items-start justify-between border-b border-[#232d3f] pb-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                  <Download size={20} />
                </div>
                <div>
                  <h3 class="text-base font-bold text-white">Export Seluruh Koleksi Novel</h3>
                  <p class="text-xs text-[#94a3b8]">
                    Unduh seluruh novel dan bab yang tersimpan di perangkat Anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                class="w-7 h-7 rounded-lg hover:bg-white/10 text-[#94a3b8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Export Success Message */}
            <Show when={exportToastMessage()}>
              <div class="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 size={16} class="text-emerald-400 shrink-0" />
                <span>{exportToastMessage()}</span>
              </div>
            </Show>

            {/* Export Formats */}
            <div class="space-y-3">
              {/* Option 1: SQLite Database */}
              <div class="p-4 rounded-xl bg-[#10151f] border border-[#232d3f] hover:border-blue-500/40 transition-all flex items-center justify-between gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Database size={18} />
                  </div>
                  <div>
                    <h4 class="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>Database SQLite Murni (.sqlite)</span>
                      <span class="text-[10px] px-1.5 py-0.2 bg-blue-500/20 text-blue-300 rounded font-mono">
                        Rekomendasi
                      </span>
                    </h4>
                    <p class="text-[11px] text-[#94a3b8] mt-0.5">
                      Berkas biner SQLite 3 lengkap dengan tabel novel dan bab. Dapat dibuka di SQLite Browser.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exportLoadingFormat() !== null}
                  onClick={() => handleExportAll("sqlite")}
                  class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  <Show
                    when={exportLoadingFormat() === "sqlite"}
                    fallback={<Download size={13} />}
                  >
                    <Loader2 size={13} class="animate-spin" />
                  </Show>
                  <span>Unduh .sqlite</span>
                </button>
              </div>

              {/* Option 2: Full ZIP Archive */}
              <div class="p-4 rounded-xl bg-[#10151f] border border-[#232d3f] hover:border-indigo-500/40 transition-all flex items-center justify-between gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                    <FolderDown size={18} />
                  </div>
                  <div>
                    <h4 class="text-xs font-bold text-white">Arsip Lengkap ZIP (.zip)</h4>
                    <p class="text-[11px] text-[#94a3b8] mt-0.5">
                      Berisi database .sqlite, berkas naskah .txt per bab, serta metadata.json dan manifest katalog.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exportLoadingFormat() !== null}
                  onClick={() => handleExportAll("zip")}
                  class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  <Show
                    when={exportLoadingFormat() === "zip"}
                    fallback={<Download size={13} />}
                  >
                    <Loader2 size={13} class="animate-spin" />
                  </Show>
                  <span>Unduh .zip</span>
                </button>
              </div>

              {/* Option 3: JSON Backup */}
              <div class="p-4 rounded-xl bg-[#10151f] border border-[#232d3f] hover:border-purple-500/40 transition-all flex items-center justify-between gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                    <FileCode size={18} />
                  </div>
                  <div>
                    <h4 class="text-xs font-bold text-white">Cadangan Format JSON (.json)</h4>
                    <p class="text-[11px] text-[#94a3b8] mt-0.5">
                      Berkas data JSON tunggal memuat seluruh struktur metadata novel dan array paragraf bab.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exportLoadingFormat() !== null}
                  onClick={() => handleExportAll("json")}
                  class="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  <Show
                    when={exportLoadingFormat() === "json"}
                    fallback={<Download size={13} />}
                  >
                    <Loader2 size={13} class="animate-spin" />
                  </Show>
                  <span>Unduh .json</span>
                </button>
              </div>
            </div>

            <div class="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                class="px-4 py-2 bg-[#10151f] hover:bg-white/10 border border-[#232d3f] text-[#cbd5e1] hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
