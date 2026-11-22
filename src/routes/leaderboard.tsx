import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For } from "solid-js";
import {
  Crown,
  Trophy,
  Apple,
  Award,
  BookOpen,
  Flame,
  Star,
  Users,
  Calendar,
  Sparkles,
} from "lucide-solid";

export const Route = createFileRoute("/leaderboard")({
  component: LeaderboardComponent,
});

function LeaderboardComponent() {
  const [boardType, setBoardType] = createSignal<"spenders" | "readers" | "levels">("spenders");
  const [timeframe, setTimeframe] = createSignal<"daily" | "weekly" | "allTime">("daily");

  const spendersData = [
    { rank: 1, name: "caleheinzz", value: "3,108.83", unit: "Apple", badge: "Gold Patron", level: "LV 3", role: "Admin" },
    { rank: 2, name: "ShadowReader99", value: "2,028.76", unit: "Apple", badge: "Gold Patron", level: "LV 3", role: "Supporter VIP" },
    { rank: 3, name: "Daoist_Cloud", value: "1,510.11", unit: "Apple", badge: "Gold Patron", level: "LV 3", role: "Supporter VIP" },
    { rank: 4, name: "MysticScholar", value: "839.89", unit: "Apple", badge: "Silver Patron", level: "LV 3", role: "Member" },
    { rank: 5, name: "MermaidFan", value: "526.35", unit: "Apple", badge: "Silver Patron", level: "LV 2", role: "Member" },
    { rank: 6, name: "ImmortalSovereign", value: "412.00", unit: "Apple", badge: "Patron", level: "LV 2", role: "Member" },
    { rank: 7, name: "BookwormQueen", value: "348.50", unit: "Apple", badge: "Patron", level: "LV 2", role: "Member" },
    { rank: 8, name: "DragonSlayer_X", value: "290.00", unit: "Apple", badge: "Patron", level: "LV 1", role: "Member" },
  ];

  const readersData = [
    { rank: 1, name: "BookwormQueen", value: "2,840", unit: "Chapters", badge: "Grand Bookworm", level: "LV 3", role: "Member" },
    { rank: 2, name: "ShadowReader99", value: "2,190", unit: "Chapters", badge: "Master Bookworm", level: "LV 3", role: "Supporter VIP" },
    { rank: 3, name: "caleheinzz", value: "1,428", unit: "Chapters", badge: "Dedicated Reader", level: "LV 3", role: "Admin" },
    { rank: 4, name: "Daoist_Cloud", value: "1,310", unit: "Chapters", badge: "Active Reader", level: "LV 2", role: "Supporter VIP" },
    { rank: 5, name: "AquaReader", value: "1,105", unit: "Chapters", badge: "Active Reader", level: "LV 2", role: "Member" },
    { rank: 6, name: "SilverBlade", value: "980", unit: "Chapters", badge: "Active Reader", level: "LV 2", role: "Member" },
  ];

  const levelsData = [
    { rank: 1, name: "caleheinzz", value: "LV 3", unit: "5,000+ EXP", badge: "Master Kurator", level: "LV 3", role: "Admin" },
    { rank: 2, name: "ShadowReader99", value: "LV 3", unit: "5,000+ EXP", badge: "Master Kurator", level: "LV 3", role: "Supporter VIP" },
    { rank: 3, name: "BookwormQueen", value: "LV 2", unit: "4,950 EXP", badge: "Hak Voting", level: "LV 2", role: "Member" },
    { rank: 4, name: "Daoist_Cloud", value: "LV 2", unit: "4,820 EXP", badge: "Hak Voting", level: "LV 2", role: "Supporter VIP" },
    { rank: 5, name: "MysticScholar", value: "LV 2", unit: "3,710 EXP", badge: "Hak Voting", level: "LV 2", role: "Member" },
    { rank: 6, name: "MermaidFan", value: "LV 2", unit: "2,890 EXP", badge: "Hak Voting", level: "LV 2", role: "Member" },
  ];

  const currentData = () => {
    if (boardType() === "readers") return readersData;
    if (boardType() === "levels") return levelsData;
    return spendersData;
  };

  const top3 = () => currentData().slice(0, 3);
  const restUsers = () => currentData().slice(3);

  return (
    <div class="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <Crown size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Community Leaderboard
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Honoring top supporters and the most dedicated readers on Autheria
          </p>
        </div>

        {/* Timeframe Selector */}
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
            onClick={() => setTimeframe("allTime")}
            class={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              timeframe() === "allTime" ? "bg-[#1f293b] text-white shadow-sm" : "text-[#94a3b8]"
            }`}
          >
            All-Time
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3">
        <button
          onClick={() => setBoardType("spenders")}
          class={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            boardType() === "spenders"
              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <Apple size={14} />
          <span>Top Spenders (Apple)</span>
        </button>

        <button
          onClick={() => setBoardType("readers")}
          class={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            boardType() === "readers"
              ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <BookOpen size={14} />
          <span>Top Readers (Chapters)</span>
        </button>

        <button
          onClick={() => setBoardType("levels")}
          class={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            boardType() === "levels"
              ? "bg-purple-600/20 text-purple-400 border border-purple-500/30"
              : "text-[#94a3b8] hover:text-white hover:bg-[#161c27]"
          }`}
        >
          <Award size={14} />
          <span>Highest EXP & Level</span>
        </button>
      </div>

      {/* Top 3 Podium Visual */}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <For each={top3()}>
          {(user) => {
            const isRank1 = user.rank === 1;
            const isRank2 = user.rank === 2;

            return (
              <div
                class={`bg-[#161c27] border rounded-2xl p-5 shadow-xl relative flex flex-col justify-between items-center text-center ${
                  isRank1
                    ? "border-amber-500/60 shadow-amber-500/10 sm:-translate-y-2 order-first sm:order-2"
                    : isRank2
                    ? "border-slate-400/40 shadow-slate-400/5 sm:order-1"
                    : "border-amber-700/40 shadow-amber-700/5 sm:order-3"
                }`}
              >
                <div class="absolute top-3 right-3">
                  <Crown
                    size={20}
                    class={
                      isRank1 ? "text-amber-400" : isRank2 ? "text-slate-300" : "text-amber-600"
                    }
                  />
                </div>

                <div class="flex flex-col items-center">
                  <div class="relative mb-3">
                    <div class="w-16 h-16 rounded-2xl bg-linear-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg border-2 border-[#161c27]">
                      {user.name[0]}
                    </div>
                    <span
                      class={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shadow-md ${
                        isRank1
                          ? "bg-amber-400 text-black"
                          : isRank2
                          ? "bg-slate-300 text-black"
                          : "bg-amber-700 text-white"
                      }`}
                    >
                      {user.rank}
                    </span>
                  </div>

                  <h3 class="text-sm font-bold text-white flex items-center gap-1.5">
                    <span>{user.name}</span>
                    <span class="text-[10px] text-emerald-400 font-bold">✓</span>
                  </h3>
                  <div class="text-[10px] text-[#94a3b8] mt-0.5">{user.role} · {user.level}</div>
                </div>

                <div class="w-full mt-4 pt-3 border-t border-[#232d3f] bg-[#10151f] p-2.5 rounded-xl">
                  <div
                    class={`text-base font-bold font-mono ${
                      isRank1 ? "text-amber-400" : isRank2 ? "text-slate-200" : "text-amber-600"
                    }`}
                  >
                    {user.value}
                  </div>
                  <div class="text-[10px] text-[#64748b] font-medium">{user.unit}</div>
                </div>
              </div>
            );
          }}
        </For>
      </div>

      {/* Rank #4 onwards Table */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-2">
        <h3 class="text-xs font-bold text-[#94a3b8] uppercase tracking-wider mb-3">
          Other Ranked Members
        </h3>
        <div class="space-y-2">
          <For each={restUsers()}>
            {(user) => (
              <div class="flex items-center justify-between p-3 rounded-xl bg-[#10151f] border border-[#1e2736] text-xs">
                <div class="flex items-center gap-3">
                  <span class="w-6 h-6 rounded-md bg-[#1e293b] text-[#94a3b8] font-bold text-xs flex items-center justify-center shrink-0">
                    {user.rank}
                  </span>
                  <div class="w-7 h-7 rounded-full bg-linear-to-tr from-slate-700 to-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {user.name[0]}
                  </div>
                  <div>
                    <span class="font-bold text-white">{user.name}</span>
                    <div class="text-[10px] text-[#64748b]">{user.role} · {user.level}</div>
                  </div>
                </div>

                <div class="text-right">
                  <div class="font-bold font-mono text-white text-xs">{user.value}</div>
                  <div class="text-[10px] text-[#64748b]">{user.unit}</div>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}
