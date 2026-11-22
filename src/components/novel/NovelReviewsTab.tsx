import { For, Show } from "solid-js";
import { Star, MessageSquare } from "lucide-solid";

interface NovelReviewsTabProps {
  reviews: any[];
  onOpenReviewModal: () => void;
}

export function NovelReviewsTab(props: NovelReviewsTabProps) {
  return (
    <div class="bg-[#151c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-4">
      <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
        <div class="flex items-center gap-2">
          <Star size={18} class="text-amber-400 fill-amber-400" />
          <span class="font-bold text-sm text-white">Ratings & Reader Reviews</span>
          <span class="text-xs text-[#94a3b8] font-mono">({props.reviews.length})</span>
        </div>
        <button
          onClick={props.onOpenReviewModal}
          class="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer transition-colors shadow-sm"
        >
          Write a Review
        </button>
      </div>

      <Show
        when={props.reviews.length > 0}
        fallback={
          <div class="py-10 px-4 text-center space-y-3 bg-[#10151f] border border-[#232d3f] rounded-xl">
            <div class="w-12 h-12 rounded-full bg-[#161f30] text-[#64748b] flex items-center justify-center mx-auto">
              <MessageSquare size={22} />
            </div>
            <div>
              <h4 class="text-sm font-semibold text-[#e2e8f0]">Belum Ada Ulasan</h4>
              <p class="text-xs text-[#64748b] mt-1 max-w-sm mx-auto">
                Novel ini baru ditambahkan dan belum memiliki review dari pembaca. Jadilah orang pertama yang mengulas novel ini!
              </p>
            </div>
            <button
              type="button"
              onClick={props.onOpenReviewModal}
              class="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer shadow-md shadow-purple-600/20"
            >
              <Star size={14} class="fill-white" />
              <span>Tulis Ulasan Pertama</span>
            </button>
          </div>
        }
      >
        <div class="space-y-3">
          <For each={props.reviews}>
            {(rev) => (
              <div class="p-4 bg-[#10151f] border border-[#1e2736] rounded-xl space-y-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-xs text-white">{rev.user || "Reader"}</span>
                    <span class="text-amber-400 font-mono text-xs">{rev.rating || 5} ★</span>
                  </div>
                  <span class="text-[10px] text-[#64748b]">{rev.time || "Baru saja"}</span>
                </div>
                <p class="text-xs text-[#cbd5e1] leading-relaxed">{rev.comment}</p>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
