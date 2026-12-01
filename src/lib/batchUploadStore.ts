import { createSignal } from "solid-js";
import {
  BatchParsedNovel,
  extractArchiveFiles,
  parseExtractedNovelFile,
  analyzeBatchNovelWithAI,
} from "./batchArchiveProcessor";
import { publishNovelAndChaptersToDatabase, checkNovelTitleExistsApi } from "../services/api";
import { normalizeTitleForDedup } from "../services/novelService";
import {
  AIProvider,
  getSavedAiProvider,
  saveAiProvider,
  getSavedGeminiKey,
  saveGeminiKey,
  getSavedDeepSeekKey,
  saveDeepSeekKey,
  getSavedOpenRouterKey,
  saveOpenRouterKey,
} from "../services/openrouter";

export interface TerminalLog {
  id: string;
  timestamp: string;
  category: "SYS" | "ARCHIVE" | "AI" | "DB" | "SUCCESS" | "WARN" | "ERROR";
  message: string;
  level: "info" | "warn" | "error" | "success";
}

export const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80";

// --- PERSISTENT SINGLETON STATE ACROSS TAB & ROUTE SWITCHES ---
export const [archiveFile, setArchiveFile] = createSignal<File | null>(null);
export const [isExtracting, setIsExtracting] = createSignal(false);
export const [extractError, setExtractError] = createSignal<string | null>(null);
export const [novelsQueue, setNovelsQueue] = createSignal<BatchParsedNovel[]>([]);

// AI Config
export const [aiProvider, setAiProvider] = createSignal<AIProvider>("gemini");
export const [apiKey, setApiKey] = createSignal("");
export const [showApiKey, setShowApiKey] = createSignal(false);
export const [autoRunAi, setAutoRunAi] = createSignal(true);
export const [isAiProcessing, setIsAiProcessing] = createSignal(false);
export const [aiStatusMessage, setAiStatusMessage] = createSignal("");

// Batch Settings
export const [batchGenre, setBatchGenre] = createSignal("Fantasy");
export const [batchStatus, setBatchStatus] = createSignal<"Ongoing" | "Completed">("Ongoing");

// Import Execution State
export const [isImporting, setIsImporting] = createSignal(false);
export const [completedCount, setCompletedCount] = createSignal(0);
export const [overallSuccess, setOverallSuccess] = createSignal(false);
export const [expandedNovelId, setExpandedNovelId] = createSignal<string | null>(null);

// Terminal Logging State
export const [terminalLogs, setTerminalLogs] = createSignal<TerminalLog[]>([
  {
    id: "init-1",
    timestamp: new Date().toTimeString().split(" ")[0],
    category: "SYS",
    message: "Terminal Batch Upload diinisialisasi. Menunggu berkas arsip (.zip / .rar)...",
    level: "info",
  },
]);
export const [autoScroll, setAutoScroll] = createSignal(true);
export const [isCopied, setIsCopied] = createSignal(false);

// Terminal scroll container ref
let terminalContainerRef: HTMLDivElement | null = null;
export function setTerminalContainerRef(el: HTMLDivElement | null) {
  terminalContainerRef = el;
  if (autoScroll() && terminalContainerRef) {
    terminalContainerRef.scrollTop = terminalContainerRef.scrollHeight;
  }
}

// Log Append (strictly scrolls inside the terminal container without moving the browser viewport!)
export function addTerminalLog(
  category: "SYS" | "ARCHIVE" | "AI" | "DB" | "SUCCESS" | "WARN" | "ERROR",
  message: string,
  level: "info" | "warn" | "error" | "success" = "info"
) {
  const ts = new Date().toTimeString().split(" ")[0];
  setTerminalLogs((prev) => [
    ...prev,
    {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: ts,
      category,
      message,
      level,
    },
  ]);

  if (autoScroll() && terminalContainerRef) {
    setTimeout(() => {
      if (terminalContainerRef) {
        terminalContainerRef.scrollTop = terminalContainerRef.scrollHeight;
      }
    }, 10);
  }
}

export function copyTerminalLogs() {
  const text = terminalLogs()
    .map((l) => `[${l.timestamp}] [${l.category}] ${l.message}`)
    .join("\n");
  navigator.clipboard.writeText(text);
  setIsCopied(true);
  setTimeout(() => setIsCopied(false), 2000);
}

export function clearTerminalLogs() {
  setTerminalLogs([]);
  addTerminalLog("SYS", "Terminal log dibersihkan.", "info");
}

export function initAiSettingsFromStorage() {
  const prov = getSavedAiProvider() || "gemini";
  setAiProvider(prov);
  loadKeyForProvider(prov);
  const initialKey =
    prov === "gemini"
      ? getSavedGeminiKey()
      : prov === "deepseek"
      ? getSavedDeepSeekKey()
      : getSavedOpenRouterKey();

  if (terminalLogs().length <= 1) {
    if (initialKey) {
      addTerminalLog("AI", `Kunci API ${prov.toUpperCase()} terdeteksi di penyimpanan lokal.`, "info");
    } else {
      addTerminalLog(
        "WARN",
        `Kunci API ${prov.toUpperCase()} belum diisi. Masukkan API Key agar analisis AI sinopsis & karakter otomatis berjalan.`,
        "warn"
      );
    }
  }
}

export function loadKeyForProvider(prov: AIProvider) {
  let k = "";
  if (prov === "gemini") k = getSavedGeminiKey();
  else if (prov === "deepseek") k = getSavedDeepSeekKey();
  else k = getSavedOpenRouterKey();
  setApiKey(k);
}

export function handleProviderChange(prov: AIProvider) {
  setAiProvider(prov);
  saveAiProvider(prov);
  loadKeyForProvider(prov);
  addTerminalLog("SYS", `Provider AI diubah menjadi: ${prov.toUpperCase()}`, "info");
}

export function handleApiKeyChange(val: string) {
  setApiKey(val);
  const prov = aiProvider();
  if (prov === "gemini") saveGeminiKey(val);
  else if (prov === "deepseek") saveDeepSeekKey(val);
  else saveOpenRouterKey(val);
  if (val.trim()) {
    addTerminalLog("AI", `Kunci API ${prov.toUpperCase()} berhasil diperbarui dan disimpan.`, "success");
  }
}

export function resetBatchState() {
  setArchiveFile(null);
  setIsExtracting(false);
  setExtractError(null);
  setNovelsQueue([]);
  setIsImporting(false);
  setCompletedCount(0);
  setOverallSuccess(false);
  addTerminalLog("SYS", "Antrean naskah batch di-reset.", "info");
}

// Background Archive Extractor
export async function handleArchiveSelect(file: File) {
  const nameLower = file.name.toLowerCase();
  if (!nameLower.endsWith(".zip") && !nameLower.endsWith(".rar")) {
    const err = "Harap pilih berkas arsip berekstensi .zip atau .rar.";
    setExtractError(err);
    addTerminalLog("ERROR", err, "error");
    return;
  }

  setArchiveFile(file);
  setExtractError(null);
  setIsExtracting(true);
  setNovelsQueue([]);
  setOverallSuccess(false);

  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  addTerminalLog("ARCHIVE", `Menerima berkas arsip: "${file.name}" (${sizeMb} MB)...`, "info");
  addTerminalLog("ARCHIVE", `Membuka dan mengekstrak isi berkas arsip...`, "info");

  try {
    const buffer = await file.arrayBuffer();
    const extractedFiles = await extractArchiveFiles(buffer, file.name);

    if (extractedFiles.length === 0) {
      const err = "Tidak ditemukan berkas naskah novel (.epub atau .txt) yang valid di dalam arsip ini.";
      setExtractError(err);
      addTerminalLog("ERROR", err, "error");
      setIsExtracting(false);
      return;
    }

    addTerminalLog(
      "ARCHIVE",
      `Ekstraksi selesai: Ditemukan ${extractedFiles.length} berkas naskah novel (${extractedFiles.map((f) => f.name).join(", ")}).`,
      "success"
    );

    // Parse all extracted files into structured chapters
    const parsedList: BatchParsedNovel[] = [];
    for (const ef of extractedFiles) {
      try {
        addTerminalLog("ARCHIVE", `Membedah isi naskah: "${ef.name}"...`, "info");
        const parsed = await parseExtractedNovelFile(ef, batchGenre(), batchStatus());
        parsedList.push(parsed);
        addTerminalLog(
          "ARCHIVE",
          `"${parsed.fileName}" terbedah: ${parsed.chaptersCount} bab terdeteksi (${parsed.wordsCount.toLocaleString()} kata).`,
          "success"
        );
      } catch (err: any) {
        const errMsg = `Gagal mengurai naskah ${ef.name}: ${err?.message || err}`;
        console.warn(`[BatchUpload] ${errMsg}`);
        addTerminalLog("ERROR", errMsg, "error");
      }
    }

    if (parsedList.length === 0) {
      const err = "Gagal membedah naskah yang ditemukan di dalam arsip.";
      setExtractError(err);
      addTerminalLog("ERROR", err, "error");
      setIsExtracting(false);
      return;
    }

    setNovelsQueue(parsedList);
    setIsExtracting(false);

    // Automatically run AI Analysis in background if enabled
    if (autoRunAi()) {
      await runBatchAiAnalysis(parsedList);
    } else {
      addTerminalLog("SYS", "Analisis otomatis AI non-aktif. Menggunakan ringkasan naskah standar.", "info");
    }
  } catch (err: any) {
    const errText = err?.message || "Gagal membuka dan mengekstrak berkas arsip.";
    setExtractError(errText);
    addTerminalLog("ERROR", errText, "error");
    setIsExtracting(false);
  }
}

// Background AI Analysis Runner
export async function runBatchAiAnalysis(listToAnalyze: BatchParsedNovel[]) {
  if (isAiProcessing()) return;
  setIsAiProcessing(true);
  const prov = aiProvider();
  const key = apiKey().trim();

  if (!key) {
    addTerminalLog(
      "WARN",
      `[AI PERINGATAN] API Key untuk ${prov.toUpperCase()} belum dimasukkan di atas!`,
      "warn"
    );
    addTerminalLog(
      "WARN",
      `Panggilan ke server AI memerlukan API Key (misal Google Gemini gratis di aistudio.google.com). Karena belum diisi, proses selesai instan dengan metadata fallback. Masukkan API Key di atas lalu klik 'Jalankan AI Analisis' untuk analisis penuh.`,
      "warn"
    );
  } else {
    addTerminalLog(
      "AI",
      `Memulai analisis AI untuk ${listToAnalyze.length} naskah novel menggunakan provider ${prov.toUpperCase()}...`,
      "info"
    );
  }

  for (let i = 0; i < listToAnalyze.length; i++) {
    const novel = listToAnalyze[i];
    if (novel.aiAnalyzed) continue;

    setAiStatusMessage(`Menganalisis novel ${i + 1}/${listToAnalyze.length}: "${novel.title}"...`);
    addTerminalLog(
      "AI",
      `[${i + 1}/${listToAnalyze.length}] Menyiapkan analisis naskah: "${novel.title}"...`,
      "info"
    );

    setNovelsQueue((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, status: "analyzing" } : item))
    );

    try {
      const enriched = await analyzeBatchNovelWithAI(novel, {
        provider: prov,
        apiKey: key,
        onStatus: (msg, level) => {
          setAiStatusMessage(`${novel.title}: ${msg}`);
          const cat =
            level === "error"
              ? "ERROR"
              : level === "warn"
              ? "WARN"
              : level === "success"
              ? "SUCCESS"
              : "AI";
          addTerminalLog(cat, `[${novel.title}] ${msg}`, level || "info");
        },
      });

      setNovelsQueue((prev) =>
        prev.map((item, idx) => (idx === i ? enriched : item))
      );

      if (enriched.aiAnalyzed) {
        addTerminalLog(
          "SUCCESS",
          `[${novel.title}] AI selesai: Genre="${enriched.genre}", Status="${enriched.publicationStatus || 'Ongoing'}", Tag=${enriched.tags?.length || 0}, Tokoh=${enriched.characters?.length || 0}.`,
          "success"
        );
      }
    } catch (err: any) {
      console.warn(`[BatchUpload] AI analysis error for "${novel.title}":`, err);
      addTerminalLog("ERROR", `[${novel.title}] Error analisis AI: ${err?.message || err}`, "error");
      setNovelsQueue((prev) =>
        prev.map((item, idx) =>
          idx === i
            ? { ...item, status: "ready", errorMessage: "AI Analysis dilewati" }
            : item
        )
      );
    }
  }

  setIsAiProcessing(false);
  setAiStatusMessage("");
  addTerminalLog("SUCCESS", "Seluruh antrean analisis AI selesai dijalankan.", "success");
}

// Callback registry for import success
let onNovelImportedCallbacks: Array<() => void> = [];
export function registerOnNovelImported(cb: () => void) {
  onNovelImportedCallbacks.push(cb);
  return () => {
    onNovelImportedCallbacks = onNovelImportedCallbacks.filter((c) => c !== cb);
  };
}

// Background Batch Importer to Supabase
export async function startBatchImport() {
  const list = novelsQueue();
  if (list.length === 0 || isImporting()) return;

  setIsImporting(true);
  setCompletedCount(0);
  setOverallSuccess(false);

  addTerminalLog("DB", `Memulai proses impor batch untuk ${list.length} novel ke database Supabase...`, "info");

  let successSoFar = 0;
  const seenInBatch = new Set<string>();

  for (let i = 0; i < list.length; i++) {
    const novel = list[i];
    if (novel.status === "success") {
      successSoFar++;
      setCompletedCount(successSoFar);
      const tNorm = normalizeTitleForDedup(novel.title);
      const rNorm = normalizeTitleForDedup(novel.rawTitle || "");
      if (tNorm) seenInBatch.add(tNorm);
      if (rNorm) seenInBatch.add(rNorm);
      continue;
    }

    const curTitleNorm = normalizeTitleForDedup(novel.title);
    const curRawNorm = normalizeTitleForDedup(novel.rawTitle || "");
    if ((curTitleNorm && seenInBatch.has(curTitleNorm)) || (curRawNorm && seenInBatch.has(curRawNorm))) {
      const errMsg = `Upload dibatalkan: Duplikat dalam batch yang sama ("${novel.title}").`;
      addTerminalLog("WARN", `[${novel.title}] DIBATALKAN: Duplikat dari novel lain di batch yang sama.`, "warn");
      setNovelsQueue((prev) =>
        prev.map((item, idx) => (idx === i ? { ...item, status: "error", errorMessage: errMsg } : item))
      );
      continue;
    }

    setNovelsQueue((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, status: "processing" } : item))
    );

    addTerminalLog("DB", `[${i + 1}/${list.length}] Memproses novel "${novel.title}" (${novel.chaptersCount} bab)...`, "info");

    // Lakukan pencarian judul sebelum upload; jika ada judul yang sama maka batalkan upload
    const titleCheck = await checkNovelTitleExistsApi(novel.title.trim(), novel.rawTitle?.trim(), undefined, "cloud");
    if (titleCheck.exists) {
      const errMsg = `Upload dibatalkan: Judul "${titleCheck.existingTitle || novel.title}" sudah terdaftar di ${
        titleCheck.source === "catalog" ? "katalog" : "antrean pengajuan"
      }.`;
      addTerminalLog(
        "WARN",
        `[${novel.title}] DIBATALKAN: Judul "${titleCheck.existingTitle || novel.title}" sudah ada di ${
          titleCheck.source === "catalog" ? "katalog database" : "antrean pengajuan"
        }. Upload dibatalkan untuk menghindari duplikasi.`,
        "warn"
      );
      setNovelsQueue((prev) =>
        prev.map((item, idx) =>
          idx === i
            ? {
                ...item,
                status: "error",
                errorMessage: errMsg,
              }
            : item
        )
      );
      continue;
    }

    try {
      const res = await publishNovelAndChaptersToDatabase(
        {
          title: novel.title.trim(),
          rawTitle: novel.rawTitle,
          author: novel.author.trim() || undefined,
          genre: novel.genre || batchGenre(),
          tags: novel.tags || [batchGenre(), novel.format.toUpperCase(), "Batch Upload"],
          cover: novel.cover || DEFAULT_COVER,
          synopsis: novel.synopsis,
          status: novel.publicationStatus || batchStatus() || "Ongoing",
          rating: 0,
          readers: 0,
          views: "0",
          votes: 0,
          chapters: novel.chapters,
        },
        (status) => {
          const cat =
            status.type === "error"
              ? "ERROR"
              : status.type === "warn"
              ? "WARN"
              : status.type === "success"
              ? "SUCCESS"
              : "DB";
          addTerminalLog(cat, `[${novel.title}] ${status.message}`, status.type);
        }
      );

      if (!res.success) {
        const errMsg = res.error?.message || (typeof res.error === "string" ? res.error : "Gagal menyimpan novel atau bab ke Supabase.");
        throw new Error(errMsg);
      }

      if (curTitleNorm) seenInBatch.add(curTitleNorm);
      if (curRawNorm) seenInBatch.add(curRawNorm);

      setNovelsQueue((prev) =>
        prev.map((item, idx) => (idx === i ? { ...item, status: "success", errorMessage: undefined } : item))
      );
      successSoFar++;
      setCompletedCount(successSoFar);
      addTerminalLog(
        "SUCCESS",
        `[${novel.title}] 100% SUKSES! Novel ID "${res.novelId}" dan seluruh ${res.chaptersCount} bab berhasil dimasukkan ke katalog.`,
        "success"
      );
    } catch (err: any) {
      const errMsg = err?.message || "Gagal menyimpan ke database";
      console.error(`[BatchUpload] Error uploading novel "${novel.title}":`, err);
      addTerminalLog("ERROR", `[${novel.title}] GAGAL: ${errMsg}`, "error");
      setNovelsQueue((prev) =>
        prev.map((item, idx) =>
          idx === i
            ? {
                ...item,
                status: "error",
                errorMessage: errMsg,
              }
            : item
        )
      );
    }
  }

  setIsImporting(false);
  if (successSoFar > 0) {
    setOverallSuccess(true);
    for (const cb of onNovelImportedCallbacks) {
      try {
        cb();
      } catch (e) {
        console.warn("Error calling import callback:", e);
      }
    }
    addTerminalLog("SUCCESS", `Proses impor batch tuntas: ${successSoFar}/${list.length} novel berhasil disimpan.`, "success");
  } else {
    addTerminalLog("ERROR", `Impor batch gagal: 0 novel yang berhasil disimpan. Periksa log di atas.`, "error");
  }
}

export async function analyzeSingleNovel(index: number) {
  const list = novelsQueue();
  const novel = list[index];
  if (!novel || isAiProcessing()) return;

  setIsAiProcessing(true);
  const prov = aiProvider();
  const key = apiKey().trim();

  addTerminalLog("AI", `Memulai analisis ulang AI untuk novel: "${novel.title}"...`, "info");
  setNovelsQueue((prev) =>
    prev.map((item, idx) => (idx === index ? { ...item, status: "analyzing" } : item))
  );

  try {
    const enriched = await analyzeBatchNovelWithAI(novel, {
      provider: prov,
      apiKey: key,
      onStatus: (msg, level) => {
        setAiStatusMessage(`${novel.title}: ${msg}`);
        const cat =
          level === "error"
            ? "ERROR"
            : level === "warn"
            ? "WARN"
            : level === "success"
            ? "SUCCESS"
            : "AI";
        addTerminalLog(cat, `[${novel.title}] ${msg}`, level || "info");
      },
    });

    setNovelsQueue((prev) =>
      prev.map((item, idx) => (idx === index ? enriched : item))
    );

    if (enriched.aiAnalyzed) {
      addTerminalLog(
        "SUCCESS",
        `[${novel.title}] AI selesai: Genre="${enriched.genre}", Status="${enriched.publicationStatus || 'Ongoing'}", Tag=${enriched.tags?.length || 0}, Tokoh=${enriched.characters?.length || 0}.`,
        "success"
      );
    }
  } catch (err: any) {
    console.warn(`[BatchUpload] AI analysis error for "${novel.title}":`, err);
    addTerminalLog("ERROR", `[${novel.title}] Error analisis AI: ${err?.message || err}`, "error");
    setNovelsQueue((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, status: "ready", errorMessage: "AI Analysis dilewati" }
          : item
      )
    );
  } finally {
    setIsAiProcessing(false);
    setAiStatusMessage("");
  }
}

// Queue Manipulation Helpers
export function removeNovelFromQueue(index: number) {
  if (isImporting()) return;
  setNovelsQueue((prev) => prev.filter((_, i) => i !== index));
}

export function updateNovelTitle(index: number, newTitle: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, title: newTitle } : item))
  );
}

export function updateNovelAuthor(index: number, newAuthor: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, author: newAuthor } : item))
  );
}

export function updateNovelGenre(index: number, newGenre: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, genre: newGenre } : item))
  );
}

export function updateNovelPublicationStatus(index: number, newStatus: "Ongoing" | "Completed") {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, publicationStatus: newStatus } : item))
  );
}

export function updateNovelSynopsis(index: number, newSynopsis: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, synopsis: newSynopsis } : item))
  );
}

export function updateNovelCover(index: number, newCover: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, cover: newCover } : item))
  );
}

export function updateNovelAudience(index: number, val: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, targetAudience: val } : item))
  );
}

export function updateNovelRating(index: number, val: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => (i === index ? { ...item, contentRating: val } : item))
  );
}

export function removeNovelTag(novelIndex: number, tagToRemove: string) {
  setNovelsQueue((prev) =>
    prev.map((item, i) =>
      i === novelIndex
        ? { ...item, tags: item.tags.filter((t) => t !== tagToRemove) }
        : item
    )
  );
}

export function addNovelTag(novelIndex: number, newTag: string) {
  const clean = newTag.trim();
  if (!clean) return;
  setNovelsQueue((prev) =>
    prev.map((item, i) =>
      i === novelIndex && !item.tags.includes(clean)
        ? { ...item, tags: [...item.tags, clean] }
        : item
    )
  );
}

export function addNovelCharacter(novelIndex: number) {
  setNovelsQueue((prev) =>
    prev.map((item, i) =>
      i === novelIndex
        ? {
            ...item,
            characters: [
              ...(item.characters || []),
              { name: "Nama Karakter", role: "Protagonist", description: "Deskripsi singkat..." },
            ],
          }
        : item
    )
  );
}

export function updateNovelCharacter(
  novelIndex: number,
  charIndex: number,
  field: "name" | "role" | "description",
  value: string
) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => {
      if (i !== novelIndex) return item;
      const chars = [...(item.characters || [])];
      if (chars[charIndex]) {
        chars[charIndex] = { ...chars[charIndex], [field]: value };
      }
      return { ...item, characters: chars };
    })
  );
}

export function removeNovelCharacter(novelIndex: number, charIndex: number) {
  setNovelsQueue((prev) =>
    prev.map((item, i) =>
      i === novelIndex
        ? {
            ...item,
            characters: (item.characters || []).filter((_, ci) => ci !== charIndex),
          }
        : item
    )
  );
}

export function insertCharactersToSynopsis(novelIndex: number) {
  setNovelsQueue((prev) =>
    prev.map((item, i) => {
      if (i !== novelIndex || !item.characters || item.characters.length === 0) return item;
      const charText = item.characters
        .map((c) => `• ${c.name} (${c.role}): ${c.description}`)
        .join("\n");
      const separator = "\n\n【 Karakter Utama 】\n";
      const newSyn = item.synopsis?.includes("【 Karakter Utama 】")
        ? item.synopsis
        : `${item.synopsis || ""}${separator}${charText}`;
      return { ...item, synopsis: newSyn.trim() };
    })
  );
}

export function toggleAccordion(id: string) {
  setExpandedNovelId(expandedNovelId() === id ? null : id);
}
