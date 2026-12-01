import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show, createMemo, createEffect } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels, Novel } from "../services/api";
import { NovelCard } from "../components/NovelCard";
import { NovelGridCard } from "../components/NovelGridCard";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  LayoutGrid,
  List,
  Filter,
  Check,
  ChevronDown,
  Sparkles,
  BookOpen,
  Calendar,
  Star,
  Users,
  AlertCircle,
  Clock,
  Layers,
  ArrowUpDown,
} from "lucide-solid";
import { LoadingModal } from "../components/LoadingModal";

interface SearchParams {
  q?: string;
  name?: string;
  genre?: string;
  status?: string;
  sortBy?: string;
  order?: "Descending" | "Ascending";
}

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    q: typeof search.q === "string" ? search.q : typeof search.name === "string" ? search.name : "",
    name: typeof search.name === "string" ? search.name : "",
    genre: typeof search.genre === "string" ? search.genre : "",
    status: typeof search.status === "string" ? search.status : "",
    sortBy: typeof search.sortBy === "string" ? search.sortBy : "",
    order: search.order === "Ascending" ? "Ascending" : "Descending",
  }),
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await context.queryClient.ensureQueryData({
        queryKey: ["novels"],
        queryFn: getNovels,
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Pencarian Lanjutan"
      subtitle="Menyiapkan indeks pencarian, filter katalog, dan novel..."
    />
  ),
  component: SearchComponent,
});

function SearchComponent() {
  const searchParams = Route.useSearch();

  // Helper to read initial parameters from URL or router search
  const getInitialParam = (key: string, fallback: string = ""): string => {
    if (typeof window !== "undefined") {
      const url = new URLSearchParams(window.location.search);
      const val = url.get(key);
      if (val !== null) return val;
    }
    const fromRouter = (searchParams() as any)?.[key];
    return typeof fromRouter === "string" ? fromRouter : fallback;
  };

  const [searchName, setSearchName] = createSignal(
    getInitialParam("q") || getInitialParam("name") || ""
  );
  const [descOnly, setDescOnly] = createSignal(false);
  const [sortBy, setSortBy] = createSignal(getInitialParam("sortBy", "Date Added"));
  const [sortOrder, setSortOrder] = createSignal<"Descending" | "Ascending">(
    getInitialParam("order") === "Ascending" ? "Ascending" : "Descending"
  );
  const [statusFilter, setStatusFilter] = createSignal(getInitialParam("status", "All"));
  const [releaseStatus, setReleaseStatus] = createSignal("All");
  const [chapterType, setChapterType] = createSignal<"Chapter" | "Character">("Chapter");
  const [chapterBound, setChapterBound] = createSignal<"Min" | "Max">("Min");
  const [chapterCount, setChapterCount] = createSignal("Any Chapters");
  const [addedAge, setAddedAge] = createSignal("All");
  const [minRating, setMinRating] = createSignal("Any");
  const [minReviews, setMinReviews] = createSignal("Any");

  const [genreLogic, setGenreLogic] = createSignal<"AND" | "OR">("OR");
  const [selectedGenres, setSelectedGenres] = createSignal<string[]>(
    getInitialParam("genre")
      ? getInitialParam("genre").split(",").map((s) => s.trim()).filter(Boolean)
      : []
  );
  const [tagLogic, setTagLogic] = createSignal<"AND" | "OR">("AND");
  const [selectedTag, setSelectedTag] = createSignal("");
  const [excludedTag, setExcludedTag] = createSignal("");

  const [viewMode, setViewMode] = createSignal<"list" | "grid">("list");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = createSignal(false);

  // Sync state if URL changes externally
  createEffect(() => {
    const q = searchParams()?.q || searchParams()?.name;
    if (q !== undefined && q !== searchName()) {
      setSearchName(q);
    }
    const g = searchParams()?.genre;
    if (g && selectedGenres().length === 0) {
      setSelectedGenres(g.split(",").map((s) => s.trim()).filter(Boolean));
    }
    const s = searchParams()?.status;
    if (s && s !== statusFilter()) {
      setStatusFilter(s);
    }
    const sb = searchParams()?.sortBy;
    if (sb && sb !== sortBy()) {
      setSortBy(sb);
    }
    const ord = searchParams()?.order;
    if (ord && ord !== sortOrder()) {
      setSortOrder(ord);
    }
  });

  // Exact 2 columns of genres from UI spec
  const genreCol1 = [
    "Action", "Adventure", "Drama", "Erciyuan", "Fantasy",
    "Gender-Bender", "Historical", "Josei", "Mature", "Military",
    "Psychological", "School-Life", "Seinen", "Shoujo-Ai", "Shounen-Ai",
    "Smut", "Supernatural", "Urban-Life", "Xianxia", "Yaoi",
  ];

  const genreCol2 = [
    "Adult", "Comedy", "Ecchi", "Fan-Fiction", "Game",
    "Harem", "Horror", "Martial-Arts", "Mecha", "Mystery",
    "Romance", "Sci-Fi", "Shoujo", "Shounen", "Slice-Of-Life",
    "Sports", "Tragedy", "Wuxia", "Xuanhuan", "Yuri",
  ];

  const toggleGenre = (genre: string) => {
    if (selectedGenres().includes(genre)) {
      setSelectedGenres(selectedGenres().filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres(), genre]);
    }
  };

  const handleResetFilters = () => {
    setSearchName("");
    setDescOnly(false);
    setSortBy("Date Added");
    setSortOrder("Descending");
    setStatusFilter("All");
    setReleaseStatus("All");
    setChapterType("Chapter");
    setChapterBound("Min");
    setChapterCount("Any Chapters");
    setAddedAge("All");
    setMinRating("Any");
    setMinReviews("Any");
    setGenreLogic("OR");
    setSelectedGenres([]);
    setTagLogic("AND");
    setSelectedTag("");
    setExcludedTag("");

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.search = "";
      window.history.replaceState({}, "", url.pathname);
    }
  };

  const handleApplyFilters = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams();
      if (searchName().trim()) params.set("q", searchName().trim());
      if (statusFilter() !== "All") params.set("status", statusFilter());
      if (selectedGenres().length > 0) params.set("genre", selectedGenres().join(","));
      if (sortBy() !== "Date Added") params.set("sortBy", sortBy());
      if (sortOrder() !== "Descending") params.set("order", sortOrder());

      const newUrl = `${window.location.pathname}${params.toString() ? "?" + params.toString() : ""}`;
      window.history.replaceState({}, "", newUrl);
    }

    if (window.innerWidth < 1024) {
      setIsMobileFiltersOpen(false);
      window.scrollTo({ top: 320, behavior: "smooth" });
    }
  };

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));

  const novels = () => novelsQuery.data || [];

  // Helper normalizer for consistent genre & tag matching (handles hyphens, spacing, and casing)
  const normalizeTag = (t: string) => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  // Main Comprehensive Advance Search & Filter Computation
  const filteredNovels = createMemo(() => {
    const list = novels();
    const query = searchName().trim().toLowerCase();
    const isDescOnly = descOnly();

    const filtered = list.filter((novel) => {
      // 1. Text Query Filter (Title, Raw Title, Author, Synopsis, Tags)
      if (query) {
        const titleMatch = (novel.title || "").toLowerCase().includes(query);
        const rawMatch = (novel.rawTitle || "").toLowerCase().includes(query);
        const authorStr = (
          typeof novel.author === "string"
            ? novel.author
            : `${novel.author?.raw || ""} ${novel.author?.pinyin || ""}`
        ).toLowerCase();
        const authorMatch = authorStr.includes(query);
        const synopsisMatch = (novel.synopsis || "").toLowerCase().includes(query);
        const tagsMatch =
          (novel.tags || []).some((t) => t.toLowerCase().includes(query)) ||
          (novel.genre || "").toLowerCase().includes(query);

        if (isDescOnly) {
          if (!synopsisMatch) return false;
        } else {
          if (!titleMatch && !rawMatch && !authorMatch && !synopsisMatch && !tagsMatch) {
            return false;
          }
        }
      }

      // 2. Publication Status Filter
      if (statusFilter() !== "All") {
        if ((novel.status || "").toLowerCase() !== statusFilter().toLowerCase()) {
          return false;
        }
      }

      // 3. Community Release Status Filter
      if (releaseStatus() !== "All") {
        const isVoting =
          novel.status === "In Voting" ||
          (novel as any).releaseStatus === "In Voting" ||
          Boolean((novel as any).isVoting);
        if (releaseStatus() === "In Voting" && !isVoting) return false;
        if (releaseStatus() === "Released" && isVoting) return false;
      }

      // 4. Chapters & Length Filter
      if (chapterCount() !== "Any Chapters") {
        const countThreshold = parseInt(chapterCount()) || 0;
        const isMin = chapterBound() === "Min";
        if (chapterType() === "Chapter") {
          const chapters = novel.chapters || 0;
          if (isMin && chapters < countThreshold) return false;
          if (!isMin && chapters > countThreshold) return false;
        } else {
          // Character / words count (1 chapter approx 2,000 words if wordCount omitted)
          const words = (novel as any).wordsCount || (novel.chapters || 0) * 2000;
          const wordThreshold = countThreshold * 1000;
          if (isMin && words < wordThreshold) return false;
          if (!isMin && words > wordThreshold) return false;
        }
      }

      // 5. Added Date Filter
      if (addedAge() !== "All") {
        const dateStr = (novel as any).createdAt || novel.addedDate || novel.updatedAt;
        if (dateStr) {
          const novelTime = new Date(dateStr).getTime();
          if (!isNaN(novelTime)) {
            const diffMs = Date.now() - novelTime;
            const oneDay = 24 * 3600 * 1000;
            if (addedAge() === "Past 24 Hours" && diffMs > oneDay) return false;
            if (addedAge() === "Past Week" && diffMs > 7 * oneDay) return false;
            if (addedAge() === "Past Month" && diffMs > 30 * oneDay) return false;
            if (addedAge() === "Past Year" && diffMs > 365 * oneDay) return false;
          }
        }
      }

      // 6. Minimum Rating Filter
      if (minRating() !== "Any") {
        const ratingThreshold = parseFloat(minRating());
        if (!isNaN(ratingThreshold) && (novel.rating || 0) < ratingThreshold) {
          return false;
        }
      }

      // 7. Minimum Reviews / Readers Filter
      if (minReviews() !== "Any") {
        const reviewThreshold = parseInt(minReviews()) || 0;
        const reviewsOrReaders =
          (novel as any).reviewsCount ||
          novel.readers ||
          (typeof novel.views === "number" ? novel.views : parseInt(String(novel.views)) || 0);
        if (reviewsOrReaders < reviewThreshold) return false;
      }

      // Normalized tags array for this novel
      const novelTags = [
        novel.genre || "",
        ...(novel.tags || []),
        novel.characters || "",
      ].map(normalizeTag);

      // 8. Genre Filter (with AND / OR Logic)
      if (selectedGenres().length > 0) {
        const matchesGenre = (g: string) => {
          const target = normalizeTag(g);
          return novelTags.some((t) => t.includes(target) || target.includes(t));
        };

        if (genreLogic() === "AND") {
          const hasAll = selectedGenres().every(matchesGenre);
          if (!hasAll) return false;
        } else {
          const hasAny = selectedGenres().some(matchesGenre);
          if (!hasAny) return false;
        }
      }

      // 9. Selected Tag Filter
      if (selectedTag()) {
        const target = normalizeTag(selectedTag());
        const hasTag = novelTags.some((t) => t.includes(target) || target.includes(t));
        if (!hasTag) return false;
      }

      // 10. Excluded Tag Filter
      if (excludedTag()) {
        const target = normalizeTag(excludedTag());
        const hasExcluded = novelTags.some((t) => t.includes(target) || target.includes(t));
        if (hasExcluded) return false;
      }

      return true;
    });

    // 11. Multi-Field Sorting (Date Added, Rating, Chapters, Readers)
    return filtered.sort((a, b) => {
      let diff = 0;
      if (sortBy() === "Date Added") {
        const timeA = new Date((a as any).createdAt || a.addedDate || a.updatedAt || 0).getTime() || 0;
        const timeB = new Date((b as any).createdAt || b.addedDate || b.updatedAt || 0).getTime() || 0;
        diff = timeB - timeA;
      } else if (sortBy() === "Rating") {
        diff = (b.rating || 0) - (a.rating || 0);
      } else if (sortBy() === "Total Chapters") {
        diff = (b.chapters || 0) - (a.chapters || 0);
      } else if (sortBy() === "Readers") {
        const rA = a.readers || (typeof a.views === "number" ? a.views : parseInt(String(a.views)) || 0);
        const rB = b.readers || (typeof b.views === "number" ? b.views : parseInt(String(b.views)) || 0);
        diff = rB - rA;
      }

      return sortOrder() === "Ascending" ? -diff : diff;
    });
  });

  // Active filter items for one-click removable chips
  const activeFilters = createMemo(() => {
    const list: { label: string; onRemove: () => void }[] = [];

    if (searchName().trim()) {
      list.push({
        label: `Kata Kunci: "${searchName().trim()}"`,
        onRemove: () => setSearchName(""),
      });
    }
    if (descOnly()) {
      list.push({
        label: `Hanya Sinopsis`,
        onRemove: () => setDescOnly(false),
      });
    }
    if (statusFilter() !== "All") {
      list.push({
        label: `Status: ${statusFilter()}`,
        onRemove: () => setStatusFilter("All"),
      });
    }
    if (releaseStatus() !== "All") {
      list.push({
        label: `Rilis: ${releaseStatus()}`,
        onRemove: () => setReleaseStatus("All"),
      });
    }
    if (chapterCount() !== "Any Chapters") {
      list.push({
        label: `Bab: ${chapterCount()} (${chapterBound()})`,
        onRemove: () => setChapterCount("Any Chapters"),
      });
    }
    if (addedAge() !== "All") {
      list.push({
        label: `Waktu: ${addedAge()}`,
        onRemove: () => setAddedAge("All"),
      });
    }
    if (minRating() !== "Any") {
      list.push({
        label: `Rating: ${minRating()}+`,
        onRemove: () => setMinRating("Any"),
      });
    }
    if (minReviews() !== "Any") {
      list.push({
        label: `Ulasan: ${minReviews()}`,
        onRemove: () => setMinReviews("Any"),
      });
    }
    for (const g of selectedGenres()) {
      list.push({
        label: `Genre: ${g}`,
        onRemove: () => toggleGenre(g),
      });
    }
    if (selectedTag()) {
      list.push({
        label: `Tag: ${selectedTag()}`,
        onRemove: () => setSelectedTag(""),
      });
    }
    if (excludedTag()) {
      list.push({
        label: `Kecualikan: ${excludedTag()}`,
        onRemove: () => setExcludedTag(""),
      });
    }

    return list;
  });

  return (
    <div class="space-y-5 pb-16 max-w-7xl mx-auto">
      {/* Top Header Banner */}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#151c27] border border-[#232d3f] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
            <SlidersHorizontal size={20} />
          </div>
          <div>
            <h1 class="text-lg sm:text-xl font-extrabold text-white tracking-wide">
              Pencarian Lanjutan Novel (Advanced Search)
            </h1>
            <p class="text-xs text-[#94a3b8]">
              Cari dan filter ratusan novel berdasarkan judul, genre, rating, status rilis, serta kriteria mendalam lainnya.
            </p>
          </div>
        </div>

        {/* Mobile Filter Toggle Button */}
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen())}
          class="lg:hidden flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
        >
          <Filter size={15} />
          <span>{isMobileFiltersOpen() ? "Tutup Panel Filter" : "Buka Panel Filter"}</span>
          <Show when={activeFilters().length > 0}>
            <span class="w-5 h-5 rounded-full bg-white text-blue-600 text-[10px] font-black flex items-center justify-center">
              {activeFilters().length}
            </span>
          </Show>
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================================= */}
        {/* LEFT ADVANCE FILTER PANEL                                                 */}
        {/* ========================================================================= */}
        <aside
          class={`lg:col-span-4 bg-[#151c27] border border-[#232d3f] rounded-2xl p-4 sm:p-5 space-y-4 text-xs shadow-sm ${
            isMobileFiltersOpen() ? "block" : "hidden lg:block"
          }`}
        >
          {/* Header Title & Active Count */}
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 text-white font-bold text-sm">
            <div class="flex items-center gap-2">
              <Search size={16} class="text-blue-400" />
              <span>Filter Spesifik</span>
            </div>
            <Show when={activeFilters().length > 0}>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {activeFilters().length} Filter Aktif
              </span>
            </Show>
          </div>

          {/* Search Name Input with Working 'Search' button & Enter trigger */}
          <div class="space-y-1.5">
            <div class="flex items-center bg-[#10151f] border border-[#232d3f] rounded-xl overflow-hidden p-1 focus-within:border-blue-500 transition-colors">
              <button
                type="button"
                onClick={handleApplyFilters}
                class="bg-[#1c283c] hover:bg-[#253650] border border-[#2d3a4f] text-[#cbd5e1] hover:text-white px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Search size={13} />
                <span>Cari</span>
              </button>
              <input
                type="text"
                placeholder="Judul novel, nama asli, atau pengarang..."
                value={searchName()}
                onInput={(e) => setSearchName(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyFilters();
                  }
                }}
                class="flex-1 bg-transparent px-3 py-1 text-[#f1f5f9] placeholder-[#64748b] focus:outline-none text-xs"
              />
              <Show when={searchName().trim().length > 0}>
                <button
                  type="button"
                  onClick={() => setSearchName("")}
                  class="text-[#64748b] hover:text-white px-2 py-1 cursor-pointer"
                  title="Hapus kata kunci"
                >
                  <X size={14} />
                </button>
              </Show>
            </div>

            {/* Description Search Only Checkbox */}
            <label class="flex items-center gap-2 text-[#94a3b8] hover:text-white cursor-pointer pt-1 text-[11px] select-none">
              <input
                type="checkbox"
                checked={descOnly()}
                onChange={(e) => setDescOnly(e.currentTarget.checked)}
                class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600 cursor-pointer"
              />
              <span>Cari Khusus Pada Sinopsis Saja (Description Search Only)</span>
            </label>
          </div>

          {/* Sort By & Sort Order Row */}
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-[#94a3b8] font-medium block text-[11px]">Urutkan Berdasarkan</label>
              <select
                value={sortBy()}
                onChange={(e) => setSortBy(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option>Date Added</option>
                <option>Rating</option>
                <option>Total Chapters</option>
                <option>Readers</option>
              </select>
            </div>

            <div class="space-y-1">
              <label class="text-[#94a3b8] font-medium block text-[11px]">Arah Urutan</label>
              <div class="flex bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setSortOrder("Descending")}
                  class={`flex-1 py-1.5 text-center rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    sortOrder() === "Descending"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  Descending
                </button>
                <button
                  type="button"
                  onClick={() => setSortOrder("Ascending")}
                  class={`flex-1 py-1.5 text-center rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    sortOrder() === "Ascending"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  Ascending
                </button>
              </div>
            </div>
          </div>

          {/* Publication Status (All, Ongoing, Completed, Hiatus, Dropped) */}
          <div class="space-y-1.5">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Status Publikasi</label>
            <div class="flex bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5 overflow-x-auto text-[11px]">
              <For each={["All", "Ongoing", "Completed", "Hiatus", "Dropped"]}>
                {(status) => (
                  <button
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    class={`flex-1 min-w-[50px] py-1.5 text-center rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                      statusFilter().toLowerCase() === status.toLowerCase()
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                    }`}
                  >
                    {status}
                  </button>
                )}
              </For>
            </div>
          </div>

          {/* Release Status (All, Released, In Voting) */}
          <div class="space-y-1.5">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Status Rilis Komunitas</label>
            <div class="flex bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5 text-[11px]">
              <For each={["All", "Released", "In Voting"]}>
                {(status) => (
                  <button
                    type="button"
                    onClick={() => setReleaseStatus(status)}
                    class={`flex-1 py-1.5 text-center rounded-lg font-bold transition-all cursor-pointer ${
                      releaseStatus() === status
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                    }`}
                  >
                    {status}
                  </button>
                )}
              </For>
            </div>
          </div>

          {/* Chapters & Length (Type, Bound, Count) */}
          <div class="space-y-1.5">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Jumlah Bab & Panjang Naskah</label>
            <div class="grid grid-cols-3 gap-1.5">
              <select
                value={chapterType()}
                onChange={(e) => setChapterType(e.currentTarget.value as any)}
                class="bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
              >
                <option>Chapter</option>
                <option>Character</option>
              </select>
              <select
                value={chapterBound()}
                onChange={(e) => setChapterBound(e.currentTarget.value as any)}
                class="bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
              >
                <option>Min</option>
                <option>Max</option>
              </select>
              <select
                value={chapterCount()}
                onChange={(e) => setChapterCount(e.currentTarget.value)}
                class="bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
              >
                <option>Any Chapters</option>
                <option>50+</option>
                <option>100+</option>
                <option>300+</option>
                <option>500+</option>
              </select>
            </div>
          </div>

          {/* Added Date Age */}
          <div class="space-y-1.5">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Waktu Penambahan Novel</label>
            <select
              value={addedAge()}
              onChange={(e) => setAddedAge(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
            >
              <option>All</option>
              <option>Past 24 Hours</option>
              <option>Past Week</option>
              <option>Past Month</option>
              <option>Past Year</option>
            </select>
          </div>

          {/* Minimum Rating & Minimum Reviews */}
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-[#94a3b8] font-medium block text-[11px]">Rating Minimal</label>
              <select
                value={minRating()}
                onChange={(e) => setMinRating(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
              >
                <option>Any</option>
                <option>4.5</option>
                <option>4.0</option>
                <option>3.5</option>
              </select>
            </div>

            <div class="space-y-1">
              <label class="text-[#94a3b8] font-medium block text-[11px]">Pembaca / Ulasan Minimal</label>
              <select
                value={minReviews()}
                onChange={(e) => setMinReviews(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
              >
                <option>Any</option>
                <option>10+</option>
                <option>50+</option>
                <option>100+</option>
              </select>
            </div>
          </div>

          {/* Genre Section with AND / OR Logic */}
          <div class="space-y-2 border-t border-[#232d3f] pt-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <label class="text-[#cbd5e1] font-bold text-[11px]">Pilihan Genre</label>
                <Show when={selectedGenres().length > 0}>
                  <span class="text-[10px] text-blue-400 font-bold">
                    ({selectedGenres().length} terpilih)
                  </span>
                </Show>
              </div>

              <div class="flex bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setGenreLogic("AND")}
                  class={`px-2.5 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    genreLogic() === "AND"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                  title="Semua genre yang dipilih harus cocok (AND)"
                >
                  AND
                </button>
                <button
                  type="button"
                  onClick={() => setGenreLogic("OR")}
                  class={`px-2.5 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    genreLogic() === "OR"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                  title="Salah satu genre yang dipilih cocok (OR)"
                >
                  OR
                </button>
              </div>
            </div>

            {/* 2-Column Exact Genre Checklists */}
            <div class="grid grid-cols-2 gap-x-2 gap-y-1 max-h-64 overflow-y-auto pr-1 p-1 bg-[#10151f]/60 rounded-xl border border-[#232d3f]/60">
              {/* Column 1 */}
              <div class="space-y-1">
                <For each={genreCol1}>
                  {(genre) => (
                    <label class="flex items-center gap-1.5 text-[#cbd5e1] hover:text-white cursor-pointer text-[11px] py-0.5 select-none hover:bg-white/5 rounded px-1 transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedGenres().includes(genre)}
                        onChange={() => toggleGenre(genre)}
                        class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600 cursor-pointer"
                      />
                      <span class="truncate">{genre}</span>
                    </label>
                  )}
                </For>
              </div>

              {/* Column 2 */}
              <div class="space-y-1">
                <For each={genreCol2}>
                  {(genre) => (
                    <label class="flex items-center gap-1.5 text-[#cbd5e1] hover:text-white cursor-pointer text-[11px] py-0.5 select-none hover:bg-white/5 rounded px-1 transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedGenres().includes(genre)}
                        onChange={() => toggleGenre(genre)}
                        class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600 cursor-pointer"
                      />
                      <span class="truncate">{genre}</span>
                    </label>
                  )}
                </For>
              </div>
            </div>
          </div>

          {/* Tag Filter Section */}
          <div class="space-y-1.5 border-t border-[#232d3f] pt-3">
            <div class="flex items-center justify-between">
              <label class="text-[#cbd5e1] font-bold text-[11px]">Tag Tematik Tambahan</label>
              <div class="flex bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setTagLogic("AND")}
                  class={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    tagLogic() === "AND" ? "bg-blue-600 text-white" : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  AND
                </button>
                <button
                  type="button"
                  onClick={() => setTagLogic("OR")}
                  class={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    tagLogic() === "OR" ? "bg-blue-600 text-white" : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  OR
                </button>
              </div>
            </div>
            <select
              value={selectedTag()}
              onChange={(e) => setSelectedTag(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-1.5 text-[#f1f5f9] focus:outline-none cursor-pointer"
            >
              <option value="">Pilih Tag Spesifik...</option>
              <option value="Transmigration">Transmigration</option>
              <option value="Space">Space</option>
              <option value="Time Travel">Time Travel</option>
              <option value="Cheats">Cheats</option>
              <option value="Business Management">Business Management</option>
              <option value="System">System</option>
              <option value="Reincarnation">Reincarnation</option>
              <option value="Cultivation">Cultivation</option>
            </select>
          </div>

          {/* Tags Exclude Section (Red label) */}
          <div class="space-y-1.5">
            <label class="text-rose-400 font-bold block text-[11px]">Kecualikan Tag (Tags Exclude)</label>
            <select
              value={excludedTag()}
              onChange={(e) => setExcludedTag(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-rose-500/30 rounded-xl px-3 py-1.5 text-rose-200 focus:outline-none focus:border-rose-500 cursor-pointer"
            >
              <option value="">Tidak ada yang dikecualikan...</option>
              <option value="Tragedy">Tragedy</option>
              <option value="Smut">Smut</option>
              <option value="Harem">Harem</option>
              <option value="Horror">Horror</option>
            </select>
          </div>

          {/* Bottom Action Buttons: Clear & Apply Filters */}
          <div class="flex items-center justify-between pt-3 border-t border-[#232d3f] gap-3">
            <button
              type="button"
              onClick={handleResetFilters}
              class="px-4 py-2.5 rounded-xl bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
            <button
              type="button"
              onClick={handleApplyFilters}
              class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/25 cursor-pointer flex items-center gap-1.5"
            >
              <Check size={14} />
              <span>Terapkan Filter</span>
            </button>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: SEARCH RESULTS LIST & ACTIVE CHIPS                          */}
        {/* ========================================================================= */}
        <section class="lg:col-span-8 space-y-4">
          {/* Active Filter Chips Bar */}
          <Show when={activeFilters().length > 0}>
            <div class="p-3 bg-[#151c27] border border-[#232d3f] rounded-2xl space-y-2">
              <div class="flex items-center justify-between text-xs text-[#94a3b8]">
                <div class="flex items-center gap-1.5 font-bold text-[#cbd5e1]">
                  <Sparkles size={13} class="text-blue-400" />
                  <span>Kriteria Pencarian Aktif ({activeFilters().length}):</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  class="text-[11px] text-rose-400 hover:text-rose-300 font-semibold cursor-pointer transition-colors"
                >
                  Hapus Semua
                </button>
              </div>

              <div class="flex flex-wrap gap-1.5 pt-1">
                <For each={activeFilters()}>
                  {(filter) => (
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-blue-500/10 border border-blue-500/30 text-blue-300">
                      <span>{filter.label}</span>
                      <button
                        type="button"
                        onClick={filter.onRemove}
                        class="hover:text-white text-blue-400 cursor-pointer"
                        title="Hapus filter ini"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                </For>
              </div>
            </div>
          </Show>

          {/* Results Summary & View Mode Toggles */}
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 flex-wrap gap-2">
            <div class="text-sm font-semibold text-[#cbd5e1] flex items-center gap-2">
              <span>Ditemukan</span>
              <span class="px-2 py-0.5 rounded-full bg-blue-600/20 text-blue-400 font-mono font-bold text-xs border border-blue-500/30">
                {filteredNovels().length}
              </span>
              <span>Novel</span>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-xs text-[#64748b] hidden sm:inline">
                Urutan: <strong class="text-[#cbd5e1]">{sortBy()} ({sortOrder()})</strong>
              </span>

              {/* View Switcher: List vs Grid */}
              <div class="flex items-center bg-[#10151f] border border-[#232d3f] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  class={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode() === "list"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                  title="Tampilan Rinci (List)"
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  class={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode() === "grid"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                  title="Tampilan Kisi (Grid)"
                >
                  <LayoutGrid size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Results Rendering */}
          <Show
            when={filteredNovels().length > 0}
            fallback={
              <div class="bg-[#151c27] border border-[#232d3f] rounded-2xl p-8 sm:p-12 text-center space-y-4 shadow-sm">
                <div class="w-14 h-14 rounded-2xl bg-[#1e2736] border border-[#2d3a4f] text-[#64748b] flex items-center justify-center mx-auto">
                  <AlertCircle size={28} />
                </div>
                <div class="space-y-1">
                  <h3 class="text-base sm:text-lg font-bold text-white">
                    Tidak ada novel yang cocok
                  </h3>
                  <p class="text-xs text-[#94a3b8] max-w-md mx-auto leading-relaxed">
                    Tidak ada judul novel yang memenuhi seluruh kriteria pencarian dan kombinasi filter Anda saat ini.
                  </p>
                </div>
                <div class="pt-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <RotateCcw size={14} />
                    <span>Reset Semua Filter</span>
                  </button>
                </div>
              </div>
            }
          >
            <Show
              when={viewMode() === "list"}
              fallback={
                <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  <For each={filteredNovels()}>
                    {(novel) => <NovelGridCard novel={novel} />}
                  </For>
                </div>
              }
            >
              <div class="space-y-4">
                <For each={filteredNovels()}>
                  {(novel) => <NovelCard novel={novel} />}
                </For>
              </div>
            </Show>
          </Show>
        </section>
      </div>
    </div>
  );
}
