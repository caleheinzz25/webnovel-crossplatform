import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show, For, createEffect } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels, Novel } from "../services/api";
import { getNovelById } from "../data/mockNovels";
import {
  Shuffle,
  Sparkles,
  BookOpen,
  Star,
  Users,
  Eye,
  ArrowRight,
  Flame,
  Check,
  RotateCw,
} from "lucide-solid";

export const Route = createFileRoute("/random")({
  component: RandomNovelComponent,
});

function RandomNovelComponent() {
  const navigate = useNavigate();

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  const [selectedNovel, setSelectedNovel] = createSignal<Novel>(
    getNovelById("where-are-magical-relics")
  );
  const [isRolling, setIsRolling] = createSignal(false);
  const [selectedGenre, setSelectedGenre] = createSignal("All");

  createEffect(() => {
    if (!selectedNovel() && novels().length > 0) {
      setSelectedNovel(novels()[0]);
    }
  });

  const genres = ["All", "Fantasy", "Action", "Romance", "Sci-Fi", "Historical"];

  const rollRandom = () => {
    setIsRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      const allNovels = novels();
      const pool =
        selectedGenre() === "All"
          ? allNovels
          : allNovels.filter((n) =>
              n.tags.some((t) => t.toLowerCase().includes(selectedGenre().toLowerCase())),
            );
      const candidates = pool.length > 0 ? pool : allNovels;
      if (candidates.length > 0) {
        const rand = candidates[Math.floor(Math.random() * candidates.length)];
        setSelectedNovel(rand);
      }
      count++;
      if (count > 6) {
        clearInterval(interval);
        setIsRolling(false);
      }
    }, 100);
  };

  return (
    <div class="space-y-6 max-w-4xl mx-auto px-4 py-4 pb-12">
      {/* Breadcrumb Navigation */}
      <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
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
          <ArrowRight size={12} />
          <span class="text-white font-semibold">Random Novel</span>
        </div>

        <button
          onClick={() => navigate({ to: "/" as any })}
          class="flex items-center gap-1.5 text-xs text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowRight size={13} class="rotate-180" />
          <span>Kembali</span>
        </button>
      </div>

      {/* Header */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl text-center space-y-3 relative overflow-hidden">
        <div class="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center mx-auto shadow-md">
          <Shuffle size={24} class={isRolling() ? "animate-spin" : ""} />
        </div>
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
            Random Novel Generator
          </h1>
          <p class="text-xs text-[#94a3b8] max-w-md mx-auto mt-1">
            Not sure what to read next? Let Autheria pick an exciting web novel for you!
          </p>
        </div>

        {/* Genre Filter */}
        <div class="flex items-center justify-center gap-1.5 flex-wrap pt-2">
          <span class="text-xs text-[#64748b] mr-1">Genre Filter:</span>
          <For each={genres}>
            {(genre) => (
              <button
                onClick={() => setSelectedGenre(genre)}
                class={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedGenre() === genre
                    ? "bg-blue-600 text-white"
                    : "bg-[#10151f] text-[#94a3b8] border border-[#232d3f] hover:text-white"
                }`}
              >
                {genre}
              </button>
            )}
          </For>
        </div>

        {/* Action Button */}
        <div class="pt-2">
          <button
            onClick={rollRandom}
            disabled={isRolling()}
            class="px-6 py-2.5 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm shadow-lg shadow-blue-500/20 transition-all cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
          >
            <RotateCw size={16} class={isRolling() ? "animate-spin" : ""} />
            <span>{isRolling() ? "Rolling Novel..." : "Roll Random Novel"}</span>
          </button>
        </div>
      </div>

      {/* Selected Random Novel Card Result */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl space-y-6">
        <div class="flex flex-col sm:flex-row gap-5">
          <img
            src={selectedNovel().cover}
            alt={selectedNovel().title}
            class="w-32 h-44 sm:w-40 sm:h-56 object-cover rounded-xl shadow-lg shrink-0 mx-auto sm:mx-0 border border-[#232d3f]"
          />

          <div class="flex-1 min-w-0 space-y-3">
            <div>
              <span class="bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[10px] font-bold px-2 py-0.5 rounded">
                {selectedNovel().status}
              </span>
              <h2 class="text-lg sm:text-xl font-bold text-white mt-1 leading-snug">
                {selectedNovel().title}
              </h2>
              <p class="text-xs text-[#94a3b8] truncate">{selectedNovel().rawTitle}</p>
            </div>

            {/* Stats */}
            <div class="flex items-center gap-3 text-xs text-[#94a3b8] flex-wrap">
              <span class="flex items-center gap-1 text-amber-400 font-bold">
                <Star size={13} class="fill-amber-400" />
                {selectedNovel().rating}
              </span>
              <span>·</span>
              <span class="flex items-center gap-1">
                <BookOpen size={13} />
                {selectedNovel().chapters} Chs
              </span>
              <span>·</span>
              <span class="flex items-center gap-1">
                <Users size={13} />
                {selectedNovel().readers} Readers
              </span>
            </div>

            {/* Tags */}
            <div class="flex items-center gap-1.5 flex-wrap">
              <For each={selectedNovel().tags}>
                {(tag) => (
                  <span class="text-[11px] px-2 py-0.5 rounded bg-[#10151f] text-[#cbd5e1] border border-[#1e2736]">
                    {tag}
                  </span>
                )}
              </For>
            </div>

            {/* Synopsis */}
            <p class="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed line-clamp-4 bg-[#10151f] p-3.5 rounded-xl border border-[#1e2736]">
              {selectedNovel().synopsis}
            </p>

            {/* Navigation buttons */}
            <div class="flex items-center gap-3 pt-2">
              <button
                onClick={() =>
                  navigate({ to: `/read/${selectedNovel().id}` as any })
                }
                class="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-md"
              >
                <span>Start Reading Ch. 1</span>
                <ArrowRight size={14} />
              </button>

              <button
                onClick={() =>
                  navigate({ to: `/novel/${selectedNovel().id}` as any })
                }
                class="px-4 py-2 bg-[#10151f] hover:bg-[#1f293b] text-[#94a3b8] hover:text-white border border-[#232d3f] font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Novel Details
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
