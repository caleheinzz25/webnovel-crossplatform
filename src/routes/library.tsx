import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, For, Show, createMemo, onMount } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getLibraryNovels,
  getLibraryFoldersApi,
  addLibraryFolderApi,
  updateLibraryFolderApi,
  updateLibraryProgressApi,
  removeFromLibraryApi,
  LibraryNovel,
} from "../services/api";
import {
  BookOpen,
  Clock,
  CheckCircle,
  Trash2,
  Settings,
  Plus,
  SlidersHorizontal,
  Flame,
  History,
  FolderHeart,
  Star,
  X,
  Check,
  Search,
  RotateCcw,
  BookMarked,
  Layers,
  ArrowUpDown,
  Filter,
  Sparkles,
  ChevronRight,
  FolderPlus,
  Eye,
  CheckSquare,
  Square,
  Download,
  Database,
  FolderDown,
  FileCode,
  Loader2,
  CheckCircle2,
} from "lucide-solid";
import { downloadAllNovelsExport } from "../services/api";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/library")({
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await context.queryClient.ensureQueryData({
        queryKey: ["libraryNovels"],
        queryFn: getLibraryNovels,
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Rak Buku"
      subtitle="Menyinkronkan progres bacaan dan folder perpustakaan Anda..."
    />
  ),
  component: LibraryComponent,
});

// Curated community collections for the "Followed Folders" tab
interface CuratedCollection {
  id: string;
  name: string;
  description: string;
  creator: string;
  novelCount: number;
  followers: number;
  tags: string[];
  novelIds: string[];
}

const DEFAULT_CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: "cultivation-elite",
    name: "🔥 Top Kultivasi & Xianxia 2026",
    description: "Koleksi mahakarya xianxia terbaik dengan sistem dao mendalam dan pertarungan antar-sekt.",
    creator: "Kurator Utama Autheria",
    novelCount: 12,
    followers: 842,
    tags: ["Kultivasi", "Xianxia", "Aksi"],
    novelIds: ["supreme-magus", "reverend-insanity", "martial-peak"],
  },
  {
    id: "ai-translations-pick",
    name: "⚡ Web Novel Terjemahan AI Terbaik",
    description: "Pilihan novel dengan hasil terjemahan AI paling halus, narasi natural, dan istilah konsisten.",
    creator: "Komunitas Penerjemah",
    novelCount: 8,
    followers: 615,
    tags: ["Terjemahan AI", "Reinkarnasi", "Fantasi"],
    novelIds: ["my-roommate-turned-into-a-mermaid-girl", "shadow-slave"],
  },
  {
    id: "romance-fantasy",
    name: "🌙 Romansa Fantasi Paling Populer",
    description: "Kisah cinta memikat berlatar dunia sihir, intrik istana, dan takdir reinkarnasi.",
    creator: "Editor Romance",
    novelCount: 6,
    followers: 430,
    tags: ["Romansa", "Sihir", "Drama"],
    novelIds: ["the-villainess-reverses-the-hourglass"],
  },
  {
    id: "system-apocalypse",
    name: "🛡️ Bertahan Hidup & Sistem Kiamat",
    description: "Dunia hancur, monster bermunculan, dan manusia bertahan hidup dengan leveling sistem.",
    creator: "Survival Enthusiast",
    novelCount: 9,
    followers: 512,
    tags: ["Sistem", "Apocalypse", "Leveling"],
    novelIds: ["omniscient-readers-viewpoint", "solo-leveling"],
  },
];

function LibraryComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Navigation tab: Library | Offline (SQLite) | Updates | History | Followed Folders
  const [activeMainTab, setActiveMainTab] = createSignal<
    "Library" | "Offline" | "Updates" | "History" | "Followed Folders"
  >("Library");

  // Sub-folder filter: "All" | "Reading" | "Read Later" | "Completed" | "Trash" | Custom
  const [activeFolder, setActiveFolder] = createSignal<string>("Reading");

  // Search query inside library
  const [searchQuery, setSearchQuery] = createSignal<string>("");

  // Sort & filter controls
  const [filterSort, setFilterSort] = createSignal<
    "lastRead" | "progress" | "rating" | "title" | "chapters"
  >("lastRead");
  const [filterProgress, setFilterProgress] = createSignal<"all" | "inProgress" | "completed">("all");
  const [isFilterOpen, setIsFilterOpen] = createSignal(false);

  // Custom folder state (persisted in localStorage)
  const [customFolders, setCustomFolders] = createSignal<string[]>(["Favorites"]);
  const [isAddFolderModalOpen, setIsAddFolderModalOpen] = createSignal(false);
  const [newFolderName, setNewFolderName] = createSignal("");
  const [isManageFolderModalOpen, setIsManageFolderModalOpen] = createSignal(false);

  // Novel action modal (for individual novel management)
  const [selectedNovelForAction, setSelectedNovelForAction] = createSignal<LibraryNovel | null>(null);

  // Export all novels modal state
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

  // Batch selection mode
  const [isBatchMode, setIsBatchMode] = createSignal(false);
  const [selectedNovelIds, setSelectedNovelIds] = createSignal<string[]>([]);
  const [isBatchFolderModalOpen, setIsBatchFolderModalOpen] = createSignal(false);

  // Followed Folders state (persisted in localStorage)
  const [followedFolderIds, setFollowedFolderIds] = createSignal<string[]>(["cultivation-elite"]);
  const [selectedCollectionDetail, setSelectedCollectionDetail] = createSignal<CuratedCollection | null>(null);

  // History state: track cleared history state
  const [isHistoryCleared, setIsHistoryCleared] = createSignal(false);

  // TanStack Query for library novels (Supabase + fallback)
  const libraryQuery = createQuery(() => ({
    queryKey: ["libraryNovels"],
    queryFn: getLibraryNovels,
  }));

  const novels = () => libraryQuery.data || [];

  // TanStack Query specifically for local SQLite offline novels
  const offlineQuery = createQuery(() => ({
    queryKey: ["offlineNovelsList"],
    queryFn: async () => {
      const { getOfflineNovels } = await import("../services/sqliteService");
      return getOfflineNovels();
    },
  }));

  const offlineNovels = () => offlineQuery.data || [];
  const [offlineSearch, setOfflineSearch] = createSignal("");

  const filteredOfflineNovels = createMemo(() => {
    const q = offlineSearch().trim().toLowerCase();
    if (!q) return offlineNovels();
    return offlineNovels().filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.author && n.author.toLowerCase().includes(q)) ||
        (n.genre && n.genre.toLowerCase().includes(q))
    );
  });

  const totalOfflineChapters = createMemo(() => {
    return offlineNovels().reduce((acc, n) => acc + (n.chapters || 0), 0);
  });

  const handleDeleteOfflineNovel = async (novelId: string, title: string) => {
    if (confirm(`Hapus novel offline "${title}" dari database SQLite perangkat Anda?`)) {
      try {
        const { deleteOfflineNovel } = await import("../services/sqliteService");
        await deleteOfflineNovel(novelId);
        queryClient.invalidateQueries({ queryKey: ["offlineNovelsList"] });
        queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      } catch (e: any) {
        alert("Gagal menghapus: " + (e?.message || e));
      }
    }
  };

  // Distinct online novels list (separate from offline-only SQLite novels)
  const onlineNovels = createMemo(() => {
    return novels().filter(
      (n) => !n.id.startsWith("offline-") && (!n.lastReadAt || !n.lastReadAt.includes("Offline"))
    );
  });

  // Load custom folders & followed collections on mount
  onMount(() => {
    if (typeof localStorage !== "undefined") {
      try {
        const savedFolders = localStorage.getItem("autheria_custom_folders");
        if (savedFolders) {
          const parsed = JSON.parse(savedFolders);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCustomFolders(parsed);
          }
        }

        const savedFollowed = localStorage.getItem("autheria_followed_folders");
        if (savedFollowed) {
          const parsed = JSON.parse(savedFollowed);
          if (Array.isArray(parsed)) {
            setFollowedFolderIds(parsed);
          }
        }
      } catch (e) {
        console.warn("Failed to load local library settings:", e);
      }
    }
  });

  // Save custom folders helper
  const persistCustomFolders = (folders: string[]) => {
    setCustomFolders(folders);
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("autheria_custom_folders", JSON.stringify(folders));
      } catch (_) {}
    }
  };

  // Save followed folders helper
  const toggleFollowCollection = (id: string) => {
    const current = followedFolderIds();
    const updated = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    setFollowedFolderIds(updated);
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("autheria_followed_folders", JSON.stringify(updated));
      } catch (_) {}
    }
  };

  // Folder Counts Calculation
  const folderCounts = createMemo(() => {
    const list = novels();
    const counts: Record<string, number> = {
      All: list.length,
      Reading: 0,
      "Read Later": 0,
      Completed: 0,
      Trash: 0,
      Offline: list.filter((n) => n.id.startsWith("offline-") || n.folder === "Offline" || (n.lastReadAt && n.lastReadAt.includes("Offline"))).length,
    };
    for (const f of customFolders()) {
      counts[f] = 0;
    }
    for (const n of list) {
      if (counts[n.folder] !== undefined) {
        counts[n.folder] = (counts[n.folder] || 0) + 1;
      }
    }
    return counts;
  });

  // Library Statistics
  const libraryStats = createMemo(() => {
    const list = novels();
    const totalNovels = list.length;
    const totalChaptersRead = list.reduce((acc, n) => acc + (n.currentChapter || 1), 0);
    const readingCount = list.filter((n) => n.folder === "Reading").length;
    const completedCount = list.filter((n) => n.folder === "Completed").length;
    const avgProgress =
      totalNovels > 0
        ? Math.round(
            list.reduce(
              (acc, n) => acc + Math.min(100, ((n.currentChapter || 1) / Math.max(1, n.totalChapters)) * 100),
              0
            ) / totalNovels
          )
        : 0;

    return {
      totalNovels,
      totalChaptersRead,
      readingCount,
      completedCount,
      avgProgress,
    };
  });

  // Filtered & Sorted Novels for Main Library Tab
  const filteredNovels = createMemo(() => {
    let list =
      activeFolder() === "All"
        ? onlineNovels()
        : activeFolder() === "Offline"
        ? novels().filter(
            (n) =>
              n.id.startsWith("offline-") ||
              n.folder === "Offline" ||
              (n.lastReadAt && n.lastReadAt.includes("Offline"))
          )
        : onlineNovels().filter((n) => n.folder === activeFolder());

    // 2. Search query filter
    const query = searchQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.folder.toLowerCase().includes(query) ||
          n.id.toLowerCase().includes(query)
      );
    }

    // 3. Progress status filter
    if (filterProgress() === "inProgress") {
      list = list.filter((n) => n.currentChapter < n.totalChapters);
    } else if (filterProgress() === "completed") {
      list = list.filter((n) => n.currentChapter >= n.totalChapters || n.folder === "Completed");
    }

    // 4. Sort
    const sorted = [...list];
    switch (filterSort()) {
      case "progress":
        return sorted.sort(
          (a, b) => b.currentChapter / Math.max(1, b.totalChapters) - a.currentChapter / Math.max(1, a.totalChapters)
        );
      case "rating":
        return sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case "title":
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case "chapters":
        return sorted.sort((a, b) => b.totalChapters - a.totalChapters);
      case "lastRead":
      default:
        return sorted;
    }
  });

  // Novels with New Unread Chapters (for Updates Tab)
  const updateNovels = createMemo(() => {
    return novels()
      .filter((n) => n.totalChapters > n.currentChapter && n.folder !== "Trash")
      .map((n) => ({
        ...n,
        unreadCount: n.totalChapters - n.currentChapter,
      }))
      .sort((a, b) => b.unreadCount - a.unreadCount);
  });

  // Reading History Novels (for History Tab)
  const historyNovels = createMemo(() => {
    if (isHistoryCleared()) return [];
    return [...novels()].sort((a, b) => {
      return (b.currentChapter || 1) - (a.currentChapter || 1);
    });
  });

  // Navigation handlers
  const handleContinue = (novel: LibraryNovel) => {
    let ch = novel.currentChapter || 1;
    if (typeof localStorage !== "undefined") {
      try {
        const saved = Number(localStorage.getItem("autheria_last_ch_" + novel.id));
        if (saved && saved > 0) ch = Math.max(ch, saved);
      } catch (_) {}
    }
    navigate({
      to: `/read/${novel.id}` as any,
      search: { ch } as any,
    });
  };

  const handleReadNextChapter = (novel: LibraryNovel) => {
    const nextCh = Math.min(novel.totalChapters, (novel.currentChapter || 1) + 1);
    navigate({
      to: `/read/${novel.id}` as any,
      search: { ch: nextCh } as any,
    });
  };

  // Add New Custom Folder
  const handleAddNewFolder = async () => {
    const name = newFolderName().trim();
    if (name && !["All", "Reading", "Read Later", "Completed", "Trash", ...customFolders()].includes(name)) {
      try {
        await addLibraryFolderApi(name);
        persistCustomFolders([...customFolders(), name]);
        setNewFolderName("");
        setIsAddFolderModalOpen(false);
      } catch (err) {
        console.error("Failed to add folder:", err);
      }
    }
  };

  // Delete Custom Folder
  const handleDeleteCustomFolder = async (folderName: string) => {
    const updated = customFolders().filter((f) => f !== folderName);
    persistCustomFolders(updated);

    // Reassign novels in this folder to Reading
    const list = novels().filter((n) => n.folder === folderName);
    for (const n of list) {
      await updateLibraryFolderApi(n.id, "Reading");
    }
    queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });

    if (activeFolder() === folderName) {
      setActiveFolder("Reading");
    }
  };

  // Move Novel Folder
  const handleMoveNovelFolder = async (novelId: string, folder: string) => {
    try {
      await updateLibraryFolderApi(novelId, folder);
      queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      setSelectedNovelForAction(null);
    } catch (err) {
      console.error("Failed to update folder:", err);
    }
  };

  // Mark as Completed
  const handleMarkAsCompleted = async (novel: LibraryNovel) => {
    try {
      await updateLibraryProgressApi(novel.id, novel.totalChapters);
      await updateLibraryFolderApi(novel.id, "Completed");
      queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      setSelectedNovelForAction(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Reset Progress to Chapter 1
  const handleResetProgress = async (novel: LibraryNovel) => {
    try {
      await updateLibraryProgressApi(novel.id, 1);
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem("autheria_last_ch_" + novel.id);
      }
      queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      setSelectedNovelForAction(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Remove from Library
  const handleRemoveFromLibrary = async (novelId: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus novel ini dari rak perpustakaan?")) {
      try {
        await removeFromLibraryApi(novelId);
        queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
        setSelectedNovelForAction(null);
      } catch (err) {
        console.error("Failed to remove novel from library:", err);
      }
    }
  };

  // Batch actions
  const toggleSelectNovel = (id: string) => {
    const selected = selectedNovelIds();
    if (selected.includes(id)) {
      setSelectedNovelIds(selected.filter((item) => item !== id));
    } else {
      setSelectedNovelIds([...selected, id]);
    }
  };

  const handleSelectAll = () => {
    const currentDisplayed = filteredNovels().map((n) => n.id);
    if (selectedNovelIds().length === currentDisplayed.length) {
      setSelectedNovelIds([]);
    } else {
      setSelectedNovelIds(currentDisplayed);
    }
  };

  const handleBatchMoveFolder = async (folder: string) => {
    const ids = selectedNovelIds();
    for (const id of ids) {
      await updateLibraryFolderApi(id, folder);
    }
    queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
    setSelectedNovelIds([]);
    setIsBatchFolderModalOpen(false);
    setIsBatchMode(false);
  };

  const handleBatchMarkCompleted = async () => {
    const ids = selectedNovelIds();
    const currentNovels = novels().filter((n) => ids.includes(n.id));
    for (const novel of currentNovels) {
      await updateLibraryProgressApi(novel.id, novel.totalChapters);
      await updateLibraryFolderApi(novel.id, "Completed");
    }
    queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
    setSelectedNovelIds([]);
    setIsBatchMode(false);
  };

  const handleBatchRemove = async () => {
    const count = selectedNovelIds().length;
    if (confirm(`Hapus ${count} novel terpilih dari perpustakaan Anda?`)) {
      for (const id of selectedNovelIds()) {
        await removeFromLibraryApi(id);
      }
      queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      setSelectedNovelIds([]);
      setIsBatchMode(false);
    }
  };

  // Clear reading history
  const handleClearHistory = () => {
    if (confirm("Bersihkan seluruh log riwayat membaca? (Novel tetap ada di rak perpustakaan)")) {
      setIsHistoryCleared(true);
    }
  };

  return (
    <div class="max-w-5xl mx-auto space-y-6 pb-20 px-2 sm:px-4">
      {/* 1. Header & Library Insights Statistics */}
      <div class="bg-gradient-to-r from-[#151c27] to-[#1a2332] border border-[#232d3f] rounded-2xl p-4 sm:p-6 shadow-sm">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-[#232d3f]">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <BookMarked size={22} />
            </div>
            <div>
              <h1 class="text-lg sm:text-xl font-bold text-white tracking-tight">Perpustakaan Saya</h1>
              <p class="text-xs text-[#94a3b8]">
                Kelola koleksi novel, pantau bab terbaru, dan lanjutkan bacaan favorit Anda.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div class="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsExportModalOpen(true)}
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] hover:border-blue-500/50 text-[#cbd5e1] hover:text-white transition-all cursor-pointer shadow-xs"
              title="Unduh seluruh koleksi novel dalam format SQLite (.sqlite), ZIP (.zip), atau JSON"
            >
              <Download size={14} class="text-blue-400" />
              <span>Export Semua Novel</span>
            </button>

            <button
              onClick={() => {
                setIsBatchMode(!isBatchMode());
                setSelectedNovelIds([]);
              }}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                isBatchMode()
                  ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                  : "bg-[#10151f] border-[#232d3f] text-[#cbd5e1] hover:text-white hover:bg-[#1f293b]"
              }`}
            >
              <CheckSquare size={14} />
              <span>{isBatchMode() ? "Selesai Pilihan" : "Pilihan Massal"}</span>
            </button>

            <button
              onClick={() => navigate({ to: "/novels" as any })}
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer shadow-xs"
            >
              <Plus size={14} />
              <span>Jelajahi Novel</span>
            </button>
          </div>
        </div>

        {/* Statistics Grid */}
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3 text-xs">
          <div class="p-3 rounded-xl bg-[#10151f]/80 border border-[#232d3f]/70">
            <span class="text-[#8e9bb0] block text-[11px] mb-1">Total di Rak</span>
            <div class="flex items-baseline gap-1.5">
              <span class="text-base sm:text-lg font-bold text-white">{libraryStats().totalNovels}</span>
              <span class="text-[10px] text-[#94a3b8]">buku</span>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#10151f]/80 border border-[#232d3f]/70">
            <span class="text-[#8e9bb0] block text-[11px] mb-1">Bab Dibaca</span>
            <div class="flex items-baseline gap-1.5">
              <span class="text-base sm:text-lg font-bold text-blue-400">{libraryStats().totalChaptersRead}</span>
              <span class="text-[10px] text-[#94a3b8]">bab</span>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#10151f]/80 border border-[#232d3f]/70">
            <span class="text-[#8e9bb0] block text-[11px] mb-1">Sedang Dibaca</span>
            <div class="flex items-baseline gap-1.5">
              <span class="text-base sm:text-lg font-bold text-amber-400">{libraryStats().readingCount}</span>
              <span class="text-[10px] text-[#94a3b8]">novel</span>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#10151f]/80 border border-[#232d3f]/70">
            <span class="text-[#8e9bb0] block text-[11px] mb-1">Tamat / Selesai</span>
            <div class="flex items-baseline gap-1.5">
              <span class="text-base sm:text-lg font-bold text-emerald-400">{libraryStats().completedCount}</span>
              <span class="text-[10px] text-[#94a3b8]">novel</span>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#10151f]/80 border border-[#232d3f]/70 col-span-2 sm:col-span-1">
            <span class="text-[#8e9bb0] block text-[11px] mb-1">Rata-rata Progres</span>
            <div class="flex items-baseline gap-1.5">
              <span class="text-base sm:text-lg font-bold text-purple-400">{libraryStats().avgProgress}%</span>
              <span class="text-[10px] text-[#94a3b8]">selesai</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Container Card */}
      <div class="bg-[#151c27] border border-[#232d3f] rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
        {/* Main Navigation Tabs: Library | 💽 Offline / Unduhan | 🔥 Updates | History | Followed Folders */}
        <div class="flex items-center justify-around sm:justify-center sm:gap-8 border-b border-[#232d3f] pb-3 text-xs sm:text-sm font-semibold text-[#94a3b8] overflow-x-auto">
          <button
            onClick={() => setActiveMainTab("Library")}
            class={`relative pb-2.5 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeMainTab() === "Library" ? "text-white font-bold" : "hover:text-[#cbd5e1]"
            }`}
          >
            <BookOpen size={16} class={activeMainTab() === "Library" ? "text-blue-400" : ""} />
            <span>Library</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-[#1e293b] text-[#94a3b8]">
              {onlineNovels().length}
            </span>
            {activeMainTab() === "Library" && (
              <span class="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveMainTab("Offline")}
            class={`relative pb-2.5 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeMainTab() === "Offline" ? "text-emerald-400 font-bold" : "hover:text-[#cbd5e1]"
            }`}
          >
            <Database size={16} class={activeMainTab() === "Offline" ? "text-emerald-400" : "text-emerald-500/70"} />
            <span>Offline (SQLite)</span>
            <Show when={offlineNovels().length > 0}>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                {offlineNovels().length}
              </span>
            </Show>
            {activeMainTab() === "Offline" && (
              <span class="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-emerald-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveMainTab("Updates")}
            class={`relative pb-2.5 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMainTab() === "Updates" ? "text-white font-bold" : "hover:text-[#cbd5e1]"
            }`}
          >
            <Flame size={16} class="text-amber-500" />
            <span>Updates</span>
            <Show when={updateNovels().length > 0}>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                {updateNovels().length}
              </span>
            </Show>
            {activeMainTab() === "Updates" && (
              <span class="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveMainTab("History")}
            class={`relative pb-2.5 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMainTab() === "History" ? "text-white font-bold" : "hover:text-[#cbd5e1]"
            }`}
          >
            <History size={16} class={activeMainTab() === "History" ? "text-purple-400" : ""} />
            <span>History</span>
            {activeMainTab() === "History" && (
              <span class="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveMainTab("Followed Folders")}
            class={`relative pb-2.5 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMainTab() === "Followed Folders" ? "text-white font-bold" : "hover:text-[#cbd5e1]"
            }`}
          >
            <FolderHeart size={16} class={activeMainTab() === "Followed Folders" ? "text-pink-400" : ""} />
            <span>Followed Folders</span>
            <Show when={followedFolderIds().length > 0}>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-pink-500/20 text-pink-400 font-bold">
                {followedFolderIds().length}
              </span>
            </Show>
            {activeMainTab() === "Followed Folders" && (
              <span class="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>
        </div>

        {/* ========================================================
            TAB 1: LIBRARY (MAIN BOOKSHELF)
           ======================================================== */}
        <Show when={activeMainTab() === "Library"}>
          {/* Sub-folder Pills Row with LIVE BADGE COUNTS */}
          <div class="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs">
            {/* All */}
            <button
              onClick={() => setActiveFolder("All")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "All"
                  ? "bg-[#1c283c] border-blue-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <span class="font-mono text-xs">♾️</span>
              <span>All</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 text-slate-300">
                {folderCounts().All || 0}
              </span>
            </button>

            {/* Reading */}
            <button
              onClick={() => setActiveFolder("Reading")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "Reading"
                  ? "bg-[#1c283c] border-blue-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <BookOpen size={13} class="text-blue-400" />
              <span>Reading</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-950/60 text-blue-300 border border-blue-800/40">
                {folderCounts().Reading || 0}
              </span>
            </button>

            {/* Offline (SQLite) */}
            <button
              onClick={() => setActiveFolder("Offline")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "Offline"
                  ? "bg-[#1c283c] border-emerald-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <Database size={13} class="text-emerald-400" />
              <span>Offline (SQLite)</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 font-mono">
                {folderCounts().Offline || 0}
              </span>
            </button>

            {/* Read Later */}
            <button
              onClick={() => setActiveFolder("Read Later")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "Read Later"
                  ? "bg-[#1c283c] border-blue-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <Clock size={13} class="text-amber-400" />
              <span>Read Later</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-950/60 text-amber-300 border border-amber-800/40">
                {folderCounts()["Read Later"] || 0}
              </span>
            </button>

            {/* Completed */}
            <button
              onClick={() => setActiveFolder("Completed")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "Completed"
                  ? "bg-[#1c283c] border-blue-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <CheckCircle size={13} class="text-emerald-400" />
              <span>Completed</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
                {folderCounts().Completed || 0}
              </span>
            </button>

            {/* Trash */}
            <button
              onClick={() => setActiveFolder("Trash")}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeFolder() === "Trash"
                  ? "bg-[#1c283c] border-blue-500/60 text-white font-bold shadow-xs"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              <Trash2 size={13} class="text-red-400" />
              <span>Trash</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-red-950/60 text-red-300 border border-red-800/40">
                {folderCounts().Trash || 0}
              </span>
            </button>

            {/* Custom Folders */}
            <For each={customFolders()}>
              {(folder) => (
                <button
                  onClick={() => setActiveFolder(folder)}
                  class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                    activeFolder() === folder
                      ? "bg-[#1c283c] border-purple-500/60 text-white font-bold shadow-xs"
                      : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
                  }`}
                >
                  <span>📁</span>
                  <span>{folder}</span>
                  <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-950/60 text-purple-300 border border-purple-800/40">
                    {folderCounts()[folder] || 0}
                  </span>
                </button>
              )}
            </For>

            {/* Config & Manage Custom Folders */}
            <button
              onClick={() => setIsManageFolderModalOpen(true)}
              title="Kelola Folder Kustom"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
            >
              <Settings size={13} />
              <span>Config</span>
            </button>
          </div>

          {/* Search Bar & Action Buttons Toolbar */}
          <div class="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            {/* Search Input */}
            <div class="relative w-full sm:flex-1">
              <Search size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-[#8e9bb0]" />
              <input
                type="text"
                placeholder="Cari novel di perpustakaan saya..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg pl-9 pr-8 py-2 text-xs text-[#f1f5f9] placeholder-[#64748b] focus:outline-none focus:border-blue-500 transition-colors"
              />
              <Show when={searchQuery().length > 0}>
                <button
                  onClick={() => setSearchQuery("")}
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8e9bb0] hover:text-white"
                >
                  <X size={14} />
                </button>
              </Show>
            </div>

            {/* Action Buttons: Add Folder & Filters */}
            <div class="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
              <button
                onClick={() => setIsAddFolderModalOpen(true)}
                class="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2d3a4f] bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Folder</span>
              </button>

              <button
                onClick={() => setIsFilterOpen(!isFilterOpen())}
                class={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isFilterOpen()
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "border-[#2d3a4f] bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] hover:text-white"
                }`}
              >
                <SlidersHorizontal size={13} />
                <span>Filters & Sort</span>
              </button>
            </div>
          </div>

          {/* Expanded Filter & Sort Toolbar */}
          <Show when={isFilterOpen()}>
            <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-3.5 space-y-3 text-xs animate-in fade-in duration-200">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Sort selector */}
                <div class="flex items-center gap-2">
                  <span class="text-[#8e9bb0] font-medium flex items-center gap-1">
                    <ArrowUpDown size={13} />
                    <span>Urutkan:</span>
                  </span>
                  <div class="flex flex-wrap gap-1">
                    <button
                      onClick={() => setFilterSort("lastRead")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterSort() === "lastRead"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Terakhir Dibaca
                    </button>
                    <button
                      onClick={() => setFilterSort("progress")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterSort() === "progress"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Progres Tertinggi
                    </button>
                    <button
                      onClick={() => setFilterSort("rating")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterSort() === "rating"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Rating Tertinggi
                    </button>
                    <button
                      onClick={() => setFilterSort("title")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterSort() === "title"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Judul (A-Z)
                    </button>
                  </div>
                </div>

                {/* Progress status selector */}
                <div class="flex items-center gap-2">
                  <span class="text-[#8e9bb0] font-medium flex items-center gap-1">
                    <Filter size={13} />
                    <span>Status:</span>
                  </span>
                  <div class="flex gap-1">
                    <button
                      onClick={() => setFilterProgress("all")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterProgress() === "all"
                          ? "bg-purple-600 text-white"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      onClick={() => setFilterProgress("inProgress")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterProgress() === "inProgress"
                          ? "bg-purple-600 text-white"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Sedang Dibaca
                    </button>
                    <button
                      onClick={() => setFilterProgress("completed")}
                      class={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterProgress() === "completed"
                          ? "bg-purple-600 text-white"
                          : "bg-[#18202d] text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Show>

          {/* Batch Mode Toolbar (When Active) */}
          <Show when={isBatchMode()}>
            <div class="p-3 bg-blue-950/40 border border-blue-500/40 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex items-center gap-3">
                <button
                  onClick={handleSelectAll}
                  class="flex items-center gap-1.5 font-bold text-blue-300 hover:text-blue-200 cursor-pointer"
                >
                  <Show
                    when={selectedNovelIds().length === filteredNovels().length && filteredNovels().length > 0}
                    fallback={<Square size={16} />}
                  >
                    <CheckSquare size={16} class="text-blue-400" />
                  </Show>
                  <span>
                    {selectedNovelIds().length === filteredNovels().length && filteredNovels().length > 0
                      ? "Batal Pilih Semua"
                      : "Pilih Semua"}
                  </span>
                </button>
                <span class="text-slate-400 font-mono">
                  ({selectedNovelIds().length} dari {filteredNovels().length} novel terpilih)
                </span>
              </div>

              <div class="flex items-center gap-2">
                <button
                  disabled={selectedNovelIds().length === 0}
                  onClick={() => setIsBatchFolderModalOpen(true)}
                  class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
                >
                  Pindahkan Folder...
                </button>
                <button
                  disabled={selectedNovelIds().length === 0}
                  onClick={handleBatchMarkCompleted}
                  class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
                >
                  Tandai Selesai
                </button>
                <button
                  disabled={selectedNovelIds().length === 0}
                  onClick={handleBatchRemove}
                  class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          </Show>

          {/* Grid of Library Novel Cards (2 columns on md/lg) */}
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <Show
              when={filteredNovels().length > 0}
              fallback={
                <div class="col-span-full text-center py-12 bg-[#10151f] border border-[#232d3f] rounded-2xl p-8 space-y-3">
                  <BookOpen size={40} class="text-indigo-400 mx-auto opacity-70" />
                  <h3 class="text-white font-semibold text-base">Tidak Ada Novel di Sini</h3>
                  <p class="text-xs text-slate-400 max-w-md mx-auto">
                    {searchQuery()
                      ? `Tidak ditemukan novel yang cocok dengan "${searchQuery()}". Coba kata kunci lain.`
                      : `Belum ada novel di folder "${activeFolder()}". Tambahkan novel dari katalog untuk melacak bacaan Anda.`}
                  </p>
                  <button
                    onClick={() => navigate({ to: "/novels" as any })}
                    class="mt-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Jelajahi Novel
                  </button>
                </div>
              }
            >
              <For each={filteredNovels()}>
                {(novel) => {
                  const progressPercentage = () =>
                    Math.round(((novel.currentChapter || 1) / Math.max(1, novel.totalChapters)) * 100);
                  const isSelected = () => selectedNovelIds().includes(novel.id);

                  return (
                    <div
                      class={`bg-[#111722] border rounded-xl overflow-hidden flex flex-col justify-between shadow-sm transition-all relative ${
                        isSelected()
                          ? "border-blue-500 ring-2 ring-blue-500/20"
                          : "border-[#232d3f] hover:border-[#334155]"
                      }`}
                    >
                      {/* Batch Mode Checkbox Overlay */}
                      <Show when={isBatchMode()}>
                        <button
                          onClick={() => toggleSelectNovel(novel.id)}
                          class="absolute top-2 left-2 z-10 p-1 rounded-md bg-black/80 backdrop-blur-xs text-white cursor-pointer"
                        >
                          <Show when={isSelected()} fallback={<Square size={18} class="text-slate-400" />}>
                            <CheckSquare size={18} class="text-blue-400" />
                          </Show>
                        </button>
                      </Show>

                      {/* Card Main Body */}
                      <div class="p-3 sm:p-4 flex gap-3.5">
                        {/* Cover Image + Rating badge */}
                        <div
                          onClick={() => handleContinue(novel)}
                          class="relative w-24 sm:w-28 h-32 sm:h-36 shrink-0 rounded-lg overflow-hidden bg-[#1e293b] border border-[#263346] shadow-md cursor-pointer group"
                        >
                          <img
                            src={novel.cover}
                            alt={novel.title}
                            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {/* Top Right Rating Badge */}
                          <span class="absolute top-1 right-1 bg-black/80 backdrop-blur-xs text-[10px] text-amber-400 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 shadow-xs">
                            {novel.rating} ★
                          </span>

                          {/* Quick Read Overlay Icon on Hover */}
                          <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <BookOpen size={22} class="text-white drop-shadow" />
                          </div>
                        </div>

                        {/* Metadata & Progress */}
                        <div class="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div class="flex items-start justify-between gap-1">
                              <h3
                                onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                                class="text-xs sm:text-sm font-bold text-[#f1f5f9] hover:text-blue-400 cursor-pointer line-clamp-2 leading-snug"
                              >
                                {novel.title}
                              </h3>
                            </div>

                            <Show when={novel.id.startsWith("offline-") || (novel.lastReadAt && novel.lastReadAt.includes("Offline"))}>
                              <div class="mt-1">
                                <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                  <Database size={10} />
                                  <span>Offline (SQLite)</span>
                                </span>
                              </div>
                            </Show>

                            <div class="mt-2 space-y-0.5 text-[11px] text-[#8e9bb0]">
                              <p class="flex items-center gap-1">
                                <Clock size={11} class="text-slate-500" />
                                <span>Terakhir Dibaca: {novel.lastReadAt}</span>
                              </p>
                              <p class="flex items-center gap-1">
                                <Flame size={11} class="text-amber-500" />
                                <span>Pembaruan: {novel.novelUpdated}</span>
                              </p>
                            </div>
                          </div>

                          {/* Progress Bar & Indicators */}
                          <div class="mt-2.5">
                            <div class="flex justify-between items-center text-[11px] text-[#94a3b8] mb-1">
                              <span class="font-medium">
                                Progres: Bab {novel.currentChapter || 1} / {novel.totalChapters}
                              </span>
                              <span
                                class={`font-mono text-[11px] font-bold ${
                                  progressPercentage() >= 100 ? "text-emerald-400" : "text-blue-400"
                                }`}
                              >
                                {progressPercentage()}%
                              </span>
                            </div>
                            <div class="w-full bg-[#1e293b] rounded-full h-1.5 overflow-hidden">
                              <div
                                class={`h-1.5 rounded-full transition-all duration-300 ${
                                  progressPercentage() >= 100 ? "bg-emerald-500" : "bg-blue-500"
                                }`}
                                style={{ width: `${Math.min(100, progressPercentage())}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card Bottom Actions: Continue Reading | Manage Folder Modal */}
                      <div class="grid grid-cols-2 border-t border-[#1e293b] text-xs">
                        <button
                          onClick={() => handleContinue(novel)}
                          class="py-2.5 text-center font-semibold text-[#cbd5e1] hover:text-white hover:bg-[#18202d] transition-colors border-r border-[#1e293b] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen size={13} class="text-blue-400" />
                          <span>Lanjut Bab {novel.currentChapter || 1}</span>
                        </button>

                        <button
                          title="Klik untuk ubah folder atau kelola status"
                          onClick={() => setSelectedNovelForAction(novel)}
                          class="py-2.5 text-center font-semibold text-[#cbd5e1] hover:text-white hover:bg-[#18202d] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span class="text-amber-400">📁</span>
                          <span class="truncate max-w-[90px]">{novel.folder}</span>
                          <ChevronRight size={12} class="text-[#64748b]" />
                        </button>
                      </div>
                    </div>
                  );
                }}
              </For>
            </Show>
          </div>
        </Show>

        {/* ========================================================
            TAB: OFFLINE (SQLITE LOCAL DATABASE & DOWNLOADS)
           ======================================================== */}
        <Show when={activeMainTab() === "Offline"}>
          <div class="space-y-6 animate-fade-in">
            {/* Offline SQLite Hero Vault Banner */}
            <div class="bg-gradient-to-r from-[#0d281e] via-[#11221b] to-[#161c27] border border-emerald-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
              <div class="absolute -right-8 -top-8 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
              
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                <div class="space-y-1.5">
                  <div class="flex items-center gap-2">
                    <span class="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      <Database size={20} />
                    </span>
                    <div>
                      <h2 class="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <span>Penyimpanan Offline SQLite</span>
                        <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          Lokal &amp; Privat
                        </span>
                      </h2>
                      <p class="text-xs text-[#94a3b8]">
                        Novel dan bab di bawah ini tersimpan secara fisik di database SQLite WebAssembly perangkat Anda.
                        Dapat dibaca tanpa internet, tidak masuk katalog cloud, dan hanya Anda yang memiliki akses.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div class="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => navigate({ to: "/upload" as any, search: { mode: "offline" } as any })}
                    class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus size={14} />
                    <span>Upload Novel Offline</span>
                  </button>

                  <button
                    onClick={() => setIsExportModalOpen(true)}
                    class="px-3.5 py-2 rounded-xl bg-[#10151f] hover:bg-[#1c283c] border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Export semua novel offline ke berkas .sqlite atau .zip"
                  >
                    <Download size={14} />
                    <span>Export SQLite</span>
                  </button>
                </div>
              </div>

              {/* Stats Bar */}
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-emerald-500/20 text-xs">
                <div class="bg-black/30 rounded-xl p-2.5 border border-emerald-500/20">
                  <span class="text-[10px] text-emerald-400/80 uppercase font-bold tracking-wider block">Novel Tersimpan</span>
                  <span class="text-lg font-bold text-white font-mono">{offlineNovels().length}</span>
                </div>
                <div class="bg-black/30 rounded-xl p-2.5 border border-emerald-500/20">
                  <span class="text-[10px] text-emerald-400/80 uppercase font-bold tracking-wider block">Total Bab Offline</span>
                  <span class="text-lg font-bold text-white font-mono">{totalOfflineChapters()}</span>
                </div>
                <div class="bg-black/30 rounded-xl p-2.5 border border-emerald-500/20">
                  <span class="text-[10px] text-emerald-400/80 uppercase font-bold tracking-wider block">Status Mesin</span>
                  <span class="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>SQLite 3 (WASM)</span>
                  </span>
                </div>
                <div class="bg-black/30 rounded-xl p-2.5 border border-emerald-500/20">
                  <span class="text-[10px] text-emerald-400/80 uppercase font-bold tracking-wider block">Akses Jaringan</span>
                  <span class="text-xs font-bold text-emerald-400 mt-1 block">100% Offline Ready</span>
                </div>
              </div>
            </div>

            {/* Offline Search & Count Bar */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111722] border border-[#232d3f] rounded-xl p-3">
              <div class="relative flex-1 max-w-md">
                <Search size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari novel offline berdasarkan judul, penulis, atau genre..."
                  value={offlineSearch()}
                  onInput={(e) => setOfflineSearch(e.currentTarget.value)}
                  class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <span class="text-xs text-[#94a3b8] font-medium">
                Menampilkan <strong class="text-white">{filteredOfflineNovels().length}</strong> dari {offlineNovels().length} novel offline
              </span>
            </div>

            {/* Offline Novels Grid */}
            <Show
              when={filteredOfflineNovels().length > 0}
              fallback={
                <div class="text-center py-16 bg-[#111722] border border-[#232d3f] rounded-2xl p-8 space-y-4">
                  <div class="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                    <Database size={28} />
                  </div>
                  <div class="space-y-1">
                    <h3 class="text-base font-bold text-white">Belum Ada Novel di SQLite Lokal</h3>
                    <p class="text-xs text-slate-400 max-w-md mx-auto">
                      Anda belum mengunggah novel dengan mode "Simpan Offline (SQLite Lokal)". Novel yang disimpan offline tidak akan diunggah ke cloud dan siap dibaca kapan saja tanpa kuota.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate({ to: "/upload" as any, search: { mode: "offline" } as any })}
                    class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-600/20 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus size={14} />
                    <span>Upload Novel Offline Pertama</span>
                  </button>
                </div>
              }
            >
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <For each={filteredOfflineNovels()}>
                  {(novel) => {
                    const lastCh = () => {
                      if (typeof localStorage !== "undefined") {
                        const saved = Number(localStorage.getItem("autheria_last_ch_" + novel.id));
                        if (saved && saved > 0) return saved;
                      }
                      return 1;
                    };

                    return (
                      <div class="bg-[#111722] border border-[#232d3f] hover:border-emerald-500/40 rounded-xl p-4 flex gap-4 transition-all shadow-sm">
                        {/* Cover */}
                        <div
                          onClick={() => navigate({ to: `/read/${novel.id}` as any, search: { ch: lastCh() } as any })}
                          class="w-24 h-32 shrink-0 rounded-lg overflow-hidden bg-[#1e293b] border border-[#263346] shadow-md cursor-pointer group relative"
                        >
                          <img
                            src={novel.cover}
                            alt={novel.title}
                            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <BookOpen size={20} class="text-white drop-shadow" />
                          </div>
                          <span class="absolute top-1 left-1 bg-emerald-950/80 backdrop-blur-xs text-[9px] text-emerald-400 font-bold px-1 rounded border border-emerald-500/40">
                            SQLite
                          </span>
                        </div>

                        {/* Info */}
                        <div class="flex-1 flex flex-col justify-between min-w-0">
                          <div class="space-y-1">
                            <h4
                              onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                              class="text-sm font-bold text-white hover:text-emerald-400 cursor-pointer line-clamp-2 leading-snug"
                            >
                              {novel.title}
                            </h4>
                            <p class="text-[11px] text-[#94a3b8] flex items-center gap-1">
                              <span>Penulis: {novel.author || "Penulis Lokal"}</span>
                              <span>•</span>
                              <span>{novel.genre || "Web Novel"}</span>
                            </p>
                            <p class="text-[11px] text-emerald-400/90 font-medium flex items-center gap-1">
                              <CheckCircle2 size={11} />
                              <span>{novel.chapters || 1} Bab tersimpan offline di SQLite</span>
                            </p>
                          </div>

                          {/* Actions */}
                          <div class="flex items-center gap-2 pt-2 border-t border-[#1e293b] mt-2">
                            <button
                              onClick={() => navigate({ to: `/read/${novel.id}` as any, search: { ch: lastCh() } as any })}
                              class="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <BookOpen size={13} />
                              <span>Baca (Bab {lastCh()})</span>
                            </button>

                            <button
                              onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                              class="py-1.5 px-2.5 rounded-lg bg-[#161c27] hover:bg-[#1f2937] text-slate-300 border border-[#232d3f] text-xs font-semibold transition-colors cursor-pointer"
                              title="Lihat Daftar Isi Bab Lengkap"
                            >
                              Daftar Isi
                            </button>

                            <button
                              onClick={() => handleDeleteOfflineNovel(novel.id, novel.title)}
                              class="py-1.5 px-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold transition-colors cursor-pointer"
                              title="Hapus novel dari database SQLite"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                </For>
              </div>
            </Show>
          </div>
        </Show>

        {/* ========================================================
            TAB 2: UPDATES (NEW UNREAD CHAPTERS)
           ======================================================== */}
        <Show when={activeMainTab() === "Updates"}>
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-[#232d3f]">
              <div>
                <h3 class="text-sm font-bold text-white flex items-center gap-2">
                  <Flame size={16} class="text-amber-500" />
                  <span>Pembaruan Bab Belum Dibaca</span>
                </h3>
                <p class="text-xs text-[#94a3b8]">
                  Novel di rak perpustakaan Anda yang memiliki bab lanjutan yang belum Anda selesaikan.
                </p>
              </div>
              <span class="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                {updateNovels().length} Novel Tersedia
              </span>
            </div>

            <Show
              when={updateNovels().length > 0}
              fallback={
                <div class="text-center py-16 bg-[#10151f] border border-[#232d3f] rounded-2xl p-8 space-y-3">
                  <Sparkles size={40} class="text-amber-400 mx-auto" />
                  <h4 class="text-base font-bold text-white">Semua Bacaan Anda Up-to-Date! 🎉</h4>
                  <p class="text-xs text-slate-400 max-w-md mx-auto">
                    Anda sudah membaca bab terakhir dari semua novel di perpustakaan Anda. Kunjungi katalog untuk menemukan bacaan baru.
                  </p>
                  <button
                    onClick={() => navigate({ to: "/novels" as any })}
                    class="mt-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Jelajahi Novel Baru
                  </button>
                </div>
              }
            >
              <div class="space-y-3">
                <For each={updateNovels()}>
                  {(novel) => (
                    <div class="p-3.5 sm:p-4 rounded-xl bg-[#111722] border border-[#232d3f] hover:border-amber-500/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div class="flex items-center gap-3.5 min-w-0">
                        <img
                          src={novel.cover}
                          alt={novel.title}
                          class="w-14 h-20 object-cover rounded-lg shrink-0 border border-[#232d3f]"
                        />
                        <div class="min-w-0">
                          <h4
                            onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                            class="text-xs sm:text-sm font-bold text-white hover:text-blue-400 cursor-pointer truncate"
                          >
                            {novel.title}
                          </h4>
                          <div class="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                            <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                              +{novel.unreadCount} Bab Baru
                            </span>
                            <span class="text-slate-400">
                              Terakhir dibaca: Bab {novel.currentChapter || 1} dari {novel.totalChapters}
                            </span>
                          </div>
                          <span class="text-[10px] text-slate-500 block mt-1">
                            Pembaruan: {novel.novelUpdated}
                          </span>
                        </div>
                      </div>

                      <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          onClick={() => handleReadNextChapter(novel)}
                          class="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                        >
                          <BookOpen size={13} />
                          <span>Baca Bab {(novel.currentChapter || 1) + 1}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </Show>

        {/* ========================================================
            TAB 3: HISTORY (READING TIMELINE)
           ======================================================== */}
        <Show when={activeMainTab() === "History"}>
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-[#232d3f]">
              <div>
                <h3 class="text-sm font-bold text-white flex items-center gap-2">
                  <History size={16} class="text-purple-400" />
                  <span>Riwayat Membaca Terakhir</span>
                </h3>
                <p class="text-xs text-[#94a3b8]">
                  Linimasa bab dan novel yang baru-baru ini Anda akses di akun Anda.
                </p>
              </div>

              <Show when={historyNovels().length > 0}>
                <button
                  onClick={handleClearHistory}
                  class="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#2d3a4f] bg-[#10151f] hover:bg-red-950/40 hover:border-red-500/40 text-xs text-[#cbd5e1] hover:text-red-300 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Bersihkan Riwayat</span>
                </button>
              </Show>
            </div>

            <Show
              when={historyNovels().length > 0}
              fallback={
                <div class="text-center py-16 bg-[#10151f] border border-[#232d3f] rounded-2xl p-8 space-y-3">
                  <History size={40} class="text-purple-400 mx-auto opacity-70" />
                  <h4 class="text-base font-bold text-white">Riwayat Bacaan Kosong</h4>
                  <p class="text-xs text-slate-400 max-w-md mx-auto">
                    Anda belum membaca novel atau riwayat membaca telah dibersihkan.
                  </p>
                  <button
                    onClick={() => setActiveMainTab("Library")}
                    class="mt-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Buka Rak Perpustakaan
                  </button>
                </div>
              }
            >
              <div class="divide-y divide-[#232d3f]/60 rounded-xl border border-[#232d3f] bg-[#111722] overflow-hidden">
                <For each={historyNovels()}>
                  {(novel) => (
                    <div class="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#151c27] transition-colors">
                      <div class="flex items-center gap-3.5 min-w-0">
                        <img
                          src={novel.cover}
                          alt={novel.title}
                          class="w-12 h-16 object-cover rounded-lg shrink-0 border border-[#232d3f]"
                        />
                        <div class="min-w-0">
                          <h4
                            onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                            class="text-xs sm:text-sm font-bold text-white hover:text-blue-400 cursor-pointer truncate"
                          >
                            {novel.title}
                          </h4>
                          <div class="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                            <span class="text-blue-400 font-semibold">Bab {novel.currentChapter || 1}</span>
                            <span>•</span>
                            <span>{novel.lastReadAt}</span>
                            <span>•</span>
                            <span class="text-amber-400">{novel.folder}</span>
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          onClick={() => handleContinue(novel)}
                          class="px-3.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <BookOpen size={12} />
                          <span>Lanjut Baca</span>
                        </button>
                        <button
                          onClick={() => navigate({ to: `/novel/${novel.id}` as any })}
                          class="p-1.5 rounded-lg border border-[#232d3f] text-slate-400 hover:text-white cursor-pointer"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </Show>

        {/* ========================================================
            TAB 4: FOLLOWED FOLDERS (COMMUNITY & CURATED LISTS)
           ======================================================== */}
        <Show when={activeMainTab() === "Followed Folders"}>
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-[#232d3f]">
              <div>
                <h3 class="text-sm font-bold text-white flex items-center gap-2">
                  <FolderHeart size={16} class="text-pink-400" />
                  <span>Folder & Koleksi Kurasi Komunitas</span>
                </h3>
                <p class="text-xs text-[#94a3b8]">
                  Ikuti daftar bacaan yang dikurasi oleh komunitas dan tim kurator Autheria.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <For each={DEFAULT_CURATED_COLLECTIONS}>
                {(col) => {
                  const isFollowed = () => followedFolderIds().includes(col.id);

                  return (
                    <div class="p-4 rounded-xl bg-[#111722] border border-[#232d3f] hover:border-pink-500/30 transition-all flex flex-col justify-between space-y-3">
                      <div>
                        <div class="flex items-start justify-between gap-2">
                          <div>
                            <h4 class="text-sm font-bold text-white">{col.name}</h4>
                            <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">
                              {col.description}
                            </p>
                          </div>
                          <button
                            onClick={() => toggleFollowCollection(col.id)}
                            class={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                              isFollowed()
                                ? "bg-pink-600/20 border-pink-500/40 text-pink-300"
                                : "bg-[#10151f] border-[#232d3f] text-slate-300 hover:text-white hover:bg-[#1a2332]"
                            }`}
                          >
                            {isFollowed() ? "✓ Diikuti" : "+ Ikuti"}
                          </button>
                        </div>

                        {/* Tags */}
                        <div class="flex flex-wrap gap-1 mt-2.5">
                          <For each={col.tags}>
                            {(tag) => (
                              <span class="px-2 py-0.5 rounded text-[10px] bg-[#1a2332] text-slate-300 border border-[#232d3f]">
                                {tag}
                              </span>
                            )}
                          </For>
                        </div>
                      </div>

                      {/* Footer Stats & Open Button */}
                      <div class="flex items-center justify-between pt-2 border-t border-[#1e293b] text-[11px] text-[#8e9bb0]">
                        <div class="flex items-center gap-3">
                          <span>{col.novelCount} novel</span>
                          <span>•</span>
                          <span>{col.followers + (isFollowed() ? 1 : 0)} pengikut</span>
                        </div>
                        <button
                          onClick={() => setSelectedCollectionDetail(col)}
                          class="text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <span>Buka Koleksi</span>
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>
      </div>

      {/* ========================================================
          MODAL 1: ADD NEW CUSTOM FOLDER MODAL
         ======================================================== */}
      <Show when={isAddFolderModalOpen()}>
        <div
          class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddFolderModalOpen(false)}
        >
          <div
            class="w-full max-w-sm bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-2xl space-y-4 text-xs m-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <span class="font-bold text-sm text-white flex items-center gap-1.5">
                <FolderPlus size={16} class="text-blue-400" />
                <span>Buat Folder Kustom Baru</span>
              </span>
              <button
                onClick={() => setIsAddFolderModalOpen(false)}
                class="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label class="text-[#94a3b8] font-medium block mb-1.5">Nama Folder</label>
              <input
                type="text"
                placeholder="Contoh: Favorit, Cultivation, Ditunda, Selesai 2026"
                value={newFolderName()}
                onInput={(e) => setNewFolderName(e.currentTarget.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddNewFolder()}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-2 text-xs text-[#f1f5f9] focus:outline-none focus:border-blue-500"
              />
            </div>

            <div class="flex justify-end gap-2 pt-2 border-t border-[#232d3f]">
              <button
                onClick={() => setIsAddFolderModalOpen(false)}
                class="px-3.5 py-1.5 rounded-lg border border-[#2d3a4f] text-[#cbd5e1] hover:bg-[#1f293b] cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleAddNewFolder}
                class="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer transition-colors"
              >
                Simpan Folder
              </button>
            </div>
          </div>
        </div>
      </Show>

      {/* ========================================================
          MODAL 2: MANAGE & DELETE CUSTOM FOLDERS MODAL
         ======================================================== */}
      <Show when={isManageFolderModalOpen()}>
        <div
          class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsManageFolderModalOpen(false)}
        >
          <div
            class="w-full max-w-md bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-2xl space-y-4 text-xs m-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <span class="font-bold text-sm text-white flex items-center gap-1.5">
                <Settings size={16} class="text-blue-400" />
                <span>Kelola Folder Kustom</span>
              </span>
              <button
                onClick={() => setIsManageFolderModalOpen(false)}
                class="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div class="space-y-2">
              <span class="text-[11px] text-slate-400 block mb-1">
                Folder bawaan (Reading, Read Later, Completed, Trash) tidak dapat dihapus. Anda dapat menghapus folder kustom di bawah:
              </span>

              <div class="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                <For each={customFolders()}>
                  {(folder) => (
                    <div class="flex items-center justify-between p-2.5 rounded-lg bg-[#10151f] border border-[#232d3f]">
                      <div class="flex items-center gap-2">
                        <span>📁</span>
                        <span class="text-white font-semibold">{folder}</span>
                        <span class="text-[10px] text-slate-500">
                          ({folderCounts()[folder] || 0} novel)
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteCustomFolder(folder)}
                        class="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-950/40 cursor-pointer"
                        title="Hapus folder kustom ini"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </For>
              </div>
            </div>

            <div class="flex justify-end pt-2 border-t border-[#232d3f]">
              <button
                onClick={() => setIsManageFolderModalOpen(false)}
                class="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      </Show>

      {/* ========================================================
          MODAL 3: NOVEL ACTION & FOLDER SELECTION MODAL
         ======================================================== */}
      <Show when={selectedNovelForAction()}>
        {(novel) => (
          <div
            class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setSelectedNovelForAction(null)}
          >
            <div
              class="w-full max-w-sm bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-2xl space-y-4 text-xs m-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
                <span class="font-bold text-sm text-white truncate max-w-[240px]">
                  {novel().title}
                </span>
                <button
                  onClick={() => setSelectedNovelForAction(null)}
                  class="text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Folder Selector Pills */}
              <div>
                <label class="text-[#8e9bb0] font-medium block mb-2">Pindahkan ke Folder:</label>
                <div class="grid grid-cols-2 gap-2">
                  <For each={["Reading", "Read Later", "Completed", "Trash", ...customFolders()]}>
                    {(targetFolder) => (
                      <button
                        onClick={() => handleMoveNovelFolder(novel().id, targetFolder)}
                        class={`p-2 rounded-lg border text-left font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          novel().folder === targetFolder
                            ? "bg-blue-600/20 border-blue-500 text-blue-300"
                            : "bg-[#10151f] border-[#232d3f] text-[#cbd5e1] hover:bg-[#1a2332]"
                        }`}
                      >
                        <span class="truncate">{targetFolder}</span>
                        <Show when={novel().folder === targetFolder}>
                          <Check size={13} class="text-blue-400 shrink-0" />
                        </Show>
                      </button>
                    )}
                  </For>
                </div>
              </div>

              {/* Quick Actions */}
              <div class="space-y-2 pt-2 border-t border-[#232d3f]">
                <button
                  onClick={() => handleMarkAsCompleted(novel())}
                  class="w-full py-2 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CheckCircle size={14} />
                  <span>Tandai Sudah Tamat (100%)</span>
                </button>

                <button
                  onClick={() => handleResetProgress(novel())}
                  class="w-full py-2 px-3 rounded-lg bg-[#10151f] hover:bg-[#1a2332] text-slate-300 border border-[#232d3f] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw size={14} />
                  <span>Reset Progres ke Bab 1</span>
                </button>

                <button
                  onClick={() => handleRemoveFromLibrary(novel().id)}
                  class="w-full py-2 px-3 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 size={14} />
                  <span>Hapus dari Rak Perpustakaan</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Show>

      {/* ========================================================
          MODAL 4: BATCH MOVE FOLDER MODAL
         ======================================================== */}
      <Show when={isBatchFolderModalOpen()}>
        <div
          class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsBatchFolderModalOpen(false)}
        >
          <div
            class="w-full max-w-sm bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-2xl space-y-4 text-xs m-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <span class="font-bold text-sm text-white">
                Pindahkan {selectedNovelIds().length} Novel
              </span>
              <button
                onClick={() => setIsBatchFolderModalOpen(false)}
                class="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div class="space-y-1.5">
              <For each={["Reading", "Read Later", "Completed", "Trash", ...customFolders()]}>
                {(f) => (
                  <button
                    onClick={() => handleBatchMoveFolder(f)}
                    class="w-full p-2.5 rounded-lg bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-left text-white font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span>📁 {f}</span>
                    <ChevronRight size={14} class="text-slate-400" />
                  </button>
                )}
              </For>
            </div>
          </div>
        </div>
      </Show>

      {/* ========================================================
          MODAL 5: CURATED COLLECTION DETAIL MODAL
         ======================================================== */}
      <Show when={selectedCollectionDetail()}>
        {(col) => (
          <div
            class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setSelectedCollectionDetail(null)}
          >
            <div
              class="w-full max-w-lg bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-2xl space-y-4 text-xs m-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
                <div>
                  <h3 class="font-bold text-sm text-white">{col().name}</h3>
                  <span class="text-[11px] text-slate-400">Oleh {col().creator}</span>
                </div>
                <button
                  onClick={() => setSelectedCollectionDetail(null)}
                  class="text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <p class="text-slate-300 text-xs leading-relaxed">{col().description}</p>

              <div class="space-y-2">
                <span class="font-semibold text-white block">Novel dalam Koleksi:</span>
                <div class="space-y-2 max-h-56 overflow-y-auto pr-1">
                  <For each={novels().slice(0, 4)}>
                    {(novel) => (
                      <div class="p-2.5 rounded-lg bg-[#10151f] border border-[#232d3f] flex items-center justify-between">
                        <div class="flex items-center gap-2.5 min-w-0">
                          <img
                            src={novel.cover}
                            alt={novel.title}
                            class="w-8 h-11 object-cover rounded shrink-0"
                          />
                          <span class="text-white font-semibold truncate text-xs">{novel.title}</span>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedCollectionDetail(null);
                            handleContinue(novel);
                          }}
                          class="px-2.5 py-1 rounded bg-blue-600/20 text-blue-300 border border-blue-500/30 font-semibold cursor-pointer hover:bg-blue-600/30"
                        >
                          Baca
                        </button>
                      </div>
                    )}
                  </For>
                </div>
              </div>

              <div class="flex justify-between items-center pt-2 border-t border-[#232d3f]">
                <button
                  onClick={() => toggleFollowCollection(col().id)}
                  class={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    followedFolderIds().includes(col().id)
                      ? "bg-pink-600/20 border-pink-500/40 text-pink-300"
                      : "bg-[#10151f] border-[#232d3f] text-white hover:bg-[#1f293b]"
                  }`}
                >
                  {followedFolderIds().includes(col().id) ? "✓ Diikuti" : "+ Ikuti Koleksi Ini"}
                </button>
                <button
                  onClick={() => setSelectedCollectionDetail(null)}
                  class="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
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
