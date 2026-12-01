import { supabase } from "../lib/supabase";
import type { ChapterContent, NovelUploadPayload } from "./types";
import { formatCharactersCount } from "./novelService";
import { getOfflineChapterContent, getOfflineChaptersList } from "./sqliteService";

/**
 * Fetch chapter content by novelId and chapterNumber.
 */
export async function getChapterContentApi(
  novelId: string,
  chapterNumber: number
): Promise<ChapterContent> {
  // If offline SQLite novel, fetch directly from local SQLite
  if (novelId.startsWith("offline-")) {
    const offlineCh = await getOfflineChapterContent(novelId, chapterNumber);
    if (offlineCh) return offlineCh;
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("chapters")
        .select("*")
        .eq("novel_id", novelId)
        .eq("chapter_number", chapterNumber)
        .maybeSingle();
      if (!error && data) {
        const paragraphs = Array.isArray(data.paragraphs) && data.paragraphs.length > 0
          ? data.paragraphs
          : data.content
          ? data.content.split("\n\n").filter(Boolean)
          : [];
        return {
          novelId: data.novel_id,
          chapterNumber: data.chapter_number,
          title: data.title || data.chapter_title || `Bab ${chapterNumber}`,
          subTitle: data.sub_title || `Chapter ${chapterNumber}`,
          model: "Google Cloud / Native AI",
          paragraphs,
        };
      }
    } catch (e) {
      console.warn("[getChapterContentApi] Supabase query failed, falling back:", e);
    }
  }

  // Fallback to SQLite if available
  const offlineFallback = await getOfflineChapterContent(novelId, chapterNumber);
  if (offlineFallback) return offlineFallback;

  return {
    novelId,
    chapterNumber,
    title: `Bab ${chapterNumber}`,
    subTitle: `Chapter ${chapterNumber}`,
    model: "Google Cloud / Native AI",
    paragraphs: [],
  };
}

export interface ChapterListItem {
  chapterNumber: number;
  title: string;
  subTitle?: string;
}

/**
 * Fetch list of all chapter titles for a novel from the database.
 */
export async function getNovelChaptersListApi(
  novelId: string,
  totalCountFallback: number = 0
): Promise<ChapterListItem[]> {
  if (novelId.startsWith("offline-")) {
    const offlineList = await getOfflineChaptersList(novelId);
    if (offlineList && offlineList.length > 0) return offlineList;
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("chapters")
        .select("chapter_number, title, sub_title")
        .eq("novel_id", novelId)
        .order("chapter_number", { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((d: any) => ({
          chapterNumber: d.chapter_number,
          title: d.title || d.chapter_title || `Bab ${d.chapter_number}`,
          subTitle: d.sub_title,
        }));
      }
    } catch (e) {
      console.warn("[getNovelChaptersListApi] Supabase query failed:", e);
    }
  }

  const fallbackList = await getOfflineChaptersList(novelId);
  if (fallbackList && fallbackList.length > 0) return fallbackList;

  // Fallback if not yet in database
  const count = Math.max(1, totalCountFallback || 1);
  return Array.from({ length: count }, (_, i) => ({
    chapterNumber: i + 1,
    title: `Bab ${i + 1}`,
  }));
}

/**
 * Publish novel metadata and its chapters into Supabase.
 */
export async function publishNovelAndChaptersToDatabase(
  novelPayload: {
    title: string;
    rawTitle?: string;
    author?: string;
    genre?: string;
    tags?: string[];
    cover?: string;
    synopsis?: string;
    status?: "Ongoing" | "Completed" | string;
    rating?: number;
    readers?: number;
    views?: string | number;
    votes?: number;
    gender?: string;
    chapters: { title: string; content?: string; paragraphs?: string[]; subTitle?: string }[];
    allowOverwrite?: boolean;
  },
  onProgress?: (status: { type: "info" | "success" | "warn" | "error"; message: string }) => void
): Promise<{ success: boolean; novelId: string; chaptersCount: number; error?: any }> {
  if (!supabase) {
    const errMsg = "Supabase client tidak tersedia.";
    onProgress?.({ type: "error", message: errMsg });
    return { success: false, novelId: "", chaptersCount: 0, error: errMsg };
  }

  let novelId = (novelPayload.title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!novelId && novelPayload.rawTitle) {
    novelId = (novelPayload.rawTitle || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  if (!novelId) {
    novelId = `novel-${Date.now()}`;
  }

  // Check whether a novel with the same title or ID already exists in catalog
  if (!novelPayload.allowOverwrite) {
    try {
      const cleanTitle = (novelPayload.title || "").trim();
      const { data: existingNovel } = await supabase
        .from("novels")
        .select("id, title")
        .or(`id.eq.${novelId},title.ilike.${cleanTitle}`)
        .limit(1)
        .maybeSingle();

      if (existingNovel) {
        const errMsg = `Upload dibatalkan: Novel dengan judul "${existingNovel.title}" sudah terdaftar di katalog (ID: ${existingNovel.id}).`;
        onProgress?.({ type: "error", message: errMsg });
        return { success: false, novelId: existingNovel.id, chaptersCount: 0, error: errMsg };
      }
    } catch (e) {
      console.warn("[publishNovelAndChaptersToDatabase] Duplicate title check error:", e);
    }
  }

  try {
    const chaptersCount = novelPayload.chapters.length;

    // Calculate real or estimated total characters count
    const totalChars = novelPayload.chapters.reduce((sum, ch) => {
      if (ch.content) return sum + ch.content.length;
      if (ch.paragraphs && ch.paragraphs.length > 0) return sum + ch.paragraphs.reduce((pSum, p) => pSum + p.length, 0);
      return sum + 2500;
    }, 0);
    const formattedChars = formatCharactersCount(totalChars, chaptersCount);

    onProgress?.({
      type: "info",
      message: `Menyimpan metadata novel: "${novelPayload.title}" (${chaptersCount} Bab, ${formattedChars})...`,
    });

    const isCompleted =
      novelPayload.status?.toLowerCase() === "completed" ||
      novelPayload.tags?.some((t) => t.toLowerCase() === "completed" || t.toLowerCase() === "tamat");

    const finalStatus = isCompleted ? "Completed" : "Ongoing";

    const combinedTags = novelPayload.tags ? [...novelPayload.tags] : ["Webnovel", "Translation"];
    if (novelPayload.genre && !combinedTags.some((t) => t.toLowerCase() === novelPayload.genre!.toLowerCase())) {
      combinedTags.unshift(novelPayload.genre);
    }

    // 1. Insert or update novel metadata
    const { error: novelError } = await supabase.from("novels").upsert(
      {
        id: novelId,
        title: novelPayload.title,
        raw_title: novelPayload.rawTitle || null,
        author_raw: novelPayload.author || "Penulis Webnovel",
        author_pinyin: "",
        cover:
          novelPayload.cover ||
          "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80",
        synopsis: novelPayload.synopsis || "Belum ada sinopsis untuk novel ini.",
        rating: novelPayload.rating !== undefined ? novelPayload.rating : 0,
        readers: novelPayload.readers !== undefined ? novelPayload.readers : 0,
        views: novelPayload.views !== undefined ? String(novelPayload.views) : "0",
        votes: novelPayload.votes !== undefined ? novelPayload.votes : 0,
        tags: combinedTags,
        chapters: chaptersCount,
        gender: novelPayload.gender || "male",
        characters: formattedChars,
        status: finalStatus,
        latest_chapter: `Bab ${chaptersCount}`,
        updated_at_text: "Hari ini",
      },
      { onConflict: "id" }
    );

    if (novelError) {
      console.error("Error inserting novel metadata:", novelError);
      onProgress?.({
        type: "error",
        message: `Gagal menyimpan metadata novel: ${novelError.message}`,
      });
      return { success: false, novelId, chaptersCount: 0, error: novelError };
    }

    onProgress?.({
      type: "success",
      message: `Metadata novel "${novelPayload.title}" berhasil disimpan! Memproses ${chaptersCount} bab...`,
    });

    // 2. Insert chapters in batches
    const BATCH_SIZE = 25;
    let savedChapters = 0;

    for (let i = 0; i < chaptersCount; i += BATCH_SIZE) {
      const chunk = novelPayload.chapters.slice(i, i + BATCH_SIZE);
      const rows = chunk.map((ch, idx) => {
        const chapterNum = i + idx + 1;
        const paragraphs = ch.paragraphs && ch.paragraphs.length > 0
          ? ch.paragraphs
          : ch.content
          ? ch.content.split("\n\n").filter(Boolean)
          : [];
        const contentStr = ch.content || paragraphs.join("\n\n");

        return {
          novel_id: novelId,
          chapter_number: chapterNum,
          title: ch.title || `Bab ${chapterNum}`,
          sub_title: ch.subTitle || `Chapter ${chapterNum}`,
          model: "Standard",
          paragraphs: paragraphs,
          created_at: new Date().toISOString(),
        };
      });

      const { error: chapterError } = await supabase.from("chapters").upsert(rows, {
        onConflict: "novel_id,chapter_number",
      });

      if (chapterError) {
        console.warn(`[Supabase publish] Error in batch ${i + 1}-${i + chunk.length}:`, chapterError);
        onProgress?.({
          type: "warn",
          message: `Gagal menyimpan sebagian bab (${i + 1}-${i + chunk.length}): ${chapterError.message}`,
        });
      } else {
        savedChapters += chunk.length;
        onProgress?.({
          type: "info",
          message: `Berhasil mengunggah ${savedChapters} / ${chaptersCount} bab...`,
        });
      }
    }

    onProgress?.({
      type: "success",
      message: `Sukses! Novel "${novelPayload.title}" dan seluruh ${savedChapters} bab telah aktif di Autheria!`,
    });

    return { success: true, novelId, chaptersCount: savedChapters };
  } catch (err: any) {
    console.error("Error in publishNovelAndChaptersToDatabase:", err);
    onProgress?.({
      type: "error",
      message: `Terjadi kesalahan internal saat publikasi: ${err?.message || err}`,
    });
    return { success: false, novelId, chaptersCount: 0, error: err };
  }
}
