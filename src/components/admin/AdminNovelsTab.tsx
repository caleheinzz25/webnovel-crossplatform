import { createSignal, createMemo, For } from "solid-js";
import { BookOpen, Search, Trash2 } from "lucide-solid";
import type { Novel } from "../../services/types";

interface AdminNovelsTabProps {
  novels: Novel[];
  onNavigateToNovel: (id: string) => void;
  onToggleNovelStatus: (id: string, currentStatus: string) => void;
  onRequestDeleteNovel: (id: string, title: string) => void;
}

export function AdminNovelsTab(props: AdminNovelsTabProps) {
  const [novelSearch, setNovelSearch] = createSignal("");

  const filteredNovels = createMemo(() => {
    const q = novelSearch().toLowerCase().trim();
    if (!q) return props.novels;
    return props.novels.filter((n) => {
      const authorStr =
        typeof n.author === "string"
          ? n.author
          : typeof n.author === "object" && n.author !== null
          ? `${(n.author as { raw?: string; pinyin?: string }).raw || ""} ${(n.author as { raw?: string; pinyin?: string }).pinyin || ""}`
          : "";

      return (
        (n.title || "").toLowerCase().includes(q) ||
        (n.id || "").toLowerCase().includes(q) ||
        (n.rawTitle || "").toLowerCase().includes(q) ||
        authorStr.toLowerCase().includes(q)
      );
    });
  });

  return (
    <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-6 shadow-sm space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232d3f] pb-4">
        <div>
          <h3 class="text-sm font-bold text-white">Catalog Management</h3>
          <p class="text-xs text-[#94a3b8]">Live catalog entries queried from Supabase public.novels</p>
        </div>

        <div class="flex items-center gap-2">
          <div class="relative">
            <Search size={14} class="absolute left-2.5 top-2.5 text-[#64748b]" />
            <input
              type="text"
              placeholder="Search novels..."
              value={novelSearch()}
              onInput={(e) => setNovelSearch(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] text-white rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 w-48 sm:w-60"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-[#cbd5e1]">
          <thead class="bg-[#10151f] text-[#64748b] font-bold uppercase text-[10px] border-b border-[#232d3f]">
            <tr>
              <th class="py-3 px-3">Cover & Title</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 px-3">Chapters</th>
              <th class="py-3 px-3">Rating</th>
              <th class="py-3 px-3">Views</th>
              <th class="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#1e2736]">
            <For
              each={filteredNovels()}
              fallback={
                <tr>
                  <td colspan={6} class="py-10 text-center text-[#64748b]">
                    <div class="space-y-1">
                      <BookOpen size={22} class="mx-auto text-[#475569]" />
                      <p class="text-xs text-[#94a3b8]">Tidak ada novel ditemukan di katalog.</p>
                    </div>
                  </td>
                </tr>
              }
            >
              {(n) => (
                <tr class="hover:bg-[#1a2332]/50 transition-colors">
                  <td class="py-3 px-3 flex items-center gap-3">
                    <img
                      src={n.cover}
                      alt={n.title}
                      class="w-10 h-14 object-cover rounded-md border border-[#232d3f] shrink-0"
                    />
                    <div>
                      <div class="font-bold text-white line-clamp-1">{n.title}</div>
                      <div class="text-[10px] text-[#64748b] font-mono">{n.id}</div>
                    </div>
                  </td>
                  <td class="py-3 px-3">
                    <span
                      class={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        n.status === "Completed"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                      }`}
                    >
                      {n.status}
                    </span>
                  </td>
                  <td class="py-3 px-3 font-mono">{n.chapters} Chs</td>
                  <td class="py-3 px-3 font-mono text-amber-400 font-bold">{n.rating > 0 ? `${n.rating} ★` : "-"}</td>
                  <td class="py-3 px-3 font-mono">{n.views}</td>
                  <td class="py-3 px-3 text-right">
                    <div class="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        onClick={() => props.onToggleNovelStatus(n.id, n.status)}
                        class="px-2 py-1 bg-[#10151f] hover:bg-[#1f293b] text-[#cbd5e1] border border-[#232d3f] rounded text-[11px] font-semibold cursor-pointer"
                        title="Ubah Status Novel"
                      >
                        {n.status === "Completed" ? "Set Ongoing" : "Set Tamat"}
                      </button>
                      <button
                        onClick={() => props.onNavigateToNovel(n.id)}
                        class="px-2 py-1 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Lihat
                      </button>
                      <button
                        onClick={() => props.onRequestDeleteNovel(n.id, n.title)}
                        class="p-1 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded text-[11px] cursor-pointer"
                        title="Hapus Novel"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}
