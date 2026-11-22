import { Component, createSignal, Show, For } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  User,
  Award,
  Settings,
  PlusSquare,
  AlertTriangle,
  Compass,
  LogOut,
  LogIn,
  Sun,
  Moon,
  Apple,
  Shield,
  Upload,
  Lock,
  ChevronDown,
  Check,
  Languages,
} from "lucide-solid";
import {
  getUserProfileApi,
  getReaderSettingsApi,
  updateReaderSettingsApi,
  signOutUserApi,
  GUEST_USER_PROFILE,
} from "../services/api";
import {
  SUPPORTED_LANGUAGES,
  applyChromeTranslateCookie,
  getLanguageByCode,
} from "../lib/translationService";
import { supabase } from "../lib/supabase";
import { currentTheme, setAppTheme } from "../lib/theme";

interface UserDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (path: string) => void;
}

export const UserDropdown: Component<UserDropdownProps> = (props) => {
  const theme = () => currentTheme();
  const [isLangMenuOpen, setIsLangMenuOpen] = createSignal(false);

  const queryClient = useQueryClient();

  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));

  const readerSettingsQuery = createQuery(() => ({
    queryKey: ["readerSettings"],
    queryFn: getReaderSettingsApi,
  }));

  const user = () => profileQuery.data;
  const isLoggedIn = () =>
    Boolean(
      user() &&
        user()?.role?.toLowerCase() !== "guest" &&
        user()?.username?.toLowerCase() !== "guest" &&
        user()?.username !== "" &&
        Boolean(user()?.email || user()?.role?.toLowerCase() === "admin")
    );
  const isAdmin = () =>
    Boolean(isLoggedIn() && user()?.role?.toLowerCase() === "admin");
  const userXp = () => user()?.xp ?? 0;
  const userLevel = () => {
    const xp = userXp();
    if (xp >= 5000 || (user()?.level ?? 1) >= 3) return 3;
    if (xp >= 2000 || (user()?.level ?? 1) >= 2) return 2;
    return 1;
  };
  const isLevel2Plus = () =>
    Boolean(isLoggedIn() && (userLevel() >= 2 || isAdmin()));

  const currentLangCode = () =>
    (typeof window !== "undefined" && localStorage.getItem("autheria_target_language")) ||
    readerSettingsQuery.data?.targetLanguage ||
    "id";
  const currentLangObj = () => getLanguageByCode(currentLangCode());

  const handleSelectLanguage = async (code: string) => {
    setIsLangMenuOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("autheria_target_language", code);
    }
    applyChromeTranslateCookie(code, true);
    const existing = readerSettingsQuery.data || {
      theme: "navy",
      fontFamily: "Nunito",
      fontSize: 16,
      lineHeight: "default",
      termColorsEnabled: true,
      translationMode: "Standard",
      webEngine: "Google",
      autoUnlock: true,
    };
    try {
      await updateReaderSettingsApi({
        ...existing,
        targetLanguage: code,
      });
      queryClient.invalidateQueries({ queryKey: ["readerSettings"] });
    } catch {}
  };

  const handleSignOut = async () => {
    try {
      await signOutUserApi();
      queryClient.setQueryData(["userProfile"], GUEST_USER_PROFILE);
      await queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    } catch (e) {
      console.warn("Sign out error:", e);
    }
    props.onClose();
    props.onNavigate?.("/login");
  };

  return (
    <>
      {props.isOpen && (
        <div class="fixed inset-0 z-40" onClick={props.onClose} />
      )}

      <div
        class={`absolute right-2 sm:right-4 top-14 w-80 bg-[#161c27] border border-[#232d3f] rounded-xl shadow-2xl p-4 z-50 transition-all duration-200 transform origin-top-right ${
          props.isOpen
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        {/* User Card Header */}
        <div class="border-b border-[#232d3f] pb-3 mb-3">
          <div class="flex items-center justify-between mb-2">
            <div
              class="flex items-center gap-1.5 cursor-pointer hover:opacity-85 transition-opacity"
              onClick={() => {
                if (isLoggedIn()) {
                  props.onNavigate?.("/profile");
                } else {
                  props.onNavigate?.("/login");
                }
                props.onClose();
              }}
            >
              <span class="font-bold text-sm text-[#f1f5f9] hover:text-blue-400 transition-colors">
                {isLoggedIn() ? user()?.username : "Tamu (Guest)"}
              </span>
              <Show when={isLoggedIn()}>
                <span class="inline-flex items-center justify-center w-4 h-4 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold">
                  ✓
                </span>
              </Show>
              <Show when={isAdmin()}>
                <span class="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1 py-0.2 rounded font-mono font-bold">
                  ADMIN
                </span>
              </Show>
              <Show when={!isLoggedIn()}>
                <span class="text-[9px] bg-slate-700/80 text-slate-300 border border-slate-600/50 px-1.5 py-0.2 rounded font-mono font-bold">
                  GUEST
                </span>
              </Show>
            </div>

            <Show when={isLoggedIn()}>
              <div
                class="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded text-xs text-amber-400 font-semibold cursor-pointer hover:bg-amber-500/20 transition-colors"
                onClick={() => {
                  props.onNavigate?.("/profile");
                  props.onClose();
                }}
              >
                <Apple size={13} class="text-amber-400" />
                <span>Apple</span>
                <span class="text-[#f1f5f9] ml-1">
                  {user()?.apples != null ? user()!.apples.toLocaleString() : "0"}
                </span>
              </div>
            </Show>
          </div>

          {/* EXP / Level Bar */}
          <div class="bg-[#10151f] rounded-lg p-2 border border-[#1e2736]">
            <div class="flex justify-between items-center text-[11px] mb-1">
              <span class="text-[#60a5fa] font-bold">
                EXP · LV {isLoggedIn() ? userLevel() : 1}
              </span>
              <span class="text-[#94a3b8] font-mono">
                {isLoggedIn() ? Math.min(5000, userXp()) : 0} /{" "}
                {isLoggedIn() ? (userLevel() >= 3 ? 5000 : userLevel() === 2 ? 5000 : 2000) : 2000}
              </span>
            </div>
            <div class="w-full bg-[#1e293b] rounded-full h-1.5 overflow-hidden">
              <div
                class="bg-linear-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full"
                style={{
                  width: `${
                    isLoggedIn()
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            ((userXp() / (userLevel() >= 3 ? 5000 : userLevel() === 2 ? 5000 : 2000)) * 100)
                          )
                        )
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Menu Items List */}
        <div class="space-y-0.5 text-xs text-[#cbd5e1] border-b border-[#232d3f] pb-3 mb-3">
          <a
            href="/profile"
            onClick={(e) => {
              e.preventDefault();
              props.onNavigate?.("/profile");
              props.onClose();
            }}
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors cursor-pointer"
          >
            <User size={15} class="text-[#94a3b8]" />
            <span>Profile</span>
          </a>
          <a
            href="/profile"
            onClick={(e) => {
              e.preventDefault();
              props.onNavigate?.("/profile");
              props.onClose();
            }}
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors cursor-pointer"
          >
            <Award size={15} class="text-[#94a3b8]" />
            <span>Perks & Level</span>
          </a>
          <a
            href="/profile"
            onClick={(e) => {
              e.preventDefault();
              props.onNavigate?.("/profile");
              props.onClose();
            }}
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors cursor-pointer"
          >
            <Settings size={15} class="text-[#94a3b8]" />
            <span>Settings</span>
          </a>
          <a
            href="/request"
            onClick={(e) => {
              e.preventDefault();
              props.onNavigate?.("/request");
              props.onClose();
            }}
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors cursor-pointer"
          >
            <PlusSquare size={15} class="text-[#94a3b8]" />
            <span>My Novel Requests</span>
          </a>
          <a
            href="#reports"
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors"
          >
            <AlertTriangle size={15} class="text-[#94a3b8]" />
            <span>My Reports</span>
          </a>
          <a
            href="#contributions"
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1f293b] hover:text-white transition-colors"
          >
            <Compass size={15} class="text-[#94a3b8]" />
            <span>Contributions</span>
          </a>

          {/* Admin Panel Button - STRICTLY ONLY for Authenticated Admin */}
          <Show when={isAdmin()}>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                props.onNavigate?.("/admin");
                props.onClose();
              }}
              class="w-full flex items-center justify-between px-2.5 py-2 rounded-md bg-purple-950/30 border border-purple-500/30 text-purple-300 hover:text-white hover:bg-purple-900/50 transition-all font-semibold cursor-pointer"
            >
              <div class="flex items-center gap-2.5">
                <Shield size={15} class="text-purple-400" />
                <span>Admin Panel</span>
              </div>
              <span class="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1.5 py-0.5 rounded font-mono font-bold">
                STAFF
              </span>
            </a>
          </Show>

          {/* Upload Novel Button - Gated for Level 2+, placed directly above Auth actions */}
          <Show
            when={isLevel2Plus()}
            fallback={
              <a
                href="/upload"
                onClick={(e) => {
                  e.preventDefault();
                  props.onClose();
                  props.onNavigate?.("/upload");
                }}
                class="w-full flex items-center justify-between px-2.5 py-2 rounded-md bg-[#10151f] border border-[#1e2736] text-[#94a3b8] hover:text-white hover:bg-[#1a2332] transition-colors cursor-pointer text-xs"
                title={isLoggedIn() ? "Memerlukan Level 2 (2.000 XP)" : "Silakan Login"}
              >
                <div class="flex items-center gap-2.5">
                  <Lock size={15} class="text-amber-400" />
                  <span>Upload Novel (.txt/.epub)</span>
                </div>
                <span class="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded font-mono font-bold">
                  {isLoggedIn() ? "LV.2 REQ" : "LOGIN REQ"}
                </span>
              </a>
            }
          >
            <a
              href="/upload"
              onClick={(e) => {
                e.preventDefault();
                props.onClose();
                props.onNavigate?.("/upload");
              }}
              class="w-full flex items-center justify-between px-2.5 py-2 rounded-md bg-blue-950/25 border border-blue-500/30 text-blue-300 hover:text-white hover:bg-blue-900/40 transition-all font-semibold cursor-pointer"
            >
              <div class="flex items-center gap-2.5">
                <Upload size={15} class="text-blue-400" />
                <span>Upload Novel (.txt/.epub)</span>
              </div>
              <span class="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-1.5 py-0.5 rounded font-mono font-bold">
                {isAdmin() ? "ADMIN" : "LV.2+"}
              </span>
            </a>
          </Show>

          {/* Authentication Actions */}
          <Show
            when={isLoggedIn()}
            fallback={
              <div class="space-y-1.5 pt-1.5">
                <button
                  onClick={() => {
                    props.onClose();
                    props.onNavigate?.("/login");
                  }}
                  class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <LogIn size={15} />
                  <span>Sign In / Masuk Akun</span>
                </button>
                <button
                  onClick={() => {
                    props.onClose();
                    props.onNavigate?.("/register");
                  }}
                  class="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-[#10151f] hover:bg-[#1a2332] border border-[#232d3f] text-[#cbd5e1] hover:text-white font-medium text-xs transition-colors cursor-pointer"
                >
                  <span>Daftar Akun Baru</span>
                </button>
              </div>
            }
          >
            <button
              onClick={() => {
                props.onClose();
                props.onNavigate?.("/login");
              }}
              class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-blue-950/30 text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
            >
              <LogIn size={15} />
              <span>Ganti Akun</span>
            </button>

            <button
              onClick={handleSignOut}
              class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-red-950/30 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            >
              <LogOut size={15} />
              <span>Sign out</span>
            </button>
          </Show>
        </div>

        {/* Language Selector (Matching user's screenshot) */}
        <div class="mb-3 relative notranslate" translate="no">
          <button
            type="button"
            onClick={() => setIsLangMenuOpen(!isLangMenuOpen())}
            class="w-full flex items-center justify-between bg-[#111722] hover:bg-[#18202d] border border-[#232d3f] rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer group"
          >
            <div class="flex items-center gap-2.5">
              <span class="text-base leading-none">{currentLangObj().flag}</span>
              <span class="text-[#e2e8f0] font-medium group-hover:text-white">
                {currentLangObj().name}
              </span>
            </div>
            <ChevronDown
              size={14}
              class={`text-[#64748b] transition-transform duration-200 ${
                isLangMenuOpen() ? "rotate-180 text-white" : ""
              }`}
            />
          </button>

          {/* Opened Language Dropdown Menu */}
          <Show when={isLangMenuOpen()}>
            <div class="absolute left-0 right-0 top-full mt-1 bg-[#18202d] border border-[#2a364a] rounded-xl shadow-2xl p-1 z-50 max-h-56 overflow-y-auto space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
              <For each={SUPPORTED_LANGUAGES}>
                {(lang) => {
                  const isSelected = () => lang.code === currentLangCode();
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectLanguage(lang.code)}
                      class={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                        isSelected()
                          ? "bg-[#2a364a] text-white font-semibold"
                          : "text-[#cbd5e1] hover:bg-[#20293a] hover:text-white"
                      }`}
                    >
                      <div class="flex items-center gap-2.5">
                        <span class="text-sm leading-none">{lang.flag}</span>
                        <span>{lang.name}</span>
                      </div>
                      <Show when={isSelected()}>
                        <Check size={14} class="text-blue-400" />
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        </div>

        {/* Theme Toggle (Light / Dark) */}
        <div class="bg-[#111722] border border-[#232d3f] rounded-lg p-1 flex items-center gap-1 text-xs">
          <button
            onClick={() => setAppTheme("light")}
            class={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md font-medium transition-all cursor-pointer ${
              theme() === "light"
                ? "bg-white text-gray-900 shadow"
                : "text-[#94a3b8] hover:text-white"
            }`}
          >
            <Sun size={13} />
            <span>Light</span>
          </button>
          <button
            onClick={() => setAppTheme("dark")}
            class={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md font-medium transition-all cursor-pointer ${
              theme() === "dark"
                ? "bg-[#1e293b] text-white border border-[#334155]"
                : "text-[#94a3b8] hover:text-white"
            }`}
          >
            <Moon size={13} />
            <span>Dark</span>
          </button>
        </div>
      </div>
    </>
  );
};
