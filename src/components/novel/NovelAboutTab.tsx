import { createSignal } from "solid-js";
import type { Novel } from "../../services/types";

interface NovelAboutTabProps {
  novel: Novel;
}

export function NovelAboutTab(props: NovelAboutTabProps) {
  const [expanded, setExpanded] = createSignal(false);

  return (
    <div class="space-y-6">
      {/* Synopsis Section */}
      <div class="bg-[#151c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-3">
        <div class="flex items-center gap-2 text-white font-bold text-sm">
          <span class="w-1 h-4 bg-purple-500 rounded-full" />
          <span>Sinopsis Novel</span>
        </div>

        <div class="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed whitespace-pre-line">
          <p class={expanded() ? "" : "line-clamp-4"}>{props.novel.synopsis}</p>
        </div>

        <button
          onClick={() => setExpanded(!expanded())}
          class="text-xs text-purple-400 hover:text-purple-300 font-semibold cursor-pointer"
        >
          {expanded() ? "Tampilkan lebih sedikit" : "Baca selengkapnya..."}
        </button>
      </div>

      {/* Tags Section */}
      <div class="bg-[#151c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-3">
        <div class="flex items-center gap-2 text-white font-bold text-sm">
          <span class="w-1 h-4 bg-purple-500 rounded-full" />
          <span>Genre & Tag Terkait</span>
        </div>

        <div class="flex flex-wrap gap-2">
          {props.novel.tags.map((t) => (
            <span class="text-xs bg-[#10151f] text-purple-300 border border-purple-500/30 px-3 py-1 rounded-lg font-medium">
              #{t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
