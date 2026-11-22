import { Show } from "solid-js";
import { User, Shield, Sparkles, AlertCircle, Edit3, Lock } from "lucide-solid";
import type { UserProfile, LevelInfo } from "../../services/types";

interface ProfileHeaderProps {
  user: UserProfile;
  isLoggedIn: boolean;
  levelInfo: LevelInfo;
  onOpenEditModal: () => void;
  onNavigateLogin: () => void;
}

export function ProfileHeader(props: ProfileHeaderProps) {
  return (
    <div class="relative bg-gradient-to-r from-[#161c27] via-[#1a2233] to-[#121620] border border-[#232d3f] rounded-2xl p-6 sm:p-8 shadow-xl overflow-hidden">
      {/* Background Glow */}
      <div class="absolute -right-16 -top-16 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div class="absolute -left-16 -bottom-16 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div class="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* User Identity */}
        <div class="flex items-center gap-5">
          <div class="relative group">
            <img
              src={props.user.avatar}
              alt={props.user.username}
              class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-purple-500/40 shadow-xl"
            />
            <div class="absolute -bottom-2 -right-2 bg-gradient-to-r from-amber-500 to-orange-500 text-black text-[10px] font-black px-2 py-0.5 rounded-md shadow-md uppercase tracking-wider font-mono">
              LV {props.levelInfo.level}
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center gap-2.5 flex-wrap">
              <h1 class="text-xl sm:text-2xl font-black text-white tracking-tight">
                {props.user.username}
              </h1>

              <Show when={props.isLoggedIn}>
                <span class="inline-flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Verified
                </span>
              </Show>

              <span class="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider font-mono">
                {props.levelInfo.roleLabel}
              </span>
            </div>

            <div class="text-xs text-[#94a3b8] flex items-center gap-3 flex-wrap">
              <span>{props.user.email || "Guest Mode"}</span>
              <span>•</span>
              <span>Joined {props.user.joined}</span>
            </div>

            <p class="text-xs text-[#cbd5e1] max-w-lg line-clamp-2 pt-0.5">
              {props.user.bio}
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div class="flex items-center gap-3 w-full md:w-auto justify-end">
          <Show
            when={props.isLoggedIn}
            fallback={
              <button
                onClick={props.onNavigateLogin}
                class="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-purple-600/30 cursor-pointer"
              >
                <Lock size={14} />
                <span>Login Akun Penuh</span>
              </button>
            }
          >
            <button
              onClick={props.onOpenEditModal}
              class="flex items-center gap-2 px-4 py-2 bg-[#1f283a] hover:bg-[#28344d] text-[#e2e8f0] border border-[#2d3a52] rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <Edit3 size={14} />
              <span>Edit Profil</span>
            </button>
          </Show>
        </div>
      </div>
    </div>
  );
}
