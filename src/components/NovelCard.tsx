import { Component, createSignal, Show, For, onMount } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import { Novel } from "../data/mockNovels";
import { Star, ChevronRight, Check } from "lucide-solid";
import {
  addToLibraryApi,
  removeFromLibraryApi,
  getLibraryNovels,
} from "../services/api";

interface NovelCardProps {
  novel: Novel;
}

export const NovelCard: Component<NovelCardProps> = (props) => {
  const navigate = useNavigate();
  const [expanded, setExpanded] = createSignal(false);
  const [inLibrary, setInLibrary] = createSignal(false);
  const [localReaders, setLocalReaders] = createSignal<number | null>(null);

  const displayReaders = () => localReaders() ?? props.novel.readers ?? 0;

  const getFormattedCharacters = () => {
    const c = props.novel.characters;
    if (c && typeof c === "string" && c.trim() !== "") return c.trim();
    if (typeof c === "number" && c > 0) {
      return c >= 1_000_000 ? `${(c / 1_000_000).toFixed(1)}M` : `${Math.round(c / 1_000)}K`;
    }
    const ch = props.novel.chapters || 0;
    if (ch > 0) {
      const est = ch * 2500;
      return est >= 1_000_000 ? `${(est / 1_000_000).toFixed(1)}M` : `${Math.round(est / 1_000)}K`;
    }
    return "0K";
  };

  onMount(async () => {
    try {
      const list = await getLibraryNovels();
      if (list.some((n) => n.id === props.novel.id)) {
        setInLibrary(true);
      }
    } catch {}
  });

  const toggleLibrary = async (e?: Event) => {
    e?.stopPropagation();
    try {
      if (inLibrary()) {
        setInLibrary(false);
        setLocalReaders((prev) => Math.max(0, (prev ?? props.novel.readers ?? 0) - 1));
        await removeFromLibraryApi(props.novel.id);
      } else {
        setInLibrary(true);
        setLocalReaders((prev) => (prev ?? props.novel.readers ?? 0) + 1);
        await addToLibraryApi(props.novel.id, "Reading");
      }
    } catch (err) {
      console.error("Failed to toggle library in NovelCard:", err);
    }
  };

  const goToDetail = () => {
    navigate({ to: `/novel/${props.novel.id}` as any });
  };

  return (
    <div class="bg-[#151c27] border border-[#232d3f] rounded-lg p-4 transition-all duration-200 hover:border-[#334155] shadow-sm">
      {/* Title & Raw Title */}
      <div class="mb-3">
        <h3
          onClick={goToDetail}
          class="text-base sm:text-lg font-bold text-[#e2e8f0] tracking-wide hover:text-blue-400 cursor-pointer transition-colors line-clamp-1"
        >
          {props.novel.title}
        </h3>
        <p class="text-xs sm:text-sm text-[#94a3b8] mt-0.5">{props.novel.rawTitle}</p>
      </div>

      {/* Main Content: Thumbnail + Stats & Actions (Side-by-side on all screens) */}
      <div class="flex flex-row gap-3 sm:gap-4 items-stretch">
        {/* Cover Thumbnail */}
        <div
          onClick={goToDetail}
          class="relative w-24 sm:w-32 h-36 sm:h-44 shrink-0 rounded overflow-hidden bg-[#1e293b] border border-[#2d3a4f] shadow-md group cursor-pointer"
        >
          <img
            src={props.novel.cover}
            alt={props.novel.title}
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {/* Status badge on mobile/thumbnail overlay */}
          <div class="absolute top-1 left-1 sm:hidden">
            <span
              class={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                props.novel.status === "Completed"
                  ? "bg-red-950/80 text-red-300 border border-red-700/60"
                  : "bg-emerald-950/80 text-emerald-300 border border-emerald-700/60"
              }`}
            >
              {props.novel.status}
            </span>
          </div>
        </div>

        {/* Stats Table & Buttons */}
        <div class="flex-1 min-w-0 flex flex-col justify-between">
          {/* 3-Column Stats Grid (exact WTR-LAB design) */}
          <div class="bg-[#111722]/80 border border-[#1f293b] rounded p-1.5 sm:p-2.5 grid grid-cols-3 gap-1 sm:gap-2 text-center text-xs text-[#94a3b8]">
            {/* Column 1 */}
            <div class="flex flex-col gap-1 sm:gap-1.5 border-r border-[#1f293b] pr-1 sm:pr-2">
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">STATUS</span>
                <span class="font-semibold inline-flex items-center gap-1 text-[#e2e8f0] text-[10px] sm:text-xs">
                  <span
                    class={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      props.novel.status === "Completed" ? "bg-red-500" : "bg-emerald-500"
                    }`}
                  />
                  <span class="truncate">{props.novel.status}</span>
                </span>
              </div>
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">RATING</span>
                <span class="font-semibold text-[#e2e8f0] text-[10px] sm:text-xs inline-flex items-center gap-0.5 justify-center">
                  <Star size={11} class={props.novel.rating > 0 ? "text-amber-400 fill-amber-400" : "text-slate-600 fill-transparent"} />
                  {props.novel.rating > 0 ? props.novel.rating : "-"}
                </span>
              </div>
            </div>

            {/* Column 2 */}
            <div class="flex flex-col gap-1 sm:gap-1.5 border-r border-[#1f293b] px-1 sm:px-2">
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">VIEWS</span>
                <span class="font-semibold text-[#e2e8f0] text-[10px] sm:text-xs truncate block">{props.novel.views}</span>
              </div>
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">READERS</span>
                <span class="font-semibold text-[#e2e8f0] text-[10px] sm:text-xs truncate block">{displayReaders()}</span>
              </div>
            </div>

            {/* Column 3 */}
            <div class="flex flex-col gap-1 sm:gap-1.5 pl-1 sm:pl-2">
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">CHAPTERS</span>
                <span class="font-semibold text-[#e2e8f0] text-[10px] sm:text-xs truncate block">{props.novel.chapters}</span>
              </div>
              <div>
                <span class="text-[9px] sm:text-[10px] text-[#64748b] block font-medium uppercase tracking-tight">CHARACTERS</span>
                <span class="font-semibold text-[#e2e8f0] text-[10px] sm:text-xs truncate block">{getFormattedCharacters()}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div class="flex flex-col gap-1.5 sm:gap-2 mt-2 sm:mt-3">
            <button
              onClick={toggleLibrary}
              class={`w-full py-1.5 px-2 sm:px-3 rounded text-[11px] sm:text-xs font-medium border transition-colors flex items-center justify-center gap-1 sm:gap-1.5 ${
                inLibrary()
                  ? "bg-emerald-950/40 border-emerald-600 text-emerald-400 hover:bg-emerald-950/60"
                  : "bg-transparent border-[#2d3a4f] text-[#cbd5e1] hover:bg-[#1f293b] hover:text-white"
              }`}
            >
              <Show when={inLibrary()} fallback={<span>+ Add to Library</span>}>
                <Check size={13} />
                <span>In Library</span>
              </Show>
            </button>
            <button
              onClick={goToDetail}
              class="w-full py-1.5 px-2 sm:px-3 rounded text-[11px] sm:text-xs font-medium bg-[#1d4ed8] hover:bg-[#2563eb] text-white border border-blue-600/50 transition-colors shadow-sm"
            >
              Start Reading
            </button>
          </div>
        </div>
      </div>

      {/* Tags Row */}
      <div class="flex flex-wrap items-center gap-1.5 mt-3">
        {/* Gender Badge */}
        <span
          class={`text-[11px] font-medium px-2 py-0.5 rounded ${
            props.novel.gender === "Female"
              ? "bg-[#581c87]/70 text-[#e9d5ff] border border-[#7e22ce]/50"
              : "bg-[#1e3a8a]/70 text-[#bfdbfe] border border-[#2563eb]/50"
          }`}
        >
          {props.novel.gender}
        </span>

        {/* Regular Tags */}
        <For each={props.novel.tags}>
          {(tag) => (
            <span class="text-[11px] text-[#cbd5e1] bg-[#1a2332] border border-[#263346] px-2 py-0.5 rounded hover:border-[#3b82f6] hover:text-white cursor-pointer transition-colors">
              {tag}
            </span>
          )}
        </For>
      </div>

      {/* Description / Synopsis */}
      <div class="mt-2 text-xs text-[#94a3b8] leading-relaxed">
        <p class={expanded() ? "" : "line-clamp-2"}>{props.novel.synopsis}</p>
      </div>

      {/* Card Footer: Show more & Detail Novel */}
      <div class="flex items-center justify-between mt-2 pt-2 border-t border-[#1e293b] text-xs">
        <button
          onClick={() => setExpanded(!expanded())}
          class="text-[#60a5fa] hover:text-blue-300 font-medium underline-offset-2 hover:underline focus:outline-none"
        >
          {expanded() ? "Show less" : "Show more"}
        </button>

        <button
          onClick={goToDetail}
          class="text-[#94a3b8] hover:text-[#f1f5f9] font-medium flex items-center gap-0.5 transition-colors focus:outline-none"
        >
          <span>Novel Details</span>
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
};
