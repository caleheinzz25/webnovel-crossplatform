import { Show, createSignal } from "solid-js";
import { X, Loader2, Key, Sparkles, ChevronDown, ChevronUp } from "lucide-solid";

interface ProfileEditModalProps {
  isOpen: boolean;
  username: string;
  bio: string;
  avatar: string;
  geminiKey?: string;
  deepseekKey?: string;
  openrouterKey?: string;
  aiProvider?: "gemini" | "deepseek" | "openrouter";
  isSaving: boolean;
  onSetUsername: (val: string) => void;
  onSetBio: (val: string) => void;
  onSetAvatar: (val: string) => void;
  onSetGeminiKey?: (val: string) => void;
  onSetDeepseekKey?: (val: string) => void;
  onSetOpenrouterKey?: (val: string) => void;
  onSetAiProvider?: (val: "gemini" | "deepseek" | "openrouter") => void;
  onClose: () => void;
  onSave: () => void;
}

export function ProfileEditModal(props: ProfileEditModalProps) {
  const [showAiSection, setShowAiSection] = createSignal(true);

  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
        onClick={props.onClose}
      >
        <div
          class="bg-[#161c27] border border-[#232d3f] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-scale-in max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <div>
              <h3 class="text-base font-bold text-white">Perbarui Profil Anda</h3>
              <p class="text-[11px] text-[#94a3b8]">Ubah biodata dan kelola Kunci API AI pribadi Anda.</p>
            </div>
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
                placeholder="https://..."
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-[#94a3b8]">Bio Singkat</label>
              <textarea
                rows={2}
                value={props.bio}
                onInput={(e) => props.onSetBio(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* AI API Keys Section */}
            <div class="pt-2 border-t border-[#232d3f]">
              <button
                type="button"
                onClick={() => setShowAiSection(!showAiSection())}
                class="w-full flex items-center justify-between py-2 text-xs font-bold text-purple-400 hover:text-purple-300 transition-colors"
              >
                <span class="flex items-center gap-1.5">
                  <Key size={13} />
                  <span>Kunci API AI (Gemini, DeepSeek, OpenRouter)</span>
                </span>
                <Show when={showAiSection()} fallback={<ChevronDown size={14} />}>
                  <ChevronUp size={14} />
                </Show>
              </button>

              <Show when={showAiSection()}>
                <div class="space-y-3 mt-2 p-3 bg-[#10151f] border border-[#232d3f] rounded-xl">
                  {/* Default Provider Selector */}
                  <div class="space-y-1">
                    <label class="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider">
                      Penyedia AI Default
                    </label>
                    <div class="grid grid-cols-3 gap-1.5">
                      {(["gemini", "deepseek", "openrouter"] as const).map((p) => (
                        <button
                          type="button"
                          onClick={() => props.onSetAiProvider?.(p)}
                          class={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                            (props.aiProvider || "gemini") === p
                              ? "bg-purple-600/30 border-purple-500 text-purple-300"
                              : "bg-[#161c27] border-[#232d3f] text-[#64748b] hover:text-white"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gemini Key */}
                  <div class="space-y-1">
                    <label class="text-[11px] font-medium text-[#cbd5e1] flex items-center gap-1">
                      <Sparkles size={11} class="text-blue-400" />
                      <span>Google Gemini API Key</span>
                    </label>
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={props.geminiKey || ""}
                      onInput={(e) => props.onSetGeminiKey?.(e.currentTarget.value)}
                      class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* DeepSeek Key */}
                  <div class="space-y-1">
                    <label class="text-[11px] font-medium text-[#cbd5e1] flex items-center gap-1">
                      <Sparkles size={11} class="text-purple-400" />
                      <span>DeepSeek API Key</span>
                    </label>
                    <input
                      type="password"
                      placeholder="sk-..."
                      value={props.deepseekKey || ""}
                      onInput={(e) => props.onSetDeepseekKey?.(e.currentTarget.value)}
                      class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* OpenRouter Key */}
                  <div class="space-y-1">
                    <label class="text-[11px] font-medium text-[#cbd5e1] flex items-center gap-1">
                      <Sparkles size={11} class="text-amber-400" />
                      <span>OpenRouter API Key</span>
                    </label>
                    <input
                      type="password"
                      placeholder="sk-or-v1-..."
                      value={props.openrouterKey || ""}
                      onInput={(e) => props.onSetOpenrouterKey?.(e.currentTarget.value)}
                      class="w-full bg-[#161c27] border border-[#232d3f] rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              </Show>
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
              <Show when={props.isSaving} fallback={<span>Simpan Profil & Kunci API</span>}>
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
