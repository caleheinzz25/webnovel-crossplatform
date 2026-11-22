import * as fflate from "fflate";
import { parseEpubArrayBuffer } from "./epubProcessor";
import { splitNovelIntoChapters, countWords, ProcessedChapter, formatTitleFromFilename } from "./textProcessor";
import {
  analyzeNovelUniversal,
  AIProvider,
  NovelCharacter,
  getSavedAiProvider,
  getSavedGeminiKey,
  getSavedDeepSeekKey,
  getSavedOpenRouterKey,
  getSavedOpenRouterModel,
} from "../services/openrouter";

export interface ExtractedArchiveFile {
  name: string;
  data: Uint8Array;
  size: number;
}

export interface BatchParsedNovel {
  id: string;
  fileName: string;
  fileSize: number;
  format: "epub" | "txt";
  title: string;
  rawTitle?: string;
  author: string;
  genre: string;
  tags: string[];
  chapters: ProcessedChapter[];
  chaptersCount: number;
  wordsCount: number;
  status: "pending" | "analyzing" | "ready" | "processing" | "success" | "error";
  errorMessage?: string;
  cover?: string;
  synopsis?: string;
  sampleText?: string;
  aiAnalyzed?: boolean;
  publicationStatus?: "Ongoing" | "Completed";
  characters?: NovelCharacter[];
  targetAudience?: string;
  contentRating?: string;
  worldLore?: string;
}

export const ALL_GENRES = [
  "Fantasy",
  "Action",
  "Urban Fantasy",
  "Cultivation",
  "Sci-Fi",
  "Romance",
  "Mystery",
  "Comedy",
  "Adventure",
  "Supernatural",
  "Slice of Life",
  "Martial Arts",
  "Historical",
];

export const ALL_TAGS = [
  "Overpowered MC",
  "System",
  "Reincarnation",
  "Transmigration",
  "Smart MC",
  "Cute Female Lead",
  "Multiple POV",
  "Kingdom Building",
  "Game Elements",
  "School Life",
  "Magic",
  "Beast Tamer",
  "Swordmaster",
  "Alchemy",
];

/**
 * Clean up title from filename for .txt files.
 * Example: "[Chinese] Martial Peak - Momo.txt" -> "Martial Peak"
 */
export function cleanTitleFromFilename(fileName: string): string {
  return formatTitleFromFilename(fileName, { capitalize: false });
}

/**
 * Extracts all supported novel files (.epub, .txt) from a .zip or .rar archive buffer.
 */
export async function extractArchiveFiles(
  buffer: ArrayBuffer,
  fileName: string
): Promise<ExtractedArchiveFile[]> {
  const isZip = fileName.toLowerCase().endsWith(".zip");
  const isRar = fileName.toLowerCase().endsWith(".rar");

  if (isZip) {
    const unzipped = fflate.unzipSync(new Uint8Array(buffer));
    const results: ExtractedArchiveFile[] = [];

    for (const [path, data] of Object.entries(unzipped)) {
      if (
        path.includes("__MACOSX") ||
        path.endsWith("/") ||
        path.startsWith(".") ||
        path.includes("/.")
      ) {
        continue;
      }

      const lower = path.toLowerCase();
      if (lower.endsWith(".epub") || lower.endsWith(".txt")) {
        const simpleName = path.split("/").pop() || path;
        results.push({
          name: simpleName,
          data,
          size: data.byteLength,
        });
      }
    }

    return results;
  }

  if (isRar) {
    try {
      const unrarModule = await import("unrar-js/lib/Unrar");
      const unrar = (unrarModule as any).default || unrarModule;
      const files = unrar(buffer);
      const results: ExtractedArchiveFile[] = [];

      for (const file of files || []) {
        const path = file.filename || file.header?.filename || "";
        if (
          !path ||
          path.includes("__MACOSX") ||
          path.endsWith("/") ||
          path.startsWith(".") ||
          path.includes("/.")
        ) {
          continue;
        }

        const lower = path.toLowerCase();
        if (lower.endsWith(".epub") || lower.endsWith(".txt")) {
          const simpleName = path.split("/").pop() || path;
          results.push({
            name: simpleName,
            data: file.fileData,
            size: file.fileData?.byteLength || 0,
          });
        }
      }

      return results;
    } catch (e: any) {
      throw new Error(`Gagal membuka berkas RAR: ${e?.message || e}`);
    }
  }

  throw new Error("Format arsip tidak didukung. Harap unggah berkas .zip atau .rar.");
}

/**
 * Parses an individual extracted novel file into structured chapters and metadata.
 */
export async function parseExtractedNovelFile(
  file: ExtractedArchiveFile,
  defaultGenre: string = "Fantasy",
  defaultStatus: "Ongoing" | "Completed" = "Ongoing"
): Promise<BatchParsedNovel> {
  const isEpub = file.name.toLowerCase().endsWith(".epub");
  const baseId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const isCompletedByName =
    /\b(completed|tamat|end|finale|full)\b/i.test(file.name) ||
    /[\(（\[【]?(完|完结|全本|全)[）\)\]】]?/.test(file.name);

  if (isEpub) {
    const epub = await parseEpubArrayBuffer(file.data.buffer as ArrayBuffer);
    const title = epub.title || cleanTitleFromFilename(file.name);

    // Extract sample text for AI analysis from beginning chapters AND ending chapter
    const lastEpubCh = epub.chapters[epub.chapters.length - 1];
    let sampleText = `Total Bab: ${epub.chapters.length}\nBab Terakhir: ${lastEpubCh?.title || "Unknown"}\n\n[BAGIAN AWAL NASKAH]:\n`;
    let beginSample = "";
    for (const ch of epub.chapters) {
      beginSample += `\n\n### ${ch.title}\n${ch.content}`;
      if (beginSample.length >= 3500) break;
    }
    sampleText += beginSample;
    if (epub.chapters.length > 1 && lastEpubCh) {
      sampleText += `\n\n---\n[BAGIAN AKHIR / BAB PENUTUP]:\n### ${lastEpubCh.title}\n${(lastEpubCh.content || "").slice(-2000)}`;
    }

    const isCompleted =
      isCompletedByName ||
      epub.chapters.some((c) => /大结局|完本感言|完结|Epilog|Tamat|The End/i.test(c.title));

    return {
      id: baseId,
      fileName: file.name,
      fileSize: file.size,
      format: "epub",
      title,
      rawTitle: epub.title !== title ? epub.title : undefined,
      author: epub.author || "Unknown Author",
      genre: defaultGenre,
      tags: [defaultGenre, "EPUB", "Batch Upload"],
      chapters: epub.chapters,
      chaptersCount: epub.chapters.length,
      wordsCount: epub.totalWords,
      status: "pending",
      publicationStatus: isCompleted ? "Completed" : defaultStatus,
      synopsis: `Novel ${title} berhasil diimpor secara batch dari arsip EPUB. Total ${epub.chapters.length} bab.`,
      sampleText: sampleText.trim(),
      aiAnalyzed: false,
    };
  } else {
    // TXT file handling with auto encoding detection
    let text = "";
    try {
      const decoder = new TextDecoder("utf-8", { fatal: false });
      text = decoder.decode(file.data);
    } catch {
      text = fflate.strFromU8(file.data);
    }

    const title = cleanTitleFromFilename(file.name);
    const chapters = splitNovelIntoChapters(text, 2000, false, "auto");
    const totalWords = countWords(text);

    // Extract sample text for AI analysis from beginning chapters AND ending chapter
    const lastTxtCh = chapters[chapters.length - 1];
    let sampleText = `Total Bab: ${chapters.length}\nBab Terakhir: ${lastTxtCh?.title || "Unknown"}\n\n[BAGIAN AWAL NASKAH]:\n`;
    let beginSample = "";
    for (const ch of chapters) {
      beginSample += `\n\n### ${ch.title}\n${ch.content}`;
      if (beginSample.length >= 3500) break;
    }
    sampleText += beginSample;
    if (chapters.length > 1 && lastTxtCh) {
      sampleText += `\n\n---\n[BAGIAN AKHIR / BAB PENUTUP]:\n### ${lastTxtCh.title}\n${(lastTxtCh.content || "").slice(-2000)}`;
    }

    const isCompleted =
      isCompletedByName ||
      chapters.some((c) => /大结局|完本感言|完结|Epilog|Tamat|The End/i.test(c.title));

    return {
      id: baseId,
      fileName: file.name,
      fileSize: file.size,
      format: "txt",
      title,
      author: "Unknown Author",
      genre: defaultGenre,
      tags: [defaultGenre, "TXT", "Batch Upload"],
      chapters,
      chaptersCount: chapters.length || 1,
      wordsCount: totalWords || 1000,
      status: "pending",
      publicationStatus: isCompleted ? "Completed" : defaultStatus,
      synopsis: `Naskah ${title} berhasil diimpor secara batch dari arsip berkas teks TXT. Total ${chapters.length} bab.`,
      sampleText: sampleText.trim(),
      aiAnalyzed: false,
    };
  }
}

/**
 * Automatically analyzes an extracted novel using Universal AI (Gemini, DeepSeek, or OpenRouter).
 * Enhances the novel with localized Indonesian title, rich synopsis, detected genre, tags, characters, and audience.
 */
export async function analyzeBatchNovelWithAI(
  novel: BatchParsedNovel,
  options: {
    provider?: AIProvider;
    apiKey?: string;
    model?: string;
    onStatus?: (status: string, level?: "info" | "warn" | "error" | "success") => void;
  } = {}
): Promise<BatchParsedNovel> {
  const provider = options.provider || getSavedAiProvider() || "gemini";
  let apiKey = options.apiKey?.trim();

  if (!apiKey) {
    if (provider === "gemini") apiKey = getSavedGeminiKey();
    else if (provider === "deepseek") apiKey = getSavedDeepSeekKey();
    else apiKey = getSavedOpenRouterKey();
  }

  const model =
    options.model ||
    (provider === "openrouter" ? getSavedOpenRouterModel() : undefined);

  if (!apiKey) {
    const warnMsg = `API Key untuk provider ${provider.toUpperCase()} belum dimasukkan. Lewati panggilan AI dan gunakan fallback parser teks.`;
    options.onStatus?.(warnMsg, "warn");
    return {
      ...novel,
      aiAnalyzed: false,
      status: "ready",
      errorMessage: warnMsg,
    };
  }

  // Fallback sample text if not present
  const sample =
    novel.sampleText ||
    novel.chapters
      .slice(0, 3)
      .map((c) => `### ${c.title}\n${c.content}`)
      .join("\n\n") ||
    novel.title;

  try {
    options.onStatus?.(`Mengirim prompt analisis ke ${provider.toUpperCase()} (${sample.length} karakter cuplikan)...`, "info");
    const aiResult = await analyzeNovelUniversal({
      provider,
      apiKey: apiKey || "",
      sampleText: sample,
      fileName: novel.fileName,
      availableGenres: ALL_GENRES,
      availableTags: ALL_TAGS,
      model,
      onStatusUpdate: (msg) => options.onStatus?.(msg, "info"),
    });

    const newTitle = aiResult.suggestedTitle?.trim() || novel.title;
    const rawTitle = novel.rawTitle || (newTitle !== novel.title ? novel.title : undefined);
    const genre = aiResult.primaryGenre || novel.genre;
    const combinedTags = [
      genre,
      ...(aiResult.subGenres || []),
      ...(aiResult.tags || []),
      novel.format.toUpperCase(),
      "Batch Upload",
      aiResult.targetAudience,
    ].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i);

    const finalPublicationStatus = aiResult.publicationStatus || novel.publicationStatus || "Ongoing";

    options.onStatus?.(
      `Berhasil menganalisis "${newTitle}" (${aiResult.characters?.length || 0} karakter, genre: ${genre}, status: ${finalPublicationStatus === "Completed" ? "Tamat" : "Ongoing"}).`,
      "success"
    );

    return {
      ...novel,
      title: newTitle,
      rawTitle,
      author: aiResult.author?.trim() || novel.author,
      genre,
      tags: combinedTags,
      synopsis: aiResult.synopsis || novel.synopsis,
      characters: aiResult.characters || [],
      targetAudience: aiResult.targetAudience,
      contentRating: aiResult.contentRating,
      worldLore: aiResult.worldLore || novel.worldLore,
      publicationStatus: finalPublicationStatus,
      aiAnalyzed: true,
      status: "ready",
    };
  } catch (error: any) {
    const errorMsg = error?.message || "AI Analysis skipped/failed";
    console.warn(`[analyzeBatchNovelWithAI] Failed for "${novel.title}":`, error);
    options.onStatus?.(`Gagal menganalisis dengan AI: ${errorMsg}. Menggunakan fallback parser.`, "error");
    // Graceful fallback: mark as ready with default parsed attributes
    return {
      ...novel,
      aiAnalyzed: false,
      status: "ready",
      errorMessage: errorMsg,
    };
  }
}
