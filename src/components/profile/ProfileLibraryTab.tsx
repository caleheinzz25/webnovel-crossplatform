import { For, Show } from "solid-js";
import { Bookmark, ChevronRight } from "lucide-solid";
import type { LibraryNovel } from "../../services/types";

interface ProfileLibraryTabProps {
  library: LibraryNovel[];
  onNavigateLibrary: () => void;
  onNavigateNovels: () => void;
  onNavigateRead: (novelId: string, chapter: number) => void;
}

export function ProfileLibraryTab(props: ProfileLibraryTabProps) {
  return (
    <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 shadow-sm space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-bold text-white">Favorite & Read Novels</h3>
          <p class="text-xs text-[#94a3b8]">Novels you follow and read on Autheria</p>
        </div>
        <button
          onClick={props.onNavigateLibrary}
          class="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
        >
          <span>Open Library Page</span>
          <ChevronRight size={14} />
        </button>
      </div>

      <Show
        when={props.library.length > 0}
        fallback={
          <div class="py-12 px-4 text-center space-y-3 bg-[#10151f] border border-[#1e2736] rounded-xl">
            <Bookmark size={24} class="text-[#64748b] mx-auto" />
            <h4 class="text-sm font-semibold text-white">Belum Ada Novel di Library</h4>
            <p class="text-xs text-[#64748b] max-w-sm mx-auto">
              Jelajahi katalog novel menarik dan klik "+ Add to Library" untuk menyimpannya di sini.
            </p>
            <button
              type="button"
              onClick={props.onNavigateNovels}
              class="mt-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Jelajahi Novel
            </button>
          </div>
        }
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <For each={props.library.slice(0, 6)}>
            {(novel) => (
              <div class="flex gap-3 p-3 rounded-xl bg-[#10151f] border border-[#1e2736] hover:border-purple-500/40 transition-colors group">
                <img
                  src={novel.cover}
                  alt={novel.title}
                  class="w-16 h-24 object-cover rounded-lg shadow-sm shrink-0"
                />
                <div class="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h5 class="text-xs font-bold text-white truncate group-hover:text-purple-300 transition-colors">
                      {novel.title}
                    </h5>
                    <span class="text-[10px] text-[#64748b] block mt-0.5">
                      Progress: Bab {novel.currentChapter} / {novel.totalChapters}
                    </span>
                  </div>
                  <button
                    onClick={() => props.onNavigateRead(novel.id, novel.currentChapter)}
                    class="mt-2 w-full py-1 text-center bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Lanjut Baca
                  </button>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
