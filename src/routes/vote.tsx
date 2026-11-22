import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getVoteCandidatesApi,
  voteCandidateApi,
  getUserProfileApi,
  calculateLevelInfo,
} from "../services/api";
import {
  Vote,
  Sparkles,
  Trophy,
  Clock,
  CheckCircle2,
  Apple,
  Star,
  Users,
  ChevronRight,
  Lock,
  ShieldAlert,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/vote")({
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await context.queryClient.ensureQueryData({
        queryKey: ["voteCandidates"],
        queryFn: getVoteCandidatesApi,
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Pemilihan Novel"
      subtitle="Menyiapkan calon novel dan penghitungan suara mingguan..."
    />
  ),
  component: NovelVotingComponent,
});

function NovelVotingComponent() {
  const queryClient = useQueryClient();
  const [userVotedId, setUserVotedId] = createSignal<number | null>(null);
  const [voteError, setVoteError] = createSignal<string | null>(null);

  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));

  const userProfile = () => profileQuery.data;
  const levelInfo = () =>
    calculateLevelInfo(userProfile()?.xp || 0, userProfile()?.role);
  const canVote = () =>
    (userProfile()?.level || 1) >= 2 || userProfile()?.role?.toLowerCase() === "admin";

  const voteQuery = createQuery(() => ({
    queryKey: ["voteCandidates"],
    queryFn: getVoteCandidatesApi,
  }));

  const candidates = () => voteQuery.data || [];
  const totalVotes = () => candidates().reduce((acc, c) => acc + c.votes, 0);

  const handleVote = async (id: number) => {
    if (!canVote()) {
      setVoteError("Hak suara terkunci! Anda memerlukan akun Level 2 (2.000 XP) untuk melakukan vote rilis novel. Baca chapter untuk mendapatkan +1 XP/bab.");
      return;
    }
    if (userVotedId() !== null) return;
    setUserVotedId(id);
    setVoteError(null);
    try {
      await voteCandidateApi(id);
      queryClient.invalidateQueries({ queryKey: ["voteCandidates"] });
    } catch (err: any) {
      console.error("Failed to vote:", err);
      setVoteError(typeof err === "string" ? err : "Gagal memproses vote.");
    }
  };

  return (
    <div class="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <Vote size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Novel Translation Voting
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Vote for the next web novel you want to see translated! The winning candidate begins bulk translation next week.
          </p>
        </div>

        <div class="flex items-center gap-2 bg-[#10151f] border border-[#232d3f] px-3 py-1.5 rounded-xl text-xs text-[#94a3b8]">
          <Clock size={14} class="text-amber-400" />
          <span>Time Remaining: <strong class="text-white">3 Days 14 Hours</strong></span>
        </div>
      </div>

      {/* Level 2 Voting Requirement Status Banner */}
      <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class={`w-9 h-9 rounded-lg flex items-center justify-center ${canVote() ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-amber-500/10 text-amber-400 border border-amber-500/30"}`}>
            <Show when={canVote()} fallback={<Lock size={16} />}>
              <CheckCircle2 size={16} />
            </Show>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-white">
                Status Hak Suara: {canVote() ? "Aktif (Terbuka)" : "Terkunci (Perlu Level 2)"}
              </span>
              <span class={`text-[10px] font-bold px-2 py-0.5 rounded ${canVote() ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                Lv. {userProfile()?.level || 1} • {userProfile()?.xp || 0} XP
              </span>
            </div>
            <p class="text-[11px] text-[#94a3b8] mt-0.5">
              <Show
                when={canVote()}
                fallback={`Pengguna awal (Lv 1) memerlukan minimal 2.000 XP untuk vote rilis novel. Dapatkan +1 XP dari setiap chapter yang Anda baca!`}
              >
                Akun Anda memiliki izin resmi untuk menentukan novel berikutnya yang akan dirilis.
              </Show>
            </p>
          </div>
        </div>

        <div class="text-[11px] text-[#64748b] bg-[#161c27] px-3 py-1.5 rounded-lg border border-[#232d3f] shrink-0">
          Target Level: <strong class="text-blue-400">Lv 2 (2.000 XP)</strong> / <strong class="text-purple-400">Lv 3 (5.000 XP)</strong>
        </div>
      </div>

      <Show when={voteError()}>
        <div class="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2">
          <ShieldAlert size={16} class="shrink-0" />
          <span>{voteError()}</span>
        </div>
      </Show>

      {/* Candidates List */}
      <div class="space-y-4">
        <Show
          when={candidates().length > 0}
          fallback={
            <div class="text-center py-12 bg-[#161c27] border border-[#232d3f] rounded-2xl p-8 space-y-3">
              <Sparkles size={36} class="text-indigo-400 mx-auto opacity-70" />
              <h3 class="text-white font-semibold text-base">Belum Ada Kandidat Rilis Aktif</h3>
              <p class="text-xs text-slate-400 max-w-md mx-auto">
                Kandidat voting novel rilis akan muncul di sini saat putaran voting baru dibuka. Pengguna Level 2+ dapat memilih judul favorit untuk diprioritaskan.
              </p>
            </div>
          }
        >
          <For each={candidates()}>
          {(candidate) => {
            const percent = () => totalVotes() > 0 ? Math.round((candidate.votes / totalVotes()) * 100) : 0;
            const isVoted = () => userVotedId() === candidate.id;

            return (
              <div
                class={`bg-[#161c27] border rounded-2xl p-5 shadow-sm transition-all duration-200 ${
                  isVoted() ? "border-amber-500/60 shadow-amber-500/10" : "border-[#232d3f]"
                }`}
              >
                <div class="flex flex-col sm:flex-row gap-4">
                  <img
                    src={candidate.cover}
                    alt={candidate.title}
                    class="w-24 h-36 object-cover rounded-xl shadow-md shrink-0 border border-[#232d3f] mx-auto sm:mx-0"
                  />

                  <div class="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div class="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                          {candidate.genre}
                        </span>
                        <span class="text-xs font-bold text-amber-400 font-mono">
                          {candidate.votes.toLocaleString()} Votes ({percent()}%)
                        </span>
                      </div>

                      <h3 class="text-base font-bold text-white mb-0.5">{candidate.title}</h3>
                      <div class="text-[11px] text-[#94a3b8] mb-2">{candidate.rawTitle}</div>
                      <p class="text-xs text-[#cbd5e1] leading-relaxed line-clamp-2">
                        {candidate.description}
                      </p>
                    </div>

                    {/* Progress Bar & Vote Button */}
                    <div class="mt-4 pt-3 border-t border-[#232d3f] flex items-center justify-between gap-4">
                      <div class="flex-1">
                        <div class="w-full bg-[#10151f] rounded-full h-2 overflow-hidden border border-[#1e2736]">
                          <div
                            class="bg-linear-to-r from-amber-500 to-rose-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${percent()}%` }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => handleVote(candidate.id)}
                        disabled={userVotedId() !== null || !canVote()}
                        class={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                          !canVote()
                            ? "bg-[#1f293d] text-[#64748b] border border-[#2d3a4f] cursor-not-allowed"
                            : isVoted()
                            ? "bg-emerald-600 text-white cursor-default"
                            : userVotedId() !== null
                            ? "bg-[#10151f] text-[#64748b] border border-[#232d3f] cursor-not-allowed"
                            : "bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/20 cursor-pointer"
                        }`}
                        title={!canVote() ? "Memerlukan Level 2 (2.000 XP) untuk voting" : ""}
                      >
                        <Show
                          when={canVote()}
                          fallback={
                            <>
                              <Lock size={13} />
                              <span>Perlu Lv. 2</span>
                            </>
                          }
                        >
                          <Show when={isVoted()} fallback={<Vote size={14} />}>
                            <CheckCircle2 size={14} />
                          </Show>
                          <span>{isVoted() ? "Already Voted" : "Vote Now"}</span>
                        </Show>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          }}
        </For>
        </Show>
      </div>

      {/* Previous Winner Callout */}
      <div class="bg-[#10151f] border border-[#232d3f] rounded-2xl p-5 flex items-center justify-between flex-wrap gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Trophy size={20} />
          </div>
          <div>
            <div class="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
              Last Week's Vote Winner
            </div>
            <div class="text-sm font-bold text-white">The Witcher: Dragonborn of Skyrim</div>
          </div>
        </div>
        <span class="text-xs text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-lg">
          Currently In Active Translation
        </span>
      </div>
    </div>
  );
}
