import { createSignal, Show } from "solid-js";
import { X, Loader2, Scroll } from "lucide-solid";

interface NovelLoreModalProps {
  isOpen: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (title: string, desc: string) => void;
}

export function NovelLoreModal(props: NovelLoreModalProps) {
  const [title, setTitle] = createSignal("");
  const [desc, setDesc] = createSignal("");

  const handleConfirm = () => {
    if (!title().trim() || !desc().trim()) return;
    props.onSave(title().trim(), desc().trim());
    setTitle("");
    setDesc("");
  };

  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
        onClick={props.onClose}
      >
        <div
          class="bg-[#161c27] border border-amber-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <div class="flex items-center gap-2 text-amber-400 font-bold">
              <Scroll size={18} />
              <h3 class="text-base text-white">Tambah Entri Karakter & Lore</h3>
            </div>
            <button onClick={props.onClose} class="text-[#94a3b8] hover:text-white cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div class="space-y-3 text-xs">
            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Judul Tokoh / Entri Lore</label>
              <input
                type="text"
                placeholder="Contoh: Pedang Bintang Tujuh / Chen Feng"
                value={title()}
                onInput={(e) => setTitle(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Deskripsi / Latar Belakang</label>
              <textarea
                rows={3}
                placeholder="Tuliskan latar belakang karakter atau catatan dunia..."
                value={desc()}
                onInput={(e) => setDesc(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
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
              class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Show when={props.isSaving} fallback={<span>Simpan Lore</span>}>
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
