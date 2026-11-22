import { For, Show } from "solid-js";
import { Upload } from "lucide-solid";
import type { NovelSubmission } from "../../services/types";

interface AdminSubmissionsTabProps {
  submissions: NovelSubmission[];
  onReviewSubmission: (id: string, action: "approve" | "reject", title: string) => void;
}

export function AdminSubmissionsTab(props: AdminSubmissionsTabProps) {
  return (
    <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-6 shadow-sm space-y-4">
      <div class="border-b border-[#232d3f] pb-3 flex items-center justify-between">
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-bold text-white">Antrean Unggahan Novel (Upload Submissions Queue)</h3>
            <span class="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded font-mono font-bold">
              LEVEL 2+ USERS
            </span>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Tinjau berkas .txt/.epub yang diunggah pengguna, setujui untuk publikasi otomatis ke katalog, atau tolak.
          </p>
        </div>
        <span class="text-xs text-purple-400 font-mono font-bold bg-purple-500/10 border border-purple-500/30 px-2 py-0.5 rounded">
          {props.submissions.length} Submissions
        </span>
      </div>

      <Show
        when={props.submissions.length > 0}
        fallback={
          <div class="p-8 text-center bg-[#10151f] rounded-xl border border-[#1e2736] space-y-2">
            <Upload size={24} class="text-[#64748b] mx-auto" />
            <p class="text-xs text-[#94a3b8]">Belum ada unggahan novel baru yang menunggu persetujuan.</p>
          </div>
        }
      >
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-[#cbd5e1]">
            <thead class="bg-[#10151f] text-[#64748b] font-bold uppercase text-[10px] border-b border-[#232d3f]">
              <tr>
                <th class="py-3 px-3">Cover & Title</th>
                <th class="py-3 px-3">Uploader</th>
                <th class="py-3 px-3">Genre & Chapters</th>
                <th class="py-3 px-3">Word Count</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1e2736]">
              <For each={props.submissions}>
                {(sub) => (
                  <tr class="hover:bg-[#1a2332]/50 transition-colors">
                    <td class="py-3 px-3 flex items-center gap-3">
                      <img
                        src={sub.cover || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80"}
                        alt={sub.title}
                        class="w-10 h-14 object-cover rounded-md border border-[#232d3f] shrink-0"
                      />
                      <div>
                        <div class="font-bold text-white line-clamp-1">{sub.title}</div>
                        <div class="text-[10px] text-[#64748b] font-mono">{sub.rawTitle || sub.id}</div>
                        <div class="text-[10px] text-[#94a3b8]">Author: {sub.author || "Unknown"}</div>
                      </div>
                    </td>
                    <td class="py-3 px-3">
                      <div class="font-bold text-white">{sub.userId}</div>
                      <div class="text-[10px] text-[#64748b]">{sub.createdAt || "Recently"}</div>
                    </td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                        {sub.genre || "General"}
                      </span>
                      <div class="text-[11px] font-mono text-[#94a3b8] mt-1">{sub.chaptersCount} Chapters</div>
                    </td>
                    <td class="py-3 px-3 font-mono text-purple-400 font-bold">
                      {(sub.wordsCount || 0).toLocaleString()} Words
                    </td>
                    <td class="py-3 px-3">
                      <span
                        class={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sub.status === "Approved"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : sub.status === "Rejected"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td class="py-3 px-3 text-right">
                      <Show
                        when={sub.status === "Pending Approval"}
                        fallback={
                          <span class="text-[11px] text-[#64748b] font-mono">
                            {sub.status === "Approved" ? "Published ✓" : "Rejected ✕"}
                          </span>
                        }
                      >
                        <div class="space-x-1.5">
                          <button
                            onClick={() => props.onReviewSubmission(sub.id, "approve", sub.title)}
                            class="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded text-[11px] font-semibold cursor-pointer"
                          >
                            Approve & Publish
                          </button>
                          <button
                            onClick={() => props.onReviewSubmission(sub.id, "reject", sub.title)}
                            class="px-2.5 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded text-[11px] font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </Show>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </div>
  );
}
