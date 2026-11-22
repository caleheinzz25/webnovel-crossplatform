import { Show } from "solid-js";
import { X, Loader2 } from "lucide-solid";

interface AdminAppleModalProps {
  targetUser: { username: string; apples: number } | null;
  mode: "add" | "set";
  amount: number;
  isSubmitting: boolean;
  onSetMode: (mode: "add" | "set") => void;
  onSetAmount: (amount: number) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdminAppleModal(props: AdminAppleModalProps) {
  const previewBalance = () => {
    if (!props.targetUser) return 0;
    const current = props.targetUser.apples;
    const amt = Math.max(0, props.amount || 0);
    return props.mode === "add" ? current + amt : amt;
  };

  return (
    <Show when={props.targetUser}>
      {(target) => (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => {
            if (!props.isSubmitting) props.onClose();
          }}
        >
          <div
            class="bg-[#161c27] border border-[#2a364a] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
              <div class="flex items-center gap-2.5">
                <div class="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center text-xl shrink-0">
                  🍎
                </div>
                <div>
                  <h3 class="text-base font-bold text-white">Kelola Saldo Apple</h3>
                  <p class="text-xs text-[#94a3b8]">
                    Pengguna: <strong class="text-amber-400">@{target().username}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={props.onClose}
                disabled={props.isSubmitting}
                class="p-1 rounded text-[#94a3b8] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Current Balance Card */}
            <div class="bg-[#10151f] border border-[#232d3f] rounded-xl p-3 flex items-center justify-between">
              <span class="text-xs text-[#94a3b8]">Saldo Apple Saat Ini:</span>
              <span class="text-sm font-mono font-bold text-amber-400">
                {target().apples.toLocaleString()} 🍎
              </span>
            </div>

            {/* Mode Selector */}
            <div class="space-y-1.5">
              <label class="text-[10px] uppercase font-bold text-[#64748b] tracking-wider">
                PILIH MODE OPERASI
              </label>
              <div class="grid grid-cols-2 gap-2 bg-[#10151f] p-1 border border-[#232d3f] rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => props.onSetMode("add")}
                  class={`py-1.5 rounded-md transition-all cursor-pointer ${
                    props.mode === "add"
                      ? "bg-amber-600/30 text-amber-300 border border-amber-500/40"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  + Tambah Saldo
                </button>
                <button
                  type="button"
                  onClick={() => props.onSetMode("set")}
                  class={`py-1.5 rounded-md transition-all cursor-pointer ${
                    props.mode === "set"
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  = Atur Saldo Baru
                </button>
              </div>
            </div>

            {/* Amount Input */}
            <div class="space-y-1.5">
              <label class="text-[10px] uppercase font-bold text-[#64748b] tracking-wider">
                {props.mode === "add" ? "JUMLAH APPLE YANG DITAMBAHKAN" : "JUMLAH SALDO APPLE AKHIR"}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={props.amount}
                onInput={(e) => props.onSetAmount(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                class="w-full bg-[#10151f] border border-[#232d3f] text-white text-base font-mono font-bold rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Quick Add Pills */}
            <div class="space-y-1">
              <span class="text-[10px] text-[#64748b] block font-medium">Pilihan Cepat:</span>
              <div class="flex items-center gap-1.5 flex-wrap">
                {[10, 50, 100, 500, 1000, 5000].map((val) => (
                  <button
                    type="button"
                    onClick={() => props.onSetAmount(val)}
                    class="px-2 py-1 rounded bg-[#10151f] hover:bg-[#1f293b] text-[#cbd5e1] border border-[#232d3f] text-xs font-mono font-semibold transition-colors cursor-pointer"
                  >
                    +{val}
                  </button>
                ))}
              </div>
            </div>

            {/* Estimated Final Balance */}
            <div class="bg-amber-950/20 border border-amber-500/20 rounded-xl p-3 flex items-center justify-between text-xs">
              <span class="text-[#cbd5e1]">Total Saldo Setelah Simpan:</span>
              <span class="font-mono font-bold text-amber-300 text-sm">
                {previewBalance().toLocaleString()} 🍎
              </span>
            </div>

            {/* Action Buttons */}
            <div class="flex items-center justify-end gap-3 pt-2 border-t border-[#232d3f]">
              <button
                type="button"
                onClick={props.onClose}
                disabled={props.isSubmitting}
                class="px-4 py-2 rounded-xl bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] text-xs font-semibold border border-[#232d3f] cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={props.onConfirm}
                disabled={props.isSubmitting}
                class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Show when={props.isSubmitting} fallback={<span>Simpan Saldo Apple</span>}>
                  <Loader2 size={14} class="animate-spin" />
                  <span>Menyimpan...</span>
                </Show>
              </button>
            </div>
          </div>
        </div>
      )}
    </Show>
  );
}
