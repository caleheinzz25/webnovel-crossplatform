import { For, Show } from "solid-js";
import { X } from "lucide-solid";

export type FontChoice = "Nunito" | "Roboto" | "Lora" | "Lexend" | "Dyslexic";

interface ReaderSettingsModalProps {
  isOpen: boolean;
  fontFamily: FontChoice;
  fontSize: number;
  lineHeight: "minus" | "default" | "plus";
  onUpdateSetting: (key: string, val: any) => void;
  onClose: () => void;
}

export function ReaderSettingsModal(props: ReaderSettingsModalProps) {
  return (
    <Show when={props.isOpen}>
      <div
        class="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={props.onClose}
      >
        <div
          class="w-full sm:max-w-xl bg-[#121721] border border-[#232d3f] rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 max-h-[85vh] overflow-y-auto space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Panel Header */}
          <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
            <span class="font-bold text-sm text-white">Display & Reader Settings</span>
            <button
              onClick={props.onClose}
              class="p-1 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1f293b] cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div class="space-y-4 text-xs">
            {/* Font Selector */}
            <div class="space-y-1.5">
              <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                JENIS FONT
              </label>
              <div class="grid grid-cols-5 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 gap-1">
                <For each={["Nunito", "Roboto", "Lora", "Lexend", "Dyslexic"] as FontChoice[]}>
                  {(font) => (
                    <button
                      onClick={() => props.onUpdateSetting("fontFamily", font)}
                      class={`py-1.5 rounded text-center font-medium transition-colors cursor-pointer ${
                        props.fontFamily === font
                          ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                          : "text-[#94a3b8] hover:text-white"
                      }`}
                    >
                      {font}
                    </button>
                  )}
                </For>
              </div>
            </div>

            {/* Font Size Selector */}
            <div class="space-y-1.5">
              <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                UKURAN TEKS
              </label>
              <div class="grid grid-cols-3 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-bold">
                <button
                  onClick={() => props.onUpdateSetting("fontSize", Math.max(12, props.fontSize - 1))}
                  class="py-1.5 rounded text-[#94a3b8] hover:text-white hover:bg-[#1a2332] cursor-pointer"
                >
                  A-
                </button>
                <span class="py-1.5 text-white font-mono">{props.fontSize}px</span>
                <button
                  onClick={() => props.onUpdateSetting("fontSize", Math.min(28, props.fontSize + 1))}
                  class="py-1.5 rounded text-[#94a3b8] hover:text-white hover:bg-[#1a2332] cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Line Height Selector */}
            <div class="space-y-1.5">
              <label class="text-[#94a3b8] font-bold uppercase text-[10px] tracking-wider">
                JARAK SPASI BARIS
              </label>
              <div class="grid grid-cols-3 bg-[#0f141c] border border-[#232d3f] rounded-lg p-1 text-center font-medium">
                <button
                  onClick={() => props.onUpdateSetting("lineHeight", "minus")}
                  class={`py-1.5 rounded cursor-pointer ${
                    props.lineHeight === "minus"
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  Rapat
                </button>
                <button
                  onClick={() => props.onUpdateSetting("lineHeight", "default")}
                  class={`py-1.5 rounded cursor-pointer ${
                    props.lineHeight === "default"
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  Standar
                </button>
                <button
                  onClick={() => props.onUpdateSetting("lineHeight", "plus")}
                  class={`py-1.5 rounded cursor-pointer ${
                    props.lineHeight === "plus"
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                      : "text-[#94a3b8] hover:text-white"
                  }`}
                >
                  Renggang
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Show>
  );
}
