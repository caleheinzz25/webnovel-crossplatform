import { Show } from "solid-js";
import { Star, BookOpen, Eye, Bookmark, Edit, Tag, Scroll, ArrowRight, Loader2 } from "lucide-solid";
import type { Novel } from "../../services/types";

interface NovelHeroHeaderProps {
  novel: Novel;
  isInLibrary: boolean;
  isAddingToLibrary: boolean;
  canEditPrivileges: boolean;
  startChapter?: number;
  onStartReading: () => void;
  onToggleLibrary: () => void;
  onOpenTagsModal: () => void;
  onOpenLoreModal: () => void;
}

export function NovelHeroHeader(props: NovelHeroHeaderProps) {
  return (
    <div class="relative bg-gradient-to-b from-[#182030] via-[#141b27] to-[#0f141d] border border-[#232d3f] rounded-2xl p-6 sm:p-8 shadow-xl overflow-hidden">
      {/* Background Cover Blur */}
      <div
        class="absolute inset-0 bg-cover bg-center opacity-10 blur-2xl pointer-events-none scale-110"
        style={{ "background-image": `url(${props.novel.cover})` }}
      />

      <div class="relative z-10 flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
        {/* Cover Image */}
        <div class="w-36 sm:w-48 aspect-[3/4] rounded-xl overflow-hidden shadow-2xl border-2 border-[#2b374d] shrink-0 mx-auto md:mx-0 group">
          <img
            src={props.novel.cover}
            alt={props.novel.title}
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>

        {/* Info Column */}
        <div class="flex-1 min-w-0 space-y-4">
          <div>
            <div class="flex items-center gap-2 flex-wrap mb-2">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono uppercase">
                {props.novel.genre}
              </span>
              <span class={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase font-mono ${
                props.novel.status === "Completed"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                  : "bg-amber-500/20 text-amber-300 border-amber-500/30"
              }`}>
                {props.novel.status}
              </span>
            </div>

            <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              {props.novel.title}
            </h1>
            <p class="text-xs text-[#94a3b8] font-mono mt-1">
              Raw: {props.novel.rawTitle || props.novel.title} • Author:{" "}
              {typeof props.novel.author === "string"
                ? props.novel.author
                : props.novel.author?.raw || props.novel.author?.pinyin || "Unknown"}
            </p>
          </div>

          {/* Metrics Pills */}
          <div class="flex items-center gap-4 text-xs font-mono flex-wrap pt-1">
            <div class="flex items-center gap-1.5 text-amber-400 font-bold bg-[#10151f] px-3 py-1.5 rounded-xl border border-[#232d3f]">
              <Star size={14} class={props.novel.rating > 0 ? "fill-amber-400" : "text-slate-600 fill-transparent"} />
              <span>{props.novel.rating > 0 ? `${props.novel.rating} ★` : "Belum Ada Rating"}</span>
            </div>
            <div class="flex items-center gap-1.5 text-blue-400 font-bold bg-[#10151f] px-3 py-1.5 rounded-xl border border-[#232d3f]">
              <BookOpen size={14} />
              <span>{props.novel.chapters} Chs</span>
            </div>
            <div class="flex items-center gap-1.5 text-purple-400 font-bold bg-[#10151f] px-3 py-1.5 rounded-xl border border-[#232d3f]">
              <Eye size={14} />
              <span>{props.novel.views} Views</span>
            </div>
            <div class="flex items-center gap-1.5 text-emerald-400 font-bold bg-[#10151f] px-3 py-1.5 rounded-xl border border-[#232d3f]">
              <Bookmark size={14} />
              <span>{props.novel.readers} Readers</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div class="flex items-center gap-3 pt-2 flex-wrap">
            <button
              onClick={props.onStartReading}
              class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/30 flex items-center gap-2 cursor-pointer"
            >
              <BookOpen size={15} />
              <span>
                {props.startChapter && props.startChapter > 1
                  ? `Lanjutkan Bab ${props.startChapter}`
                  : "Mulai Baca Bab 1"}
              </span>
              <ArrowRight size={14} />
            </button>

            <button
              onClick={props.onToggleLibrary}
              disabled={props.isAddingToLibrary}
              class={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                props.isInLibrary
                  ? "bg-emerald-600/20 text-emerald-300 border-emerald-500/40"
                  : "bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] border-[#232d3f]"
              }`}
            >
              <Show when={props.isAddingToLibrary} fallback={<Bookmark size={14} />}>
                <Loader2 size={14} class="animate-spin" />
              </Show>
              <span>{props.isInLibrary ? "Tersimpan di Library" : "+ Tambah ke Library"}</span>
            </button>

            <Show when={props.canEditPrivileges}>
              <div class="flex items-center gap-2">
                <button
                  onClick={props.onOpenTagsModal}
                  class="px-3 py-2.5 rounded-xl bg-[#10151f] hover:bg-[#1a2332] text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Level 3: Edit Genre & Tags"
                >
                  <Tag size={13} />
                  <span>Edit Tags</span>
                </button>
                <button
                  onClick={props.onOpenLoreModal}
                  class="px-3 py-2.5 rounded-xl bg-[#10151f] hover:bg-[#1a2332] text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Level 3: Edit Karakter & Lore"
                >
                  <Scroll size={13} />
                  <span>Edit Lore</span>
                </button>
              </div>
            </Show>
          </div>
        </div>
      </div>
    </div>
  );
}
