import { For } from "solid-js";
import { Sparkles } from "lucide-solid";
import type { NovelRequest } from "../../services/types";

interface AdminRequestsTabProps {
  requests: NovelRequest[];
  onReviewRequest: (id: number, status: "Approved" | "Rejected" | "Translating", title: string) => void;
}

export function AdminRequestsTab(props: AdminRequestsTabProps) {
  return (
    <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-6 shadow-sm space-y-4">
      <div class="border-b border-[#232d3f] pb-3 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-bold text-white">Novel Requests Review Queue</h3>
          <p class="text-xs text-[#94a3b8]">
            Review user translation requests, vote totals, and approve or reject submissions.
          </p>
        </div>
        <span class="text-xs text-purple-400 font-mono font-bold bg-purple-500/10 border border-purple-500/30 px-2 py-0.5 rounded">
          {props.requests.length} Requests
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-[#cbd5e1]">
          <thead class="bg-[#10151f] text-[#64748b] font-bold uppercase text-[10px] border-b border-[#232d3f]">
            <tr>
              <th class="py-3 px-3">Title & Raw Title</th>
              <th class="py-3 px-3">Genre / Source</th>
              <th class="py-3 px-3">Requested By</th>
              <th class="py-3 px-3">Upvotes</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 px-3 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#1e2736]">
            <For
              each={props.requests}
              fallback={
                <tr>
                  <td colspan={6} class="py-10 text-center text-[#64748b]">
                    <div class="space-y-1">
                      <Sparkles size={22} class="mx-auto text-[#475569]" />
                      <p class="text-xs text-[#94a3b8]">Belum ada permintaan novel dari pembaca.</p>
                    </div>
                  </td>
                </tr>
              }
            >
              {(req) => (
                <tr class="hover:bg-[#1a2332]/50 transition-colors">
                  <td class="py-3 px-3">
                    <div class="font-bold text-white">{req.title}</div>
                    <div class="text-[10px] text-[#64748b]">{req.rawTitle}</div>
                  </td>
                  <td class="py-3 px-3">
                    <div class="font-semibold text-blue-400">{req.genre || "General"}</div>
                    <div class="text-[10px] text-[#64748b] truncate max-w-48">{req.sourceUrl || "Web"}</div>
                  </td>
                  <td class="py-3 px-3 font-medium text-[#cbd5e1]">{req.requestedBy}</td>
                  <td class="py-3 px-3 font-mono font-bold text-amber-400">{req.upvotes} Votes</td>
                  <td class="py-3 px-3">
                    <span
                      class={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        req.status === "Approved"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : req.status === "Translating"
                          ? "bg-purple-500/10 text-purple-400 border border-purple-500/30"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td class="py-3 px-3 text-right space-x-1.5">
                    <button
                      onClick={() => props.onReviewRequest(req.id, "Approved", req.title)}
                      class="px-2 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => props.onReviewRequest(req.id, "Rejected", req.title)}
                      class="px-2 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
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
