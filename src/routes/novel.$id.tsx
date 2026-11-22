import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { getNovelById, Novel } from "../data/mockNovels";
import {
  getNovelDetail,
  getLibraryNovels,
  addToLibraryApi,
  removeFromLibraryApi,
  getUserProfileApi,
  editNovelTagsGenreApi,
  editNovelLoreApi,
  calculateLevelInfo,
} from "../services/api";
import {
  Star,
  BookOpen,
  MessageSquare,
  Scroll,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";
import { NovelHeroHeader } from "../components/novel/NovelHeroHeader";
import { NovelAboutTab } from "../components/novel/NovelAboutTab";
import { NovelChaptersTab } from "../components/novel/NovelChaptersTab";
import { NovelReviewsTab } from "../components/novel/NovelReviewsTab";
import { NovelLoreTab } from "../components/novel/NovelLoreTab";
import { NovelTagsModal } from "../components/novel/NovelTagsModal";
import { NovelLoreModal } from "../components/novel/NovelLoreModal";

export const Route = createFileRoute("/novel/$id")({
  loader: async ({ params, context }: any) => {
    if (context?.queryClient && params?.id) {
      await context.queryClient.ensureQueryData({
        queryKey: ["novel", params.id],
        queryFn: () => getNovelDetail(params.id),
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Detail Novel"
      subtitle="Mengambil sinopsis, bab, dan data karakter dari database..."
    />
  ),
  component: NovelDetailComponent,
});

function NovelDetailComponent() {
  const params = Route.useParams();
  const id = () => params().id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Queries
  const novelQuery = createQuery(() => ({
    queryKey: ["novel", id()],
    queryFn: () => getNovelDetail(id()),
  }));
  const novel = () => novelQuery.data || getNovelById(id());

  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));
  const user = () => profileQuery.data;

  const libraryQuery = createQuery(() => ({
    queryKey: ["profileLibraryNovels"],
    queryFn: getLibraryNovels,
  }));

  const libraryItem = () =>
    (libraryQuery.data || []).find((n) => n.id === id());

  const lastReadChapter = () => {
    let ch = libraryItem()?.currentChapter || 1;
    if (typeof localStorage !== "undefined") {
      try {
        const saved = Number(localStorage.getItem("autheria_last_ch_" + id()));
        if (saved && saved > 0) ch = Math.max(ch, saved);
      } catch (_) {}
    }
    return ch;
  };

  const isInLibrary = () =>
    Boolean(libraryItem());

  const levelInfo = () =>
    calculateLevelInfo(user()?.xp ?? 0, user()?.role ?? "member");
  const canEditPrivileges = () => levelInfo().canEditChatLoreGenreTag;

  // Active Tab
  const [activeTab, setActiveTab] = createSignal<
    "About" | "Chapters" | "Reviews" | "Char & Lore"
  >("About");

  // Library Action
  const [isAddingToLibrary, setIsAddingToLibrary] = createSignal(false);
  const handleToggleLibrary = async () => {
    setIsAddingToLibrary(true);
    try {
      if (isInLibrary()) {
        await removeFromLibraryApi(id());
      } else {
        await addToLibraryApi(id());
      }
      queryClient.invalidateQueries({ queryKey: ["profileLibraryNovels"] });
      queryClient.invalidateQueries({ queryKey: ["novel", id()] });
    } catch (e) {
      console.error("Library toggle error:", e);
    } finally {
      setIsAddingToLibrary(false);
    }
  };

  // Modals
  const [isTagsModalOpen, setIsTagsModalOpen] = createSignal(false);
  const [isSavingTags, setIsSavingTags] = createSignal(false);

  const [isLoreModalOpen, setIsLoreModalOpen] = createSignal(false);
  const [isSavingLore, setIsSavingLore] = createSignal(false);
  const [extraLore, setExtraLore] = createSignal<Array<{ title: string; desc: string }>>([]);

  const handleSaveTags = async (genre: string, tags: string[]) => {
    setIsSavingTags(true);
    try {
      await editNovelTagsGenreApi(id(), tags, genre);
      queryClient.invalidateQueries({ queryKey: ["novel", id()] });
      setIsTagsModalOpen(false);
    } catch (e) {
      console.error("Error updating tags:", e);
    } finally {
      setIsSavingTags(false);
    }
  };

  const handleSaveLore = async (title: string, desc: string) => {
    setIsSavingLore(true);
    try {
      await editNovelLoreApi(id(), title, desc);
      setExtraLore((prev) => [...prev, { title, desc }]);
      setIsLoreModalOpen(false);
    } catch (e) {
      console.error("Error saving lore:", e);
    } finally {
      setIsSavingLore(false);
    }
  };

  return (
    <div class="min-h-screen bg-[#0b0e14] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div class="max-w-6xl mx-auto space-y-6">
        <Show when={novel()}>
          {(n) => (
            <>
              {/* Novel Hero Header */}
              <NovelHeroHeader
                novel={n()}
                isInLibrary={isInLibrary()}
                isAddingToLibrary={isAddingToLibrary()}
                canEditPrivileges={canEditPrivileges()}
                startChapter={lastReadChapter()}
                onStartReading={() =>
                  navigate({ to: `/read/${id()}` as any, search: { ch: lastReadChapter() } as any })
                }
                onToggleLibrary={handleToggleLibrary}
                onOpenTagsModal={() => setIsTagsModalOpen(true)}
                onOpenLoreModal={() => setIsLoreModalOpen(true)}
              />

              {/* Navigation Tabs */}
              <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3 overflow-x-auto text-xs font-semibold">
                <button
                  onClick={() => setActiveTab("About")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "About"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <BookOpen size={14} />
                  <span>Sinopsis & Detail</span>
                </button>

                <button
                  onClick={() => setActiveTab("Chapters")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "Chapters"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <BookOpen size={14} />
                  <span>Daftar Bab ({n().chapters})</span>
                </button>

                <button
                  onClick={() => setActiveTab("Reviews")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "Reviews"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <MessageSquare size={14} />
                  <span>Ulasan Pembaca</span>
                </button>

                <button
                  onClick={() => setActiveTab("Char & Lore")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "Char & Lore"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <Scroll size={14} />
                  <span>Karakter & Lore Dunia</span>
                </button>
              </div>

              {/* Tab Contents */}
              <Show when={activeTab() === "About"}>
                <NovelAboutTab novel={n()} />
              </Show>

              <Show when={activeTab() === "Chapters"}>
                <NovelChaptersTab
                  novel={n()}
                  onReadChapter={(ch) =>
                    navigate({ to: `/read/${id()}` as any, search: { ch } as any })
                  }
                />
              </Show>

              <Show when={activeTab() === "Reviews"}>
                <NovelReviewsTab
                  reviews={[]}
                  onOpenReviewModal={() => {}}
                />
              </Show>

              <Show when={activeTab() === "Char & Lore"}>
                <NovelLoreTab
                  canEdit={canEditPrivileges()}
                  extraLore={extraLore()}
                  onOpenLoreEditor={() => setIsLoreModalOpen(true)}
                />
              </Show>

              {/* Modals */}
              <NovelTagsModal
                isOpen={isTagsModalOpen()}
                genre={n().genre}
                tags={n().tags}
                isSaving={isSavingTags()}
                onClose={() => setIsTagsModalOpen(false)}
                onSave={handleSaveTags}
              />

              <NovelLoreModal
                isOpen={isLoreModalOpen()}
                isSaving={isSavingLore()}
                onClose={() => setIsLoreModalOpen(false)}
                onSave={handleSaveLore}
              />
            </>
          )}
        </Show>
      </div>
    </div>
  );
}
