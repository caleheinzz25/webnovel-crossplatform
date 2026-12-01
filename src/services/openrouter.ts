/**
 * Multi-Provider AI Novel Analysis Service for Autheria Web Novel Reader
 * Supports Google Gemini, DeepSeek, and OpenRouter with automatic fallbacks and resilient rate-limit handling.
 */

import OpenAI from "openai";
import { updateUserAiSettingsApi } from "./profileService";

export interface NovelCharacter {
  name: string;
  role: string;
  description: string;
}

export interface NovelAnalysisResult {
  suggestedTitle: string;
  rawTitle?: string;
  author?: string;
  primaryGenre: string;
  subGenres: string[];
  tags: string[];
  synopsis: string;
  characters: NovelCharacter[];
  targetAudience: "Shounen" | "Shoujo" | "Seinen" | "Josei" | "General";
  contentRating: "Semua Umur" | "Remaja (13+)" | "Dewasa (17+)";
  sourceLanguage: string;
  worldLore?: string;
  publicationStatus?: "Ongoing" | "Completed";
  statusReason?: string;
  usedModel?: string;
  usedProvider?: string;
}

export type AIProvider = "gemini" | "deepseek" | "openrouter";

export interface AnalyzeNovelParams {
  apiKey: string;
  sampleText: string;
  fileName?: string;
  availableGenres?: string[];
  availableTags?: string[];
  model?: string;
  provider?: AIProvider;
  onStatusUpdate?: (status: string) => void;
}

export const OPENROUTER_MODEL = "particle-ai/particle-1:free";
export const DEFAULT_OPENROUTER_MODEL = "particle-ai/particle-1:free";

export const OPENROUTER_KEY_STORAGE = "autheria_openrouter_api_key";
export const GEMINI_KEY_STORAGE = "autheria_gemini_api_key";
export const DEEPSEEK_KEY_STORAGE = "autheria_deepseek_api_key";
export const AI_PROVIDER_STORAGE = "autheria_ai_provider";
export const OPENROUTER_MODEL_STORAGE = "autheria_openrouter_selected_model";

export const FREE_MODELS_FALLBACK_LIST = [
  "particle-ai/particle-1:free",
  "openrouter/free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "baidu/ernie-5.5-flash-preview:free",
  "inclusionai/ling-3.2-flash:free",
];

const analysisCache = new Map<string, NovelAnalysisResult>();

// Storage helper functions
export function getSavedOpenRouterKey(): string {
  if (typeof window === "undefined" || !window.localStorage) return "";
  return localStorage.getItem(OPENROUTER_KEY_STORAGE) || "";
}

export function saveOpenRouterKey(key: string, syncToCloud: boolean = true): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const clean = key.trim();
  if (clean) localStorage.setItem(OPENROUTER_KEY_STORAGE, clean);
  else localStorage.removeItem(OPENROUTER_KEY_STORAGE);

  if (syncToCloud) {
    updateUserAiSettingsApi({ openrouterApiKey: clean }).catch((err) =>
      console.warn("[saveOpenRouterKey] Cloud sync error:", err)
    );
  }
}

export function getSavedGeminiKey(): string {
  if (typeof window === "undefined" || !window.localStorage) return "";
  return localStorage.getItem(GEMINI_KEY_STORAGE) || "";
}

export function saveGeminiKey(key: string, syncToCloud: boolean = true): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const clean = key.trim();
  if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
  else localStorage.removeItem(GEMINI_KEY_STORAGE);

  if (syncToCloud) {
    updateUserAiSettingsApi({ geminiApiKey: clean }).catch((err) =>
      console.warn("[saveGeminiKey] Cloud sync error:", err)
    );
  }
}

export function getSavedDeepSeekKey(): string {
  if (typeof window === "undefined" || !window.localStorage) return "";
  return localStorage.getItem(DEEPSEEK_KEY_STORAGE) || "";
}

export function saveDeepSeekKey(key: string, syncToCloud: boolean = true): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const clean = key.trim();
  if (clean) localStorage.setItem(DEEPSEEK_KEY_STORAGE, clean);
  else localStorage.removeItem(DEEPSEEK_KEY_STORAGE);

  if (syncToCloud) {
    updateUserAiSettingsApi({ deepseekApiKey: clean }).catch((err) =>
      console.warn("[saveDeepSeekKey] Cloud sync error:", err)
    );
  }
}

export function getSavedAiProvider(): AIProvider {
  if (typeof window === "undefined" || !window.localStorage) return "gemini";
  return (localStorage.getItem(AI_PROVIDER_STORAGE) as AIProvider) || "gemini";
}

export function saveAiProvider(provider: AIProvider, syncToCloud: boolean = true): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  localStorage.setItem(AI_PROVIDER_STORAGE, provider);

  if (syncToCloud) {
    updateUserAiSettingsApi({ provider }).catch((err) =>
      console.warn("[saveAiProvider] Cloud sync error:", err)
    );
  }
}

export function getSavedOpenRouterModel(): string {
  if (typeof window === "undefined" || !window.localStorage) return DEFAULT_OPENROUTER_MODEL;
  return localStorage.getItem(OPENROUTER_MODEL_STORAGE) || DEFAULT_OPENROUTER_MODEL;
}

export function saveOpenRouterModel(model: string): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const clean = model.trim();
  if (clean) localStorage.setItem(OPENROUTER_MODEL_STORAGE, clean);
  else localStorage.removeItem(OPENROUTER_MODEL_STORAGE);
}

export function parseAIJsonResponse(rawContent: string): any {
  if (!rawContent || typeof rawContent !== "string") {
    throw new Error("Respons AI kosong.");
  }

  let clean = rawContent.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }

  const firstBrace = clean.indexOf("{");
  const lastBrace = clean.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    clean = clean.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(clean);
  } catch (err: any) {
    throw new Error(`Gagal membedah format JSON dari AI: ${err.message}. Respons mentah: ${clean.slice(0, 150)}...`);
  }
}

function buildSystemPrompt(availableGenres: string[] = [], availableTags: string[] = []): string {
  const genreContext = availableGenres.length > 0 
    ? `Available primary genres:\n${availableGenres.slice(0, 30).join(", ")}` 
    : "";

  const tagContext = availableTags.length > 0 
    ? `Sample popular tags:\n${availableTags.slice(0, 35).join(", ")}` 
    : "";

  return `You are an expert Web Novel Literary Editor and Analyst.
Your task is to analyze raw web novel manuscript excerpts and extract/recommend comprehensive metadata, genres, tags, character information, and an enticing synopsis in valid JSON format.

${genreContext}
${tagContext}

Output MUST be a valid JSON object matching EXACTLY this structure:
{
  "suggestedTitle": "Catchy, polished translated/localized title (in English or Indonesian)",
  "rawTitle": "Original raw title in native language if detectable, or clean title",
  "author": "Detected author pen name or 'Unknown / Anonim'",
  "primaryGenre": "Best matching single primary genre from the available list",
  "subGenres": ["2 to 4 complementary sub-genres"],
  "tags": ["5 to 10 relevant tropes/tags (e.g., Overpowered MC, Cultivation, Reincarnation, System / Status Screen, Revenge)"],
  "synopsis": "A captivating, high-converting synopsis (2-3 paragraphs in Bahasa Indonesia) describing the protagonist, world conflict, power system, and high stakes",
  "characters": [
    { "name": "Character Name", "role": "Role (e.g. Protagonis Utama / MC, Antagonis, Mentor, Pendukung)", "description": "Short 1-sentence role & trait summary" }
  ],
  "targetAudience": "Shounen", // Must be one of: "Shounen", "Shoujo", "Seinen", "Josei", "General"
  "contentRating": "Remaja (13+)", // Must be one of: "Semua Umur", "Remaja (13+)", "Dewasa (17+)"
  "sourceLanguage": "Mandarin (Raw)", // e.g. "Mandarin (Raw)", "Korean (Raw)", "Japanese (Raw)", "English / Terjemahan", "Indonesia"
  "worldLore": "Brief 1-2 sentence description of the setting and power system",
  "publicationStatus": "Ongoing", // Must be "Ongoing" or "Completed". Determine whether the novel is Ongoing or Ended/Completed.
  // Set to "Completed" if:
  // - The filename, title, or chapter headings contain completion markers (e.g. 完, 完结, 全本, 大结局, 完本感言, Epilogue, Finale, The End, Tamat, Selesai).
  // - The final chapter / closing excerpt concludes the main plot, reaches an epilogue, wraps up conflicts, or contains author farewell notes.
  // Set to "Ongoing" if:
  // - The story cuts off mid-arc without resolution, ends on an unresolved cliffhanger, or serialization continues.
  "statusReason": "Brief 1-sentence rationale in Indonesian explaining why it is Ongoing or Completed"
}

IMPORTANT: Return strictly the JSON object. Do not wrap with explanation.`;
}

function buildUserPrompt(fileName?: string, sampleText: string = ""): string {
  return `File Name: ${fileName || "unknown.txt"}

Manuscript Excerpt:
---
${sampleText}
---

Please analyze the above novel excerpt and return the complete JSON analysis.`;
}

function normalizeAnalysisResult(
  parsed: any,
  fileName?: string,
  usedModel?: string,
  usedProvider?: string
): NovelAnalysisResult {
  let publicationStatus: "Ongoing" | "Completed" = "Ongoing";
  const rawStatus = String(parsed.publicationStatus || "").toLowerCase();
  if (
    rawStatus.includes("complete") ||
    rawStatus.includes("tamat") ||
    rawStatus.includes("end") ||
    rawStatus.includes("selesai") ||
    rawStatus.includes("完")
  ) {
    publicationStatus = "Completed";
  } else if (rawStatus.includes("ongoing") || rawStatus.includes("berjalan")) {
    publicationStatus = "Ongoing";
  }

  return {
    suggestedTitle: String(parsed.suggestedTitle || fileName?.replace(/\.[^/.]+$/, "") || "Untitled Novel").trim(),
    rawTitle: parsed.rawTitle ? String(parsed.rawTitle).trim() : undefined,
    author: parsed.author ? String(parsed.author).trim() : undefined,
    primaryGenre: String(parsed.primaryGenre || "Fantasy").trim(),
    subGenres: Array.isArray(parsed.subGenres) ? parsed.subGenres.map(String) : [],
    tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
    synopsis: String(parsed.synopsis || "").trim(),
    characters: Array.isArray(parsed.characters)
      ? parsed.characters.map((c: any) => ({
          name: String(c.name || "Karakter"),
          role: String(c.role || "Pendukung"),
          description: String(c.description || ""),
        }))
      : [],
    targetAudience: ["Shounen", "Shoujo", "Seinen", "Josei", "General"].includes(parsed.targetAudience)
      ? parsed.targetAudience
      : "Shounen",
    contentRating: ["Semua Umur", "Remaja (13+)", "Dewasa (17+)"].includes(parsed.contentRating)
      ? parsed.contentRating
      : "Remaja (13+)",
    sourceLanguage: String(parsed.sourceLanguage || "Indonesia").trim(),
    worldLore: parsed.worldLore ? String(parsed.worldLore).trim() : undefined,
    publicationStatus,
    statusReason: parsed.statusReason ? String(parsed.statusReason).trim() : undefined,
    usedModel,
    usedProvider,
  };
}

/**
 * Analyze novel using Google Gemini API (15 RPM / 1M TPM Free at aistudio.google.com)
 */
export async function analyzeWithGemini(params: AnalyzeNovelParams): Promise<NovelAnalysisResult> {
  const { apiKey, sampleText, fileName, availableGenres = [], availableTags = [], onStatusUpdate } = params;

  if (!apiKey || !apiKey.trim()) {
    throw new Error("Google Gemini API Key belum dimasukkan. Dapatkan kunci gratis di aistudio.google.com.");
  }

  if (!sampleText || !sampleText.trim()) {
    throw new Error("Naskah novel kosong atau belum terbaca.");
  }

  const boundedSample = sampleText.slice(0, 6000).trim();
  const cacheKey = `gemini_${fileName || "sample"}_${boundedSample.length}_${boundedSample.slice(0, 80)}`;
  if (analysisCache.has(cacheKey)) {
    onStatusUpdate?.("Memuat hasil analisis tersimpan...");
    return analysisCache.get(cacheKey)!;
  }

  onStatusUpdate?.("Menghubungi Google Gemini API (gemini-2.5-flash)...");

  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let parsed: any = null;
  let successfulModel = models[0];

  const systemPrompt = buildSystemPrompt(availableGenres, availableTags);
  const userPrompt = buildUserPrompt(fileName, boundedSample);

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        let errDetail = "";
        try {
          const errJson = await response.json();
          errDetail = errJson?.error?.message || JSON.stringify(errJson);
        } catch {
          errDetail = await response.text();
        }

        if (response.status === 400 || response.status === 403) {
          throw new Error(`Google Gemini API Key tidak valid (${response.status}): ${errDetail}`);
        } else if (response.status === 429) {
          onStatusUpdate?.(`Gemini ${model} sibuk, mencoba model fallback...`);
          continue;
        }
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      parsed = parseAIJsonResponse(rawText);
      successfulModel = model;
      break;
    } catch (e: any) {
      if (e.message?.includes("tidak valid")) throw e;
    }
  }

  if (!parsed) {
    throw new Error("Gagal memperoleh analisis dari Google Gemini. Pastikan Gemini API Key Anda valid.");
  }

  const result = normalizeAnalysisResult(parsed, fileName, successfulModel, "Google Gemini");
  analysisCache.set(cacheKey, result);
  return result;
}

/**
 * Analyze novel using official DeepSeek API (api.deepseek.com) via OpenAI SDK
 * Configured with model "deepseek-flash", thinking enabled, and medium reasoning effort.
 */
export async function analyzeWithDeepSeek(params: AnalyzeNovelParams): Promise<NovelAnalysisResult> {
  const { apiKey, sampleText, fileName, availableGenres = [], availableTags = [], onStatusUpdate } = params;

  if (!apiKey || !apiKey.trim()) {
    throw new Error("DeepSeek API Key belum dimasukkan. Dapatkan kunci Anda di platform.deepseek.com.");
  }

  if (!sampleText || !sampleText.trim()) {
    throw new Error("Naskah novel kosong atau belum terbaca.");
  }

  const boundedSample = sampleText.slice(0, 6000).trim();
  const cacheKey = `deepseek_${fileName || "sample"}_${boundedSample.length}_${boundedSample.slice(0, 80)}`;
  if (analysisCache.has(cacheKey)) {
    onStatusUpdate?.("Memuat hasil analisis tersimpan...");
    return analysisCache.get(cacheKey)!;
  }

  onStatusUpdate?.("Menghubungi DeepSeek API (deepseek-flash, thinking: medium)...");

  const systemPrompt = buildSystemPrompt(availableGenres, availableTags);
  const userPrompt = buildUserPrompt(fileName, boundedSample);

  const openai = new OpenAI({
    baseURL: "https://api.deepseek.com",
    apiKey: apiKey.trim(),
    dangerouslyAllowBrowser: true,
  });

  let rawContent: string | null = null;
  let usedModel = "deepseek-flash";

  try {
    const completion = await openai.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      model: "deepseek-flash",
      thinking: { type: "enabled" },
      reasoning_effort: "medium",
      stream: false,
    } as any);

    rawContent = completion.choices?.[0]?.message?.content || null;
  } catch (err: any) {
    const isModelNotFound =
      err?.message?.includes("model") ||
      err?.status === 404 ||
      err?.code === "model_not_found";

    if (isModelNotFound) {
      onStatusUpdate?.("Model deepseek-flash tidak ditemukan, beralih ke deepseek-chat...");
      const fallbackCompletion = await openai.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        model: "deepseek-chat",
        stream: false,
      } as any);
      rawContent = fallbackCompletion.choices?.[0]?.message?.content || null;
      usedModel = "deepseek-chat";
    } else {
      if (err?.status === 401 || err?.message?.includes("401")) {
        throw new Error("DeepSeek API Key tidak valid (401 Unauthorized). Harap periksa kembali kunci Anda.");
      } else if (err?.status === 402 || err?.message?.includes("402")) {
        throw new Error("Saldo akun DeepSeek habis (402 Insufficient Balance).");
      } else if (err?.status === 429 || err?.message?.includes("429")) {
        throw new Error("Batas kuota DeepSeek tercapai (429 Rate Limit). Silakan tunggu beberapa detik.");
      }
      throw err;
    }
  }

  if (!rawContent) {
    throw new Error("DeepSeek tidak mengembalikan konten analisis.");
  }

  const parsed = parseAIJsonResponse(rawContent);
  const result = normalizeAnalysisResult(parsed, fileName, usedModel, "DeepSeek");
  analysisCache.set(cacheKey, result);
  return result;
}

/**
 * Analyzes novel sample text using OpenRouter API with automated multi-model rate-limit failover
 */
export async function analyzeNovelWithOpenRouter(
  params: AnalyzeNovelParams
): Promise<NovelAnalysisResult> {
  const {
    apiKey,
    sampleText,
    fileName,
    availableGenres = [],
    availableTags = [],
    model = DEFAULT_OPENROUTER_MODEL,
    onStatusUpdate,
  } = params;

  if (!apiKey || !apiKey.trim()) {
    throw new Error("OpenRouter API Key belum dimasukkan. Silakan atur API Key Anda di Profil atau halaman unggah.");
  }

  if (!sampleText || !sampleText.trim()) {
    throw new Error("Naskah novel kosong atau belum terbaca. Harap unggah berkas naskah terlebih dahulu.");
  }

  const boundedSample = sampleText.slice(0, 4500).trim();

  const cacheKey = `openrouter_${fileName || "sample"}_${boundedSample.length}_${boundedSample.slice(0, 80)}`;
  if (analysisCache.has(cacheKey)) {
    onStatusUpdate?.("Memuat hasil analisis tersimpan dari memori...");
    return analysisCache.get(cacheKey)!;
  }

  const systemPrompt = buildSystemPrompt(availableGenres, availableTags);
  const userPrompt = buildUserPrompt(fileName, boundedSample);

  const candidateModels = Array.from(
    new Set([
      model || DEFAULT_OPENROUTER_MODEL,
      "particle-ai/particle-1:free",
      "openrouter/free",
      "google/gemma-4-31b-it:free",
      "nvidia/nemotron-3.5-lightning:free",
      "baidu/ernie-5.5-flash-preview:free",
      ...FREE_MODELS_FALLBACK_LIST,
    ])
  );

  let lastError: Error | null = null;
  let parsed: any = null;
  let successfulModel = candidateModels[0];

  for (let i = 0; i < candidateModels.length; i++) {
    const currentModel = candidateModels[i];
    try {
      if (i > 0) {
        onStatusUpdate?.(
          `Model sebelumnya padat (Rate Limit). Mengalihkan otomatis ke model cadangan gratis (${currentModel})...`
        );
        await new Promise((resolve) => setTimeout(resolve, 1200));
      } else {
        onStatusUpdate?.(`Menghubungi OpenRouter (${currentModel})...`);
      }

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey.trim()}`,
          "HTTP-Referer": "https://autheria.app",
          "X-Title": "Autheria Web Novel Reader",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: currentModel,
          models: [currentModel, ...candidateModels.filter((m) => m !== currentModel)],
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      });

      if (!response.ok) {
        let errorDetail = "";
        try {
          const errJson = await response.json();
          errorDetail = errJson?.error?.message || JSON.stringify(errJson);
        } catch {
          errorDetail = await response.text();
        }

        if (response.status === 401) {
          throw new Error(`OpenRouter API Key tidak valid (401 Unauthorized). Harap periksa kembali API Key Anda.`);
        } else if (response.status === 429) {
          console.warn(`[OpenRouter] 429 Rate Limit on ${currentModel}: ${errorDetail}. Trying next free model in chain...`);
          lastError = new Error(`Batas kuota/rate limit OpenRouter tercapai pada ${currentModel}.`);
          continue;
        } else if (response.status === 402) {
          throw new Error(`Kredit OpenRouter tidak mencukupi (402 Payment Required).`);
        } else {
          lastError = new Error(`Permintaan OpenRouter gagal pada ${currentModel} (${response.status}): ${errorDetail}`);
          continue;
        }
      }

      const data = await response.json();
      const rawContent = data?.choices?.[0]?.message?.content;

      if (!rawContent) {
        lastError = new Error(`Model ${currentModel} tidak mengembalikan konten analisis.`);
        continue;
      }

      parsed = parseAIJsonResponse(rawContent);
      successfulModel = currentModel;
      break;
    } catch (err: any) {
      if (err.message?.includes("401 Unauthorized") || err.message?.includes("402 Payment Required")) {
        throw err;
      }
      lastError = err;
    }
  }

  if (!parsed) {
    throw new Error(
      `Semua model gratis OpenRouter saat ini sedang mengalami kepadatan antrean/rate limit (${lastError?.message || "429 Rate Limit"}). Silakan tunggu sejenak lalu coba lagi.`
    );
  }

  const result = normalizeAnalysisResult(parsed, fileName, successfulModel, "OpenRouter");
  analysisCache.set(cacheKey, result);
  return result;
}

/**
 * Universal dispatcher supporting Google Gemini, DeepSeek, and OpenRouter
 */
export async function analyzeNovelUniversal(params: AnalyzeNovelParams): Promise<NovelAnalysisResult> {
  const provider = params.provider || "gemini";
  if (provider === "gemini") {
    return analyzeWithGemini(params);
  } else if (provider === "deepseek") {
    return analyzeWithDeepSeek(params);
  } else {
    return analyzeNovelWithOpenRouter(params);
  }
}
