import { Show } from "solid-js";
import { X, Loader2 } from "lucide-solid";

interface ProfileEditModalProps {
  isOpen: boolean;
  username: string;
  bio: string;
  avatar: string;
  isSaving: boolean;
  onSetUsername: (val: string) => void;
  onSetBio: (val: string) => void;
  onSetAvatar: (val: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function ProfileEditModal(props: ProfileEditModalProps) {
  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
        onClick={props.onClose}
      >
        <div
          class="bg-[#161c27] border border-[#232d3f] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <h3 class="text-base font-bold text-white">Perbarui Profil Anda</h3>
            <button onClick={props.onClose} class="text-[#94a3b8] hover:text-white cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div class="space-y-3 text-xs">
            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Nama Pengguna (Username)</label>
              <input
                type="text"
                value={props.username}
                onInput={(e) => props.onSetUsername(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">URL Foto Avatar</label>
              <input
                type="text"
                value={props.avatar}
                onInput={(e) => props.onSetAvatar(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Bio Singkat</label>
              <textarea
                rows={3}
                value={props.bio}
                onInput={(e) => props.onSetBio(e.currentTarget.value)}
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
              onClick={props.onSave}
              disabled={props.isSaving}
              class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Show when={props.isSaving} fallback={<span>Simpan Profil</span>}>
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
