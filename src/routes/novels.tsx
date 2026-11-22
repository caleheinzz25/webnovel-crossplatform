import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels, Novel } from "../services/api";
import { NovelCard } from "../components/NovelCard";
import {
  BookOpen,
  Filter,
  SlidersHorizontal,
  Grid,
  List,
  Search,
  Star,
  Eye,
  Users,
  ChevronDown,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/novels")({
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
      title="Memuat Katalog Novel"
      subtitle="Menghubungkan ke database dan menyiapkan novel terbaru..."
    />
  ),
  component: NovelsCatalogComponent,
});

function NovelsCatalogComponent() {
  const navigate = useNavigate();

  // State
  const [selectedGenre, setSelectedGenre] = createSignal("All");
  const [selectedStatus, setSelectedStatus] = createSignal("All");
  const [sortBy, setSortBy] = createSignal("popular");
  const [searchQuery, setSearchQuery] = createSignal("");
  const [viewMode, setViewMode] = createSignal<"list" | "grid">("list");

  const genres = [
    "All",
    "Action",
    "Adventure",
    "Comedy",
    "Fantasy",
    "Romance",
    "Sci-Fi",
    "Slice of Life",
    "Supernatural",
    "Historical",
  ];

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  // Filtering & Sorting
  const filteredNovels = () => {
    return novels().filter((novel) => {
      // Search filter
      const q = searchQuery().toLowerCase();
      const matchesSearch =
        !q ||
        (novel.title || "").toLowerCase().includes(q) ||
        (novel.rawTitle || "").toLowerCase().includes(q);

      // Genre filter
      const matchesGenre =
        selectedGenre() === "All" ||
        novel.tags.some((t) => t.toLowerCase().includes(selectedGenre().toLowerCase()));

      // Status filter
      const matchesStatus =
        selectedStatus() === "All" ||
        (selectedStatus() === "Ongoing" && novel.status === "Ongoing") ||
        (selectedStatus() === "Completed" && novel.status === "Completed");

      return matchesSearch && matchesGenre && matchesStatus;
    }).sort((a, b) => {
      if (sortBy() === "rating") return b.rating - a.rating;
      if (sortBy() === "chapters") return b.chapters - a.chapters;
      return Number(b.views) - Number(a.views);
    });
  };

  return (
    <div class="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <BookOpen size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Novel Catalog
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Explore the complete catalog of high-quality AI-translated web novels on Autheria
          </p>
        </div>

        {/* Search input in header */}
        <div class="relative w-full md:w-72">
          <Search size={15} class="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
          <input
            type="text"
            placeholder="Search novel title or raw..."
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#64748b] focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 shadow-sm space-y-3">
        {/* Genre Tags Bar */}
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <For each={genres}>
            {(genre) => (
              <button
                onClick={() => setSelectedGenre(genre)}
                class={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedGenre() === genre
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-[#10151f] border border-[#232d3f] text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                }`}
              >
                {genre}
              </button>
            )}
          </For>
        </div>

        {/* Secondary Filters & View Switcher */}
        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#232d3f]">
          <div class="flex items-center gap-2 flex-wrap">
            {/* Status Selector */}
            <div class="flex items-center gap-1 text-xs text-[#94a3b8]">
              <span class="text-[11px] font-semibold text-[#64748b]">Status:</span>
              <div class="flex bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5">
                <button
                  onClick={() => setSelectedStatus("All")}
                  class={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    selectedStatus() === "All" ? "bg-[#1f293b] text-white" : "text-[#94a3b8]"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setSelectedStatus("Ongoing")}
                  class={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    selectedStatus() === "Ongoing" ? "bg-[#1f293b] text-white" : "text-[#94a3b8]"
                  }`}
                >
                  Ongoing
                </button>
                <button
                  onClick={() => setSelectedStatus("Completed")}
                  class={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    selectedStatus() === "Completed" ? "bg-[#1f293b] text-white" : "text-[#94a3b8]"
                  }`}
                >
                  Completed
                </button>
              </div>
            </div>

            {/* Sort Selector */}
            <div class="flex items-center gap-1 text-xs text-[#94a3b8]">
              <span class="text-[11px] font-semibold text-[#64748b]">Sort:</span>
              <select
                value={sortBy()}
                onChange={(e) => setSortBy(e.currentTarget.value)}
                class="bg-[#10151f] border border-[#232d3f] text-white px-2.5 py-1 rounded-lg text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="chapters">Most Chapters</option>
              </select>
            </div>
          </div>

          {/* View Mode Switcher */}
          <div class="flex items-center gap-2">
            <span class="text-xs text-[#64748b] font-mono">
              {filteredNovels().length} Titles Found
            </span>
            <div class="flex items-center bg-[#10151f] border border-[#232d3f] rounded-lg p-0.5">
              <button
                onClick={() => setViewMode("list")}
                class={`p-1.5 rounded transition-colors ${
                  viewMode() === "list" ? "bg-[#1f293b] text-blue-400" : "text-[#64748b]"
                }`}
                aria-label="List View"
              >
                <List size={15} />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                class={`p-1.5 rounded transition-colors ${
                  viewMode() === "grid" ? "bg-[#1f293b] text-blue-400" : "text-[#64748b]"
                }`}
                aria-label="Grid View"
              >
                <Grid size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Novels Display Area */}
      <Show
        when={filteredNovels().length > 0}
        fallback={
          <div class="text-center py-16 bg-[#161c27] border border-[#232d3f] rounded-2xl p-8">
            <BookOpen size={40} class="mx-auto mb-3 text-[#475569] opacity-60" />
            <h3 class="text-base font-bold text-white mb-1">No Novels Found</h3>
            <p class="text-xs text-[#94a3b8]">
              Try adjusting your search query or changing active genre filters.
            </p>
          </div>
        }
      >
        <Show
          when={viewMode() === "list"}
          fallback={
            /* Grid View */
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              <For each={filteredNovels()}>
                {(novel) => (
                  <div
                    onClick={() =>
                      navigate({ to: `/novel/${novel.id}` as any })
                    }
                    class="bg-[#161c27] border border-[#232d3f] hover:border-blue-500/50 rounded-xl overflow-hidden shadow-sm transition-all duration-200 group cursor-pointer flex flex-col justify-between"
                  >
                    <div class="relative aspect-3/4 w-full overflow-hidden bg-[#10151f]">
                      <img
                        src={novel.cover}
                        alt={novel.title}
                        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <Show when={novel.rating > 0}>
                        <div class="absolute top-2 right-2 bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-400 flex items-center gap-0.5">
                          <Star size={10} class="fill-amber-400" />
                          <span>{novel.rating}</span>
                        </div>
                      </Show>
                      <div class="absolute bottom-2 left-2 bg-blue-600/90 text-white px-1.5 py-0.5 rounded text-[9px] font-bold">
                        {novel.status}
                      </div>
                    </div>
                    <div class="p-3">
                      <h3 class="text-xs font-bold text-white group-hover:text-blue-400 line-clamp-2 transition-colors mb-1">
                        {novel.title}
                      </h3>
                      <div class="flex items-center justify-between text-[10px] text-[#94a3b8] font-mono">
                        <span>{novel.chapters} Chs</span>
                        <span>{novel.readers} Readers</span>
                      </div>
                    </div>
                  </div>
                )}
              </For>
            </div>
          }
        >
          {/* List View (Signature WTR / Autheria NovelCard) */}
          <div class="space-y-4">
            <For each={filteredNovels()}>
              {(novel) => <NovelCard novel={novel} />}
            </For>
          </div>
        </Show>
      </Show>
    </div>
  );
}
