import { Component, createSignal, For } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getUserProfileApi } from "../services/api";
import {
  Home,
  Newspaper,
  Bookmark,
  BookOpen,
  Search,
  BarChart,
  Crown,
  Layers,
  Shuffle,
  Sparkles,
  PlusCircle,
  Vote,
  HelpCircle,
  X,
  Sun,
  Moon,
  ArrowRight,
  MessageCircle,
  User,
  ChevronRight,
  LogIn,
  UserPlus,
  Upload,
} from "lucide-solid";
import { Logo } from "./Logo";
import { currentTheme, setAppTheme } from "../lib/theme";

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute?: string;
  onNavigate?: (path: string) => void;
}

export const SidebarDrawer: Component<SidebarDrawerProps> = (props) => {
  const theme = () => currentTheme();

  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));
  const user = () => profileQuery.data;

  const menuItems = [
    { label: "Home", icon: Home, path: "/" },
    { label: "News", icon: Newspaper, path: "/news" },
    { label: "Library", icon: Bookmark, path: "/library" },
    { label: "Novels", icon: BookOpen, path: "/novels" },
    { label: "Search Novels", icon: Search, path: "/search" },
    { label: "Rankings", icon: BarChart, path: "/ranking" },
    { label: "Community", icon: MessageCircle, path: "/community" },
    { label: "Leaderboard", icon: Crown, path: "/leaderboard" },
    { label: "Tier List", icon: Layers, path: "/tier-list" },
    { label: "Random Novel", icon: Shuffle, path: "/random" },
    { label: "For You", icon: Sparkles, path: "/for-you" },
    { label: "Request Novel", icon: PlusCircle, path: "/request" },
    { label: "Vote Novel", icon: Vote, path: "/vote" },
    { label: "Upload Novel (.txt/.epub)", icon: Upload, path: "/upload" },
    { label: "Sign In / Login", icon: LogIn, path: "/login" },
    { label: "Register Account", icon: UserPlus, path: "/register" },
    { label: "FAQ", icon: HelpCircle, path: "/faq" },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        class={`fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-opacity duration-300 ${
          props.isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={props.onClose}
      />

      {/* Slide-out Drawer Panel */}
      <aside
        class={`fixed top-0 left-0 bottom-0 w-72 sm:w-80 bg-[#121721] border-r border-[#20293a] z-50 flex flex-col justify-between transition-transform duration-300 ease-out shadow-2xl ${
          props.isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Header */}
        <div>
          <div class="flex items-center justify-between px-4 py-3.5 border-b border-[#20293a]">
            <div class="flex items-center gap-2.5">
              <Logo size={24} class="drop-shadow-[0_0_8px_rgba(99,102,241,0.4)]" />
              <span class="font-bold text-base tracking-wider text-white">Autheria</span>
            </div>
            <button
              onClick={props.onClose}
              class="p-1 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1f293b] transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* User Profile Quick Banner */}
          <div
            onClick={() => {
              if (props.onNavigate) props.onNavigate("/profile");
              props.onClose();
            }}
            class="mx-3 mt-2.5 mb-1 p-2 rounded-lg bg-[#161c27] border border-[#232d3f] flex items-center justify-between cursor-pointer hover:border-blue-500/50 transition-colors group"
          >
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
                <User size={15} />
              </div>
              <div class="text-left">
                <div class="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">
                  {user()?.username || "caleheinzz"}
                </div>
                <div class="text-[10px] text-amber-400 font-mono">
                  {user()?.apples != null ? user()!.apples.toLocaleString() : "1,211.42"} Apple · LV {Math.min(3, (user()?.xp ?? 0) >= 5000 ? 3 : (user()?.xp ?? 0) >= 2000 ? 2 : (user()?.level || 1))}
                </div>
              </div>
            </div>
            <ChevronRight size={14} class="text-[#64748b] group-hover:text-white transition-colors" />
          </div>

          {/* Menu Items (Scrollable) */}
          <nav class="p-2 space-y-0.5 max-h-[calc(100vh-230px)] overflow-y-auto">
            <For each={menuItems}>
              {(item) => {
                const isActive = () => (props.activeRoute || "/") === item.path;
                const IconComponent = item.icon;

                return (
                  <button
                    onClick={() => {
                      if (props.onNavigate) {
                        props.onNavigate(item.path);
                      }
                      props.onClose();
                    }}
                    class={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left ${
                      isActive()
                        ? "bg-[#1c2433] text-white border-l-2 border-blue-500 font-semibold"
                        : "text-[#cbd5e1] hover:bg-[#18202d] hover:text-white"
                    }`}
                  >
                    <IconComponent
                      size={16}
                      class={isActive() ? "text-blue-400" : "text-[#94a3b8]"}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              }}
            </For>
          </nav>
        </div>

        {/* Bottom Actions */}
        <div class="p-3 border-t border-[#20293a] space-y-2.5 bg-[#0f141c]">
          {/* Language Selector */}
          <div class="flex items-center justify-between bg-[#151b26] border border-[#232d3f] rounded-lg px-3 py-1.5 text-xs">
            <div class="flex items-center gap-2">
              <span class="text-sm">🇺🇸</span>
              <span class="text-[#e2e8f0] font-medium">English</span>
            </div>
            <span class="text-[10px] text-[#64748b]">EN</span>
          </div>

          {/* Theme Toggle */}
          <div class="bg-[#151b26] border border-[#232d3f] rounded-lg p-1 flex items-center gap-1 text-xs">
            <button
              onClick={() => setAppTheme("light")}
              class={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded font-medium transition-all cursor-pointer ${
                theme() === "light"
                  ? "bg-white text-gray-900 shadow"
                  : "text-[#94a3b8] hover:text-white"
              }`}
            >
              <Sun size={12} />
              <span>Light</span>
            </button>
            <button
              onClick={() => setAppTheme("dark")}
              class={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded font-medium transition-all cursor-pointer ${
                theme() === "dark"
                  ? "bg-[#1e293b] text-white border border-[#334155]"
                  : "text-[#94a3b8] hover:text-white"
              }`}
            >
              <Moon size={12} />
              <span>Dark</span>
            </button>
          </div>

          {/* Join Server Discord Banner */}
          <a
            href="https://discord.gg/autheria"
            target="_blank"
            rel="noreferrer"
            class="flex items-center justify-between bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-700/40 rounded-lg p-2.5 transition-colors group cursor-pointer"
          >
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-md bg-[#5865F2] flex items-center justify-center text-white shrink-0">
                <MessageCircle size={15} />
              </div>
              <div class="text-left">
                <div class="text-[11px] font-bold text-indigo-300 leading-tight">JOIN SERVER</div>
                <div class="text-[10px] text-indigo-200/70">Report or ask the community</div>
              </div>
            </div>
            <ArrowRight size={14} class="text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>
      </aside>
    </>
  );
};
