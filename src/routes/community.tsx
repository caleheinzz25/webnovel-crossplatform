import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getCommunityPostsApi,
  createCommunityPostApi,
  likeCommunityPostApi,
  editCommunityPostApi,
  getUserProfileApi,
  calculateLevelInfo,
  CommunityPost,
} from "../services/api";
import {
  MessageCircle,
  Plus,
  Heart,
  MessageSquare,
  Filter,
  Flame,
  Clock,
  Sparkles,
  ExternalLink,
  Check,
  Search,
  Edit3,
  Lock,
  X,
  ShieldAlert,
} from "lucide-solid";

import { LoadingModal } from "../components/LoadingModal";

export const Route = createFileRoute("/community")({
  loader: async ({ context }: any) => {
    if (context?.queryClient) {
      await context.queryClient.ensureQueryData({
        queryKey: ["communityPosts"],
        queryFn: () => getCommunityPostsApi(),
      });
    }
  },
  pendingComponent: () => (
    <LoadingModal
      isRouterPending={true}
      title="Memuat Komunitas"
      subtitle="Menyiapkan thread diskusi dan percakapan komunitas..."
    />
  ),
  component: CommunityComponent,
});

function CommunityComponent() {
  const [selectedTopic, setSelectedTopic] = createSignal("All");
  const [isNewPostOpen, setIsNewPostOpen] = createSignal(false);
  const [newTitle, setNewTitle] = createSignal("");
  const [newContent, setNewContent] = createSignal("");
  const [newCategory, setNewCategory] = createSignal("Discussions");

  const queryClient = useQueryClient();

  // User Profile & Level 3 Privilege for Editing Chat
  const profileQuery = createQuery(() => ({
    queryKey: ["userProfile"],
    queryFn: getUserProfileApi,
  }));
  const userProfile = () => profileQuery.data;
  const canEditChat = () =>
    (userProfile()?.level || 1) >= 3 || userProfile()?.role?.toLowerCase() === "admin";

  const postsQuery = createQuery(() => ({
    queryKey: ["communityPosts"],
    queryFn: () => getCommunityPostsApi(),
  }));

  const posts = () => postsQuery.data || [];

  const [editingPostId, setEditingPostId] = createSignal<number | null>(null);
  const [editTitle, setEditTitle] = createSignal("");
  const [editContent, setEditContent] = createSignal("");
  const [chatNotice, setChatNotice] = createSignal<string | null>(null);

  const topics = [
    "All",
    "Discussions",
    "Recommendations",
    "Theories & Spoilers",
    "Translations",
    "Q&A",
  ];

  const filteredPosts = () =>
    selectedTopic() === "All"
      ? posts()
      : posts().filter((p) => p.category === selectedTopic());

  const handleLike = async (id: number) => {
    try {
      await likeCommunityPostApi(id);
      queryClient.invalidateQueries({ queryKey: ["communityPosts"] });
    } catch (err) {
      console.warn("Backend like error:", err);
    }
  };

  const handleOpenEditPost = (post: any) => {
    if (!canEditChat()) {
      setChatNotice(
        "Akses ditolak: Fitur Edit Chat / Diskusi memerlukan Level 3 (5.000 XP). Pengguna awal (Lv 1) mendapatkan +1 XP dari setiap bab novel yang dibaca."
      );
      setTimeout(() => setChatNotice(null), 4500);
      return;
    }
    setEditingPostId(post.id);
    setEditTitle(post.title);
    setEditContent(post.content);
  };

  const handleSaveEditPost = async () => {
    if (!editTitle().trim() || !editContent().trim() || editingPostId() === null) return;
    try {
      await editCommunityPostApi(editingPostId()!, editTitle(), editContent());
      queryClient.invalidateQueries({ queryKey: ["communityPosts"] });
      setEditingPostId(null);
      setChatNotice("Perubahan postingan tersimpan!");
      setTimeout(() => setChatNotice(null), 3000);
    } catch (e: any) {
      setChatNotice(typeof e === "string" ? e : "Gagal mengedit postingan.");
      setTimeout(() => setChatNotice(null), 3000);
    }
  };

  const handleCreatePost = async (e: Event) => {
    e.preventDefault();
    if (!newTitle().trim() || !newContent().trim()) return;

    try {
      await createCommunityPostApi({
        title: newTitle(),
        content: newContent(),
        category: newCategory(),
      });
      queryClient.invalidateQueries({ queryKey: ["communityPosts"] });
    } catch (err) {
      console.warn("Backend post error:", err);
    }

    setNewTitle("");
    setNewContent("");
    setIsNewPostOpen(false);
  };

  return (
    <div class="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
              <MessageCircle size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Community & Forums
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Autheria reader discussions, novel recommendations, and theory crafting
          </p>
        </div>

        <button
          onClick={() => setIsNewPostOpen(!isNewPostOpen())}
          class="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Create New Post</span>
        </button>
      </div>

      {/* New Post Form Modal/Card */}
      <Show when={isNewPostOpen()}>
        <form
          onSubmit={handleCreatePost}
          class="bg-[#161c27] border border-blue-500/40 rounded-2xl p-5 shadow-xl space-y-4"
        >
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-blue-400">
              Create New Discussion Topic
            </h3>
            <button
              type="button"
              onClick={() => setIsNewPostOpen(false)}
              class="text-xs text-[#64748b] hover:text-white"
            >
              Close ✕
            </button>
          </div>

          <div>
            <label class="block text-[11px] text-[#94a3b8] mb-1">Topic Category</label>
            <select
              value={newCategory()}
              onChange={(e) => setNewCategory(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] text-white px-3 py-1.5 rounded-lg text-xs w-full sm:w-60 focus:outline-none focus:border-blue-500"
            >
              <option value="Discussions">General Discussions</option>
              <option value="Recommendations">Novel Recommendations</option>
              <option value="Theories & Spoilers">Theories & Spoilers</option>
              <option value="Translations">Translations & Terminology</option>
              <option value="Q&A">Q&A</option>
            </select>
          </div>

          <div>
            <label class="block text-[11px] text-[#94a3b8] mb-1">Topic Title</label>
            <input
              type="text"
              placeholder="What would you like to discuss?"
              value={newTitle()}
              onInput={(e) => setNewTitle(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] text-white px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label class="block text-[11px] text-[#94a3b8] mb-1">Post Content</label>
            <textarea
              rows={4}
              placeholder="Share your thoughts, recommendations, or questions clearly..."
              value={newContent()}
              onInput={(e) => setNewContent(e.currentTarget.value)}
              class="w-full bg-[#10151f] border border-[#232d3f] text-white px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewPostOpen(false)}
              class="px-3 py-1.5 text-xs text-[#94a3b8] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg shadow-sm"
            >
              Publish Topic
            </button>
          </div>
        </form>
      </Show>

      {/* Category Pills & Discord Callout */}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <For each={topics}>
            {(topic) => (
              <button
                onClick={() => setSelectedTopic(topic)}
                class={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedTopic() === topic
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-[#161c27] border border-[#232d3f] text-[#94a3b8] hover:text-white"
                }`}
              >
                {topic}
              </button>
            )}
          </For>
        </div>

        <Show when={chatNotice()}>
          <div class="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-xl flex items-center gap-2">
            <ShieldAlert size={16} class="shrink-0" />
            <span>{chatNotice()}</span>
          </div>
        </Show>

        <a
          href="https://discord.gg/autheria"
          target="_blank"
          rel="noreferrer"
          class="flex items-center gap-2 bg-[#5865F2]/15 hover:bg-[#5865F2]/25 border border-[#5865F2]/40 text-[#8591f7] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors self-start sm:self-auto shrink-0"
        >
          <MessageCircle size={14} />
          <span>Join Autheria Discord</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Discussion Posts List */}
      <div class="space-y-4">
        <Show
          when={filteredPosts().length > 0}
          fallback={
            <div class="text-center py-12 bg-[#161c27] border border-[#232d3f] rounded-2xl p-8 space-y-3">
              <MessageSquare size={36} class="text-indigo-400 mx-auto opacity-70" />
              <h3 class="text-white font-semibold text-base">Belum Ada Diskusi Komunitas</h3>
              <p class="text-xs text-slate-400 max-w-md mx-auto">
                Jadilah yang pertama memulai topik diskusi baru atau berbagi teori seputar novel favorit Anda!
              </p>
            </div>
          }
        >
          <For each={filteredPosts()}>
          {(post) => (
            <article class="bg-[#161c27] border border-[#232d3f] hover:border-[#324057] rounded-2xl p-5 shadow-sm transition-colors space-y-3">
              {/* Post Header */}
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                  <div
                    class="w-8 h-8 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-sm overflow-hidden"
                  >
                    <Show
                      when={post.authorAvatar}
                      fallback={<span>{post.author ? post.author[0] : "U"}</span>}
                    >
                      <img src={post.authorAvatar} alt={post.author} class="w-full h-full object-cover" />
                    </Show>
                  </div>
                  <div>
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-xs text-white">{post.author}</span>
                      <span class="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 font-medium">
                        {post.authorTier || "Member"}
                      </span>
                    </div>
                    <span class="text-[10px] text-[#64748b]">{post.time}</span>
                  </div>
                </div>

                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  {post.category}
                </span>
              </div>

              {/* Title & Content */}
              <div>
                <h3 class="text-sm sm:text-base font-bold text-white mb-1.5 hover:text-blue-400 transition-colors cursor-pointer">
                  {post.title}
                </h3>
                <p class="text-xs text-[#cbd5e1] leading-relaxed bg-[#10151f] p-3 rounded-xl border border-[#1e2736]">
                  {post.content}
                </p>
              </div>

              {/* Tags & Action Buttons */}
              <div class="flex items-center justify-between pt-2 text-xs border-t border-[#232d3f]/60">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <For each={[post.category, "Autheria"]}>
                    {(tag) => (
                      <span class="text-[10px] text-[#64748b] bg-[#10151f] px-2 py-0.5 rounded border border-[#1e2736]">
                        #{tag}
                      </span>
                    )}
                  </For>
                </div>

                <div class="flex items-center gap-4 text-[#94a3b8]">
                  <button
                    onClick={() => handleOpenEditPost(post)}
                    class={`flex items-center gap-1 transition-colors cursor-pointer text-[11px] ${
                      canEditChat() ? "hover:text-blue-400" : "text-[#55637a] hover:text-[#7888a3]"
                    }`}
                    title={!canEditChat() ? "Memerlukan Level 3 (5.000 XP) untuk edit chat" : "Edit Post"}
                  >
                    <Show when={canEditChat()} fallback={<Lock size={12} />}>
                      <Edit3 size={12} />
                    </Show>
                    <span>{canEditChat() ? "Edit" : "Lv.3"}</span>
                  </button>

                  <button
                    onClick={() => handleLike(post.id)}
                    class={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                      post.isLiked ? "text-rose-500 font-bold" : "hover:text-rose-400"
                    }`}
                  >
                    <Heart size={14} class={post.isLiked ? "fill-rose-500" : ""} />
                    <span>{post.likes}</span>
                  </button>

                  <button class="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer">
                    <MessageSquare size={14} />
                    <span>{post.replies} Replies</span>
                  </button>
                </div>
              </div>
            </article>
          )}
        </For>
        </Show>
      </div>

      {/* Edit Community Post Modal (Level 3 Required) */}
      <Show when={editingPostId() !== null}>
        <div class="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto z-50">
          <div class="bg-[#151c27] border border-[#232d3f] rounded-2xl w-full max-w-lg m-auto p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <div class="flex items-center gap-2">
                <Edit3 size={18} class="text-blue-400" />
                <h3 class="text-sm font-bold text-white">Edit Diskusi / Chat (Hak Akses Lv 3)</h3>
              </div>
              <button onClick={() => setEditingPostId(null)} class="text-[#94a3b8] hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94a3b8] mb-1 font-semibold">Judul Topik</label>
                <input
                  type="text"
                  value={editTitle()}
                  onInput={(e) => setEditTitle(e.currentTarget.value)}
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label class="block text-[#94a3b8] mb-1 font-semibold">Isi Pesan / Konten</label>
                <textarea
                  rows={5}
                  value={editContent()}
                  onInput={(e) => setEditContent(e.currentTarget.value)}
                  class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-2 border-t border-[#232d3f]">
              <button
                onClick={() => setEditingPostId(null)}
                class="px-4 py-2 text-xs text-[#94a3b8] hover:text-white"
              >
                Batal
              </button>
              <button
                onClick={handleSaveEditPost}
                class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
