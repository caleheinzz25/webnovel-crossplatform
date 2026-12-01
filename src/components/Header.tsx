import { Component, createSignal, Show, For } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { getNovels } from "../services/api";
import {
  Menu,
  Search,
  Bookmark,
  BarChart,
  Crown,
  Bell,
  User,
  X,
  Check,
  Sun,
  Moon,
  BookOpen,
} from "lucide-solid";
import { Logo } from "./Logo";
import { UserDropdown } from "./UserDropdown";
import {
  SUPPORTED_LANGUAGES,
  applyChromeTranslateCookie,
  getLanguageByCode,
} from "../lib/translationService";
import { currentTheme, setAppTheme } from "../lib/theme";

interface HeaderProps {
  onToggleSidebar: () => void;
  activePath?: string;
  onNavigate?: (path: string) => void;
}

export const Header: Component<HeaderProps> = (props) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = createSignal(false);
  const [isSearchFocused, setIsSearchFocused] = createSignal(false);
  const [searchQuery, setSearchQuery] = createSignal("");
  const [notificationsOpen, setNotificationsOpen] = createSignal(false);
  const [isLangOpen, setIsLangOpen] = createSignal(false);

  const novelsQuery = createQuery(() => ({
    queryKey: ["novels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  const previewMatches = () => {
    const q = searchQuery().trim().toLowerCase();
    if (q.length < 2) return [];
    return novels().filter((novel) => {
      const matchTitle = (novel.title || "").toLowerCase().includes(q);
      const matchRaw = (novel.rawTitle || "").toLowerCase().includes(q);
      const author = typeof novel.author === "string" ? novel.author : (novel.author?.raw || novel.author?.pinyin || "");
      const matchAuthor = author.toLowerCase().includes(q);
      const matchGenre = (novel.tags || []).some((t) => t.toLowerCase().includes(q)) || (novel.genre || "").toLowerCase().includes(q);
      return matchTitle || matchRaw || matchAuthor || matchGenre;
    }).slice(0, 5);
  };

  const handleNavigateToSearch = () => {
    const q = searchQuery().trim();
    const path = q ? `/search?q=${encodeURIComponent(q)}` : "/search";
    setIsSearchFocused(false);
    if (props.onNavigate) props.onNavigate(path);
    else window.location.href = path;
  };

  const currentLang = () =>
    (typeof window !== "undefined" && localStorage.getItem("autheria_target_language")) || "id";
  const currentLangObj = () => getLanguageByCode(currentLang());

  const handleSelectLang = (code: string) => {
    setIsLangOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("autheria_target_language", code);
    }
    applyChromeTranslateCookie(code, true);
  };

  return (
    <header class="sticky top-0 z-40 bg-[#10151f]/95 backdrop-blur-md border-b border-[#1f293b] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
      {/* Left: Hamburger + Logo + Search Bar */}
      <div class="flex items-center gap-3 sm:gap-4 flex-1 max-w-2xl">
        {/* Hamburger Toggle */}
        <button
          onClick={props.onToggleSidebar}
          aria-label="Open sidebar"
          class="p-1.5 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1a2332] transition-colors cursor-pointer"
        >
          <Menu size={20} />
        </button>

        {/* Autheria Brand */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (props.onNavigate) props.onNavigate("/");
          }}
          class="flex items-center gap-2.5 cursor-pointer group"
        >
          <Logo size={28} class="group-hover:scale-105 transition-transform drop-shadow-[0_0_8px_rgba(99,102,241,0.4)]" />
          <span class="font-bold text-base sm:text-lg tracking-wider text-white">
            Autheria
          </span>
        </a>

        {/* Search Input Box */}
        <div class="relative flex-1 max-w-md hidden sm:block">
          <div class="relative flex items-center">
            <Search
              size={15}
              class="absolute left-3 text-[#64748b] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Cari judul novel, pengarang, genre..."
              value={searchQuery()}
              onInput={(e) => setSearchQuery(e.currentTarget.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 250)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleNavigateToSearch();
                }
              }}
              class="w-full bg-[#161c27] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-8 py-2 rounded-md border border-[#232d3f] focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/40 transition-all"
            />
            <Show when={searchQuery().length > 0}>
              <button
                onClick={() => setSearchQuery("")}
                class="absolute right-2.5 text-[#64748b] hover:text-white p-0.5 cursor-pointer"
              >
                <X size={13} />
              </button>
            </Show>
          </div>

          {/* Quick Search Preview dropdown */}
          <Show when={isSearchFocused() && searchQuery().trim().length > 1}>
            <div class="absolute top-full left-0 right-0 mt-1.5 bg-[#161c27] border border-[#232d3f] rounded-lg shadow-2xl p-2 z-50 text-xs">
              <div class="text-[10px] uppercase font-bold text-[#64748b] px-2 py-1 flex items-center justify-between border-b border-[#232d3f]/60 pb-1.5 mb-1">
                <span>Hasil untuk "{searchQuery()}"</span>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleNavigateToSearch();
                  }}
                  class="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                >
                  Pencarian Lanjutan &gt;
                </button>
              </div>

              <div class="space-y-1">
                <For
                  each={previewMatches()}
                  fallback={
                    <div class="p-2.5 text-center text-[#94a3b8] text-xs">
                      Tidak ada novel yang cocok langsung. Gunakan Pencarian Lanjutan.
                    </div>
                  }
                >
                  {(novel) => (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setIsSearchFocused(false);
                        const path = `/novel/${novel.id}`;
                        if (props.onNavigate) props.onNavigate(path);
                        else window.location.href = path;
                      }}
                      class="w-full flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-[#1f293b] text-[#cbd5e1] hover:text-white text-left transition-colors cursor-pointer"
                    >
                      <div class="flex items-center gap-2.5 min-w-0">
                        <img
                          src={novel.cover}
                          alt={novel.title}
                          class="w-7 h-9 object-cover rounded shrink-0 border border-[#232d3f]"
                        />
                        <div class="min-w-0">
                          <p class="font-bold text-xs truncate text-white">{novel.title}</p>
                          <p class="text-[10px] text-[#64748b] truncate">
                            {typeof novel.author === "string" ? novel.author : (novel.author?.raw || novel.author?.pinyin || "Autheria")}
                          </p>
                        </div>
                      </div>
                      <span class={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        novel.status === "Completed"
                          ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                          : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      }`}>
                        {novel.status}
                      </span>
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>
        </div>
      </div>

      {/* Right: Top Nav Links + Notifications + User Avatar */}
      <div class="flex items-center gap-1 sm:gap-2">
        {/* Navigation Links for larger screens */}
        <nav class="hidden lg:flex items-center gap-1 text-xs font-medium text-[#94a3b8] mr-2">
          <a
            href="/library"
            onClick={(e) => {
              e.preventDefault();
              if (props.onNavigate) props.onNavigate("/library");
            }}
            class={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              props.activePath === "/library"
                ? "text-blue-400 bg-[#161c27]"
                : "hover:text-[#f1f5f9] hover:bg-[#161c27]"
            }`}
          >
            <Bookmark size={15} />
            <span>Library</span>
          </a>

          <a
            href="/ranking"
            onClick={(e) => {
              e.preventDefault();
              if (props.onNavigate) props.onNavigate("/ranking");
            }}
            class={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              props.activePath === "/ranking"
                ? "text-blue-400 bg-[#161c27]"
                : "hover:text-[#f1f5f9] hover:bg-[#161c27]"
            }`}
          >
            <BarChart size={15} />
            <span>Rankings</span>
          </a>

          <a
            href="/leaderboard"
            onClick={(e) => {
              e.preventDefault();
              if (props.onNavigate) props.onNavigate("/leaderboard");
            }}
            class={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              props.activePath === "/leaderboard"
                ? "text-blue-400 bg-[#161c27]"
                : "hover:text-[#f1f5f9] hover:bg-[#161c27]"
            }`}
          >
            <Crown size={15} />
            <span>Leaderboard</span>
          </a>
        </nav>

        {/* Search Icon button on mobile */}
        <button
          onClick={handleNavigateToSearch}
          class="sm:hidden p-2 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1a2332] transition-colors cursor-pointer"
        >
          <Search size={18} />
        </button>

        {/* Notifications Bell */}
        <div class="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen())}
            class="relative p-2 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1a2332] transition-colors cursor-pointer"
          >
            <Bell size={18} />
            <span class="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center leading-none">
              0
            </span>
          </button>

          {/* Notifications Dropdown */}
          <Show when={notificationsOpen()}>
            <div class="absolute right-0 mt-2 w-72 bg-[#161c27] border border-[#232d3f] rounded-lg shadow-2xl p-3 z-50 text-xs">
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-2 mb-2">
                <span class="font-bold text-[#f1f5f9]">Notifications</span>
                <span class="text-[10px] text-blue-400 cursor-pointer">Mark all as read</span>
              </div>
              <div class="py-6 text-center text-[#64748b]">
                <Bell size={24} class="mx-auto mb-2 opacity-40" />
                <p>No new notifications.</p>
              </div>
            </div>
          </Show>
        </div>

        {/* Global Language Switcher */}
        <div class="relative notranslate" translate="no">
          <button
            onClick={() => {
              setIsLangOpen(!isLangOpen());
              setNotificationsOpen(false);
              setIsUserMenuOpen(false);
            }}
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#232d3f] hover:border-blue-500 bg-[#161c27] text-xs transition-all cursor-pointer text-[#cbd5e1] hover:text-white"
            title="Ganti Bahasa Global (Bawaan Browser / Chrome)"
          >
            <span class="text-sm leading-none">{currentLangObj().flag}</span>
            <span class="hidden md:inline font-semibold text-[11px]">{currentLangObj().code.toUpperCase()}</span>
          </button>

          <Show when={isLangOpen()}>
            <div
              class="fixed inset-0 z-40"
              onClick={() => setIsLangOpen(false)}
            />
            <div class="absolute right-0 mt-2 w-48 bg-[#18202d] border border-[#2a364a] rounded-xl shadow-2xl p-1 z-50 max-h-64 overflow-y-auto space-y-0.5 text-xs animate-in fade-in zoom-in-95 duration-150">
              <div class="px-2.5 py-1 text-[10px] uppercase font-bold text-[#64748b] border-b border-[#232d3f] mb-1">
                Bahasa Global
              </div>
              <For each={SUPPORTED_LANGUAGES}>
                {(lang) => {
                  const isSelected = () => lang.code === currentLang();
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectLang(lang.code)}
                      class={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                        isSelected()
                          ? "bg-[#2a364a] text-white font-semibold"
                          : "text-[#cbd5e1] hover:bg-[#20293a] hover:text-white"
                      }`}
                    >
                      <div class="flex items-center gap-2">
                        <span class="text-sm leading-none">{lang.flag}</span>
                        <span>{lang.name}</span>
                      </div>
                      <Show when={isSelected()}>
                        <Check size={13} class="text-blue-400" />
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        </div>

        {/* Quick Theme Toggle (Light / Dark) */}
        <button
          onClick={() => setAppTheme(currentTheme() === "light" ? "dark" : "light")}
          class="flex items-center justify-center p-2 rounded-lg border border-[#232d3f] hover:border-blue-500 bg-[#161c27] text-[#cbd5e1] hover:text-white transition-all cursor-pointer"
          title={currentTheme() === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          aria-label="Toggle theme"
        >
          <Show when={currentTheme() === "light"} fallback={<Moon size={15} class="text-blue-400" />}>
            <Sun size={15} class="text-amber-500" />
          </Show>
        </button>

        {/* User Profile Avatar Button */}
        <div class="relative">
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen())}
            class="flex items-center gap-1.5 p-1 rounded-full border border-[#232d3f] hover:border-blue-500 bg-[#161c27] transition-all cursor-pointer"
            aria-label="User menu"
          >
            <div class="w-7 h-7 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
              <User size={15} />
            </div>
          </button>

          {/* User Dropdown Component */}
          <UserDropdown
            isOpen={isUserMenuOpen()}
            onClose={() => setIsUserMenuOpen(false)}
            onNavigate={props.onNavigate}
          />
        </div>
      </div>
    </header>
  );
};
