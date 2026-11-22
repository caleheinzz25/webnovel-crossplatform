import { Show } from "solid-js";
import { Shield, Sparkles, BookOpen, Clock, Flame, Folder } from "lucide-solid";
import type { UserProfile, LevelInfo } from "../../services/types";

interface ProfileOverviewTabProps {
  user: UserProfile;
  levelInfo: LevelInfo;
}

export function ProfileOverviewTab(props: ProfileOverviewTabProps) {
  const currentXp = () => props.user.xp;
  const currentLevel = () => props.levelInfo.level;

  return (
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column (2 Cols): Reading Chart + Achievements */}
      <div class="lg:col-span-2 space-y-6">
        {/* Level Privileges & 5k XP Roadmap Card */}
        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-4">
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 flex-wrap gap-2">
            <div class="flex items-center gap-2">
              <Shield size={18} class="text-amber-400" />
              <h3 class="text-sm font-bold text-white">
                Hak Akses & Pemetaan Level (5.000 XP)
              </h3>
            </div>
            <span class="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30">
              +1 XP / Bab Dibaca
            </span>
          </div>

          {/* Progress to Lv 3 (5k XP) */}
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs">
              <span class="text-[#94a3b8]">Progres Menuju Master Kurator (5.000 XP)</span>
              <span class="text-white font-mono font-bold">
                {Math.min(5000, currentXp()).toLocaleString()} / 5.000 XP (
                {Math.min(100, Math.round((currentXp() / 5000) * 100))}%)
              </span>
            </div>
            <div class="w-full bg-[#10151f] rounded-full h-2.5 overflow-hidden border border-[#1e2736]">
              <div
                class="bg-linear-to-r from-blue-500 via-amber-500 to-emerald-500 h-2.5 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((currentXp() / 5000) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* 3 Level Tier Badges */}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {/* Lv 1 */}
            <div
              class={`p-3 rounded-xl border transition-all ${
                currentLevel() === 1
                  ? "bg-blue-600/10 border-blue-500/40 shadow-blue-500/5 ring-1 ring-blue-500/30"
                  : "bg-[#10151f] border-[#232d3f] opacity-75"
              }`}
            >
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-black text-blue-400 font-mono">LEVEL 1</span>
                <span class="text-[10px] text-[#94a3b8]">0 - 1.999 XP</span>
              </div>
              <p class="text-xs font-semibold text-white">Pembaca Awal</p>
              <p class="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                Baca novel, simpan bookmark & terjemahan standar.
              </p>
            </div>

            {/* Lv 2 */}
            <div
              class={`p-3 rounded-xl border transition-all ${
                currentLevel() === 2
                  ? "bg-amber-600/10 border-amber-500/40 shadow-amber-500/5 ring-1 ring-amber-500/30"
                  : "bg-[#10151f] border-[#232d3f] opacity-75"
              }`}
            >
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-black text-amber-400 font-mono">LEVEL 2</span>
                <span class="text-[10px] text-[#94a3b8]">2.000 XP</span>
              </div>
              <p class="text-xs font-semibold text-white">Voter & Uploader</p>
              <p class="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                Buka voting rilis novel mingguan & unggah novel sendiri.
              </p>
            </div>

            {/* Lv 3 */}
            <div
              class={`p-3 rounded-xl border transition-all ${
                currentLevel() === 3
                  ? "bg-emerald-600/10 border-emerald-500/40 shadow-emerald-500/5 ring-1 ring-emerald-500/30"
                  : "bg-[#10151f] border-[#232d3f] opacity-75"
              }`}
            >
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-black text-emerald-400 font-mono">LEVEL 3</span>
                <span class="text-[10px] text-[#94a3b8]">5.000 XP</span>
              </div>
              <p class="text-xs font-semibold text-white">Master Kurator</p>
              <p class="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                Buka edit lore/tokoh, edit tags & genre, serta moderasi komunitas.
              </p>
            </div>
          </div>
        </div>

        {/* Reading Stats Grid */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-xs text-[#94a3b8]">Chapters Read</span>
            <div class="text-xl font-mono font-bold text-white flex items-center gap-1.5">
              <BookOpen size={16} class="text-blue-400" />
              <span>{props.user.chaptersRead} Bab</span>
            </div>
          </div>

          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-xs text-[#94a3b8]">Novels Read</span>
            <div class="text-xl font-mono font-bold text-white flex items-center gap-1.5">
              <Folder size={16} class="text-purple-400" />
              <span>{props.user.novelsRead} Judul</span>
            </div>
          </div>

          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-xs text-[#94a3b8]">Reading Streak</span>
            <div class="text-xl font-mono font-bold text-amber-400 flex items-center gap-1.5">
              <Flame size={16} class="text-orange-400" />
              <span>{props.user.readingStreakDays} Hari</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column (1 Col): Apple Wallet & Badges */}
      <div class="space-y-6">
        <div class="bg-gradient-to-br from-[#1a1f2c] to-[#121620] border border-amber-500/30 rounded-xl p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-amber-400 uppercase tracking-wider">Dompet Apple</span>
            <span class="text-xl">🍎</span>
          </div>
          <div class="text-3xl font-black font-mono text-white">
            {props.user.apples.toLocaleString()}
          </div>
          <p class="text-xs text-[#94a3b8] leading-relaxed">
            Gunakan saldo Apple untuk mendukung voting rilisan novel, memberikan tip kepada penerjemah, dan membuka bab khusus.
          </p>
        </div>

        {/* Badges */}
        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-3">
          <h4 class="text-xs font-bold text-[#94a3b8] uppercase tracking-wider">Lencana Reader</h4>
          <div class="flex flex-wrap gap-2">
            {props.user.badges.map((b) => (
              <span class="text-xs bg-[#10151f] text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1">
                <Sparkles size={12} class="text-purple-400" />
                <span>{b}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
