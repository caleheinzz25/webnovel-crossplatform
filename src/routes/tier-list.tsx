import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels } from "../services/api";
import {
  Layers,
  Star,
  Sparkles,
  Info,
  ChevronRight,
  Filter,
  Flame,
} from "lucide-solid";

export const Route = createFileRoute("/tier-list")({
  component: TierListComponent,
});

function TierListComponent() {
  const navigate = useNavigate();
  const [selectedGenre, setSelectedGenre] = createSignal("All");

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  const genres = ["All", "Fantasy", "Action", "Romance", "Sci-Fi", "Historical"];

  const tiers = [
    {
      tier: "S+",
      label: "Masterpiece",
      color: "bg-linear-to-r from-amber-500 to-rose-500 text-black",
      badgeColor: "border-amber-500/40 bg-amber-500/10 text-amber-400",
      description: "Exceptional storytelling, memorable character depth, and flawless translation polish.",
      novelIds: ["pampered-heiress-1960s"],
    },
    {
      tier: "S",
      label: "Highly Recommended",
      color: "bg-linear-to-r from-purple-500 to-indigo-500 text-white",
      badgeColor: "border-purple-500/40 bg-purple-500/10 text-purple-400",
      description: "Riveting narrative, high consistency, and a must-read for genre enthusiasts.",
      novelIds: ["witcher-dragonborn-skyrim"],
    },
    {
      tier: "A",
      label: "Great & Entertaining",
      color: "bg-linear-to-r from-blue-500 to-cyan-500 text-white",
      badgeColor: "border-blue-500/40 bg-blue-500/10 text-blue-400",
      description: "Compelling plot with strong pacing and solid world-building.",
      novelIds: ["where-are-magical-relics"],
    },
    {
      tier: "B",
      label: "Worth Reading",
      color: "bg-linear-to-r from-emerald-600 to-teal-700 text-white",
      badgeColor: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
      description: "Great for leisure reading with casual themes or light action.",
      novelIds: [],
    },
  ];

  return (
    <div class="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
              <Layers size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Autheria Community Tier List
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Novel quality ranking based on reader consensus, ratings, and sustained popularity
          </p>
        </div>

        {/* Genre Selector */}
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <For each={genres}>
            {(genre) => (
              <button
                onClick={() => setSelectedGenre(genre)}
                class={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedGenre() === genre
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-[#10151f] border border-[#232d3f] text-[#94a3b8] hover:text-white"
                }`}
              >
                {genre}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* Tier Rows */}
      <div class="space-y-4">
        <For each={tiers}>
          {(tierItem) => {
            const novelsInTier = () =>
              novels().filter(
                (n) =>
                  tierItem.novelIds.includes(n.id) &&
                  (selectedGenre() === "All" ||
                    n.tags.some((t) =>
                      t.toLowerCase().includes(selectedGenre().toLowerCase()),
                    )),
              );

            return (
              <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl overflow-hidden shadow-sm">
                <div class="flex flex-col sm:flex-row items-stretch">
                  {/* Tier Label Box */}
                  <div
                    class={`w-full sm:w-28 shrink-0 flex flex-col items-center justify-center p-4 sm:p-6 text-center ${tierItem.color}`}
                  >
                    <span class="text-3xl sm:text-4xl font-black tracking-tight">
                      {tierItem.tier}
                    </span>
                    <span class="text-[10px] font-bold uppercase tracking-wider mt-1 opacity-90">
                      {tierItem.label}
                    </span>
                  </div>

                  {/* Novels Container */}
                  <div class="flex-1 p-4 sm:p-5 flex flex-col justify-between">
                    <p class="text-[11px] text-[#94a3b8] mb-3">{tierItem.description}</p>

                    <Show
                      when={novelsInTier().length > 0}
                      fallback={
                        <div class="py-6 text-center text-xs text-[#64748b] bg-[#10151f] rounded-xl border border-[#1e2736]">
                          No novels in this tier for the selected genre filter.
                        </div>
                      }
                    >
                      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        <For each={novelsInTier()}>
                          {(novel) => (
                            <div
                              onClick={() =>
                                navigate({ to: `/novel/${novel.id}` as any })
                              }
                              class="flex gap-3 p-2.5 rounded-xl bg-[#10151f] border border-[#1e2736] hover:border-purple-500/40 transition-colors group cursor-pointer"
                            >
                              <img
                                src={novel.cover}
                                alt={novel.title}
                                class="w-14 h-20 object-cover rounded-lg shadow-sm shrink-0 group-hover:scale-105 transition-transform"
                              />
                              <div class="flex-1 min-w-0 flex flex-col justify-between">
                                <div>
                                  <h4 class="text-xs font-bold text-white group-hover:text-purple-400 line-clamp-2 transition-colors">
                                    {novel.title}
                                  </h4>
                                  <div class="flex items-center gap-1 text-[11px] text-amber-400 mt-1">
                                    <Star size={11} class="fill-amber-400" />
                                    <span>{novel.rating}</span>
                                    <span class="text-[#64748b] text-[10px] ml-1">
                                      ({novel.chapters} chs)
                                    </span>
                                  </div>
                                </div>
                                <span class="text-[10px] text-purple-400 flex items-center gap-0.5 mt-2 font-medium">
                                  Read Novel <ChevronRight size={11} />
                                </span>
                              </div>
                            </div>
                          )}
                        </For>
                      </div>
                    </Show>
                  </div>
                </div>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
}
