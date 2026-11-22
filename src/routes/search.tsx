import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels } from "../services/api";
import { NovelCard } from "../components/NovelCard";
import { Search } from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/search")({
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
      title="Memuat Pencarian"
      subtitle="Menyiapkan indeks pencarian dan filter novel..."
    />
  ),
  component: SearchComponent,
});

function SearchComponent() {
  const [searchName, setSearchName] = createSignal("");
  const [descOnly, setDescOnly] = createSignal(false);
  const [sortBy, setSortBy] = createSignal("Date Added");
  const [sortOrder, setSortOrder] = createSignal<"Descending" | "Ascending">("Descending");
  const [statusFilter, setStatusFilter] = createSignal("All");
  const [releaseStatus, setReleaseStatus] = createSignal("All");
  const [chapterType, setChapterType] = createSignal("Chapter");
  const [chapterBound, setChapterBound] = createSignal("Min");
  const [chapterCount, setChapterCount] = createSignal("Any Chapters");
  const [addedAge, setAddedAge] = createSignal("All");
  const [minRating, setMinRating] = createSignal("Any");
  const [minReviews, setMinReviews] = createSignal("Any");

  const [genreLogic, setGenreLogic] = createSignal<"AND" | "OR">("OR");
  const [selectedGenres, setSelectedGenres] = createSignal<string[]>([]);
  const [tagLogic, setTagLogic] = createSignal<"AND" | "OR">("AND");
  const [selectedTag, setSelectedTag] = createSignal("");
  const [excludedTag, setExcludedTag] = createSignal("");

  // Exact 2 columns of genres from Screenshot 2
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
  };

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));

  const novels = () => novelsQuery.data || [];

  const filteredNovels = () => {
    return novels().filter((novel) => {
      // Name filter
      if (searchName()) {
        const query = searchName().toLowerCase();
        const matchesTitle = (novel.title || "").toLowerCase().includes(query);
        const matchesRaw = (novel.rawTitle || "").toLowerCase().includes(query);
        const matchesDesc = descOnly() && (novel.synopsis || "").toLowerCase().includes(query);
        if (!matchesTitle && !matchesRaw && !matchesDesc) return false;
      }

      // Status filter
      if (statusFilter() !== "All") {
        if (statusFilter() === "Ongoing" && novel.status !== "Ongoing") return false;
        if (statusFilter() === "Completed" && novel.status !== "Completed") return false;
        if (statusFilter() === "Hiatus" && novel.status !== "Hiatus") return false;
        if (statusFilter() === "Dropped" && novel.status !== "Dropped") return false;
      }

      // Rating filter
      if (minRating() !== "Any") {
        const threshold = parseFloat(minRating());
        if (novel.rating < threshold) return false;
      }

      // Genre filter
      if (selectedGenres().length > 0) {
        if (genreLogic() === "AND") {
          const hasAll = selectedGenres().every((g) => novel.tags.includes(g));
          if (!hasAll) return false;
        } else {
          const hasAny = selectedGenres().some((g) => novel.tags.includes(g));
          if (!hasAny) return false;
        }
      }

      // Exclude Tag
      if (excludedTag()) {
        if (novel.tags.includes(excludedTag())) return false;
      }

      return true;
    });
  };

  return (
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-16">
      {/* Left Advance Filter Panel (Exact from Screenshot 1 & 2) */}
      <aside class="lg:col-span-4 bg-[#151c27] border border-[#232d3f] rounded-xl p-4 sm:p-5 space-y-4 text-xs shadow-sm">
        {/* Header Title */}
        <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3 text-white font-bold text-sm">
          <Search size={16} class="text-blue-400" />
          <span>Search Novels</span>
        </div>

        {/* Search Name Input with 'Search' inside */}
        <div class="space-y-1.5">
          <div class="flex items-center bg-[#10151f] border border-[#232d3f] rounded-lg overflow-hidden p-1">
            <button class="bg-[#1c283c] hover:bg-[#253650] border border-[#2d3a4f] text-[#cbd5e1] hover:text-white px-3 py-1 rounded font-semibold text-xs transition-colors">
              Search
            </button>
            <input
              type="text"
              placeholder="Novel Name or Raw Name"
              value={searchName()}
              onInput={(e) => setSearchName(e.currentTarget.value)}
              class="flex-1 bg-transparent px-3 py-1 text-[#f1f5f9] placeholder-[#64748b] focus:outline-none text-xs"
            />
          </div>

          {/* Description Search Only Checkbox */}
          <label class="flex items-center gap-2 text-[#94a3b8] hover:text-white cursor-pointer pt-1 text-[11px]">
            <input
              type="checkbox"
              checked={descOnly()}
              onChange={(e) => setDescOnly(e.currentTarget.checked)}
              class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600"
            />
            <span>Description Search Only</span>
          </label>
        </div>

        {/* Urutkan & Urutan Row (Screenshot 1) */}
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Sort By</label>
            <select
              value={sortBy()}
              onChange={(e) => setSortBy(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none focus:border-blue-500"
            >
              <option>Date Added</option>
              <option>Rating</option>
              <option>Total Chapters</option>
              <option>Readers</option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Sort Order</label>
            <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5">
              <button
                onClick={() => setSortOrder("Descending")}
                class={`flex-1 py-1 text-center rounded text-[11px] font-medium transition-colors ${
                  sortOrder() === "Descending" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                Descending
              </button>
              <button
                onClick={() => setSortOrder("Ascending")}
                class={`flex-1 py-1 text-center rounded text-[11px] font-medium transition-colors ${
                  sortOrder() === "Ascending" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                Ascending
              </button>
            </div>
          </div>
        </div>

        {/* Status (All, Ongoing, Completed, Hiatus, Dropped) */}
        <div class="space-y-1.5">
          <label class="text-[#94a3b8] font-medium block text-[11px]">Status</label>
          <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5 overflow-x-auto text-[11px]">
            <For each={["All", "Ongoing", "Completed", "Hiatus", "Dropped"]}>
              {(status) => (
                <button
                  onClick={() => setStatusFilter(status)}
                  class={`flex-1 min-w-[50px] py-1 text-center rounded font-medium transition-colors whitespace-nowrap ${
                    statusFilter() === status
                      ? "bg-[#1c283c] text-white"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  {status}
                </button>
              )}
            </For>
          </div>
        </div>

        {/* Status Rilis (All, Released, In Voting) */}
        <div class="space-y-1.5">
          <label class="text-[#94a3b8] font-medium block text-[11px]">Release Status</label>
          <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5 text-[11px]">
            <For each={["All", "Released", "In Voting"]}>
              {(status) => (
                <button
                  onClick={() => setReleaseStatus(status)}
                  class={`flex-1 py-1 text-center rounded font-medium transition-colors ${
                    releaseStatus() === status
                      ? "bg-[#1c283c] text-white"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  {status}
                </button>
              )}
            </For>
          </div>
        </div>

        {/* Bab/Karakter/Buka Kunci (3 inline dropdowns) */}
        <div class="space-y-1.5">
          <label class="text-[#94a3b8] font-medium block text-[11px]">Chapters & Length</label>
          <div class="grid grid-cols-3 gap-1.5">
            <select
              value={chapterType()}
              onChange={(e) => setChapterType(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] rounded-lg px-2 py-1.5 text-[#f1f5f9] focus:outline-none"
            >
              <option>Chapter</option>
              <option>Character</option>
            </select>
            <select
              value={chapterBound()}
              onChange={(e) => setChapterBound(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] rounded-lg px-2 py-1.5 text-[#f1f5f9] focus:outline-none"
            >
              <option>Min</option>
              <option>Max</option>
            </select>
            <select
              value={chapterCount()}
              onChange={(e) => setChapterCount(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] rounded-lg px-2 py-1.5 text-[#f1f5f9] focus:outline-none"
            >
              <option>Any Chapters</option>
              <option>50+</option>
              <option>100+</option>
              <option>300+</option>
              <option>500+</option>
            </select>
          </div>
        </div>

        {/* Added Date */}
        <div class="space-y-1.5">
          <label class="text-[#94a3b8] font-medium block text-[11px]">Added Date</label>
          <select
            value={addedAge()}
            onChange={(e) => setAddedAge(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-1.5 text-[#f1f5f9] focus:outline-none"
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
            <label class="text-[#94a3b8] font-medium block text-[11px]">Minimum Rating</label>
            <select
              value={minRating()}
              onChange={(e) => setMinRating(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none"
            >
              <option>Any</option>
              <option>4.5</option>
              <option>4.0</option>
              <option>3.5</option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="text-[#94a3b8] font-medium block text-[11px]">Minimum Reviews</label>
            <select
              value={minReviews()}
              onChange={(e) => setMinReviews(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-[#f1f5f9] focus:outline-none"
            >
              <option>Any</option>
              <option>10+</option>
              <option>50+</option>
              <option>100+</option>
            </select>
          </div>
        </div>

        {/* Genre Section (Exact from Screenshot 2) */}
        <div class="space-y-2 border-t border-[#232d3f] pt-3">
          <div class="flex items-center justify-between">
            <label class="text-[#94a3b8] font-medium text-[11px]">Genre</label>
            <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5 text-[11px]">
              <button
                onClick={() => setGenreLogic("AND")}
                class={`px-2.5 py-0.5 rounded font-medium transition-colors ${
                  genreLogic() === "AND" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                AND
              </button>
              <button
                onClick={() => setGenreLogic("OR")}
                class={`px-2.5 py-0.5 rounded font-medium transition-colors ${
                  genreLogic() === "OR" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                OR
              </button>
            </div>
          </div>

          {/* 2-Column Exact Genre Checklists (Screenshot 2) */}
          <div class="grid grid-cols-2 gap-x-2 gap-y-1 max-h-64 overflow-y-auto pr-1">
            {/* Column 1 */}
            <div class="space-y-1">
              <For each={genreCol1}>
                {(genre) => (
                  <label class="flex items-center gap-1.5 text-[#cbd5e1] hover:text-white cursor-pointer text-[11px] py-0.5 select-none">
                    <input
                      type="checkbox"
                      checked={selectedGenres().includes(genre)}
                      onChange={() => toggleGenre(genre)}
                      class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600"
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
                  <label class="flex items-center gap-1.5 text-[#cbd5e1] hover:text-white cursor-pointer text-[11px] py-0.5 select-none">
                    <input
                      type="checkbox"
                      checked={selectedGenres().includes(genre)}
                      onChange={() => toggleGenre(genre)}
                      class="w-3.5 h-3.5 rounded bg-[#10151f] border-[#232d3f] accent-blue-600"
                    />
                    <span class="truncate">{genre}</span>
                  </label>
                )}
              </For>
            </div>
          </div>
        </div>

        {/* Tag Section (Screenshot 2) */}
        <div class="space-y-1.5 border-t border-[#232d3f] pt-3">
          <div class="flex items-center justify-between">
            <label class="text-[#94a3b8] font-medium text-[11px]">Tag</label>
            <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5 text-[11px]">
              <button
                onClick={() => setTagLogic("AND")}
                class={`px-2.5 py-0.5 rounded font-medium transition-colors ${
                  tagLogic() === "AND" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                AND
              </button>
              <button
                onClick={() => setTagLogic("OR")}
                class={`px-2.5 py-0.5 rounded font-medium transition-colors ${
                  tagLogic() === "OR" ? "bg-[#1c283c] text-white" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                OR
              </button>
            </div>
          </div>
          <select
            value={selectedTag()}
            onChange={(e) => setSelectedTag(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-1.5 text-[#f1f5f9] focus:outline-none"
          >
            <option value="">Select...</option>
            <option value="Transmigration">Transmigration</option>
            <option value="Space">Space</option>
            <option value="Time Travel">Time Travel</option>
            <option value="Cheats">Cheats</option>
            <option value="Business Management">Business Management</option>
          </select>
        </div>

        {/* Tags Exclude Section (Red label from Screenshot 2) */}
        <div class="space-y-1.5">
          <label class="text-red-400 font-medium block text-[11px]">Tags Exclude</label>
          <select
            value={excludedTag()}
            onChange={(e) => setExcludedTag(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-1.5 text-[#f1f5f9] focus:outline-none"
          >
            <option value="">Select...</option>
            <option value="Tragedy">Tragedy</option>
            <option value="Smut">Smut</option>
            <option value="Harem">Harem</option>
            <option value="Horror">Horror</option>
          </select>
        </div>

        {/* Library Folders & Library Exclude (Screenshot 2) */}
        <div class="space-y-2 border-t border-[#232d3f] pt-3 text-[11px]">
          <div>
            <div class="flex items-center gap-1.5 text-[#cbd5e1] font-semibold">
              <span>Library Folders</span>
              <span class="text-xs">💬</span>
            </div>
            <p class="text-[10px] text-[#64748b]">Available for Supporters only.</p>
          </div>

          <div>
            <div class="flex items-center gap-1.5 text-red-400 font-semibold">
              <span>Library Exclude</span>
              <span class="text-xs">💬</span>
            </div>
            <p class="text-[10px] text-[#64748b]">Available for Supporters only.</p>
          </div>
        </div>

        {/* Bottom Action Buttons: Clear & Apply Filters (Screenshot 2) */}
        <div class="flex items-center justify-between pt-3 border-t border-[#232d3f] gap-3">
          <button
            onClick={handleResetFilters}
            class="px-4 py-2 rounded-lg bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-semibold text-xs transition-colors"
          >
            Clear Filters
          </button>
          <button
            onClick={() => {
              // Filters are applied reactively in filteredNovels
            }}
            class="px-4 py-2 rounded-lg bg-[#1c283c] hover:bg-[#253650] border border-[#2d3a4f] text-[#f1f5f9] font-bold text-xs transition-colors shadow-sm"
          >
            Apply Filters
          </button>
        </div>
      </aside>

      {/* Right Column: Search Results List */}
      <section class="lg:col-span-8 space-y-4">
        <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
          <div class="text-sm font-semibold text-[#cbd5e1]">
            Found <span class="text-blue-400 font-bold">{filteredNovels().length}</span> Novels
          </div>
          <div class="text-xs text-[#64748b]">
            Showing active filter results
          </div>
        </div>

        <div class="space-y-4">
          <For each={filteredNovels()}>
            {(novel) => <NovelCard novel={novel} />}
          </For>
        </div>
      </section>
    </div>
  );
}
