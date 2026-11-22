export interface SupportedLanguage {
  code: string;
  name: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: "id", name: "Indonesia", flag: "🇮🇩" },
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "tr", name: "Türkçe", flag: "🇹🇷" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "pt", name: "Português", flag: "🇧🇷" },
  { code: "th", name: "ไทย", flag: "🇹🇭" },
  { code: "ru", name: "Русский", flag: "🇷🇺" },
  { code: "zh-CN", name: "中文", flag: "🇨🇳" },
  { code: "ja", name: "日本語", flag: "🇯🇵" },
  { code: "ko", name: "한국어", flag: "🇰🇷" },
];

export function getLanguageByCode(code: string): SupportedLanguage {
  const found = SUPPORTED_LANGUAGES.find(
    (l) => l.code.toLowerCase() === (code || "id").toLowerCase()
  );
  return found || SUPPORTED_LANGUAGES[0];
}

export function clearChromeTranslateCookie(reload = false): void {
  if (typeof document === "undefined") return;
  try {
    const past = "expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = `googtrans=; ${past}`;
    if (typeof window !== "undefined" && window.location.hostname) {
      const hostname = window.location.hostname;
      document.cookie = `googtrans=; ${past} domain=.${hostname};`;
    }
    const combo = document.querySelector(".goog-te-combo") as HTMLSelectElement | null;
    if (combo) {
      combo.value = "";
      combo.dispatchEvent(new Event("change"));
    }
    if (reload && typeof window !== "undefined") {
      window.location.reload();
    }
  } catch (e) {
    console.warn("Failed to clear googtrans cookie:", e);
  }
}

/**
 * Configure Chrome / Google Translate client cookies and sync Google Translate widget.
 * Instructs browser-level translation engine to translate entire website into target language.
 */
export function applyChromeTranslateCookie(targetLang: string, reloadIfNoWidget = false): void {
  if (typeof document === "undefined") return;
  const langCode = targetLang || "id";
  try {
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1);
    const expiresStr = expires.toUTCString();

    // 1. Set cookie for auto-detection and explicit sources
    document.cookie = `googtrans=/auto/${langCode}; expires=${expiresStr}; path=/;`;
    document.cookie = `googtrans=/zh-CN/${langCode}; expires=${expiresStr}; path=/;`;
    document.cookie = `googtrans=/en/${langCode}; expires=${expiresStr}; path=/;`;

    if (typeof window !== "undefined" && window.location.hostname) {
      const hostname = window.location.hostname;
      if (hostname !== "localhost" && !hostname.startsWith("127.0")) {
        document.cookie = `googtrans=/auto/${langCode}; expires=${expiresStr}; domain=.${hostname}; path=/;`;
        document.cookie = `googtrans=/zh-CN/${langCode}; expires=${expiresStr}; domain=.${hostname}; path=/;`;
        document.cookie = `googtrans=/en/${langCode}; expires=${expiresStr}; domain=.${hostname}; path=/;`;
      }
    }

    // 2. Programmatically notify Chrome Google Translate widget if present in DOM
    const combo = document.querySelector(".goog-te-combo") as HTMLSelectElement | null;
    if (combo) {
      if (combo.value !== langCode) {
        combo.value = langCode;
        combo.dispatchEvent(new Event("change"));
      }
    } else if (reloadIfNoWidget && typeof window !== "undefined") {
      window.location.reload();
    }
  } catch (e) {
    console.warn("Failed to set googtrans cookie:", e);
  }
}

function decodeHtmlEntities(str: string): string {
  if (typeof document !== "undefined") {
    const txt = document.createElement("textarea");
    txt.innerHTML = str;
    return txt.value;
  }
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * Detect source language code for translation services.
 * Returns ISO / RFC language code like 'zh-CN', 'ja', 'ko', 'ru', 'th', 'vi', 'en'.
 */
export function detectSourceLanguage(text: string): string {
  if (!text) return "zh-CN";
  // Korean Hangul: AC00-D7AF, 1100-11FF, 3130-318F
  if (/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/.test(text)) return "ko";
  // Japanese Hiragana & Katakana: 3040-309F, 30A0-30FF
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return "ja";
  // Chinese Hanzi: 4E00-9FFF, 3400-4DBF
  if (/[\u4e00-\u9fff\u3400-\u4dbf]/.test(text)) return "zh-CN";
  // Russian Cyrillic: 0400-04FF
  if (/[\u0400-\u04ff]/.test(text)) return "ru";
  // Thai: 0E00-0E7F
  if (/[\u0e00-\u0e7f]/.test(text)) return "th";
  // Vietnamese specific characters
  if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text)) {
    return "vi";
  }
  // Indonesian common words
  if (/\b(yang|dan|di|ke|dari|ini|itu|untuk|pada|adalah|dengan|bab|tidak|akan|mereka|sudah)\b/i.test(text)) {
    return "id";
  }
  return "en";
}

/**
 * Split long text by sentences or punctuation to prevent exceeding API query limits (e.g. MyMemory 500 chars).
 */
function splitIntoChunks(text: string, maxLen = 400): string[] {
  if (text.length <= maxLen) return [text];
  const parts = text.match(/[^。！？!?\n]+[。！？!?\n]*/g) || [text];
  const chunks: string[] = [];
  let current = "";

  for (const part of parts) {
    if ((current + part).length <= maxLen) {
      current += part;
    } else {
      if (current) chunks.push(current);
      if (part.length > maxLen) {
        for (let i = 0; i < part.length; i += maxLen) {
          chunks.push(part.slice(i, i + maxLen));
        }
        current = "";
      } else {
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

// In-memory cache for translated paragraphs to prevent repeated network requests
const translationCache = new Map<string, string[]>();

export function clearTranslationCache(): void {
  translationCache.clear();
}

/**
 * Translates reading novel paragraphs strictly for the reading page content.
 * Keeps formatting, item brackets, and dialogue lines intact.
 * Uses Vite proxy (/api/translate), MyMemory CORS API fallback, and Google Translate direct.
 */
export async function translateNovelParagraphs(
  paragraphs: string[],
  targetLang: string,
  cacheKeyPrefix?: string
): Promise<string[]> {
  const cleanLang = (targetLang || "id").trim();
  if (cleanLang === "original" || paragraphs.length === 0) {
    return paragraphs;
  }

  // 1. Detect source language from non-empty paragraphs
  const sampleText = paragraphs.slice(0, 10).join(" ");
  const sourceLang = detectSourceLanguage(sampleText);

  // If source language matches target language, return directly
  const normSource = sourceLang.toLowerCase().split("-")[0];
  const normTarget = cleanLang.toLowerCase().split("-")[0];
  if (normSource === normTarget) {
    return paragraphs;
  }

  // Include paragraph count, sample, and source/target lang in cache key
  const sample = paragraphs[0] ? paragraphs[0].slice(0, 30).replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, "") : "";
  const cacheKey = cacheKeyPrefix
    ? `${cacheKeyPrefix}_len${paragraphs.length}_${sample}_${sourceLang}_${cleanLang}`
    : `${paragraphs.slice(0, 2).join("_")}_${sourceLang}_${cleanLang}`;

  if (translationCache.has(cacheKey)) {
    const cached = translationCache.get(cacheKey)!;
    if (
      cached.length > 0 &&
      !cached[0].toUpperCase().includes("IS AN INVALID SOURCE LANGUAGE")
    ) {
      return cached;
    }
    translationCache.delete(cacheKey);
  }

  // Helper to translate single batch via Google Translate (POST direct or GET fallback)
  async function translateBatchGoogle(batch: string[]): Promise<string[]> {
    const combinedText = batch.join("\n\n===AUTHERIA_DELIMITER===\n\n");
    const directUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(cleanLang)}&dt=t`;

    let response: Response | null = null;

    // 1. Try POST to direct Google Translate
    try {
      response = await fetch(directUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ q: combinedText }),
      });
    } catch {
      response = null;
    }

    // 2. If POST failed or not ok, try GET direct
    if (!response || !response.ok) {
      try {
        const getUrl = `${directUrl}&q=${encodeURIComponent(combinedText)}`;
        response = await fetch(getUrl);
      } catch {
        response = null;
      }
    }

    // 3. If direct GET failed, try localhost proxy if on web/desktop
    const isLocalWeb =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname.endsWith(".localhost"));

    if (!response || !response.ok) {
      if (isLocalWeb) {
        try {
          const proxyUrl = `/api/translate?client=gtx&sl=${encodeURIComponent(
            sourceLang
          )}&tl=${encodeURIComponent(cleanLang)}&dt=t&q=${encodeURIComponent(combinedText)}`;
          response = await fetch(proxyUrl);
        } catch {
          response = null;
        }
      }
    }

    if (!response || !response.ok) {
      throw new Error(`Google Translate failed with status ${response?.status || "network_error"}`);
    }

    const data = await response.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const fullTranslatedBatch = data[0]
        .map((item: any) => item[0])
        .join("");

      const splitBatch = fullTranslatedBatch
        .split(/===AUTHERIA_DELIMITER===/i)
        .map((s: string) => decodeHtmlEntities(s.trim()));

      const result: string[] = [];
      for (let j = 0; j < batch.length; j++) {
        result.push(splitBatch[j] || batch[j]);
      }
      return result;
    }
    throw new Error("Invalid response format from Google Translate");
  }

  // Helper to translate a single paragraph via MyMemory CORS API (with chunk splitting and validation)
  async function translateSingleMyMemory(text: string): Promise<string> {
    const trimmed = text.trim();
    if (!trimmed) return text;

    // Split long paragraphs to respect MyMemory 500-char query limit
    const chunks = splitIntoChunks(trimmed, 400);
    const translatedChunks: string[] = [];

    for (const chunk of chunks) {
      try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          chunk
        )}&langpair=${encodeURIComponent(sourceLang)}|${encodeURIComponent(cleanLang)}`;

        const res = await fetch(url);
        if (!res.ok) {
          translatedChunks.push(chunk);
          continue;
        }

        const data = await res.json();
        const status = Number(data?.responseStatus || 200);
        if (status >= 400) {
          translatedChunks.push(chunk);
          continue;
        }

        const translated = data?.responseData?.translatedText;
        if (!translated) {
          translatedChunks.push(chunk);
          continue;
        }

        const decoded = decodeHtmlEntities(translated);
        const upper = decoded.toUpperCase();

        // Safety Guard: if MyMemory returns an error message inside translatedText, fallback to original chunk!
        if (
          upper.includes("INVALID SOURCE LANGUAGE") ||
          upper.includes("MYMEMORY WARNING") ||
          upper.includes("QUERY LENGTH LIMIT") ||
          upper.includes("PLEASE TRY AGAIN LATER") ||
          upper.includes("IS AN INVALID") ||
          upper.includes("NO QUERY SPECIFIED")
        ) {
          translatedChunks.push(chunk);
          continue;
        }

        translatedChunks.push(decoded);
      } catch {
        translatedChunks.push(chunk);
      }
    }

    return translatedChunks.join(" ");
  }

  try {
    const batchSize = 10;
    const translatedParagraphs: string[] = [];

    // Attempt Google Translate first
    let googleSuccess = true;
    for (let i = 0; i < paragraphs.length; i += batchSize) {
      const batch = paragraphs.slice(i, i + batchSize);
      try {
        const translatedBatch = await translateBatchGoogle(batch);
        translatedParagraphs.push(...translatedBatch);
      } catch {
        googleSuccess = false;
        break;
      }
    }

    if (googleSuccess && translatedParagraphs.length === paragraphs.length) {
      translationCache.set(cacheKey, translatedParagraphs);
      return translatedParagraphs;
    }

    // Fallback: MyMemory API for network environments without Google access
    // Process in batches of 4 to prevent hanging and speed up rendering
    const fallbackResults: string[] = [];
    const concurrency = 4;
    for (let i = 0; i < paragraphs.length; i += concurrency) {
      const slice = paragraphs.slice(i, i + concurrency);
      const translatedSlice = await Promise.all(
        slice.map((p) => translateSingleMyMemory(p))
      );
      fallbackResults.push(...translatedSlice);
    }

    if (
      fallbackResults.length > 0 &&
      !fallbackResults[0].toUpperCase().includes("IS AN INVALID SOURCE LANGUAGE")
    ) {
      translationCache.set(cacheKey, fallbackResults);
    }
    return fallbackResults;
  } catch (err) {
    console.warn("Client translation fallback to original due to network:", err);
    return paragraphs;
  }
}
