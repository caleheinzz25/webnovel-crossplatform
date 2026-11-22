import { createSignal, For, Show } from "solid-js";
import { Users, Scroll, Lock, Plus } from "lucide-solid";

interface NovelLoreTabProps {
  canEdit: boolean;
  extraLore: Array<{ title: string; desc: string }>;
  onOpenLoreEditor: () => void;
}

export function NovelLoreTab(props: NovelLoreTabProps) {
  const [subTab, setSubTab] = createSignal<"characters" | "lore">("characters");

  return (
    <div class="space-y-4">
      <div class="bg-[#151c27] border border-[#232d3f] rounded-xl p-1.5 flex items-center gap-1.5">
        <button
          onClick={() => setSubTab("characters")}
          class={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            subTab() === "characters"
              ? "bg-purple-600 text-white shadow-sm"
              : "text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
          }`}
        >
          <Users size={14} />
          <span>Karakter Tokoh</span>
        </button>
        <button
          onClick={() => setSubTab("lore")}
          class={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            subTab() === "lore"
              ? "bg-purple-600 text-white shadow-sm"
              : "text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
          }`}
        >
          <Scroll size={14} />
          <span>Ensiklopedia Lore</span>
        </button>
      </div>

      <div class="flex items-center justify-between bg-[#151c27] border border-[#232d3f] rounded-xl px-4 py-2.5">
        <span class="text-xs text-[#94a3b8]">Lore & Ensiklopedia Dunia Novel</span>
        <button
          onClick={props.onOpenLoreEditor}
          class={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            props.canEdit
              ? "bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 border border-purple-500/30 cursor-pointer"
              : "bg-[#10151f] text-[#64748b] border border-[#232d3f] cursor-not-allowed"
          }`}
        >
          <Show when={props.canEdit} fallback={<Lock size={12} />}>
            <Plus size={12} />
          </Show>
          <span>{props.canEdit ? "+ Tambah Entry Lore" : "Edit Lore Terkunci (Lv. 3)"}</span>
        </button>
      </div>

      <Show when={props.extraLore.length > 0}>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <For each={props.extraLore}>
            {(item) => (
              <div class="p-4 bg-[#10151f] border border-[#1e2736] rounded-xl space-y-1.5">
                <h5 class="text-xs font-bold text-white">{item.title}</h5>
                <p class="text-xs text-[#94a3b8] leading-relaxed">{item.desc}</p>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
