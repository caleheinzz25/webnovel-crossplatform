import { Show, For, onMount, onCleanup } from "solid-js";
import { useQueryClient } from "@tanstack/solid-query";
import {
  Archive,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  BookOpen,
  Sparkles,
  RefreshCw,
  FolderArchive,
  ChevronDown,
  ChevronUp,
  Tag,
  Users,
  Eye,
  EyeOff,
  Cpu,
  KeyRound,
  Layers,
  ArrowRight,
  Terminal,
  Copy,
  Check,
} from "lucide-solid";
import { ALL_GENRES } from "../lib/batchArchiveProcessor";
import { AIProvider } from "../services/openrouter";
import {
  archiveFile,
  isExtracting,
  extractError,
  novelsQueue,
  setNovelsQueue,
  aiProvider,
  apiKey,
  showApiKey,
  setShowApiKey,
  autoRunAi,
  setAutoRunAi,
  isAiProcessing,
  aiStatusMessage,
  batchGenre,
  setBatchGenre,
  batchStatus,
  setBatchStatus,
  isImporting,
  completedCount,
  overallSuccess,
  expandedNovelId,
  terminalLogs,
  autoScroll,
  setAutoScroll,
  isCopied,
  setTerminalContainerRef,
  copyTerminalLogs,
  clearTerminalLogs,
  initAiSettingsFromStorage,
  handleProviderChange,
  handleApiKeyChange,
  resetBatchState,
  handleArchiveSelect,
  runBatchAiAnalysis,
  analyzeSingleNovel,
  startBatchImport,
  registerOnNovelImported,
  removeNovelFromQueue,
  updateNovelTitle,
  updateNovelAuthor,
  updateNovelGenre,
  updateNovelPublicationStatus,
  updateNovelCover,
  updateNovelAudience,
  updateNovelRating,
  updateNovelSynopsis,
  removeNovelTag,
  addNovelTag,
  addNovelCharacter,
  updateNovelCharacter,
  removeNovelCharacter,
  insertCharactersToSynopsis,
  toggleAccordion,
  TerminalLog,
  DEFAULT_COVER,
} from "../lib/batchUploadStore";

export type { TerminalLog };

interface BatchUploadTabProps {
  onNovelImported?: () => void;
  onNavigateToCatalog?: () => void;
}

export function BatchUploadTab(props: BatchUploadTabProps) {
  const queryClient = useQueryClient();

  onMount(() => {
    initAiSettingsFromStorage();
    const unregister = registerOnNovelImported(() => {
      queryClient.invalidateQueries({ queryKey: ["adminNovels"] });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
      if (props.onNovelImported) props.onNovelImported();
    });
    onCleanup(unregister);
  });

  const totalChapters = () =>
    novelsQueue().reduce((sum, n) => sum + n.chaptersCount, 0);

  const totalAiAnalyzedCount = () =>
    novelsQueue().filter((n) => n.aiAnalyzed).length;
  return (
    <div class="space-y-6">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
              <FolderArchive size={20} />
            </div>
            <h2 class="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span>Batch Upload Novel & Analisis AI Otomatis</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                ZIP & RAR
              </span>
            </h2>
          </div>
          <p class="text-xs text-[#94a3b8] max-w-2xl">
            Ekstrak puluhan naskah sekaligus dari berkas arsip (.zip/.rar), otomatis bedah bab, dan gunakan AI untuk menyusun judul rapi, sinopsis bahasa Indonesia, genre, tags, serta karakter sebelum publikasi ke katalog.
          </p>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              if (novelsQueue().length > 0 && !isAiProcessing()) {
                runBatchAiAnalysis(novelsQueue());
              }
            }}
            disabled={novelsQueue().length === 0 || isAiProcessing() || isImporting()}
            class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer"
          >
            <Sparkles size={14} class={isAiProcessing() ? "animate-spin" : ""} />
            <span>{isAiProcessing() ? "Menganalisis..." : "Jalankan AI Analisis"}</span>
          </button>
        </div>
      </div>

      {/* AI Configuration Box */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232d3f] pb-3.5">
          <div class="flex items-center gap-2">
            <Cpu size={16} class="text-purple-400" />
            <h3 class="text-xs font-bold text-white uppercase tracking-wider">
              Konfigurasi Mesin Analisis AI
            </h3>
          </div>

          <label class="flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer">
            <input
              type="checkbox"
              checked={autoRunAi()}
              onChange={(e) => setAutoRunAi(e.currentTarget.checked)}
              class="rounded border-[#232d3f] text-purple-600 focus:ring-purple-500 cursor-pointer"
            />
            <span class="font-medium">Otomatis Analisis AI saat berkas dibuka</span>
          </label>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Provider Selection */}
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-[#94a3b8]">AI Provider</label>
            <select
              value={aiProvider()}
              onChange={(e) => handleProviderChange(e.currentTarget.value as AIProvider)}
              disabled={isAiProcessing() || isImporting()}
              class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-purple-500 cursor-pointer disabled:opacity-50"
            >
              <option value="gemini">Google Gemini 2.5 Flash (Gratis / Cepat)</option>
              <option value="deepseek">DeepSeek Flash (deepseek-flash, Thinking: Medium)</option>
              <option value="openrouter">OpenRouter Free Models (Auto Fallback)</option>
            </select>
          </div>

          {/* API Key Input */}
          <div class="space-y-1.5 md:col-span-2">
            <div class="flex items-center justify-between">
              <label class="text-xs font-semibold text-[#94a3b8]">
                API Key {aiProvider() === "gemini" ? "Google AI Studio" : aiProvider() === "deepseek" ? "DeepSeek" : "OpenRouter"}
              </label>
              <span class="text-[10px] text-[#64748b]">Tersimpan di sesi lokal</span>
            </div>
            <div class="relative flex items-center">
              <KeyRound size={14} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type={showApiKey() ? "text" : "password"}
                placeholder={`Masukkan ${aiProvider()} API key (opsional, fallback gratis aktif)`}
                value={apiKey()}
                onInput={(e) => handleApiKeyChange(e.currentTarget.value)}
                disabled={isAiProcessing() || isImporting()}
                class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-xl pl-9 pr-10 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey())}
                class="absolute right-3 text-[#64748b] hover:text-[#cbd5e1] transition-colors cursor-pointer"
              >
                <Show when={showApiKey()} fallback={<Eye size={14} />}>
                  <EyeOff size={14} />
                </Show>
              </button>
            </div>

            <Show
              when={!apiKey().trim()}
              fallback={
                <div class="mt-2 text-[11px] text-emerald-400 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 size={13} class="shrink-0" />
                  <span>Kunci API tersimpan. AI akan mengekstrak sinopsis, karakter, genre, dan rating secara mendalam.</span>
                </div>
              }
            >
              <div class="mt-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-xl flex items-start gap-2">
                <AlertCircle size={15} class="shrink-0 text-amber-400 mt-0.5" />
                <span>
                  <strong>Perhatian:</strong> Kunci API {aiProvider().toUpperCase()} belum diisi. Tanpa API Key, analisis AI selesai dalam 0.1 detik dengan metadata fallback (nama naskah biasa). Masukkan API Key (misal Google AI Studio gratis) agar sinopsis Bahasa Indonesia dan daftar tokoh otomatis dianalisis oleh AI.
                </span>
              </div>
            </Show>
          </div>
        </div>

        {/* Live Status when AI is running */}
        <Show when={isAiProcessing()}>
          <div class="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs flex items-center gap-2.5 animate-pulse">
            <Loader2 size={15} class="animate-spin text-purple-400 shrink-0" />
            <span>{aiStatusMessage() || "Sedang memproses ekstraksi AI..."}</span>
          </div>
        </Show>
      </div>

      {/* Realtime Terminal & Status Check Console */}
      <div class="bg-[#0b0f19] border border-[#1e2638] rounded-2xl overflow-hidden shadow-xl">
        {/* Terminal Topbar */}
        <div class="bg-[#101522] px-4 py-2.5 border-b border-[#1e2638] flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div class="flex items-center gap-1.5">
              <span class="w-3 h-3 rounded-full bg-rose-500/80 inline-block shadow-sm"></span>
              <span class="w-3 h-3 rounded-full bg-amber-500/80 inline-block shadow-sm"></span>
              <span class="w-3 h-3 rounded-full bg-emerald-500/80 inline-block shadow-sm"></span>
            </div>
            <div class="flex items-center gap-2 text-xs font-mono font-bold text-white tracking-wide">
              <Terminal size={14} class="text-purple-400" />
              <span>TERMINAL STATUS & REALTIME LOGS</span>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              ONLINE
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoScroll(!autoScroll())}
              class={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer border ${
                autoScroll()
                  ? "bg-purple-600/20 text-purple-300 border-purple-500/30"
                  : "bg-[#18202f] text-[#64748b] border-[#232d3f] hover:text-white"
              }`}
            >
              Auto-Scroll: {autoScroll() ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={copyTerminalLogs}
              class="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#18202f] hover:bg-[#20293d] text-[#cbd5e1] border border-[#232d3f] text-[11px] font-mono transition-colors cursor-pointer"
            >
              <Show when={isCopied()} fallback={<Copy size={12} />}>
                <Check size={12} class="text-emerald-400" />
              </Show>
              <span>{isCopied() ? "Tersalin!" : "Salin Log"}</span>
            </button>
            <button
              type="button"
              onClick={clearTerminalLogs}
              class="px-2.5 py-1 rounded-lg bg-[#18202f] hover:bg-[#20293d] text-[#94a3b8] hover:text-rose-400 border border-[#232d3f] text-[11px] font-mono transition-colors cursor-pointer"
            >
              Bersihkan
            </button>
          </div>
        </div>

        {/* Terminal Body Screen */}
        <div ref={(el) => setTerminalContainerRef(el)} class="p-4 font-mono text-xs leading-relaxed max-h-60 overflow-y-auto space-y-1 select-text bg-[#080b12]">
          <For each={terminalLogs()}>
            {(log) => (
              <div class="flex items-start gap-2.5 py-0.5">
                <span class="text-[#475569] shrink-0 select-none text-[11px] font-mono">{log.timestamp}</span>
                <span
                  class={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 select-none ${
                    log.category === "ERROR"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      : log.category === "WARN"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      : log.category === "SUCCESS"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : log.category === "AI"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : log.category === "DB"
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                      : log.category === "ARCHIVE"
                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                      : "bg-slate-700/30 text-slate-400 border border-slate-600/30"
                  }`}
                >
                  [{log.category}]
                </span>
                <span
                  class={`break-all ${
                    log.level === "error"
                      ? "text-rose-300 font-semibold"
                      : log.level === "warn"
                      ? "text-amber-300"
                      : log.level === "success"
                      ? "text-emerald-300"
                      : "text-[#cbd5e1]"
                  }`}
                >
                  {log.message}
                </span>
              </div>
            )}
          </For>
          <div class="flex items-center gap-2 pt-1 text-[#64748b] text-[11px]">
            <span class="text-purple-400">admin@novel-portal:~$</span>
            <span class="w-2 h-4 bg-purple-400/80 animate-pulse inline-block"></span>
          </div>
        </div>
      </div>

      {/* Step 1: Upload Dropzone when no archive is loaded */}
      <Show when={novelsQueue().length === 0}>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer?.files?.[0];
            if (f) handleArchiveSelect(f);
          }}
          class="border-2 border-dashed border-[#2d3a4f] hover:border-purple-500/60 bg-[#161c27]/40 hover:bg-[#161c27] transition-all rounded-2xl p-10 text-center cursor-pointer relative group space-y-4"
        >
          <input
            type="file"
            accept=".zip,.rar"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              if (f) handleArchiveSelect(f);
            }}
            disabled={isExtracting()}
            class="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />

          <Show
            when={!isExtracting()}
            fallback={
              <div class="space-y-3 py-6">
                <Loader2 size={40} class="mx-auto text-purple-400 animate-spin" />
                <div class="space-y-1">
                  <p class="text-sm font-bold text-white">
                    Sedang mengekstrak dan membedah arsip...
                  </p>
                  <p class="text-xs text-[#94a3b8]">
                    Memindai berkas .epub dan .txt di dalam {archiveFile()?.name}
                  </p>
                </div>
              </div>
            }
          >
            <div class="w-16 h-16 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Archive size={32} />
            </div>
            <div>
              <p class="text-sm font-bold text-white">
                Pilih atau Seret Berkas <span class="text-purple-400 font-mono">.zip</span> atau{" "}
                <span class="text-indigo-400 font-mono">.rar</span> ke sini
              </p>
              <p class="text-xs text-[#94a3b8] mt-1 max-w-md mx-auto">
                Mendukung arsip dengan puluhan berkas .epub atau .txt sekaligus. Sistem akan otomatis membedah bab dan menganalisis naskah dengan AI.
              </p>
            </div>
          </Show>
        </div>

        {/* Extraction Error */}
        <Show when={extractError()}>
          <div class="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-center gap-3">
            <AlertCircle size={18} class="shrink-0 text-red-400" />
            <span>{extractError()}</span>
          </div>
        </Show>
      </Show>

      {/* Step 2: Extracted Novels Review & Configuration */}
      <Show when={novelsQueue().length > 0}>
        {/* Summary Metrics */}
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-[10px] uppercase font-bold text-[#64748b]">Total Naskah</span>
            <div class="text-lg sm:text-xl font-black text-white">{novelsQueue().length} Novel</div>
          </div>
          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-[10px] uppercase font-bold text-[#64748b]">Total Bab Terbaca</span>
            <div class="text-lg sm:text-xl font-black text-white font-mono">{totalChapters()} Bab</div>
          </div>
          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-[10px] uppercase font-bold text-purple-400 flex items-center gap-1">
              <Sparkles size={11} />
              <span>Dianalisis AI</span>
            </span>
            <div class="text-lg sm:text-xl font-black text-purple-300">
              {totalAiAnalyzedCount()} / {novelsQueue().length}
            </div>
          </div>
          <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1">
            <span class="text-[10px] uppercase font-bold text-emerald-400">Status Impor</span>
            <div class="text-lg sm:text-xl font-black text-emerald-400">
              {completedCount()} Tersimpan
            </div>
          </div>
        </div>

        {/* Batch Configuration Bar */}
        <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-white">Arsip Aktif:</span>
            <span class="text-xs font-mono text-purple-300 bg-purple-500/10 px-2.5 py-0.5 rounded border border-purple-500/30">
              {archiveFile()?.name}
            </span>
          </div>

          <div class="flex items-center gap-3 flex-wrap">
            <div class="flex items-center gap-2">
              <label class="text-xs font-semibold text-[#94a3b8]">Default Genre:</label>
              <select
                value={batchGenre()}
                onChange={(e) => setBatchGenre(e.currentTarget.value)}
                disabled={isImporting()}
                class="bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-purple-500 cursor-pointer disabled:opacity-50"
              >
                <For each={ALL_GENRES}>{(g) => <option value={g}>{g}</option>}</For>
              </select>
            </div>

            <div class="flex items-center gap-2">
              <label class="text-xs font-semibold text-[#94a3b8]">Status:</label>
              <select
                value={batchStatus()}
                onChange={(e) => setBatchStatus(e.currentTarget.value as any)}
                disabled={isImporting()}
                class="bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-purple-500 cursor-pointer disabled:opacity-50"
              >
                <option value="Ongoing">Ongoing (Berjalan)</option>
                <option value="Completed">Completed (Tamat)</option>
              </select>
            </div>

            <button
              onClick={resetBatchState}
              disabled={isImporting() || isAiProcessing()}
              class="px-3 py-1 text-xs rounded-lg bg-[#10151f] hover:bg-[#1a2332] text-[#cbd5e1] border border-[#232d3f] transition-colors cursor-pointer disabled:opacity-40"
            >
              Ganti Arsip
            </button>
          </div>
        </div>

        {/* Success Banner if Completed */}
        <Show when={overallSuccess()}>
          <div class="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
            <div class="flex items-center gap-2.5">
              <CheckCircle2 size={18} class="text-emerald-400 shrink-0" />
              <span>
                <strong>Berhasil!</strong> Seluruh naskah novel dalam batch berhasil diunggah dan disimpan ke dalam database katalog Autheria.
              </span>
            </div>
            <Show when={props.onNavigateToCatalog}>
              <button
                onClick={props.onNavigateToCatalog}
                class="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs transition-colors cursor-pointer shrink-0"
              >
                <span>Buka Katalog Novel</span>
                <ArrowRight size={13} />
              </button>
            </Show>
          </div>
        </Show>

        {/* Progress Bar during Import */}
        <Show when={isImporting()}>
          <div class="bg-[#161c27] border border-purple-500/30 rounded-2xl p-4 space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-white font-semibold flex items-center gap-1.5">
                <Loader2 size={14} class="animate-spin text-purple-400" />
                Sedang memproses penyimpanan novel & bab ke database...
              </span>
              <span class="font-mono text-purple-300">
                {completedCount()} / {novelsQueue().length} Selesai
              </span>
            </div>
            <div class="w-full bg-[#10151f] h-2.5 rounded-full overflow-hidden border border-[#232d3f]">
              <div
                class="bg-gradient-to-r from-purple-500 to-indigo-500 h-full transition-all duration-300"
                style={{
                  width: `${Math.round((completedCount() / novelsQueue().length) * 100)}%`,
                }}
              />
            </div>
          </div>
        </Show>

        {/* Novels Queue List */}
        <div class="space-y-3">
          <For each={novelsQueue()}>
            {(novel, idx) => {
              const isExpanded = () => expandedNovelId() === novel.id;

              return (
                <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl overflow-hidden shadow-sm transition-all">
                  {/* Row Summary */}
                  <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex items-start gap-3 min-w-0 flex-1">
                      <div class="w-8 h-8 rounded-xl bg-[#10151f] border border-[#232d3f] text-[#64748b] flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                        {idx() + 1}
                      </div>

                      <div class="space-y-1 min-w-0 flex-1">
                        <div class="flex items-center gap-2 flex-wrap">
                          <input
                            type="text"
                            value={novel.title}
                            onInput={(e) => updateNovelTitle(idx(), e.currentTarget.value)}
                            disabled={isImporting()}
                            class="bg-[#10151f] border border-[#232d3f] focus:border-purple-500 text-white font-bold rounded-lg px-2.5 py-1 text-xs w-full max-w-sm transition-colors"
                          />

                          <span
                            class={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                              novel.format === "epub"
                                ? "bg-purple-500/10 text-purple-400 border border-purple-500/30"
                                : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                            }`}
                          >
                            {novel.format.toUpperCase()}
                          </span>

                          <Show when={novel.aiAnalyzed}>
                            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                              <Sparkles size={11} />
                              <span>AI Cerdas</span>
                            </span>
                          </Show>

                          <span class="text-xs text-[#94a3b8] font-mono">
                            {novel.chaptersCount} Bab
                          </span>

                          <span
                            class={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              (novel.publicationStatus || batchStatus()) === "Completed"
                                ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                                : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            }`}
                          >
                            {(novel.publicationStatus || batchStatus()) === "Completed" ? "Tamat" : "Ongoing"}
                          </span>
                        </div>

                        <div class="flex items-center gap-3 text-xs text-[#94a3b8] flex-wrap">
                          <span class="text-[11px]">
                            Penulis:{" "}
                            <input
                              type="text"
                              value={novel.author}
                              onInput={(e) => updateNovelAuthor(idx(), e.currentTarget.value)}
                              disabled={isImporting()}
                              class="bg-[#10151f] border border-[#232d3f] text-white rounded px-1.5 py-0.5 text-xs w-36 ml-1"
                            />
                          </span>
                          <span class="text-[11px] font-mono text-[#64748b]">
                            Berkas: {novel.fileName}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Status & Actions */}
                    <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <Show when={novel.status === "pending" || novel.status === "ready"}>
                        <button
                          onClick={() => analyzeSingleNovel(idx())}
                          disabled={isAiProcessing() || isImporting()}
                          class="p-1.5 rounded-lg bg-[#10151f] hover:bg-[#1a2332] text-purple-400 border border-purple-500/30 text-xs transition-colors cursor-pointer"
                          title="Analisis Ulang dengan AI"
                        >
                          <Sparkles size={13} />
                        </button>
                      </Show>

                      <Show when={novel.status === "analyzing"}>
                        <span class="px-2.5 py-1 rounded-lg text-xs bg-purple-950/60 text-purple-300 border border-purple-500/30 inline-flex items-center gap-1.5">
                          <Loader2 size={12} class="animate-spin text-purple-400" />
                          <span>Menganalisis...</span>
                        </span>
                      </Show>

                      <Show when={novel.status === "processing"}>
                        <span class="px-2.5 py-1 rounded-lg text-xs bg-purple-950/60 text-purple-300 border border-purple-500/30 inline-flex items-center gap-1.5">
                          <Loader2 size={12} class="animate-spin text-purple-400" />
                          <span>Menyimpan ke DB...</span>
                        </span>
                      </Show>

                      <Show when={novel.status === "success"}>
                        <span class="px-2.5 py-1 rounded-lg text-xs bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1.5 font-bold">
                          <CheckCircle2 size={13} />
                          <span>Tersimpan</span>
                        </span>
                      </Show>

                      <Show when={novel.status === "error"}>
                        <span
                          class="px-2.5 py-1 rounded-lg text-xs bg-red-950/60 text-red-400 border border-red-500/30 inline-flex items-center gap-1.5 font-bold cursor-help"
                          title={novel.errorMessage}
                        >
                          <AlertCircle size={13} />
                          <span>Gagal</span>
                        </span>
                      </Show>

                      <button
                        onClick={() => toggleAccordion(novel.id)}
                        class="p-1.5 rounded-lg bg-[#10151f] hover:bg-[#1a2332] text-[#94a3b8] hover:text-white border border-[#232d3f] transition-colors cursor-pointer"
                        title={isExpanded() ? "Tutup detail" : "Lihat sinopsis & tags AI"}
                      >
                        <Show when={isExpanded()} fallback={<ChevronDown size={14} />}>
                          <ChevronUp size={14} />
                        </Show>
                      </button>

                      <button
                        onClick={() => removeNovelFromQueue(idx())}
                        disabled={isImporting()}
                        class="p-1.5 text-[#64748b] hover:text-rose-400 hover:bg-rose-950/30 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        title="Hapus dari antrean"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Expandable Details: Complete AI Suite (Genre, Audience, Tags, Synopsis, Characters, Cover, Lore) */}
                  <Show when={isExpanded()}>
                    <div class="px-5 pb-5 pt-3 border-t border-[#232d3f] bg-[#10151f]/80 space-y-4 text-xs">
                      {/* Row 1: Cover, Genre, Status, Target Audience */}
                      <div class="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#161c27] p-3 rounded-xl border border-[#232d3f]">
                        {/* Cover preview & input */}
                        <div class="sm:col-span-2 flex items-center gap-3">
                          <img
                            src={novel.cover || DEFAULT_COVER}
                            alt={novel.title}
                            class="w-12 h-16 object-cover rounded-lg border border-[#232d3f] shrink-0"
                          />
                          <div class="space-y-1 min-w-0 flex-1">
                            <label class="text-[11px] font-semibold text-[#94a3b8] block">
                              URL Cover Novel:
                            </label>
                            <input
                              type="text"
                              value={novel.cover || ""}
                              placeholder={DEFAULT_COVER}
                              onInput={(e) => updateNovelCover(idx(), e.currentTarget.value)}
                              disabled={isImporting()}
                              class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-purple-500 font-mono text-[11px]"
                            />
                          </div>
                        </div>

                        {/* Genre selection */}
                        <div class="space-y-1">
                          <label class="text-[11px] font-semibold text-[#94a3b8] block">
                            Genre Utama:
                          </label>
                          <select
                            value={novel.genre}
                            onChange={(e) => updateNovelGenre(idx(), e.currentTarget.value)}
                            disabled={isImporting()}
                            class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <For each={ALL_GENRES}>{(g) => <option value={g}>{g}</option>}</For>
                          </select>
                        </div>

                        {/* Publication Status */}
                        <div class="space-y-1">
                          <label class="text-[11px] font-semibold text-[#94a3b8] block">
                            Status Cerita:
                          </label>
                          <select
                            value={novel.publicationStatus || batchStatus()}
                            onChange={(e) =>
                              updateNovelPublicationStatus(idx(), e.currentTarget.value as any)
                            }
                            disabled={isImporting()}
                            class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <option value="Ongoing">Ongoing (Berjalan)</option>
                            <option value="Completed">Completed (Tamat)</option>
                          </select>
                        </div>

                        {/* Target Audience */}
                        <div class="space-y-1">
                          <label class="text-[11px] font-semibold text-[#94a3b8] block">
                            Target Pembaca:
                          </label>
                          <select
                            value={novel.targetAudience || "General"}
                            onChange={(e) => updateNovelAudience(idx(), e.currentTarget.value)}
                            disabled={isImporting()}
                            class="w-full bg-[#10151f] border border-[#232d3f] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <option value="General">General</option>
                            <option value="Shounen">Shounen (Laki-laki Muda)</option>
                            <option value="Seinen">Seinen (Pria Dewasa)</option>
                            <option value="Shoujo">Shoujo (Perempuan Muda)</option>
                            <option value="Josei">Josei (Wanita Dewasa)</option>
                          </select>
                        </div>
                      </div>

                      {/* Row 2: Interactive Tags Editor */}
                      <div class="bg-[#161c27] p-3 rounded-xl border border-[#232d3f] space-y-2">
                        <div class="flex items-center justify-between">
                          <span class="font-semibold text-[#94a3b8] flex items-center gap-1.5">
                            <Tag size={13} class="text-blue-400" />
                            <span>Tags & Kategori Cerita ({novel.tags.length}):</span>
                          </span>
                          <span class="text-[10px] text-[#64748b]">Klik tag untuk menghapus</span>
                        </div>

                        <div class="flex flex-wrap items-center gap-1.5">
                          <For each={novel.tags}>
                            {(tag) => (
                              <button
                                type="button"
                                onClick={() => removeNovelTag(idx(), tag)}
                                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] bg-[#10151f] hover:bg-rose-950/40 text-[#cbd5e1] hover:text-rose-300 border border-[#232d3f] hover:border-rose-500/40 transition-colors group cursor-pointer"
                                title="Klik untuk menghapus tag ini"
                              >
                                <span>{tag}</span>
                                <span class="text-[#64748b] group-hover:text-rose-400 font-bold">×</span>
                              </button>
                            )}
                          </For>

                          {/* Quick Add Tag Input */}
                          <div class="inline-flex items-center gap-1">
                            <input
                              type="text"
                              placeholder="+ Tambah Tag..."
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  addNovelTag(idx(), e.currentTarget.value);
                                  e.currentTarget.value = "";
                                }
                              }}
                              class="bg-[#10151f] border border-[#232d3f] text-white rounded-md px-2 py-0.5 text-[11px] w-28 focus:outline-none focus:border-purple-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 3: Synopsis & Characters Editor */}
                      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Synopsis */}
                        <div class="bg-[#161c27] p-3 rounded-xl border border-[#232d3f] space-y-2">
                          <div class="flex items-center justify-between">
                            <span class="font-semibold text-[#94a3b8] flex items-center gap-1.5">
                              <BookOpen size={13} class="text-purple-400" />
                              <span>Sinopsis Naskah (Bahasa Indonesia):</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => insertCharactersToSynopsis(idx())}
                              class="text-[10px] text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1 underline cursor-pointer"
                            >
                              <Sparkles size={11} />
                              <span>+ Sisipkan Karakter</span>
                            </button>
                          </div>
                          <textarea
                            value={novel.synopsis || ""}
                            onInput={(e) => updateNovelSynopsis(idx(), e.currentTarget.value)}
                            rows={6}
                            class="w-full bg-[#10151f] border border-[#232d3f] rounded-lg p-2.5 text-xs text-[#cbd5e1] focus:outline-none focus:border-purple-500 leading-relaxed"
                            placeholder="Sinopsis novel hasil analisis AI atau manual..."
                          />
                        </div>

                        {/* Characters List & Editor */}
                        <div class="bg-[#161c27] p-3 rounded-xl border border-[#232d3f] space-y-2 flex flex-col justify-between">
                          <div class="space-y-2">
                            <div class="flex items-center justify-between">
                              <span class="font-semibold text-[#94a3b8] flex items-center gap-1.5">
                                <Users size={13} class="text-emerald-400" />
                                <span>Daftar Karakter / Tokoh ({novel.characters?.length || 0}):</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => addNovelCharacter(idx())}
                                class="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <span>+ Tambah Tokoh</span>
                              </button>
                            </div>

                            <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              <For
                                each={novel.characters || []}
                                fallback={
                                  <div class="text-[11px] text-[#64748b] text-center py-4 bg-[#10151f] rounded-lg border border-[#232d3f]">
                                    Belum ada karakter terdaftar. Klik "+ Tambah Tokoh" atau jalankan Analisis AI.
                                  </div>
                                }
                              >
                                {(char, ci) => (
                                  <div class="bg-[#10151f] p-2 rounded-lg border border-[#232d3f] space-y-1">
                                    <div class="flex items-center justify-between gap-2">
                                      <input
                                        type="text"
                                        value={char.name}
                                        placeholder="Nama Tokoh"
                                        onInput={(e) =>
                                          updateNovelCharacter(idx(), ci(), "name", e.currentTarget.value)
                                        }
                                        class="bg-[#161c27] border border-[#232d3f] text-white font-bold rounded px-1.5 py-0.5 text-[11px] w-1/2"
                                      />
                                      <select
                                        value={char.role}
                                        onChange={(e) =>
                                          updateNovelCharacter(idx(), ci(), "role", e.currentTarget.value)
                                        }
                                        class="bg-[#161c27] border border-[#232d3f] text-purple-300 font-bold rounded px-1.5 py-0.5 text-[10px] cursor-pointer"
                                      >
                                        <option value="Protagonist">Protagonist</option>
                                        <option value="Deuteragonist">Deuteragonist</option>
                                        <option value="Antagonist">Antagonist</option>
                                        <option value="Supporting">Supporting</option>
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => removeNovelCharacter(idx(), ci())}
                                        class="text-[#64748b] hover:text-rose-400 cursor-pointer p-0.5"
                                        title="Hapus Tokoh"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={char.description}
                                      placeholder="Deskripsi peran/kepribadian..."
                                      onInput={(e) =>
                                        updateNovelCharacter(idx(), ci(), "description", e.currentTarget.value)
                                      }
                                      class="w-full bg-[#161c27] border border-[#232d3f] text-[#94a3b8] rounded px-1.5 py-0.5 text-[10px]"
                                    />
                                  </div>
                                )}
                              </For>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Show>
                </div>
              );
            }}
          </For>
        </div>

        {/* Global Import Action Button */}
        <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky bottom-4 shadow-xl z-20">
          <div class="text-xs text-[#94a3b8]">
            <span class="font-bold text-white">{novelsQueue().length} Novel</span> siap diimpor ke Supabase database.
          </div>

          <button
            onClick={startBatchImport}
            disabled={isImporting() || overallSuccess() || isAiProcessing()}
            class="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Show
              when={isImporting()}
              fallback={
                <>
                  <Upload size={15} />
                  <span>Mulai Impor Semua Novel ({novelsQueue().length})</span>
                </>
              }
            >
              <Loader2 size={15} class="animate-spin" />
              <span>Menyimpan ke Database ({completedCount()} / {novelsQueue().length})...</span>
            </Show>
          </button>
        </div>
      </Show>
    </div>
  );
}
