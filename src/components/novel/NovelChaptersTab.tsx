import { createSignal, createMemo, For, Show } from "solid-js";
import { createQuery } from "@tanstack/solid-query";
import { Search, ArrowUpDown, Lock, BookOpen } from "lucide-solid";
import type { Novel } from "../../services/types";
import { getNovelChaptersListApi } from "../../services/api";

interface NovelChaptersTabProps {
  novel: Novel;
  onReadChapter: (chapterNum: number) => void;
}

export function NovelChaptersTab(props: NovelChaptersTabProps) {
  const [search, setSearch] = createSignal("");
  const [sortAsc, setSortAsc] = createSignal(true);

  // TanStack Query to fetch real chapter titles from Supabase database
  const chaptersQuery = createQuery(() => ({
    queryKey: ["novelChapters", props.novel.id],
    queryFn: () => getNovelChaptersListApi(props.novel.id, props.novel.chapters),
  }));

  const chapters = createMemo(() => {
    const data = chaptersQuery.data;
    const total = props.novel.chapters || 100;
    
    let list: Array<{ number: number; title: string; isUnlocked: boolean }> = [];
    if (data && data.length > 0) {
      list = data.map((d) => ({
        number: d.chapterNumber,
        title: d.title || `Bab ${d.chapterNumber}`,
        isUnlocked: true,
      }));
    } else {
      list = Array.from({ length: total }, (_, i) => ({
        number: i + 1,
        title: `Bab ${i + 1}`,
        isUnlocked: true,
      }));
    }

    const q = search().toLowerCase().trim();
    let filtered = list;
    if (q) {
      filtered = list.filter((ch) =>
        ch.title.toLowerCase().includes(q) || String(ch.number).includes(q)
      );
    }

    return sortAsc() ? filtered : [...filtered].reverse();
  });

  return (
    <div class="bg-[#151c27] border border-[#232d3f] rounded-xl p-5 shadow-sm space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232d3f] pb-3">
        <span class="font-bold text-sm text-white">
          Daftar Isi ({chaptersQuery.data?.length || props.novel.chapters} Bab)
        </span>

        <div class="flex items-center gap-2">
          <div class="relative">
            <Search size={13} class="absolute left-2.5 top-2.5 text-[#64748b]" />
            <input
              type="text"
              placeholder="Cari nomor bab..."
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] text-white text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-purple-500 w-40 sm:w-48"
            />
          </div>

          <button
            onClick={() => setSortAsc(!sortAsc())}
            class="px-2.5 py-1.5 rounded-lg bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] border border-[#232d3f] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            title="Urutkan Bab"
          >
            <ArrowUpDown size={12} />
            <span>{sortAsc() ? "1-N" : "N-1"}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
        <For each={chapters()}>
          {(ch) => (
            <div
              onClick={() => props.onReadChapter(ch.number)}
              class="flex items-center justify-between p-2.5 rounded-lg border bg-[#10151f] border-[#232d3f] hover:border-purple-500/60 cursor-pointer text-[#e2e8f0] transition-colors group"
            >
              <div class="flex items-center gap-2 truncate">
                <span class="font-mono text-purple-400 font-bold shrink-0">#{ch.number}</span>
                <span class="truncate group-hover:text-purple-300">{ch.title}</span>
              </div>
              <BookOpen size={13} class="text-[#64748b] group-hover:text-purple-400 shrink-0" />
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
