import { ChevronLeft, ChevronRight, Sliders, List } from "lucide-solid";

interface ReaderBottomBarProps {
  currentChapter: number;
  totalChapters: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onOpenSettings: () => void;
  onOpenToc: () => void;
}

export function ReaderBottomBar(props: ReaderBottomBarProps) {
  const percent = () =>
    Math.round((props.currentChapter / Math.max(1, props.totalChapters)) * 100);

  return (
    <div class="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
      <div class="bg-[#121721]/95 border border-[#232d3f] backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3 text-xs">
        <button
          onClick={props.onPrev}
          disabled={!props.hasPrev}
          class="p-1.5 rounded-xl bg-[#1a2230] text-white hover:bg-purple-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          title="Bab Sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>

        <button
          onClick={props.onOpenToc}
          class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#10151f] hover:bg-[#1a2230] text-white font-mono text-[11px] font-bold border border-[#232d3f] cursor-pointer notranslate"
          translate="no"
        >
          <List size={13} class="text-purple-400" />
          <span>Bab {props.currentChapter} / {props.totalChapters} ({percent()}%)</span>
        </button>

        <button
          onClick={props.onOpenSettings}
          class="p-1.5 rounded-xl bg-[#1a2230] text-white hover:bg-purple-600 transition-all cursor-pointer"
          title="Pengaturan Tampilan"
        >
          <Sliders size={15} />
        </button>

        <button
          onClick={props.onNext}
          disabled={!props.hasNext}
          class="p-1.5 rounded-xl bg-[#1a2230] text-white hover:bg-purple-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          title="Bab Berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
