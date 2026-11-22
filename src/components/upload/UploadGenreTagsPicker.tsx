import { createSignal, createMemo, For, Show } from "solid-js";
import { BookOpen, Hash, Search } from "lucide-solid";

interface UploadGenreTagsPickerProps {
  selectedGenre: string;
  selectedTags: string[];
  genreGroups: Array<{ category: string; genres: string[] }>;
  tagGroups: Array<{ group: string; tags: string[] }>;
  onSelectGenre: (genre: string) => void;
  onToggleTag: (tag: string) => void;
  onAddCustomTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
}

export function UploadGenreTagsPicker(props: UploadGenreTagsPickerProps) {
  const [tagSearch, setTagSearch] = createSignal("");
  const [customTagInput, setCustomTagInput] = createSignal("");

  const filteredTagGroups = createMemo(() => {
    const q = tagSearch().toLowerCase().trim();
    if (!q) return props.tagGroups;
    return props.tagGroups
      .map((g) => ({
        group: g.group,
        tags: g.tags.filter((t) => t.toLowerCase().includes(q)),
      }))
      .filter((g) => g.tags.length > 0);
  });

  const handleCustomTagKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = customTagInput().replace(/,/g, "").trim();
      if (val) {
        props.onAddCustomTag(val);
        setCustomTagInput("");
      }
    }
  };

  return (
    <div class="space-y-6 pt-4 border-t border-[#232d3f]">
      {/* Genre Categories */}
      <div class="space-y-3">
        <label class="block text-xs font-bold text-white flex items-center gap-1.5">
          <BookOpen size={15} class="text-blue-400" />
          <span>Kategori & Genre Utama Webnovel</span>
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <For each={props.genreGroups}>
            {(group) => (
              <div class="p-3 bg-[#10151f] rounded-xl border border-[#232d3f] space-y-2">
                <span class="text-[11px] font-bold text-[#94a3b8] uppercase tracking-wider block">
                  {group.category}
                </span>
                <div class="flex flex-wrap gap-1.5">
                  <For each={group.genres}>
                    {(g) => (
                      <button
                        type="button"
                        onClick={() => props.onSelectGenre(g)}
                        class={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                          props.selectedGenre === g
                            ? "bg-purple-600/30 text-purple-300 border-purple-500 font-bold"
                            : "bg-[#161c27] text-[#94a3b8] border-[#232d3f] hover:text-white"
                        }`}
                      >
                        {props.selectedGenre === g ? "✓ " : "+ "}
                        {g}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>

      {/* Tropes & Tags (150+ Tags) */}
      <div class="space-y-3">
        <div class="flex items-center justify-between border-b border-[#232d3f] pb-2 flex-wrap gap-2">
          <label class="text-xs font-bold text-white flex items-center gap-1.5">
            <Hash size={15} class="text-amber-400" />
            <span>Klasifikasi Tags & Kategori Trope (150+ Pilihan)</span>
          </label>
          <div class="flex items-center gap-2">
            <span class="text-xs text-amber-400 font-mono font-bold bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-500/20">
              {props.selectedTags.length} Tag Dipilih
            </span>
            <div class="relative w-48 sm:w-60">
              <Search size={13} class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                placeholder="Cari tag..."
                value={tagSearch()}
                onInput={(e) => setTagSearch(e.currentTarget.value)}
                class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg pl-7 pr-2.5 py-1 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>
        </div>

        <div class="space-y-3 max-h-72 overflow-y-auto p-3 bg-[#10151f] rounded-xl border border-[#232d3f]">
          <For each={filteredTagGroups()}>
            {(group) => (
              <div class="space-y-1.5">
                <span class="text-[11px] font-bold text-[#94a3b8] flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>{group.group}</span>
                </span>
                <div class="flex flex-wrap gap-1.5">
                  <For each={group.tags}>
                    {(tag) => {
                      const isSelected = () => props.selectedTags.includes(tag);
                      return (
                        <button
                          type="button"
                          onClick={() => props.onToggleTag(tag)}
                          class={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                            isSelected()
                              ? "bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold"
                              : "bg-[#161c27] text-[#94a3b8] border-[#232d3f] hover:text-white"
                          }`}
                        >
                          {isSelected() ? "✓ " : "# "}
                          {tag}
                        </button>
                      );
                    }}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>

        {/* Custom Tag Input */}
        <div class="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customTagInput()}
            onInput={(e) => setCustomTagInput(e.currentTarget.value)}
            onKeyDown={handleCustomTagKeyDown}
            placeholder="Tambah tag kustom (e.g. Ancient Sect, Dragon Blood)..."
            class="flex-1 bg-[#10151f] border border-[#232d3f] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
          />
          <button
            type="button"
            onClick={() => {
              const val = customTagInput().replace(/,/g, "").trim();
              if (val) {
                props.onAddCustomTag(val);
                setCustomTagInput("");
              }
            }}
            class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
          >
            + Tambah
          </button>
        </div>

        {/* Active tags */}
        <div class="flex flex-wrap gap-1.5 pt-1">
          <For each={props.selectedTags}>
            {(tag) => (
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium bg-[#10151f] border border-[#232d3f] text-[#cbd5e1]">
                <span class="text-amber-400">#</span>
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => props.onRemoveTag(tag)}
                  class="hover:text-rose-400 text-[#64748b] transition-colors cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}
