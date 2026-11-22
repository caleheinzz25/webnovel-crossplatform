import { For, Show } from "solid-js";
import { X } from "lucide-solid";

interface ReaderTocDrawerProps {
  isOpen: boolean;
  currentChapter: number;
  totalChapters: number;
  unlockedChapters: number;
  onSelectChapter: (ch: number) => void;
  onClose: () => void;
}

export function ReaderTocDrawer(props: ReaderTocDrawerProps) {
  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs flex justify-end"
        onClick={props.onClose}
      >
        <div
          class="w-80 sm:w-96 bg-[#121721] border-l border-[#232d3f] h-full flex flex-col justify-between p-4 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div>
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3 mb-3">
              <span class="font-bold text-sm text-white">
                Daftar Bab ({props.totalChapters} Bab)
              </span>
              <button
                onClick={props.onClose}
                class="p-1 rounded text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div class="space-y-1.5 max-h-[calc(100vh-140px)] overflow-y-auto pr-1 text-xs">
              <For each={Array.from({ length: props.totalChapters || 50 }, (_, i) => i + 1)}>
                {(chNum) => (
                  <button
                    onClick={() => {
                      props.onSelectChapter(chNum);
                      props.onClose();
                    }}
                    class={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      props.currentChapter === chNum
                        ? "bg-purple-600/20 border-purple-500 text-purple-300 font-bold"
                        : "bg-[#10151f] border-[#232d3f] text-[#cbd5e1] hover:border-gray-500"
                    }`}
                  >
                    <span class="truncate">Bab {chNum}</span>
                    <span class="text-[10px] text-[#64748b]">
                      {chNum <= props.unlockedChapters ? "Unlocked" : "Locked"}
                    </span>
                  </button>
                )}
              </For>
            </div>
          </div>
        </div>
      </div>
    </Show>
  );
}
