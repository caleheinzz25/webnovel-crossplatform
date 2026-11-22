import { createSignal, Show } from "solid-js";
import { Bot, Sparkles, Key, CheckCircle2, AlertCircle, Loader2 } from "lucide-solid";
import type { UserProfile, UpdateAiSettingsParams } from "../../services/types";

interface ProfileSettingsTabProps {
  user: UserProfile;
  onSaveAiSettings: (params: UpdateAiSettingsParams) => Promise<void>;
}

export function ProfileSettingsTab(props: ProfileSettingsTabProps) {
  const [provider, setProvider] = createSignal<"gemini" | "deepseek" | "openrouter">(
    props.user.aiProvider || "gemini"
  );
  const [geminiKey, setGeminiKey] = createSignal(props.user.geminiApiKey || "");
  const [deepseekKey, setDeepseekKey] = createSignal(props.user.deepseekApiKey || "");
  const [openrouterKey, setOpenrouterKey] = createSignal(props.user.openrouterApiKey || "");

  const [isSaving, setIsSaving] = createSignal(false);
  const [statusMsg, setStatusMsg] = createSignal<string | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await props.onSaveAiSettings({
        provider: provider(),
        geminiApiKey: geminiKey(),
        deepseekApiKey: deepseekKey(),
        openrouterApiKey: openrouterKey(),
      });
      setStatusMsg("Pengaturan AI berhasil disimpan!");
      setTimeout(() => setStatusMsg(null), 3000);
    } catch (e: any) {
      setStatusMsg(e?.message || "Gagal menyimpan pengaturan.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div class="max-w-2xl bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-sm space-y-6">
      <div class="border-b border-[#232d3f] pb-3">
        <h3 class="text-base font-bold text-white">Konfigurasi AI & Mesin Terjemahan</h3>
        <p class="text-xs text-[#94a3b8]">
          Atur penyedia AI (Gemini, DeepSeek, OpenRouter) dan API key pribadi Anda.
        </p>
      </div>

      <Show when={statusMsg()}>
        <div class="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{statusMsg()}</span>
        </div>
      </Show>

      {/* Provider Selector */}
      <div class="space-y-2">
        <label class="text-xs font-bold text-white uppercase tracking-wider">
          Penyedia Utama (Default Engine)
        </label>
        <div class="grid grid-cols-3 gap-2">
          {(["gemini", "deepseek", "openrouter"] as const).map((p) => (
            <button
              type="button"
              onClick={() => setProvider(p)}
              class={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-all cursor-pointer ${
                provider() === p
                  ? "bg-purple-600/20 border-purple-500 text-purple-300 shadow-md shadow-purple-600/10"
                  : "bg-[#10151f] border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Keys Form */}
      <div class="space-y-4 text-xs">
        <div class="space-y-1.5">
          <label class="font-bold text-[#cbd5e1] flex items-center gap-1.5">
            <Key size={13} class="text-blue-400" />
            <span>Google Gemini API Key</span>
          </label>
          <input
            type="password"
            placeholder="AIzaSy..."
            value={geminiKey()}
            onInput={(e) => setGeminiKey(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div class="space-y-1.5">
          <label class="font-bold text-[#cbd5e1] flex items-center gap-1.5">
            <Key size={13} class="text-purple-400" />
            <span>DeepSeek API Key</span>
          </label>
          <input
            type="password"
            placeholder="sk-..."
            value={deepseekKey()}
            onInput={(e) => setDeepseekKey(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div class="space-y-1.5">
          <label class="font-bold text-[#cbd5e1] flex items-center gap-1.5">
            <Key size={13} class="text-amber-400" />
            <span>OpenRouter API Key</span>
          </label>
          <input
            type="password"
            placeholder="sk-or-v1-..."
            value={openrouterKey()}
            onInput={(e) => setOpenrouterKey(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      <div class="pt-3 border-t border-[#232d3f] flex justify-end">
        <button
          onClick={handleSave}
          disabled={isSaving()}
          class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Show when={isSaving()} fallback={<span>Simpan Konfigurasi AI</span>}>
            <Loader2 size={14} class="animate-spin" />
            <span>Menyimpan...</span>
          </Show>
        </button>
      </div>
    </div>
  );
}
