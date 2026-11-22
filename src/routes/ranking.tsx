import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, For } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels, Novel } from "../services/api";
import {
  BarChart,
  Trophy,
  Crown,
  Flame,
  Star,
  Eye,
  Users,
  Apple,
  TrendingUp,
  ChevronRight,
  BookOpen,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/ranking")({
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
      title="Memuat Papan Peringkat"
      subtitle="Menghitung statistik skor, voting, dan popularitas novel..."
    />
  ),
  component: RankingComponent,
});

function RankingComponent() {
  const navigate = useNavigate();

  const [timeframe, setTimeframe] = createSignal<"daily" | "weekly" | "monthly" | "allTime">(
    "weekly",
  );
  const [metric, setMetric] = createSignal<"popular" | "rating" | "apple">("popular");

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  // Sorted novels based on criteria
  const rankedNovels = () => {
    return [...novels()].sort((a, b) => {
      if (metric() === "rating") return b.rating - a.rating;
      if (metric() === "apple") return b.gems - a.gems;
      return Number(b.views) - Number(a.views);
    });
  };

  const top3 = () => rankedNovels().slice(0, 3);
  const restNovels = () => rankedNovels().slice(3);

  return (
    <div class="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <Trophy size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Novel Rankings & Charts
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Most popular, highest rated, and trending web novels on Autheria
          </p>
        </div>

        {/* Timeframe Selector Pills */}
        <div class="flex items-center bg-[#10151f] border border-[#232d3f] p-1 rounded-xl">
          <button
            onClick={() => setTimeframe("daily")}
            class={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              timeframe() === "daily" ? "bg-[#1f293b] text-white shadow-sm" : "text-[#94a3b8]"
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setTimeframe("weekly")}
            class={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              timeframe() === "weekly" ? "bg-[#1f293b] text-white shadow-sm" : "text-[#94a3b8]"
            }`}
          >
            Weekly
          </button>
          <button
            onClick={() => setTimeframe("monthly")}
            class={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              timeframe() === "monthly" ? "bg-[#1f293b] text-white shadow-sm" : "text-[#94a3b8]"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setTimeframe("allTime")}
            class={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              timeframe() === "allTime" ? "bg-[#1f293b] text-white shadow-sm" : "text-[#94a3b8]"
            }`}
          >
            All-Time
          </button>
        </div>
      </div>

      {/* Metric Category Tabs */}
      <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3">
        <button
          onClick={() => setMetric("popular")}
          class={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            metric() === "popular"
              ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <Flame size={14} />
          <span>Most Popular (Views)</span>
        </button>

        <button
          onClick={() => setMetric("rating")}
          class={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            metric() === "rating"
              ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <Star size={14} />
          <span>Highest Rated</span>
        </button>

        <button
          onClick={() => setMetric("apple")}
          class={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            metric() === "apple"
              ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <Apple size={14} />
          <span>Most Apples (Support)</span>
        </button>
      </div>

      {/* Top 3 Podium Cards */}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <For each={top3()}>
          {(novel, idx) => {
            const rank = () => idx() + 1;
            const rankStyle = () => {
              if (rank() === 1) {
                return {
                  badge: "bg-linear-to-r from-amber-400 to-amber-600 text-black",
                  border: "border-amber-500/50 shadow-amber-500/10",
                  crown: "text-amber-400",
                };
              }
              if (rank() === 2) {
                return {
                  badge: "bg-linear-to-r from-slate-200 to-slate-400 text-black",
                  border: "border-slate-400/40 shadow-slate-400/5",
                  crown: "text-slate-300",
                };
              }
              return {
                badge: "bg-linear-to-r from-amber-700 to-amber-900 text-white",
                border: "border-amber-700/40 shadow-amber-700/5",
                crown: "text-amber-600",
              };
            };

            return (
              <div
                onClick={() =>
                  navigate({ to: `/novel/${novel.id}` as any })
                }
                class={`bg-[#161c27] border ${rankStyle().border} rounded-2xl p-5 shadow-xl relative overflow-hidden flex flex-col justify-between group cursor-pointer hover:-translate-y-1 transition-transform`}
              >
                <div>
                  <div class="flex items-center justify-between mb-3">
                    <span
                      class={`w-8 h-8 rounded-xl font-black text-sm flex items-center justify-center shadow-md ${rankStyle().badge}`}
                    >
                      #{rank()}
                    </span>
                    <Crown size={22} class={rankStyle().crown} />
                  </div>

                  <div class="flex gap-3.5 mb-3">
                    <img
                      src={novel.cover}
                      alt={novel.title}
                      class="w-20 h-28 object-cover rounded-xl shadow-md shrink-0 group-hover:scale-105 transition-transform"
                    />
                    <div class="flex-1 min-w-0">
                      <h3 class="text-sm font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-2">
                        {novel.title}
                      </h3>
                      <div class="text-[11px] text-[#94a3b8] truncate mt-0.5">
                        {novel.rawTitle}
                      </div>
                      <div class="flex items-center gap-1.5 text-xs text-amber-400 font-bold mt-2">
                        <Star size={13} class="fill-amber-400" />
                        <span>{novel.rating}</span>
                        <span class="text-[#64748b] font-normal text-[11px]">
                          ({novel.chapters} Chs)
                        </span>
                      </div>
                    </div>
                  </div>

                  <p class="text-xs text-[#94a3b8] line-clamp-2 leading-relaxed">
                    {novel.synopsis}
                  </p>
                </div>

                <div class="mt-4 pt-3 border-t border-[#232d3f] flex items-center justify-between text-xs">
                  <span class="text-[#64748b]">
                    {metric() === "apple"
                      ? `${novel.gems} Apple`
                      : `${Number(novel.views).toLocaleString()} Views`}
                  </span>
                  <span class="text-blue-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    View Novel <ChevronRight size={13} />
                  </span>
                </div>
              </div>
            );
          }}
        </For>
      </div>

      {/* Rank #4 to #10 Table List */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-3">
        <h3 class="text-sm font-bold text-white mb-2">Rank #4 & Beyond</h3>
        <div class="space-y-2">
          <For each={restNovels()}>
            {(novel, idx) => {
              const rankNum = idx() + 4;
              return (
                <div
                  onClick={() =>
                    navigate({ to: `/novel/${novel.id}` as any })
                  }
                  class="flex items-center justify-between p-3 rounded-xl bg-[#10151f] border border-[#1e2736] hover:border-blue-500/40 transition-colors group cursor-pointer text-xs"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="w-6 h-6 rounded-md bg-[#1e293b] text-[#94a3b8] font-bold text-xs flex items-center justify-center shrink-0">
                      {rankNum}
                    </span>
                    <img
                      src={novel.cover}
                      alt={novel.title}
                      class="w-10 h-14 object-cover rounded shadow-sm shrink-0"
                    />
                    <div class="min-w-0">
                      <h4 class="font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                        {novel.title}
                      </h4>
                      <div class="text-[11px] text-[#64748b] truncate mt-0.5">
                        {novel.tags.slice(0, 3).join(" · ")}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-4 shrink-0 text-right">
                    <div class="hidden sm:block">
                      <div class="text-white font-mono font-semibold">
                        {Number(novel.views).toLocaleString()}
                      </div>
                      <div class="text-[10px] text-[#64748b]">Views</div>
                    </div>
                    <div class="flex items-center gap-1 text-amber-400 font-bold">
                      <Star size={13} class="fill-amber-400" />
                      <span>{novel.rating}</span>
                    </div>
                    <ChevronRight size={15} class="text-[#64748b] group-hover:text-white" />
                  </div>
                </div>
              );
            }}
          </For>
        </div>
      </div>
    </div>
  );
}
