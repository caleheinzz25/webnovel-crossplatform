import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import {
  getNovels,
  getReadersChoiceApi,
  getTopSpendersApi,
  getRecentChaptersApi,
} from "../services/api";
import { NovelCard } from "../components/NovelCard";
import { NovelGridCard } from "../components/NovelGridCard";
import {
  Flame,
  Sparkles,
  Shuffle,
  Vote,
  PlusCircle,
  Clock,
  Crown,
  ChevronRight,
  TrendingUp,
  BarChart2,
  CheckCircle2,
  Apple,
  BookOpen,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/")({
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await Promise.all([
        context.queryClient.ensureQueryData({
          queryKey: ["novels"],
          queryFn: getNovels,
        }),
        context.queryClient.ensureQueryData({
          queryKey: ["readersChoice"],
          queryFn: getReadersChoiceApi,
        }),
      ]);
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Beranda Autheria"
      subtitle="Menghubungkan ke database dan menyinkronkan feed..."
    />
  ),
  component: HomeComponent,
});

function HomeComponent() {
  const [activeCategoryTab, setActiveCategoryTab] = createSignal("All");
  const [selectedPoll, setSelectedPoll] = createSignal<number | null>(null);
  const [pollVoted, setPollVoted] = createSignal(false);

  // TanStack Query to fetch live dynamic data from database
  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));

  const readersChoiceQuery = createQuery(() => ({
    queryKey: ["readersChoice"],
    queryFn: getReadersChoiceApi,
  }));

  const topSpendersQuery = createQuery(() => ({
    queryKey: ["topSpenders"],
    queryFn: getTopSpendersApi,
  }));

  const recentChaptersQuery = createQuery(() => ({
    queryKey: ["recentChapters"],
    queryFn: getRecentChaptersApi,
  }));

  const novels = () => novelsQuery.data || [];

  const categories = ["All", "Romance", "Action", "Fantasy", "Sci-Fi", "Xianxia"];

  const filteredNovels = () => {
    const tab = activeCategoryTab();
    const list = novels();
    if (tab === "All") return list;
    return list.filter((n) =>
      n.tags.some((t) => t.toLowerCase().includes(tab.toLowerCase()))
    );
  };

  // Poll state
  const pollOptions = [
    { id: 0, text: "Xianxia & Cultivation (Immortality & Dao)", votes: 68 },
    { id: 1, text: "Historical & Period Transmigration", votes: 84 },
    { id: 2, text: "LitRPG & Game System Apocalypse", votes: 42 },
    { id: 3, text: "Urban Fantasy & Supernatural Mystery", votes: 55 },
  ];

  const totalVotes = () => pollOptions.reduce((acc, curr) => acc + curr.votes, 0) + (pollVoted() ? 1 : 0);

  const handleVote = (id: number) => {
    setSelectedPoll(id);
    setPollVoted(true);
  };

  return (
    <div class="space-y-8 pb-12">
      {/* 1. Announcement Banner */}
      <a
        href="#changelog"
        class="flex items-center justify-between py-2 px-3 sm:px-4 rounded-lg bg-linear-to-r from-[#17202e] via-[#1c283c] to-[#151c27] border-l-4 border-l-blue-500 border-y border-r border-[#243044] text-xs font-medium text-[#e2e8f0] hover:border-blue-400/80 transition-all shadow-sm group"
      >
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] bg-blue-500/20 text-blue-300 font-bold">
            NEW
          </span>
          <span class="text-[#cbd5e1] group-hover:text-white">
            Version 1.0.0 - Smart Reading Progress & Performance Updates 📍
          </span>
        </div>
        <span class="text-[#60a5fa] group-hover:translate-x-0.5 transition-transform hidden sm:inline-flex items-center gap-1">
          View Details <ChevronRight size={13} />
        </span>
      </a>

      {/* 2. Quick Action Grid (Vote, Request, Random, Made For You) */}
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <a
          href="/vote"
          class="bg-[#151c27] border border-[#232d3f] hover:border-blue-500/50 p-3.5 rounded-lg flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 group"
        >
          <div class="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
            <Vote size={20} />
          </div>
          <div>
            <div class="text-xs font-bold text-[#f1f5f9] group-hover:text-blue-400">Vote Novels</div>
            <div class="text-[11px] text-[#64748b]">Decide upcoming releases</div>
          </div>
        </a>

        <a
          href="/request"
          class="bg-[#151c27] border border-[#232d3f] hover:border-emerald-500/50 p-3.5 rounded-lg flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 group"
        >
          <div class="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
            <PlusCircle size={20} />
          </div>
          <div>
            <div class="text-xs font-bold text-[#f1f5f9] group-hover:text-emerald-400">Request Novels</div>
            <div class="text-[11px] text-[#64748b]">Submit raw webnovels</div>
          </div>
        </a>

        <a
          href="/random"
          class="bg-[#151c27] border border-[#232d3f] hover:border-purple-500/50 p-3.5 rounded-lg flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 group"
        >
          <div class="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
            <Shuffle size={20} />
          </div>
          <div>
            <div class="text-xs font-bold text-[#f1f5f9] group-hover:text-purple-400">Random Novels</div>
            <div class="text-[11px] text-[#64748b]">Discover a random read</div>
          </div>
        </a>

        <a
          href="/for-you"
          class="bg-[#151c27] border border-[#232d3f] hover:border-amber-500/50 p-3.5 rounded-lg flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 group"
        >
          <div class="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
            <Sparkles size={20} />
          </div>
          <div>
            <div class="text-xs font-bold text-[#f1f5f9] group-hover:text-amber-400">Made For You</div>
            <div class="text-[11px] text-[#64748b]">AI-curated selections</div>
          </div>
        </a>
      </div>

      {/* 3. Reader's Choice Section (Pilihan Pembaca) */}
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Crown size={18} class="text-amber-400" />
            <h2 class="text-base sm:text-lg font-bold text-white tracking-wide">
              Reader's Choice: November
            </h2>
          </div>
          <a href="/ranking" class="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-0.5">
            View All <ChevronRight size={13} />
          </a>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <For each={novels().slice(0, 6)}>
            {(novel, idx) => (
              <NovelGridCard novel={novel} rank={idx() + 1} />
            )}
          </For>
        </div>
      </section>

      {/* 4. Main Section: Featured Novels (Signature Cards) + Sidebar Widgets */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Signature Novel Cards (WTR-LAB style from Screenshot 1) */}
        <div class="lg:col-span-8 space-y-4">
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <div class="flex items-center gap-2">
              <Flame size={18} class="text-red-500" />
              <h2 class="text-base sm:text-lg font-bold text-white tracking-wide">
                Trending Novels
              </h2>
            </div>

            {/* Category Tabs */}
            <div class="flex items-center gap-1 overflow-x-auto text-xs">
              <For each={categories}>
                {(cat) => (
                  <button
                    onClick={() => setActiveCategoryTab(cat)}
                    class={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      activeCategoryTab() === cat
                        ? "bg-blue-600 text-white"
                        : "text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                    }`}
                  >
                    {cat}
                  </button>
                )}
              </For>
            </div>
          </div>

          {/* List of WTR-LAB signature cards */}
          <div class="space-y-4">
            <For each={filteredNovels()}>
              {(novel) => <NovelCard novel={novel} />}
            </For>
          </div>
        </div>

        {/* Right Column (4 cols): Side Panels (Recent Updates, Top Spenders, Poll) */}
        <div class="lg:col-span-4 space-y-6">
          {/* A. Recent Updates Widget */}
          <div class="bg-[#151c27] border border-[#232d3f] rounded-lg p-4 shadow-sm">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-2.5 mb-3">
              <div class="flex items-center gap-2">
                <Clock size={16} class="text-blue-400" />
                <h3 class="text-sm font-bold text-white">Latest Chapter Updates</h3>
              </div>
              <span class="text-[10px] text-[#64748b]">Live feed</span>
            </div>

            <div class="divide-y divide-[#1e293b]">
              <For each={recentChaptersQuery.data || []}>
                {(item) => (
                  <div class="py-2.5 first:pt-0 last:pb-0 hover:bg-[#1a2332]/50 rounded px-1 transition-colors cursor-pointer">
                    <div class="text-xs font-semibold text-[#e2e8f0] line-clamp-1 hover:text-blue-400">
                      {item.title}
                    </div>
                    <div class="text-[11px] text-blue-400 font-medium line-clamp-1 mt-0.5">
                      {item.chapter}
                    </div>
                    <div class="flex items-center justify-between text-[10px] text-[#64748b] mt-1">
                      <span>{item.source}</span>
                      <span>{item.time}</span>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>

          {/* B. Daily Top Spenders Widget */}
          <div class="bg-[#151c27] border border-[#232d3f] rounded-lg p-4 shadow-sm">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-2.5 mb-3">
              <div class="flex items-center gap-2">
                <Crown size={16} class="text-amber-400" />
                <h3 class="text-sm font-bold text-white">Daily Top Spenders</h3>
              </div>
              <span class="text-[10px] text-amber-400 font-medium">Gold Apples</span>
            </div>

            <div class="space-y-2">
              <For each={topSpendersQuery.data || []}>
                {(user) => (
                  <div class="flex items-center justify-between p-2 rounded bg-[#10151f] border border-[#1e2736] text-xs">
                    <div class="flex items-center gap-2.5">
                      <span
                        class={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] ${
                          user.rank === 1
                            ? "bg-amber-500 text-black"
                            : user.rank === 2
                            ? "bg-slate-300 text-black"
                            : user.rank === 3
                            ? "bg-amber-700 text-white"
                            : "bg-[#1e293b] text-[#94a3b8]"
                        }`}
                      >
                        {user.rank}
                      </span>
                      <span class="font-medium text-[#e2e8f0]">{user.name}</span>
                    </div>
                    <span
                      class={`font-mono font-semibold inline-flex items-center gap-1 ${
                        user.tier === "gold" ? "text-amber-400" : "text-slate-300"
                      }`}
                    >
                      <Apple size={12} />
                      {user.tickets}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </div>

          {/* C. Interactive Community Poll */}
          <div class="bg-[#151c27] border border-[#232d3f] rounded-lg p-4 shadow-sm">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-2.5 mb-3">
              <div class="flex items-center gap-2">
                <BarChart2 size={16} class="text-indigo-400" />
                <h3 class="text-sm font-bold text-white">📊 Community Poll</h3>
              </div>
            </div>

            <p class="text-xs text-[#cbd5e1] font-medium mb-3">
              Which genre of web novel do you enjoy reading the most?
            </p>

            <div class="space-y-2">
              <For each={pollOptions}>
                {(opt) => {
                  const percent = () =>
                    Math.round(
                      ((opt.votes + (selectedPoll() === opt.id ? 1 : 0)) / totalVotes()) * 100
                    );

                  return (
                    <button
                      onClick={() => handleVote(opt.id)}
                      class={`w-full text-left p-2.5 rounded-lg border text-xs transition-all relative overflow-hidden group ${
                        selectedPoll() === opt.id
                          ? "border-blue-500 bg-blue-950/30 text-white"
                          : "border-[#243044] bg-[#10151f] text-[#cbd5e1] hover:border-gray-600"
                      }`}
                    >
                      {/* Vote Progress Bar Fill */}
                      <Show when={pollVoted()}>
                        <div
                          class="absolute top-0 bottom-0 left-0 bg-blue-600/20 transition-all duration-700"
                          style={{ width: `${percent()}%` }}
                        />
                      </Show>

                      <div class="relative z-10 flex items-center justify-between">
                        <span class="pr-2">{opt.text}</span>
                        <Show when={pollVoted()}>
                          <span class="font-bold text-blue-400 font-mono shrink-0">
                            {percent()}%
                          </span>
                        </Show>
                      </div>
                    </button>
                  );
                }}
              </For>
            </div>

            <div class="text-[10px] text-[#64748b] mt-3 flex items-center justify-between">
              <span>Total voters: {totalVotes()}</span>
              <Show when={pollVoted()}>
                <span class="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> Vote recorded
                </span>
              </Show>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
