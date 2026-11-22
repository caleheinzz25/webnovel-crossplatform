import { createSignal, Show } from "solid-js";
import { X, Loader2, Tag } from "lucide-solid";

interface NovelTagsModalProps {
  isOpen: boolean;
  genre: string;
  tags: string[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (genre: string, tags: string[]) => void;
}

export function NovelTagsModal(props: NovelTagsModalProps) {
  const [currentGenre, setCurrentGenre] = createSignal(props.genre);
  const [currentTags, setCurrentTags] = createSignal(props.tags.join(", "));

  const handleConfirm = () => {
    const tagList = currentTags()
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    props.onSave(currentGenre(), tagList);
  };

  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
        onClick={props.onClose}
      >
        <div
          class="bg-[#161c27] border border-purple-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <div class="flex items-center gap-2 text-purple-400 font-bold">
              <Tag size={18} />
              <h3 class="text-base text-white">Edit Genre & Tag Komunitas</h3>
            </div>
            <button onClick={props.onClose} class="text-[#94a3b8] hover:text-white cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div class="space-y-3 text-xs">
            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Genre Utama</label>
              <input
                type="text"
                value={currentGenre()}
                onInput={(e) => setCurrentGenre(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Tags (Pisahkan dengan koma)</label>
              <textarea
                rows={3}
                value={currentTags()}
                onInput={(e) => setCurrentTags(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div class="flex items-center justify-end gap-3 pt-3 border-t border-[#232d3f]">
            <button
              onClick={props.onClose}
              disabled={props.isSaving}
              class="px-4 py-2 rounded-xl bg-[#10151f] text-[#94a3b8] hover:text-white text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleConfirm}
              disabled={props.isSaving}
              class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Show when={props.isSaving} fallback={<span>Simpan Perubahan</span>}>
                <Loader2 size={14} class="animate-spin" />
                <span>Menyimpan...</span>
              </Show>
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
