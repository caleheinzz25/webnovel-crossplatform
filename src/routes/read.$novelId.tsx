import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, createEffect, For, Show, onCleanup, onMount, untrack } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { getNovelById, getChapterContent, Novel, ChapterContent, ReaderSettings } from "../data/mockNovels";
import {
  getNovelDetail,
  getChapterContentApi,
  getNovelChaptersListApi,
  updateLibraryProgressApi,
  addReadingXpApi,
  getReaderSettingsApi,
  updateReaderSettingsApi,
  incrementNovelViewsApi,
} from "../services/api";
import {
  clearChromeTranslateCookie,
  getLanguageByCode,
  SUPPORTED_LANGUAGES,
} from "../lib/translationService";
import { currentTheme, setAppTheme } from "../lib/theme";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BookOpen,
  List,
  Edit3,
  Bookmark,
  Check,
  Type,
  Settings,
  MoreHorizontal,
  Plus,
  X,
  Volume2,
  Sparkles,
  RefreshCw,
  Globe,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/read/$novelId")({
  validateSearch: (search: Record<string, unknown>) => ({
    ch: Number(search?.ch) || 1,
  }),
  loader: async ({ params, search, context }: any) => {
    const ch = Number(search?.ch) || 1;
    if (context?.queryClient && params?.novelId) {
      await Promise.all([
        context.queryClient.ensureQueryData({
          queryKey: ["novel", params.novelId],
          queryFn: () => getNovelDetail(params.novelId),
        }),
        context.queryClient.ensureQueryData({
          queryKey: ["chapter", params.novelId, ch],
          queryFn: () => getChapterContentApi(params.novelId, ch),
        }),
      ]);
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Menyiapkan Pembaca Novel"
      subtitle="Memuat bab novel dan preferensi bacaan dari database..."
    />
  ),
  component: ReaderComponent,
});

type ReaderTheme = "navy" | "black" | "charcoal" | "sepia" | "green" | "light";
type FontChoice = "Nunito" | "Roboto" | "Lora" | "Lexend" | "Dyslexic";

function ReaderComponent() {
  const params = Route.useParams();
  const search = Route.useSearch();
  const novelId = () => params().novelId;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const novelQuery = createQuery(() => ({
    queryKey: ["novel", novelId()],
    queryFn: () => getNovelDetail(novelId()),
  }));

  const novel = () => novelQuery.data || getNovelById(novelId());
  const initialChapter = () => {
    const fromSearch = Number(search()?.ch);
    if (fromSearch && fromSearch > 0) return fromSearch;
    if (typeof localStorage !== "undefined") {
      try {
        const saved = Number(localStorage.getItem("autheria_last_ch_" + novelId()));
        if (saved && saved > 0) return saved;
      } catch (_) {}
    }
    return 1;
  };
  const [currentChapter, setCurrentChapter] = createSignal(initialChapter());
  const [transMode, setTransMode] = createSignal<"Web" | "AI">("AI");
  const [inLibrary, setInLibrary] = createSignal(false);

  // Synchronize currentChapter if URL search changes externally
  createEffect(() => {
    const s = search();
    const current = untrack(() => currentChapter());
    if (s?.ch && s.ch !== current) {
      setCurrentChapter(s.ch);
      if (typeof localStorage !== "undefined") {
        try {
          localStorage.setItem("autheria_last_ch_" + novelId(), String(s.ch));
        } catch (_) {}
      }
      updateLibraryProgressApi(novelId(), s.ch)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
          queryClient.invalidateQueries({ queryKey: ["profileLibraryNovels"] });
        })
        .catch(() => {});
    }
  });

  // TanStack Query for dynamic chapter content from database
  const chapterQuery = createQuery(() => ({
    queryKey: ["chapter", novelId(), currentChapter()],
    queryFn: () => getChapterContentApi(novelId(), currentChapter()),
  }));

  // TanStack Query for novel chapters list
  const chaptersListQuery = createQuery(() => ({
    queryKey: ["novelChapters", novelId()],
    queryFn: () => getNovelChaptersListApi(novelId(), totalChaptersCount()),
  }));

  const chapterData = () => {
    const data = chapterQuery.data;
    if (data && data.chapterNumber === currentChapter()) {
      return data;
    }
    return {
      novelId: novelId(),
      chapterNumber: currentChapter(),
      title: `Bab ${currentChapter()}`,
      subTitle: `Chapter ${currentChapter()}`,
      model: "Google Cloud / Native AI",
      paragraphs: [],
    };
  };

  const changeChapter = (nextCh: number) => {
    setCurrentChapter(nextCh);
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("autheria_last_ch_" + novelId(), String(nextCh));
      } catch (_) {}
    }
    navigate({
      search: { ch: nextCh },
      replace: true,
    } as any);

    // Persist reading progress to library and invalidate cache
    updateLibraryProgressApi(novelId(), nextCh)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
        queryClient.invalidateQueries({ queryKey: ["profileLibraryNovels"] });
      })
      .catch(() => {});
  };

  // Bottom controls state
  const [activeBottomTab, setActiveBottomTab] = createSignal<"Read" | "Display" | "Settings" | "More">("Read");
  const [isControlsVisible, setIsControlsVisible] = createSignal(false);
  const [isContentsDrawerOpen, setIsContentsDrawerOpen] = createSignal(false);
  const [isAddTermModalOpen, setIsAddTermModalOpen] = createSignal(false);

  // Reader Settings query from database
  const settingsQuery = createQuery(() => ({
    queryKey: ["readerSettings"],
    queryFn: () => getReaderSettingsApi(),
  }));

  onMount(async () => {
    try {
      await incrementNovelViewsApi(novelId());
      queryClient.invalidateQueries({ queryKey: ["novel", novelId()] });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
    } catch (e) {
      console.warn("Failed to increment views on reader mount:", e);
    }

    // Persist current reading chapter to library progress on initial load
    try {
      const ch = currentChapter();
      await updateLibraryProgressApi(novelId(), ch);
      queryClient.invalidateQueries({ queryKey: ["libraryNovels"] });
      queryClient.invalidateQueries({ queryKey: ["profileLibraryNovels"] });
    } catch (e) {
      console.warn("Failed to sync library progress on reader mount:", e);
    }
  });

  // Display customizations
  const [fontFamily, setFontFamily] = createSignal<FontChoice>("Nunito");
  const [fontSize, setFontSize] = createSignal(16);
  const [lineHeightLevel, setLineHeightLevel] = createSignal<"minus" | "default" | "plus">("default");
  const [termColorsEnabled, setTermColorsEnabled] = createSignal(true);

  // Settings customizations
  const [readerTheme, setReaderTheme] = createSignal<ReaderTheme>("navy");
  const [webTranslationEngine, setWebTranslationEngine] = createSignal("Google (Chrome)");
  const websiteTheme = () => (currentTheme() === "light" ? "Light" : "Dark");
  const [readerType, setReaderType] = createSignal<"Single Page" | "Infinite" | "Old Reader" | "TTS">("Single Page");
  const [autoUnlock, setAutoUnlock] = createSignal(true);

  // Synchronize settings from database
  createEffect(() => {
    const s = settingsQuery.data;
    if (s) {
      if (s.theme) setReaderTheme(s.theme as ReaderTheme);
      if (s.fontFamily) setFontFamily(s.fontFamily as FontChoice);
      if (typeof s.fontSize === "number") setFontSize(s.fontSize);
      if (s.lineHeight) setLineHeightLevel(s.lineHeight as "minus" | "default" | "plus");
      if (typeof s.autoUnlock === "boolean") setAutoUnlock(s.autoUnlock);
    }
  });

  // Target Language: prioritize localStorage immediately so user never gets default Chinese
  const [localTargetLang, setLocalTargetLang] = createSignal<string>(
    typeof window !== "undefined" ? localStorage.getItem("autheria_target_language") || "id" : "id"
  );
  const targetLanguage = () => localTargetLang() || settingsQuery.data?.targetLanguage || "id";
  const currentLangInfo = () => getLanguageByCode(targetLanguage());

  // Synchronize settings from database
  createEffect(() => {
    const s = settingsQuery.data;
    if (s?.targetLanguage && !localStorage.getItem("autheria_target_language")) {
      setLocalTargetLang(s.targetLanguage);
    }
  });

  // Save settings to database handler
  const handleUpdateSetting = async (key: keyof ReaderSettings, val: any) => {
    if (key === "theme") setReaderTheme(val);
    if (key === "fontFamily") setFontFamily(val);
    if (key === "fontSize") setFontSize(val);
    if (key === "lineHeight") setLineHeightLevel(val);
    if (key === "autoUnlock") setAutoUnlock(val);
    if (key === "targetLanguage") {
      setLocalTargetLang(val);
      if (typeof window !== "undefined") {
        localStorage.setItem("autheria_target_language", val);
      }
      applyChromeTranslateCookie(val, true);
    }

    const current: ReaderSettings = {
      theme: readerTheme(),
      fontFamily: fontFamily(),
      fontSize: fontSize(),
      lineHeight: lineHeightLevel(),
      termColorsEnabled: termColorsEnabled(),
      translationMode: transMode(),
      webEngine: webTranslationEngine(),
      autoUnlock: autoUnlock(),
      targetLanguage: targetLanguage(),
      [key]: val,
    };

    try {
      await updateReaderSettingsApi(current);
      queryClient.invalidateQueries({ queryKey: ["readerSettings"] });
    } catch (e) {
      console.warn("Failed to persist reader settings:", e);
    }
  };

  // Global Browser / Chrome Translation State
  const [showOriginal, setShowOriginal] = createSignal(false);
  const isOriginal = () => showOriginal() || targetLanguage() === "original";

  const displayTitle = () => chapterData().title;
  const displaySubTitle = () => chapterData().subTitle;
  const displayParagraphs = () => chapterData().paragraphs;

  // Term Modal Form
  const [newSourceTerm, setNewSourceTerm] = createSignal("");
  const [newTargetTerm, setNewTargetTerm] = createSignal("");
  const [earnedXpToast, setEarnedXpToast] = createSignal<string | null>(null);

  const awardXpForChapter = async (ch: number) => {
    try {
      const updated = await addReadingXpApi(novelId(), ch);
      setEarnedXpToast(`+1 XP dari Bab ${ch} (Total: ${updated.xp.toLocaleString()} XP • Lv. ${updated.level})`);
      setTimeout(() => setEarnedXpToast(null), 3500);
    } catch (e) {
      console.warn("Failed to award XP:", e);
    }
  };

  const totalChaptersCount = () => novel().chapters || 100;

  const progressPercent = () => {
    const total = totalChaptersCount();
    return ((currentChapter() / total) * 100).toFixed(1);
  };

  const handlePrev = () => {
    if (currentChapter() > 1) {
      const prev = currentChapter() - 1;
      changeChapter(prev);
      awardXpForChapter(prev);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNext = () => {
    const total = totalChaptersCount();
    if (currentChapter() < total) {
      const next = currentChapter() + 1;
      changeChapter(next);
      awardXpForChapter(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Theme styling mapping
  const getThemeStyles = () => {
    if (currentTheme() === "light") {
      if (readerTheme() === "sepia") {
        return { bg: "bg-[#fbf0d9]", text: "text-[#382e21]", card: "bg-[#f2e5c9]", border: "border-[#dfceab]" };
      }
      if (readerTheme() === "green") {
        return { bg: "bg-[#dce8d6]", text: "text-[#1c2e1c]", card: "bg-[#cfdfc9]", border: "border-[#b8cdb0]" };
      }
      return { bg: "bg-[#f8fafc]", text: "text-[#0f172a]", card: "bg-[#ffffff]", border: "border-[#e2e8f0]" };
    }
    switch (readerTheme()) {
      case "black":
        return { bg: "bg-black", text: "text-[#e5e7eb]", card: "bg-[#111111]", border: "border-[#222222]" };
      case "charcoal":
        return { bg: "bg-[#181a20]", text: "text-[#e2e8f0]", card: "bg-[#20242c]", border: "border-[#2d323d]" };
      case "sepia":
        return { bg: "bg-[#fbf0d9]", text: "text-[#382e21]", card: "bg-[#f2e5c9]", border: "border-[#dfceab]" };
      case "green":
        return { bg: "bg-[#dce8d6]", text: "text-[#1c2e1c]", card: "bg-[#cfdfc9]", border: "border-[#b8cdb0]" };
      case "light":
        return { bg: "bg-[#f8fafc]", text: "text-[#0f172a]", card: "bg-[#ffffff]", border: "border-[#e2e8f0]" };
      case "navy":
      default:
        return { bg: "bg-[#0f141c]", text: "text-[#cbd5e1]", card: "bg-[#151c27]", border: "border-[#232d3f]" };
    }
  };

  const getLineHeightClass = () => {
    if (lineHeightLevel() === "minus") return "leading-normal";
    if (lineHeightLevel() === "plus") return "leading-loose";
    return "leading-relaxed";
  };

  const getFontFamilyStyle = () => {
    switch (fontFamily()) {
      case "Roboto":
        return 'font-["Roboto",sans-serif]';
      case "Lora":
        return 'font-["Lora",serif]';
      case "Lexend":
        return 'font-["Lexend",sans-serif]';
      case "Dyslexic":
        return 'font-["OpenDyslexic",sans-serif]';
      case "Nunito":
      default:
        return 'font-["Nunito",sans-serif]';
    }
  };

  return (
    <div class={`min-h-screen transition-colors duration-200 ${getThemeStyles().bg} pb-36`}>
      {/* Unified Column Container */}
      <div class="max-w-4xl mx-auto pt-4 px-3 sm:px-6 space-y-3">
        {/* Breadcrumb / Title Bar */}
        <div class="bg-[#151c27] border border-[#232d3f] rounded-lg px-4 py-2.5 flex items-center justify-between text-xs shadow-sm">
          <button
            onClick={() => navigate({ to: `/novel/${novel().id}` as any })}
            class="text-[#cbd5e1] hover:text-blue-400 font-medium truncate text-left"
          >
            {novel().title}
          </button>
        </div>

        {/* Chapter Navigation Bar: Prev | Bab X / Y (Z%) | Next */}
        <div class="bg-[#151c27] border border-[#232d3f] rounded-lg px-3 py-2 flex items-center justify-between text-xs shadow-sm">
          <button
            onClick={handlePrev}
            disabled={currentChapter() <= 1}
            class="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed border border-[#232d3f] cursor-pointer"
          >
            <ChevronLeft size={14} />
            <span>Sebelumnya</span>
          </button>

          <div class="text-center notranslate" translate="no">
            <span class="font-bold text-[#f1f5f9] block">
              Bab {currentChapter()} / {totalChaptersCount()}
            </span>
            <span class="text-[10px] text-[#64748b] font-mono">{progressPercent()}%</span>
          </div>

          <button
            onClick={handleNext}
            disabled={currentChapter() >= totalChaptersCount()}
            class="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed border border-[#232d3f] cursor-pointer"
          >
            <span>Berikutnya</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Reading Content Card - Keyed to currentChapter using For each={[currentChapter()]} to force fresh DOM mount on every chapter change */}
        <For each={[currentChapter()]}>
          {(ch) => (
            <article
              id="novel-reading-content"
              translate={isOriginal() ? "no" : undefined}
              class={`${isOriginal() ? "notranslate " : ""}w-full px-4 sm:px-8 py-8 rounded-xl border ${getThemeStyles().card} ${
                getThemeStyles().border
              } shadow-md`}
            >
              {/* Chapter Header */}
              <div class="border-b border-[#232d3f] pb-5 mb-6 text-center space-y-2 relative">
                <Show when={earnedXpToast()}>
                  <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold animate-pulse mb-2">
                    <Sparkles size={13} />
                    <span>{earnedXpToast()}</span>
                  </div>
                </Show>

                <h1 class="text-xl sm:text-2xl font-bold text-[#f1f5f9] tracking-wide">
                  {displayTitle()}
                </h1>

                <Show when={displaySubTitle()}>
                  <p class="text-xs sm:text-sm text-[#94a3b8] font-medium pt-1">
                    {displaySubTitle()}
                  </p>
                </Show>
              </div>

              {/* Paragraphs Body */}
              <div
                class={`space-y-5 ${getFontFamilyStyle()} ${getLineHeightClass()} ${getThemeStyles().text}`}
                style={{ "font-size": `${fontSize()}px` }}
              >
                <For each={displayParagraphs()}>
                  {(p) => <p class="text-justify select-text leading-relaxed">{p}</p>}
                </For>
              </div>
            </article>
          )}
        </For>

        {/* Bottom Chapter Navigation Bar */}
        <div class="bg-[#151c27] border border-[#232d3f] rounded-lg px-3 py-2 flex items-center justify-between text-xs shadow-sm">
          <button
            onClick={handlePrev}
            disabled={currentChapter() <= 1}
            class="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] disabled:opacity-40 border border-[#232d3f] cursor-pointer"
          >
            <ChevronLeft size={14} />
            <span>Sebelumnya</span>
          </button>

          <div class="text-center notranslate" translate="no">
            <span class="font-bold text-[#f1f5f9] block">
              Bab {currentChapter()} / {totalChaptersCount()}
            </span>
            <span class="text-[10px] text-[#64748b] font-mono">{progressPercent()}%</span>
          </div>

          <button
            onClick={handleNext}
            disabled={currentChapter() >= totalChaptersCount()}
            class="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] disabled:opacity-40 border border-[#232d3f] cursor-pointer"
          >
            <span>Berikutnya</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Quick Action Grid (2x2) */}
        <div class="grid grid-cols-2 gap-2 text-xs">
          {/* Contents */}
          <button
            onClick={() => setIsContentsDrawerOpen(true)}
            class="flex items-center justify-center gap-2 p-3 rounded-lg bg-[#151c27] border border-[#232d3f] hover:bg-[#1a2332] text-[#cbd5e1] hover:text-white transition-colors"
          >
            <List size={16} />
            <span class="font-semibold">Contents</span>
          </button>

          {/* Novel Info card */}
          <button
            onClick={() => navigate({ to: `/novel/${novel().id}` as any })}
            class="flex items-center justify-between p-2.5 rounded-lg bg-[#151c27] border border-[#232d3f] hover:bg-[#1a2332] text-[#cbd5e1] hover:text-white transition-colors group"
          >
            <div class="flex items-center gap-2 min-w-0">
              <img
                src={novel().cover}
                alt={novel().title}
                class="w-7 h-9 rounded object-cover shrink-0 border border-[#2d3a4f]"
              />
              <div class="text-left min-w-0">
                <span class="text-[10px] text-[#64748b] block font-semibold">NOVEL</span>
                <span class="text-xs font-bold truncate block group-hover:text-blue-400">
                  {novel().title}
                </span>
              </div>
            </div>
            <ChevronRight size={14} class="text-[#64748b] shrink-0" />
          </button>

          {/* Edit Terms */}
          <button
            onClick={() => setIsAddTermModalOpen(true)}
            class="flex items-center justify-center gap-2 p-3 rounded-lg bg-[#151c27] border border-[#232d3f] hover:bg-[#1a2332] text-[#cbd5e1] hover:text-white transition-colors"
          >
            <Edit3 size={15} />
            <span class="font-semibold">Edit Terms</span>
          </button>

          {/* Add to Library */}
          <button
            onClick={() => setInLibrary(!inLibrary())}
            class={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
              inLibrary()
                ? "bg-emerald-950/40 border-emerald-600 text-emerald-400"
                : "bg-[#151c27] border-[#232d3f] hover:bg-[#1a2332] text-[#cbd5e1]"
            }`}
          >
            <Show when={inLibrary()} fallback={<><Plus size={15} /><span class="font-semibold">+ Add to Library</span></>}>
              <Check size={15} />
              <span class="font-semibold">In Library</span>
            </Show>
          </button>
        </div>
      </div>

      {/* Floating Chevron Button that triggers the Dropdown Menu */}
      <div class="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
        <button
          onClick={() => {
            if (activeBottomTab() !== "Read") {
              setActiveBottomTab("Read");
            } else {
              setIsControlsVisible(!isControlsVisible());
            }
          }}
          class="w-10 h-10 rounded-full bg-[#161c27] border-2 border-amber-500/70 text-amber-400 hover:text-white hover:bg-[#1f293b] flex items-center justify-center shadow-2xl transition-all duration-200 hover:scale-110 cursor-pointer"
          title="Open Reader Menu"
        >
          {isControlsVisible() || activeBottomTab() !== "Read" ? (
            <ChevronDown size={18} />
          ) : (
            <ChevronUp size={18} />
          )}
        </button>

        {/* Backdrop for click outside */}
        <Show when={isControlsVisible() && activeBottomTab() === "Read"}>
          <div
            class="fixed inset-0 z-40"
            onClick={() => setIsControlsVisible(false)}
          />
        </Show>

        {/* Dropdown Menu Popup (Dropup above the chevron button) */}
        <Show when={isControlsVisible() && activeBottomTab() === "Read"}>
          <div
            class="absolute bottom-12 left-1/2 -translate-x-1/2 w-64 bg-[#161c27] border border-[#232d3f] rounded-xl shadow-2xl p-2 space-y-1 text-xs text-[#cbd5e1] animate-in fade-in zoom-in-95 duration-150 z-50"
          >
            <div class="text-[10px] uppercase font-bold text-[#64748b] px-2.5 py-1 border-b border-[#232d3f]">
              Reader Menu
            </div>

            <button
              onClick={() => {
                setActiveBottomTab("Display");
              }}
              class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#1f293b] hover:text-white transition-colors text-left"
            >
              <Type size={16} class="text-blue-400" />
              <div>
                <div class="font-semibold text-[#f1f5f9]">Display</div>
                <div class="text-[10px] text-[#64748b]">Fonts, text size, line height</div>
              </div>
            </button>

            <button
              onClick={() => {
                setActiveBottomTab("Settings");
              }}
              class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#1f293b] hover:text-white transition-colors text-left"
            >
              <Settings size={16} class="text-amber-400" />
              <div>
                <div class="font-semibold text-[#f1f5f9]">Settings</div>
                <div class="text-[10px] text-[#64748b]">Reader theme, language, auto-unlock</div>
              </div>
            </button>

            <button
              onClick={() => {
                setIsControlsVisible(false);
                setIsContentsDrawerOpen(true);
              }}
              class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#1f293b] hover:text-white transition-colors text-left"
            >
              <List size={16} class="text-emerald-400" />
              <div>
                <div class="font-semibold text-[#f1f5f9]">Table of Contents</div>
                <div class="text-[10px] text-[#64748b]">Jump to other chapters</div>
              </div>
            </button>

            <button
              onClick={() => {
                setIsControlsVisible(false);
                setIsAddTermModalOpen(true);
              }}
              class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#1f293b] hover:text-white transition-colors text-left"
            >
              <Edit3 size={16} class="text-purple-400" />
              <div>
                <div class="font-semibold text-[#f1f5f9]">Edit Terms</div>
                <div class="text-[10px] text-[#64748b]">Glossary & translation terms</div>
              </div>
            </button>
          </div>
        </Show>
      </div>

      {/* Floating "+ Add Term" Button on Bottom Right */}
      <div class="fixed bottom-6 right-4 sm:right-8 z-30">
        <button
          onClick={() => setIsAddTermModalOpen(true)}
          class="flex items-center gap-1.5 bg-[#161c27]/95 hover:bg-[#1e2736] border border-[#2d3a4f] text-[#cbd5e1] hover:text-blue-400 px-3 py-2 rounded-xl shadow-xl text-xs font-semibold backdrop-blur-md transition-all cursor-pointer"
        >
          <Plus size={14} />
          <span>+ Add Term</span>
        </button>
      </div>

      {/* Settings / Display Panels */}
      <Show when={activeBottomTab() !== "Read"}>
        <div class="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setActiveBottomTab("Read")}>
          <div
            class="w-full sm:max-w-xl bg-[#121721] border border-[#232d3f] rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 max-h-[85vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Panel Header */}
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <span class="font-bold text-sm text-white">
                {activeBottomTab() === "Display" ? "Display Settings" : "Reader Settings"}
              </span>
              <button
                onClick={() => setActiveBottomTab("Read")}
                class="p-1 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1f293b]"
              >
                <X size={18} />
              </button>
            </div>

            {/* DISPLAY TAB SHEET */}
            <Show when={activeBottomTab() === "Display"}>
              <div class="space-y-4 text-xs">
                {/* Font Selector */}
                <div class="space-y-1.5">
                  <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                    FONT
                  </label>
                  <div class="grid grid-cols-5 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 gap-1">
                    <For each={["Nunito", "Roboto", "Lora", "Lexend", "Dyslexic"] as FontChoice[]}>
                      {(font) => (
                        <button
                          onClick={() => handleUpdateSetting("fontFamily", font)}
                          class={`py-1.5 rounded text-center font-medium transition-colors ${
                            fontFamily() === font
                              ? "bg-[#1c283c] text-white shadow-sm border border-[#2d3a4f]"
                              : "text-[#94a3b8] hover:text-white"
                          }`}
                        >
                          {font}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                {/* Font Size Selector */}
                <div class="space-y-1.5">
                  <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                    FONT SIZE
                  </label>
                  <div class="grid grid-cols-3 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-bold">
                    <button
                      onClick={() => handleUpdateSetting("fontSize", Math.max(12, fontSize() - 1))}
                      class="py-1.5 rounded text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                    >
                      A-
                    </button>
                    <span class="py-1.5 text-white font-mono">{fontSize()}</span>
                    <button
                      onClick={() => handleUpdateSetting("fontSize", Math.min(28, fontSize() + 1))}
                      class="py-1.5 rounded text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                    >
                      A+
                    </button>
                  </div>
                </div>

                {/* Line Height Selector */}
                <div class="space-y-1.5">
                  <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                    LINE HEIGHT
                  </label>
                  <div class="grid grid-cols-3 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-medium">
                    <button
                      onClick={() => handleUpdateSetting("lineHeight", "minus")}
                      class={`py-1.5 rounded ${
                        lineHeightLevel() === "minus"
                          ? "bg-[#1c283c] text-white"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Height -
                    </button>
                    <button
                      onClick={() => handleUpdateSetting("lineHeight", "default")}
                      class={`py-1.5 rounded ${
                        lineHeightLevel() === "default"
                          ? "bg-[#1c283c] text-white"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Default
                    </button>
                    <button
                      onClick={() => handleUpdateSetting("lineHeight", "plus")}
                      class={`py-1.5 rounded ${
                        lineHeightLevel() === "plus"
                          ? "bg-[#1c283c] text-white"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Height +
                    </button>
                  </div>
                </div>

                {/* Term Colors Toggle */}
                <div class="space-y-1.5">
                  <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                    TERM COLORS
                  </label>
                  <div class="grid grid-cols-2 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-medium">
                    <button
                      onClick={() => setTermColorsEnabled(true)}
                      class={`py-1.5 rounded ${
                        termColorsEnabled()
                          ? "bg-[#1c283c] text-white"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Enabled
                    </button>
                    <button
                      onClick={() => setTermColorsEnabled(false)}
                      class={`py-1.5 rounded ${
                        !termColorsEnabled()
                          ? "bg-[#1c283c] text-white"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Disabled
                    </button>
                  </div>
                </div>
              </div>
            </Show>

            {/* SETTINGS TAB SHEET */}
            <Show when={activeBottomTab() === "Settings"}>
              <div class="space-y-4 text-xs">
                {/* Global App Language */}
                <div class="space-y-1.5 notranslate" translate="no">
                  <div class="flex items-center justify-between">
                    <label class="text-[#64748b] font-bold uppercase text-[10px] tracking-wider">
                      BAHASA APLIKASI (GLOBAL TRANSLATE)
                    </label>
                    <span class="text-[10px] text-blue-400 font-medium">Bawaan Browser / Chrome</span>
                  </div>
                  <select
                    value={targetLanguage()}
                    onChange={(e) => handleUpdateSetting("targetLanguage", e.currentTarget.value)}
                    class="w-full bg-[#0f141c] border border-[#232d3f] rounded-lg px-3 py-2 text-[#f1f5f9] focus:outline-none font-medium cursor-pointer"
                  >
                    <For each={SUPPORTED_LANGUAGES}>
                      {(lang) => (
                        <option value={lang.code}>
                          {lang.flag} {lang.name}
                        </option>
                      )}
                    </For>
                  </select>
                  <p class="text-[10px] text-[#64748b]">
                    Menerjemahkan seluruh website, antarmuka, dan bab novel secara global menggunakan mesin bawaan browser.
                  </p>
                </div>

                {/* Website Theme */}
                <div class="space-y-1.5">
                  <label class="text-[#64748b] font-bold uppercase text-[10px] tracking-wider">
                    WEBSITE THEME
                  </label>
                  <div class="grid grid-cols-2 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-medium">
                    <button
                      onClick={() => setAppTheme("light")}
                      class={`py-1.5 rounded transition-all cursor-pointer ${
                        websiteTheme() === "Light"
                          ? "bg-white text-gray-900 font-bold shadow"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Light
                    </button>
                    <button
                      onClick={() => setAppTheme("dark")}
                      class={`py-1.5 rounded transition-all cursor-pointer ${
                        websiteTheme() === "Dark"
                          ? "bg-[#1c283c] text-white font-bold"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      Dark
                    </button>
                  </div>
                </div>

                {/* Reader Theme Colors */}
                <div class="space-y-1.5">
                  <label class="text-[#64748b] font-bold uppercase text-[10px] tracking-wider">
                    READER THEME
                  </label>
                  <div class="grid grid-cols-6 gap-1.5">
                    {/* Navy */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "navy")}
                      class={`h-8 rounded-lg bg-[#0f141c] border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "navy"
                          ? "border-blue-500 text-blue-400 ring-2 ring-blue-500/30"
                          : "border-[#2d3a4f] text-[#cbd5e1]"
                      }`}
                    >
                      "Aa"
                    </button>
                    {/* AMOLED Black */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "black")}
                      class={`h-8 rounded-lg bg-black border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "black"
                          ? "border-blue-500 text-white ring-2 ring-blue-500/30"
                          : "border-[#2d3a4f] text-[#888888]"
                      }`}
                    >
                      "Aa"
                    </button>
                    {/* Charcoal */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "charcoal")}
                      class={`h-8 rounded-lg bg-[#181a20] border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "charcoal"
                          ? "border-blue-500 text-white ring-2 ring-blue-500/30"
                          : "border-[#2d3a4f] text-[#999999]"
                      }`}
                    >
                      "Aa"
                    </button>
                    {/* Sepia */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "sepia")}
                      class={`h-8 rounded-lg bg-[#fbf0d9] border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "sepia"
                          ? "border-amber-600 text-[#382e21] ring-2 ring-amber-500/40"
                          : "border-[#dfceab] text-[#382e21]"
                      }`}
                    >
                      "Aa"
                    </button>
                    {/* Green Eye-care */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "green")}
                      class={`h-8 rounded-lg bg-[#dce8d6] border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "green"
                          ? "border-emerald-600 text-[#1b301b] ring-2 ring-emerald-500/40"
                          : "border-[#b8cdb0] text-[#1b301b]"
                      }`}
                    >
                      "Aa"
                    </button>
                    {/* Light White */}
                    <button
                      onClick={() => handleUpdateSetting("theme", "light")}
                      class={`h-8 rounded-lg bg-white border text-xs font-bold flex items-center justify-center ${
                        readerTheme() === "light"
                          ? "border-blue-600 text-black ring-2 ring-blue-500/30"
                          : "border-[#e5e7eb] text-black"
                      }`}
                    >
                      "Aa"
                    </button>
                  </div>
                </div>

                {/* Reader Type */}
                <div class="space-y-1.5">
                  <label class="text-[#64748b] font-bold uppercase text-[10px] tracking-wider">
                    READER TYPE
                  </label>
                  <div class="grid grid-cols-4 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center text-[11px] font-medium">
                    <For each={["Single Page", "Infinite", "Old Reader", "TTS"] as const}>
                      {(type) => (
                        <button
                          onClick={() => setReaderType(type)}
                          class={`py-1.5 rounded ${
                            readerType() === type
                              ? "bg-[#1c283c] text-white"
                              : "text-[#94a3b8] hover:text-white"
                          }`}
                        >
                          {type}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                {/* Auto-unlock Chapters Toggle */}
                <div class="flex items-center justify-between pt-2 border-t border-[#1e293b]">
                  <span class="text-[#cbd5e1] font-medium">Auto-unlock chapters</span>
                  <button
                    onClick={() => handleUpdateSetting("autoUnlock", !autoUnlock())}
                    class={`w-11 h-6 rounded-full transition-colors relative ${
                      autoUnlock() ? "bg-blue-600" : "bg-[#232d3f]"
                    }`}
                  >
                    <span
                      class={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                        autoUnlock() ? "right-1" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </Show>
          </div>
        </div>
      </Show>

      {/* 8. Table of Contents Drawer (Contents) */}
      <Show when={isContentsDrawerOpen()}>
        <div
          class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex justify-end"
          onClick={() => setIsContentsDrawerOpen(false)}
        >
          <div
            class="w-80 sm:w-96 bg-[#121721] border-l border-[#232d3f] h-full flex flex-col justify-between p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 mb-3">
                <span class="font-bold text-sm text-white">Table of Contents ({totalChaptersCount()} Chapters)</span>
                <button
                  onClick={() => setIsContentsDrawerOpen(false)}
                  class="p-1 rounded text-[#94a3b8] hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div class="space-y-1.5 max-h-[calc(100vh-140px)] overflow-y-auto pr-1 text-xs">
                <For each={chaptersListQuery.data || Array.from({ length: totalChaptersCount() }, (_, i) => ({ chapterNumber: i + 1, title: `Bab ${i + 1}` }))}>
                  {(ch) => {
                    const chNum = ch.chapterNumber;
                    const chTitle = ch.title || `Bab ${chNum}`;
                    return (
                      <button
                        onClick={() => {
                          changeChapter(chNum);
                          setIsContentsDrawerOpen(false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        class={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition-colors ${
                          currentChapter() === chNum
                            ? "bg-blue-600/20 border-blue-500 text-blue-300 font-bold"
                            : "bg-[#10151f] border-[#232d3f] text-[#cbd5e1] hover:border-gray-500"
                        }`}
                      >
                        <span class="truncate font-medium">#{chNum} {chTitle}</span>
                        <span class="text-[10px] text-[#64748b] shrink-0 ml-2">
                          {chNum <= (novel().unlockedChapters || 50) ? "Unlocked" : "Locked"}
                        </span>
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* 9. Add Term Modal */}
      <Show when={isAddTermModalOpen()}>
        <div
          class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddTermModalOpen(false)}
        >
          <div
            class="w-full max-w-md bg-[#161c27] border border-[#232d3f] rounded-xl p-5 shadow-2xl space-y-4 text-xs m-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <span class="font-bold text-sm text-white">Add Glossary Term</span>
              <button
                onClick={() => setIsAddTermModalOpen(false)}
                class="text-[#94a3b8] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div class="space-y-3">
              <div>
                <label class="text-[#94a3b8] font-medium block mb-1">Source Term (Raw)</label>
                <input
                  type="text"
                  placeholder="e.g. 空间 (Space / Dimension)"
                  value={newSourceTerm()}
                  onInput={(e) => setNewSourceTerm(e.currentTarget.value)}
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-2 text-[#f1f5f9] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label class="text-[#94a3b8] font-medium block mb-1">Target Translation</label>
                <input
                  type="text"
                  placeholder="e.g. Portable Dimensional Pocket"
                  value={newTargetTerm()}
                  onInput={(e) => setNewTargetTerm(e.currentTarget.value)}
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-2 text-[#f1f5f9] focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-2 border-t border-[#232d3f]">
              <button
                onClick={() => setIsAddTermModalOpen(false)}
                class="px-3 py-1.5 rounded-lg border border-[#2d3a4f] text-[#cbd5e1] hover:bg-[#1f293b]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsAddTermModalOpen(false);
                }}
                class="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
              >
                Save Term
              </button>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
