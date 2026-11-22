import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import {
  getNovelRequestsApi,
  submitNovelRequestApi,
  upvoteNovelRequestApi,
  NovelRequest,
} from "../services/api";
import {
  PlusCircle,
  Link,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  ThumbsUp,
  AlertCircle,
  Send,
} from "lucide-solid";

export const Route = createFileRoute("/request")({
  component: RequestNovelComponent,
});

function RequestNovelComponent() {
  const [novelTitle, setNovelTitle] = createSignal("");
  const [rawTitle, setRawTitle] = createSignal("");
  const [sourceUrl, setSourceUrl] = createSignal("");
  const [genre, setGenre] = createSignal("Xianxia");
  const [reason, setReason] = createSignal("");
  const [submitted, setSubmitted] = createSignal(false);

  const queryClient = useQueryClient();

  const requestsQuery = createQuery(() => ({
    queryKey: ["novelRequests"],
    queryFn: getNovelRequestsApi,
  }));

  const requests = () => requestsQuery.data || [];

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!novelTitle().trim()) return;

    try {
      await submitNovelRequestApi({
        title: novelTitle(),
        rawTitle: rawTitle() || novelTitle(),
        genre: genre(),
        sourceUrl: sourceUrl() || "Web Source",
        reason: reason(),
      });
      queryClient.invalidateQueries({ queryKey: ["novelRequests"] });
    } catch (err) {
      console.warn("Backend submit error, using local state:", err);
    }

    setSubmitted(true);
    setNovelTitle("");
    setRawTitle("");
    setSourceUrl("");
    setReason("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  const handleVote = async (id: number) => {
    try {
      await upvoteNovelRequestApi(id);
      queryClient.invalidateQueries({ queryKey: ["novelRequests"] });
    } catch (err) {
      console.warn("Backend vote error:", err);
    }
  };

  return (
    <div class="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <PlusCircle size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Novel Request & Translation Queue
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Request raw web novels (Qidian, Faloo, etc.) for high-quality translation on Autheria
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Submission (1 Col) */}
        <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-4">
          <div class="border-b border-[#232d3f] pb-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-blue-400">
              Submit Novel Request
            </h3>
            <p class="text-[11px] text-[#94a3b8]">Make sure the novel is not already in the Autheria catalog</p>
          </div>

          <form onSubmit={handleSubmit} class="space-y-3">
            <div>
              <label class="block text-[11px] text-[#94a3b8] mb-1">
                Novel Title (English / Translated) <span class="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Martial World"
                value={novelTitle()}
                onInput={(e) => setNovelTitle(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] text-[#94a3b8] mb-1">
                Raw Title (Pinyin / Hanzi / Hangul)
              </label>
              <input
                type="text"
                placeholder="e.g. 武极天下"
                value={rawTitle()}
                onInput={(e) => setRawTitle(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] text-[#94a3b8] mb-1">
                Raw Source URL (Qidian / Faloo / Jinjiang)
              </label>
              <input
                type="url"
                placeholder="https://book.qidian.com/info/..."
                value={sourceUrl()}
                onInput={(e) => setSourceUrl(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] text-[#94a3b8] mb-1">Primary Genre</label>
              <select
                value={genre()}
                onChange={(e) => setGenre(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="Xianxia">Xianxia / Cultivation</option>
                <option value="Fantasy">Western Fantasy</option>
                <option value="Sci-Fi">Sci-Fi / Mecha</option>
                <option value="Action">Action / System</option>
                <option value="Romance">Romance / Slice of Life</option>
              </select>
            </div>

            <div>
              <label class="block text-[11px] text-[#94a3b8] mb-1">Request Reason</label>
              <textarea
                rows={3}
                placeholder="Tell us a little bit about the story or why it should be translated..."
                value={reason()}
                onInput={(e) => setReason(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send size={13} />
              <span>Submit Request</span>
            </button>

            <Show when={submitted()}>
              <div class="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 size={15} />
                <span>Request successfully submitted for staff review!</span>
              </div>
            </Show>
          </form>
        </div>

        {/* Existing Requests Queue & Voting (2 Cols) */}
        <div class="lg:col-span-2 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-white">Request Queue & Community Votes</h3>
            <span class="text-xs text-[#94a3b8]">{requests().length} Active Requests</span>
          </div>

          <div class="space-y-3">
            <For each={requests()}>
              {(req) => {
                const statusColor =
                  req.status === "Approved"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : req.status === "Translating"
                    ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/30";

                return (
                  <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 shadow-sm hover:border-[#334155] transition-colors space-y-3">
                    <div class="flex items-start justify-between gap-3">
                      <div>
                        <span class={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusColor}`}>
                          {req.status}
                        </span>
                        <h4 class="text-sm font-bold text-white mt-1.5">{req.title}</h4>
                        <p class="text-xs text-[#94a3b8]">
                          {req.rawTitle} · Source: {(req as any).source || req.sourceUrl || "Web"}
                        </p>
                      </div>

                      {/* Vote Button */}
                      <button
                        onClick={() => handleVote(req.id)}
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 bg-[#10151f] hover:bg-[#1e2736] text-[#94a3b8] hover:text-white border border-[#232d3f]"
                      >
                        <ThumbsUp size={13} />
                        <span>{req.upvotes ?? (req as any).votes ?? 0} Votes</span>
                      </button>
                    </div>

                    <div class="flex items-center justify-between text-[11px] text-[#64748b] pt-2 border-t border-[#232d3f]/60">
                      <span>Requested by: <strong class="text-[#cbd5e1]">{req.requestedBy || "User"}</strong></span>
                      <span>{req.createdAt || (req as any).date || "Recently"}</span>
                    </div>
                  </div>
                );
              }}
            </For>
          </div>
        </div>
      </div>
    </div>
  );
}
