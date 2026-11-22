import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getUserProfileApi,
  getNovels,
  getDatabaseStatusApi,
  getNovelRequestsApi,
  getNovelSubmissionsApi,
  reviewNovelSubmissionApi,
  getAllProfilesApi,
  updateUserRoleOrLevelApi,
  updateUserApplesApi,
  reviewNovelRequestApi,
  deleteNovelApi,
  updateNovelStatusApi,
} from "../services/api";
import {
  Shield,
  ShieldAlert,
  Database,
  Users,
  BookOpen,
  Vote,
  Sparkles,
  Upload,
  Archive,
  AlertCircle,
  X,
  CheckCircle2,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";
import { BatchUploadTab } from "../components/BatchUploadTab";
import { AdminOverviewTab } from "../components/admin/AdminOverviewTab";
import { AdminNovelsTab } from "../components/admin/AdminNovelsTab";
import { AdminUsersTab } from "../components/admin/AdminUsersTab";
import { AdminSubmissionsTab } from "../components/admin/AdminSubmissionsTab";
import { AdminRequestsTab } from "../components/admin/AdminRequestsTab";
import { AdminAppleModal } from "../components/admin/AdminAppleModal";
import { AdminDeleteNovelModal } from "../components/admin/AdminDeleteNovelModal";

export const Route = createFileRoute("/admin")({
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
      title="Memuat Admin Panel"
      subtitle="Memverifikasi izin superuser dan memuat data antrean..."
    />
  ),
  component: AdminPanelComponent,
});

function AdminPanelComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = createSignal<
    "overview" | "novels" | "submissions" | "users" | "requests" | "batch-upload"
  >("overview");

  // Profile & Admin Check
  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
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

  // System Queries
  const novelsQuery = createQuery(() => ({
    queryKey: ["adminNovels"],
    queryFn: getNovels,
  }));
  const novels = () => novelsQuery.data || [];

  const dbStatusQuery = createQuery(() => ({
    queryKey: ["adminDbStatus"],
    queryFn: getDatabaseStatusApi,
  }));
  const dbStatus = () => dbStatusQuery.data;

  const requestsQuery = createQuery(() => ({
    queryKey: ["adminNovelRequests"],
    queryFn: getNovelRequestsApi,
  }));
  const requests = () => requestsQuery.data || [];

  const submissionsQuery = createQuery(() => ({
    queryKey: ["adminSubmissions"],
    queryFn: getNovelSubmissionsApi,
  }));
  const submissions = () => submissionsQuery.data || [];

  const profilesQuery = createQuery(() => ({
    queryKey: ["adminProfiles"],
    queryFn: getAllProfilesApi,
  }));
  const users = () => profilesQuery.data || [];

  // Actions & Feedback
  const [actionSuccess, setActionSuccess] = createSignal<string | null>(null);
  const [actionError, setActionError] = createSignal<string | null>(null);

  const notifyAction = (msg: string) => {
    setActionSuccess(msg);
    setActionError(null);
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const notifyError = (msg: string) => {
    setActionError(msg);
    setActionSuccess(null);
    setTimeout(() => setActionError(null), 5000);
  };

  const handleReviewSubmission = async (
    id: string,
    action: "approve" | "reject",
    title: string
  ) => {
    try {
      await reviewNovelSubmissionApi(id, action);
      queryClient.invalidateQueries({ queryKey: ["adminSubmissions"] });
      queryClient.invalidateQueries({ queryKey: ["adminNovels"] });
      notifyAction(
        action === "approve"
          ? `Karya "${title}" telah disetujui dan otomatis dipublikasikan ke katalog!`
          : `Karya "${title}" telah ditolak.`
      );
    } catch (e: any) {
      notifyError("Gagal memoderasi novel: " + (typeof e === "string" ? e : e?.message || "Terjadi kesalahan"));
    }
  };

  const handleReviewRequest = async (
    id: number,
    status: "Approved" | "Rejected" | "Translating",
    title: string
  ) => {
    try {
      const res = await reviewNovelRequestApi(id, status);
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["adminNovelRequests"] });
        notifyAction(res.message);
      } else {
        notifyError(res.message);
      }
    } catch (e: any) {
      notifyError("Gagal memproses permintaan: " + (typeof e === "string" ? e : e?.message || "Terjadi kesalahan"));
    }
  };

  const handleUpdateUserPrivilege = async (
    username: string,
    role: string,
    level: number
  ) => {
    try {
      const res = await updateUserRoleOrLevelApi(username, role, level);
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["adminProfiles"] });
        notifyAction(res.message);
      } else {
        notifyError(res.message);
      }
    } catch (e: any) {
      notifyError("Gagal memperbarui pengguna: " + (typeof e === "string" ? e : e?.message || "Terjadi kesalahan"));
    }
  };

  // Apple Balance Management Modal
  const [appleModalUser, setAppleModalUser] = createSignal<{ username: string; apples: number } | null>(null);
  const [appleMode, setAppleMode] = createSignal<"add" | "set">("add");
  const [appleAmount, setAppleAmount] = createSignal<number>(100);
  const [isSubmittingApple, setIsSubmittingApple] = createSignal<boolean>(false);

  const openAppleModal = (u: { username: string; apples: number }) => {
    setAppleModalUser(u);
    setAppleMode("add");
    setAppleAmount(100);
  };

  const handleSaveApple = async () => {
    const target = appleModalUser();
    if (!target) return;
    const amt = Math.max(0, appleAmount() || 0);

    setIsSubmittingApple(true);
    try {
      const res = await updateUserApplesApi(target.username, amt, appleMode());
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["adminProfiles"] });
        queryClient.invalidateQueries({ queryKey: ["userProfile"] });
        notifyAction(res.message);
        setAppleModalUser(null);
      } else {
        notifyError(res.message);
      }
    } catch (err: any) {
      notifyError(err?.message || "Gagal mengubah saldo Apple pengguna.");
    } finally {
      setIsSubmittingApple(false);
    }
  };

  // Novel Management: Status & Deletion
  const [novelToDelete, setNovelToDelete] = createSignal<{ id: string; title: string } | null>(null);
  const [isDeletingNovel, setIsDeletingNovel] = createSignal(false);

  const handleToggleNovelStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "Completed" ? "Ongoing" : "Completed";
    try {
      const res = await updateNovelStatusApi(id, nextStatus);
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["adminNovels"] });
        queryClient.invalidateQueries({ queryKey: ["novels"] });
        notifyAction(res.message);
      } else {
        notifyError(res.message);
      }
    } catch (e: any) {
      notifyError(e?.message || "Gagal memperbarui status novel.");
    }
  };

  const confirmDeleteNovel = async () => {
    const target = novelToDelete();
    if (!target) return;
    setIsDeletingNovel(true);
    try {
      const res = await deleteNovelApi(target.id);
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["adminNovels"] });
        queryClient.invalidateQueries({ queryKey: ["novels"] });
        notifyAction(res.message);
        setNovelToDelete(null);
      } else {
        notifyError(res.message);
      }
    } catch (e: any) {
      notifyError(e?.message || "Gagal menghapus novel.");
    } finally {
      setIsDeletingNovel(false);
    }
  };

  return (
    <div class="min-h-screen bg-[#0b0e14] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div class="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <div class="bg-gradient-to-r from-purple-900/40 via-[#161c27] to-[#161c27] border border-purple-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div class="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
            <Shield size={220} class="text-purple-400" />
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-900/40 shrink-0">
                <Shield size={28} />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h1 class="text-2xl font-bold text-white tracking-tight">
                    Autheria Admin Control Deck
                  </h1>
                  <span class="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full font-mono font-bold">
                    SYSTEM ROOT
                  </span>
                </div>
                <p class="text-xs text-[#94a3b8] mt-1">
                  Kontrol moderasi konten, antrean unggah novel (Level 2+), permintaan terjemahan, dan izin pengguna.
                </p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs font-semibold text-purple-300">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Super Admin Active
              </span>
            </div>
          </div>
        </div>

        {/* Global Feedback Notifications */}
        <Show when={actionSuccess()}>
          <div class="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center justify-between animate-fade-in">
            <div class="flex items-center gap-2">
              <CheckCircle2 size={16} />
              <span>{actionSuccess()}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} class="text-emerald-400/60 hover:text-emerald-400 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        </Show>

        <Show when={actionError()}>
          <div class="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center justify-between animate-fade-in">
            <div class="flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{actionError()}</span>
            </div>
            <button onClick={() => setActionError(null)} class="text-rose-400/60 hover:text-rose-400 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        </Show>

        {/* Access Denial Card for Non-Admins */}
        <Show when={!isAdmin()}>
          <div class="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-8 text-center space-y-4">
            <div class="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-lg shadow-rose-950/50">
              <ShieldAlert size={32} />
            </div>
            <div class="max-w-md mx-auto space-y-2">
              <h2 class="text-lg font-bold text-white">Akses Terbatas: Hanya Administrator</h2>
              <p class="text-xs text-[#94a3b8] leading-relaxed">
                Anda sedang masuk sebagai{" "}
                <strong class="text-rose-300">@{user()?.username || "Guest"}</strong> dengan peran{" "}
                <strong class="text-rose-300">{user()?.role || "Guest"}</strong>. Halaman ini memerlukan hak akses Admin sistem.
              </p>
            </div>
            <div class="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => navigate({ to: "/" })}
                class="px-4 py-2 bg-[#161c27] hover:bg-[#1f2737] text-white border border-[#232d3f] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Kembali ke Beranda
              </button>
              <button
                onClick={() => navigate({ to: "/login" })}
                class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Login Akun Admin
              </button>
            </div>
          </div>
        </Show>

        {/* Tab Navigation */}
        <Show when={isAdmin()}>
          <div class="flex items-center gap-2 border-b border-[#232d3f] pb-3 overflow-x-auto text-xs font-semibold">
            <button
              onClick={() => setActiveTab("overview")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "overview"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <Database size={14} />
              <span>Database & Overview</span>
            </button>

            <button
              onClick={() => setActiveTab("novels")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "novels"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <BookOpen size={14} />
              <span>Katalog Novel ({novels().length})</span>
            </button>

            <button
              onClick={() => setActiveTab("submissions")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "submissions"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <Upload size={14} />
              <span>Unggahan User ({submissions().filter((s) => s.status === "Pending Approval").length})</span>
            </button>

            <button
              onClick={() => setActiveTab("users")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "users"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <Users size={14} />
              <span>Pengguna & Role ({users().length})</span>
            </button>

            <button
              onClick={() => setActiveTab("requests")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "requests"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <Sparkles size={14} />
              <span>Permintaan Novel ({requests().length})</span>
            </button>

            <button
              onClick={() => setActiveTab("batch-upload")}
              class={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                activeTab() === "batch-upload"
                  ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30"
                  : "bg-[#161c27] text-[#94a3b8] hover:text-white hover:bg-[#1d2535] border border-[#232d3f]"
              }`}
            >
              <Archive size={14} />
              <span>Batch Upload .ZIP/.RAR</span>
            </button>
          </div>

          {/* TAB 1: OVERVIEW & DATABASE */}
          <Show when={activeTab() === "overview"}>
            <AdminOverviewTab
              novels={novels()}
              users={users()}
              submissions={submissions()}
              requests={requests()}
              dbStatus={dbStatus()}
            />
          </Show>

          {/* TAB 2: NOVELS CATALOG */}
          <Show when={activeTab() === "novels"}>
            <AdminNovelsTab
              novels={novels()}
              onNavigateToNovel={(id) => navigate({ to: `/novel/${id}` as any })}
              onToggleNovelStatus={handleToggleNovelStatus}
              onRequestDeleteNovel={(id, title) => setNovelToDelete({ id, title })}
            />
          </Show>

          {/* TAB 3: USERS & PERMISSIONS */}
          <Show when={activeTab() === "users"}>
            <AdminUsersTab
              users={users()}
              onOpenAppleModal={openAppleModal}
              onUpdateUserPrivilege={handleUpdateUserPrivilege}
            />
          </Show>

          {/* TAB 4: NOVEL UPLOAD SUBMISSIONS QUEUE (Level 2+) */}
          <Show when={activeTab() === "submissions"}>
            <AdminSubmissionsTab
              submissions={submissions()}
              onReviewSubmission={handleReviewSubmission}
            />
          </Show>

          {/* TAB 5: NOVEL REQUESTS QUEUE */}
          <Show when={activeTab() === "requests"}>
            <AdminRequestsTab
              requests={requests()}
              onReviewRequest={handleReviewRequest}
            />
          </Show>

          {/* TAB 6: BATCH UPLOAD (.ZIP / .RAR) */}
          <div class={activeTab() === "batch-upload" ? "block" : "hidden"}>
            <BatchUploadTab
              onNovelImported={() => {
                queryClient.invalidateQueries({ queryKey: ["adminNovels"] });
                queryClient.invalidateQueries({ queryKey: ["novels"] });
                notifyAction("Batch upload novel berhasil! Katalog telah diperbarui.");
              }}
              onNavigateToCatalog={() => setActiveTab("novels")}
            />
          </div>
        </Show>

        {/* MODAL: DELETE NOVEL */}
        <AdminDeleteNovelModal
          targetNovel={novelToDelete()}
          isDeleting={isDeletingNovel()}
          onClose={() => setNovelToDelete(null)}
          onConfirm={confirmDeleteNovel}
        />

        {/* MODAL: KELOLA SALDO APPLE */}
        <AdminAppleModal
          targetUser={appleModalUser()}
          mode={appleMode()}
          amount={appleAmount()}
          isSubmitting={isSubmittingApple()}
          onSetMode={setAppleMode}
          onSetAmount={setAppleAmount}
          onClose={() => setAppleModalUser(null)}
          onConfirm={handleSaveApple}
        />
      </div>
    </div>
  );
}
