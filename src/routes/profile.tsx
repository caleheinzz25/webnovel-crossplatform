import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getUserProfileApi,
  updateUserProfileApi,
  updateUserAiSettingsApi,
  getLibraryNovels,
  calculateLevelInfo,
  UpdateAiSettingsParams,
} from "../services/api";
import {
  User,
  Shield,
  BookOpen,
  Apple,
  Settings,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { ProfileOverviewTab } from "../components/profile/ProfileOverviewTab";
import { ProfileLibraryTab } from "../components/profile/ProfileLibraryTab";
import { ProfileAppleTab } from "../components/profile/ProfileAppleTab";
import { ProfileSettingsTab } from "../components/profile/ProfileSettingsTab";
import { ProfileEditModal } from "../components/profile/ProfileEditModal";

export const Route = createFileRoute("/profile")({
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await context.queryClient.ensureQueryData({
        queryKey: ["userProfile"],
        queryFn: getUserProfileApi,
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Profil Pengguna"
      subtitle="Menghubungkan akun, statistik XP, dan riwayat membaca..."
    />
  ),
  component: ProfileComponent,
});

function ProfileComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = createSignal<
    "overview" | "library" | "apple" | "settings"
  >("overview");

  // User Profile Query
  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));
  const user = () => profileQuery.data;

  // Library Query
  const libraryQuery = createQuery(() => ({
    queryKey: ["profileLibraryNovels"],
    queryFn: getLibraryNovels,
  }));
  const library = () => libraryQuery.data || [];

  const isLoggedIn = () =>
    Boolean(
      user() &&
        user()?.role?.toLowerCase() !== "guest" &&
        user()?.username?.toLowerCase() !== "guest" &&
        user()?.username !== "" &&
        Boolean(user()?.email || user()?.role?.toLowerCase() === "admin")
    );

  const levelInfo = () =>
    calculateLevelInfo(user()?.xp ?? 0, user()?.role ?? "member");

  // Profile Edit Modal State
  const [isEditOpen, setIsEditOpen] = createSignal(false);
  const [editUsername, setEditUsername] = createSignal("");
  const [editBio, setEditBio] = createSignal("");
  const [editAvatar, setEditAvatar] = createSignal("");
  const [editGeminiKey, setEditGeminiKey] = createSignal("");
  const [editDeepseekKey, setEditDeepseekKey] = createSignal("");
  const [editOpenrouterKey, setEditOpenrouterKey] = createSignal("");
  const [editAiProvider, setEditAiProvider] = createSignal<"gemini" | "deepseek" | "openrouter">("gemini");
  const [isSavingProfile, setIsSavingProfile] = createSignal(false);

  const openEditModal = () => {
    if (user()) {
      setEditUsername(user()!.username);
      setEditBio(user()!.bio || "");
      setEditAvatar(user()!.avatar || "");
      setEditGeminiKey(user()!.geminiApiKey || "");
      setEditDeepseekKey(user()!.deepseekApiKey || "");
      setEditOpenrouterKey(user()!.openrouterApiKey || "");
      setEditAiProvider(user()!.aiProvider || "gemini");
      setIsEditOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      await updateUserProfileApi(
        editUsername(),
        editBio(),
        editOpenrouterKey(),
        editGeminiKey(),
        editDeepseekKey(),
        editAvatar()
      );
      await updateUserAiSettingsApi({
        provider: editAiProvider(),
        geminiApiKey: editGeminiKey(),
        deepseekApiKey: editDeepseekKey(),
        openrouterApiKey: editOpenrouterKey(),
      });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      setIsEditOpen(false);
    } catch (e) {
      console.error("Error updating profile:", e);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveAiSettings = async (params: UpdateAiSettingsParams) => {
    await updateUserAiSettingsApi(params);
    queryClient.invalidateQueries({ queryKey: ["userProfile"] });
  };

  return (
    <div class="min-h-screen bg-[#0b0e14] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div class="max-w-6xl mx-auto space-y-6">
        <Show when={user()}>
          {(u) => (
            <>
              {/* Profile Header */}
              <ProfileHeader
                user={u()}
                isLoggedIn={isLoggedIn()}
                levelInfo={levelInfo()}
                onOpenEditModal={openEditModal}
                onNavigateLogin={() => navigate({ to: "/login" as any })}
              />

              {/* Navigation Tabs */}
              <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3 overflow-x-auto text-xs font-semibold">
                <button
                  onClick={() => setActiveTab("overview")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "overview"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <User size={14} />
                  <span>Overview & Progres</span>
                </button>

                <button
                  onClick={() => setActiveTab("library")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "library"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <BookOpen size={14} />
                  <span>Library ({library().length})</span>
                </button>

                <button
                  onClick={() => setActiveTab("apple")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "apple"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <Apple size={14} />
                  <span>Dompet Apple ({u().apples.toLocaleString()})</span>
                </button>

                <button
                  onClick={() => setActiveTab("settings")}
                  class={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab() === "settings"
                      ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                      : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
                  }`}
                >
                  <Settings size={14} />
                  <span>Pengaturan AI & Reader</span>
                </button>
              </div>

              {/* Tab Contents */}
              <Show when={activeTab() === "overview"}>
                <ProfileOverviewTab user={u()} levelInfo={levelInfo()} />
              </Show>

              <Show when={activeTab() === "library"}>
                <ProfileLibraryTab
                  library={library()}
                  onNavigateLibrary={() => navigate({ to: "/library" as any })}
                  onNavigateNovels={() => navigate({ to: "/novels" as any })}
                  onNavigateRead={(novelId, ch) =>
                    navigate({ to: `/read/${novelId}` as any, search: { ch } as any })
                  }
                />
              </Show>

              <Show when={activeTab() === "apple"}>
                <ProfileAppleTab user={u()} />
              </Show>

              <Show when={activeTab() === "settings"}>
                <ProfileSettingsTab
                  user={u()}
                  onSaveAiSettings={handleSaveAiSettings}
                />
              </Show>

              {/* Edit Profile Modal */}
              <ProfileEditModal
                isOpen={isEditOpen()}
                username={editUsername()}
                bio={editBio()}
                avatar={editAvatar()}
                geminiKey={editGeminiKey()}
                deepseekKey={editDeepseekKey()}
                openrouterKey={editOpenrouterKey()}
                aiProvider={editAiProvider()}
                isSaving={isSavingProfile()}
                onSetUsername={setEditUsername}
                onSetBio={setEditBio}
                onSetAvatar={setEditAvatar}
                onSetGeminiKey={setEditGeminiKey}
                onSetDeepseekKey={setEditDeepseekKey}
                onSetOpenrouterKey={setEditOpenrouterKey}
                onSetAiProvider={setEditAiProvider}
                onClose={() => setIsEditOpen(false)}
                onSave={handleSaveProfile}
              />
            </>
          )}
        </Show>
      </div>
    </div>
  );
}
