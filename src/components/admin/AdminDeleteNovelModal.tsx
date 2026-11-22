import { Show } from "solid-js";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-solid";

interface AdminDeleteNovelModalProps {
  targetNovel: { id: string; title: string } | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdminDeleteNovelModal(props: AdminDeleteNovelModalProps) {
  return (
    <Show when={props.targetNovel}>
      {(novel) => (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => {
            if (!props.isDeleting) props.onClose();
          }}
        >
          <div
            class="bg-[#161c27] border border-rose-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <div class="flex items-center gap-2 text-rose-400">
                <AlertTriangle size={20} />
                <h3 class="text-base font-bold text-white">Hapus Novel Permanen</h3>
              </div>
              <button
                onClick={props.onClose}
                disabled={props.isDeleting}
                class="p-1 rounded text-[#94a3b8] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div class="p-3.5 rounded-xl bg-[#0f141d] border border-[#232d3f] text-xs text-[#cbd5e1] leading-relaxed">
              Apakah Anda yakin ingin menghapus novel{" "}
              <strong class="text-white font-semibold">"{novel().title}"</strong>{" "}
              <span class="font-mono text-[11px] text-[#64748b]">({novel().id})</span>{" "}
              secara permanen beserta seluruh babnya dari database?
            </div>

            <div class="flex items-center justify-end gap-3 pt-2 border-t border-[#232d3f]">
              <button
                type="button"
                onClick={props.onClose}
                disabled={props.isDeleting}
                class="px-4 py-2.5 rounded-xl bg-[#10151f] hover:bg-[#1a2333] border border-[#232d3f] text-xs font-semibold text-[#94a3b8] hover:text-white transition-all cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={props.onConfirm}
                disabled={props.isDeleting}
                class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Show when={props.isDeleting} fallback={<Trash2 size={14} />}>
                  <Loader2 size={14} class="animate-spin" />
                </Show>
                <span>{props.isDeleting ? "Menghapus..." : "Ya, Hapus Novel"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Show>
  );
}
