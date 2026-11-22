import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels, Novel } from "../services/api";
import {
  Sparkles,
  Heart,
  Star,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Bookmark,
  Check,
  ChevronRight,
} from "lucide-solid";

export const Route = createFileRoute("/for-you")({
  component: ForYouComponent,
});

function ForYouComponent() {
  const navigate = useNavigate();
  const [savedIds, setSavedIds] = createSignal<string[]>([]);

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  const toggleSave = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    if (savedIds().includes(id)) {
      setSavedIds(savedIds().filter((i) => i !== id));
    } else {
      setSavedIds([...savedIds(), id]);
    }
  };

  const primaryRec = () => novels()[0] || null;
  const becauseYouRead = () => novels().slice(1, 3);
  const trendingMatches = () => novels().slice(0, 3);

  return (
    <div class="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-linear-to-tr from-pink-500 to-rose-600 text-white flex items-center justify-center shadow-md">
              <Sparkles size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              For You · Personalized Selections
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Curated based on your genre preferences, reading history, and saved novels
          </p>
        </div>

        <div class="flex items-center gap-2 bg-[#10151f] border border-[#232d3f] px-3 py-1.5 rounded-xl text-xs text-[#94a3b8]">
          <span>Reader Profile:</span>
          <span class="text-white font-bold">Personalized Reading</span>
        </div>
      </div>

      {/* Featured Spotlight Card */}
      <div class="bg-linear-to-r from-blue-950/60 via-[#161c27] to-indigo-950/40 border border-blue-500/30 rounded-2xl p-6 shadow-xl space-y-4">
        <div class="flex items-center gap-2 text-xs font-bold text-blue-400">
          <Sparkles size={15} />
          <span>FEATURED RECOMMENDATION TODAY</span>
        </div>

        <Show when={primaryRec()}>
          {(rec: () => Novel) => (
            <div class="flex flex-col md:flex-row gap-5 items-start">
              <img
                src={rec().cover}
                alt={rec().title}
                class="w-32 h-44 sm:w-40 sm:h-56 object-cover rounded-xl shadow-lg shrink-0 border border-[#232d3f]"
              />

              <div class="flex-1 space-y-3">
                <div>
                  <h2
                    onClick={() =>
                      navigate({ to: `/novel/${rec().id}` as any })
                    }
                    class="text-lg sm:text-xl font-bold text-white hover:text-blue-400 cursor-pointer transition-colors leading-snug"
                  >
                    {rec().title}
                  </h2>
                  <p class="text-xs text-[#94a3b8] mt-0.5">{rec().rawTitle}</p>
                </div>

                <div class="flex items-center gap-3 text-xs text-[#94a3b8] flex-wrap">
                  <span class="flex items-center gap-1 text-amber-400 font-bold">
                    <Star size={13} class="fill-amber-400" />
                    {rec().rating}
                  </span>
                  <span>·</span>
                  <span>{rec().chapters} Chs</span>
                  <span>·</span>
                  <span>{rec().status}</span>
                </div>

                <p class="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed line-clamp-3">
                  {rec().synopsis}
                </p>

                <div class="flex items-center gap-3 pt-2">
                  <button
                    onClick={() =>
                      navigate({ to: `/read/${rec().id}` as any })
                    }
                    class="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <span>Start Reading</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    onClick={(e) => toggleSave(rec().id, e)}
                    class={`px-4 py-2 border rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      savedIds().includes(rec().id)
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                        : "bg-[#10151f] hover:bg-[#1f293b] text-[#94a3b8] hover:text-white border-[#232d3f]"
                    }`}
                  >
                    <Bookmark size={13} />
                    <span>
                      {savedIds().includes(rec().id) ? "Saved in Library" : "Save"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </Show>
      </div>

      {/* Section 2: Because you enjoy */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <TrendingUp size={16} class="text-pink-400" />
            <h3 class="text-sm font-bold text-white">
              Because You Enjoy Historical Settings & Witty Protagonists
            </h3>
          </div>
          <span class="text-xs text-[#94a3b8]">2 Related Recommendations</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <For each={becauseYouRead()}>
            {(novel) => (
              <div
                onClick={() =>
                  navigate({ to: `/novel/${novel.id}` as any })
                }
                class="flex gap-3.5 p-3.5 rounded-xl bg-[#10151f] border border-[#1e2736] hover:border-pink-500/40 transition-colors group cursor-pointer"
              >
                <img
                  src={novel.cover}
                  alt={novel.title}
                  class="w-16 h-24 object-cover rounded-lg shadow-sm shrink-0 group-hover:scale-105 transition-transform"
                />
                <div class="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h4 class="text-xs font-bold text-white group-hover:text-pink-400 line-clamp-2 transition-colors">
                      {novel.title}
                    </h4>
                    <p class="text-[11px] text-[#94a3b8] line-clamp-2 mt-1">
                      {novel.synopsis}
                    </p>
                  </div>
                  <div class="flex items-center justify-between text-[11px] text-[#64748b] mt-2">
                    <span class="text-amber-400 font-bold flex items-center gap-0.5">
                      <Star size={11} class="fill-amber-400" /> {novel.rating}
                    </span>
                    <span class="text-pink-400 flex items-center gap-0.5 font-medium">
                      Details <ChevronRight size={11} />
                    </span>
                  </div>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>

      {/* Section 3: Trending */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-4">
        <div class="flex items-center gap-2">
          <Heart size={16} class="text-rose-400" />
          <h3 class="text-sm font-bold text-white">
            Most Saved by Xianxia Readers This Week
          </h3>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <For each={trendingMatches()}>
            {(novel) => (
              <div
                onClick={() =>
                  navigate({ to: `/novel/${novel.id}` as any })
                }
                class="p-3 rounded-xl bg-[#10151f] border border-[#1e2736] hover:border-blue-500/40 transition-colors group cursor-pointer"
              >
                <img
                  src={novel.cover}
                  alt={novel.title}
                  class="w-full h-32 object-cover rounded-lg mb-2 shadow-sm"
                />
                <h4 class="text-xs font-bold text-white group-hover:text-blue-400 truncate">
                  {novel.title}
                </h4>
                <div class="flex items-center justify-between text-[10px] text-[#64748b] mt-1">
                  <span>{novel.chapters} Chs</span>
                  <span class="text-amber-400 font-bold">★ {novel.rating}</span>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}
