import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import { getUserProfileApi } from "./profileService";
import { MOCK_NOVELS, RECENT_CHAPTERS, getNovelById } from "../data/mockNovels";
import type { Novel, SearchFilterParams, RecentChapterItem } from "./types";

/**
 * Format total character or word counts into readable K/M notation.
 */
export function formatCharactersCount(characters?: string | number, chapters?: number): string {
  if (typeof characters === "string" && characters.trim()) {
    const trimmed = characters.trim().toUpperCase();
    if (/^[0-9]+(\.[0-9]+)?[KM]?$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = parseInt(characters.replace(/[^0-9]/g, ""), 10);
    if (!isNaN(parsed) && parsed > 0) {
      if (parsed >= 1_000_000) return `${(parsed / 1_000_000).toFixed(1)}M`;
      if (parsed >= 1_000) return `${Math.round(parsed / 1_000)}K`;
      return String(parsed);
    }
  } else if (typeof characters === "number" && characters > 0) {
    if (characters >= 1_000_000) return `${(characters / 1_000_000).toFixed(1)}M`;
    if (characters >= 1_000) return `${Math.round(characters / 1_000)}K`;
    return String(characters);
  }

  // Fallback: estimate from chapters (~2,500 characters per chapter)
  const chCount = chapters || 0;
  if (chCount <= 0) return "0K";
  const estChars = chCount * 2500;
  if (estChars >= 1_000_000) return `${(estChars / 1_000_000).toFixed(1)}M`;
  return `${Math.round(estChars / 1_000)}K`;
}

/**
 * Maps raw database row into normalized frontend Novel model.
 */
export function mapDbNovelToNovel(row: any): Novel {
  return {
    id: row.id,
    title: row.title,
    rawTitle: row.raw_title || row.rawTitle || "",
    cover: row.cover,
    status: row.status,
    views: row.views,
    chapters: row.chapters,
    rating: row.rating !== undefined && row.rating !== null ? Number(row.rating) : 0,
    readers: row.readers || 0,
    characters:
      row.characters && row.characters.trim() !== ""
        ? row.characters
        : formatCharactersCount(undefined, row.chapters),
    gems: row.gems || 0,
    aiProgress: row.ai_progress ?? row.aiProgress ?? 0,
    unlockedChapters: row.unlocked_chapters ?? row.unlockedChapters,
    totalAiChapters: row.total_ai_chapters ?? row.totalAiChapters,
    gender: row.gender,
    tags: Array.isArray(row.tags) ? row.tags : [],
    synopsis: row.synopsis || "",
    author: {
      raw: row.author_raw || row.author?.raw || "",
      pinyin: row.author_pinyin || row.author?.pinyin || "",
    },
    latestChapter: row.latest_chapter || row.latestChapter,
    updatedAt: row.updated_at_text || row.updatedAt || "Hari ini",
    votes: row.votes || 0,
  };
}

/**
 * Fetch list of all published novels sorted by rating.
 */
export async function getNovels(): Promise<Novel[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novels")
        .select("*")
        .order("rating", { ascending: false });
      if (!error && data) {
        return data.map(mapDbNovelToNovel);
      }
    } catch (e) {
      console.warn("[getNovels] Supabase query failed, falling back:", e);
    }
  }
  return safeInvoke("get_novels", undefined, () => [...MOCK_NOVELS]);
}

/**
 * Fetch detailed metadata of a specific novel by its ID.
 */
export async function getNovelDetail(id: string): Promise<Novel> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novels")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!error && data) {
        return mapDbNovelToNovel(data);
      }
    } catch (e) {
      console.warn("[getNovelDetail] Supabase query failed, falling back:", e);
    }
  }
  return safeInvoke("get_novel_by_id", { id }, () => getNovelById(id));
}

/**
 * Search and filter novels by query substring, genre, tags, status, and min rating.
 */
export async function searchNovelsApi(params: SearchFilterParams): Promise<Novel[]> {
  if (supabase) {
    try {
      let q = supabase.from("novels").select("*");
      if (params.query) {
        const term = params.query.trim();
        q = q.or(`title.ilike.%${term}%,raw_title.ilike.%${term}%,synopsis.ilike.%${term}%`);
      }
      if (params.status && params.status !== "All") {
        q = q.eq("status", params.status);
      }
      if (params.gender && params.gender !== "All") {
        q = q.eq("gender", params.gender);
      }
      if (params.minRating) {
        q = q.gte("rating", params.minRating);
      }
      const { data, error } = await q;
      if (!error && data) {
        let results = data.map(mapDbNovelToNovel);
        if (params.tags && params.tags.length > 0) {
          results = results.filter((n) =>
            params.tags!.some((t) =>
              n.tags.some((nt) => nt.toLowerCase() === t.toLowerCase())
            )
          );
        }
        return results;
      }
    } catch (e) {
      console.warn("[searchNovelsApi] Supabase search failed, falling back:", e);
    }
  }

  return safeInvoke(
    "search_novels",
    {
      query: params.query || null,
      status: params.status || null,
      gender: params.gender || null,
      minRating: params.minRating || null,
      tags: params.tags && params.tags.length > 0 ? params.tags : null,
    },
    () => {
      return MOCK_NOVELS.filter((n) => {
        if (params.query) {
          const q = params.query.toLowerCase();
          if (
            !(n.title || "").toLowerCase().includes(q) &&
            !(n.rawTitle || "").toLowerCase().includes(q) &&
            !(n.synopsis || "").toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (params.status && params.status !== "All" && n.status !== params.status) {
          return false;
        }
        if (params.gender && params.gender !== "All" && n.gender !== params.gender) {
          return false;
        }
        if (params.minRating && n.rating < params.minRating) {
          return false;
        }
        if (params.tags && params.tags.length > 0) {
          const matches = params.tags.some((t) =>
            n.tags.some((nt) => nt.toLowerCase() === t.toLowerCase())
          );
          if (!matches) return false;
        }
        return true;
      });
    }
  );
}

/**
 * Fetch recently updated chapters across the catalog.
 */
export async function getRecentChaptersApi(): Promise<RecentChapterItem[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("chapters")
        .select("*, novels(title)")
        .order("created_at", { ascending: false })
        .limit(6);
      if (!error && data && data.length > 0) {
        return data.map((ch: any) => ({
          novelId: ch.novel_id,
          title: ch.novels?.title || "Novel",
          chapter: ch.chapter_title || `Bab ${ch.chapter_number}`,
          time: ch.created_at ? "Baru saja" : "Hari ini",
          source: "Raw Webnovel",
        }));
      }
    } catch (e) {
      console.warn("[getRecentChaptersApi] Supabase query failed, falling back:", e);
    }
  }
  return safeInvoke("get_recent_chapters", undefined, () => [...RECENT_CHAPTERS]);
}

// In-memory cache for unique reader tracking in environments without persistent storage
const inMemoryReadRecords = new Set<string>();

/**
 * Record novel reading interaction:
 * - Increments views (throttled by session to prevent reload spam).
 * - Tracks unique readers (strictly incrementing once per unique user/device).
 */
export async function recordNovelReadingApi(
  novelId: string,
  chapterNumber: number = 1
): Promise<{ views: string; readers: number }> {
  // 1. Identify user or device
  let userId = "guest";
  try {
    const profile = await getUserProfileApi();
    if (profile && profile.username && profile.username.toLowerCase() !== "guest") {
      userId = profile.username;
    }
  } catch (_) {}

  if (userId === "guest" && typeof localStorage !== "undefined") {
    let guestId = localStorage.getItem("autheria_device_id");
    if (!guestId) {
      guestId = "guest_" + Math.random().toString(36).substring(2, 9);
      localStorage.setItem("autheria_device_id", guestId);
    }
    userId = guestId;
  }

  // 2. Check local read history for deduplication
  const memoryKey = `${userId}:${novelId}`;
  const storageKey = `autheria_read_novels_${userId}`;
  let readNovels: string[] = [];
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) readNovels = JSON.parse(raw);
    } catch (_) {}
  }
  const alreadyReadLocally = inMemoryReadRecords.has(memoryKey) || readNovels.includes(novelId);

  // 3. Supabase updates
  if (supabase) {
    try {
      const { data: novel } = await supabase
        .from("novels")
        .select("views, readers, chapters")
        .eq("id", novelId)
        .maybeSingle();

      if (novel) {
        // Compute views (session throttled)
        let currentViewsNum = 0;
        const rawViews = String(novel.views ?? "0").trim();
        if (rawViews.endsWith("K") || rawViews.endsWith("k")) {
          currentViewsNum = Math.round(parseFloat(rawViews) * 1000);
        } else if (rawViews.endsWith("M") || rawViews.endsWith("m")) {
          currentViewsNum = Math.round(parseFloat(rawViews) * 1000000);
        } else {
          currentViewsNum = parseInt(rawViews.replace(/[^0-9]/g, ""), 10) || 0;
        }

        const sessionViewKey = `autheria_viewed_${novelId}`;
        const viewedThisSession =
          typeof sessionStorage !== "undefined" &&
          sessionStorage.getItem(sessionViewKey) === "1";

        const newViewsNum = viewedThisSession ? currentViewsNum : currentViewsNum + 1;
        const newViewsStr =
          newViewsNum >= 1_000_000
            ? `${(newViewsNum / 1_000_000).toFixed(1)}M`
            : newViewsNum >= 1_000
            ? `${(newViewsNum / 1_000).toFixed(1)}K`
            : String(newViewsNum);

        if (!viewedThisSession && typeof sessionStorage !== "undefined") {
          try {
            sessionStorage.setItem(sessionViewKey, "1");
          } catch (_) {}
        }

        // Check if user already exists in library_novels for this novel
        const { data: existingLibraryRecord } = await supabase
          .from("library_novels")
          .select("id")
          .eq("user_id", userId)
          .eq("novel_id", novelId)
          .maybeSingle();

        const isAlreadyReader = Boolean(existingLibraryRecord) || alreadyReadLocally;
        let finalReaders = Number(novel.readers) || 0;

        if (!isAlreadyReader) {
          inMemoryReadRecords.add(memoryKey);
          // New unique reader: record in library_novels and increment readers
          await supabase.from("library_novels").upsert(
            {
              novel_id: novelId,
              user_id: userId,
              folder: "Reading",
              current_chapter: chapterNumber || 1,
              total_chapters: novel.chapters || 100,
              last_read_at: new Date().toISOString(),
            },
            { onConflict: "novel_id,user_id" }
          );

          // Get exact unique reader count from distinct library entries
          const { count } = await supabase
            .from("library_novels")
            .select("*", { count: "exact", head: true })
            .eq("novel_id", novelId);

          finalReaders = Math.max(finalReaders + 1, count || 1);

          await supabase
            .from("novels")
            .update({ views: newViewsStr, readers: finalReaders })
            .eq("id", novelId);

          if (!readNovels.includes(novelId)) {
            readNovels.push(novelId);
            if (typeof localStorage !== "undefined") {
              try {
                localStorage.setItem(storageKey, JSON.stringify(readNovels));
              } catch (_) {}
            }
          }
        } else {
          // User has already read this novel: keep readers unchanged!
          await supabase
            .from("novels")
            .update({ views: newViewsStr })
            .eq("id", novelId);

          await supabase
            .from("library_novels")
            .update({
              current_chapter: chapterNumber || 1,
              last_read_at: new Date().toISOString(),
            })
            .eq("user_id", userId)
            .eq("novel_id", novelId);
        }

        return { views: newViewsStr, readers: finalReaders };
      }
    } catch (e) {
      console.warn("[recordNovelReadingApi] Supabase update failed:", e);
    }
  }

  // Fallback: in-memory state
  return safeInvoke("increment_novel_views", { novelId }, () => {
    const novel = getNovelById(novelId);
    let finalViews = "1";
    let finalReaders = 1;

    if (!alreadyReadLocally) {
      inMemoryReadRecords.add(memoryKey);
      if (!readNovels.includes(novelId)) {
        readNovels.push(novelId);
        if (typeof localStorage !== "undefined") {
          try {
            localStorage.setItem(storageKey, JSON.stringify(readNovels));
          } catch (_) {}
        }
      }
    }

    if (novel) {
      const current = parseInt(String(novel.views).replace(/[^0-9]/g, ""), 10) || 0;
      novel.views = String(current + 1);
      finalViews = novel.views;

      if (!alreadyReadLocally) {
        novel.readers = (novel.readers || 0) + 1;
      }
      finalReaders = novel.readers || 0;
    }

    return { views: finalViews, readers: finalReaders };
  });
}

/**
 * Increment views and ensure unique reader tracking.
 */
export async function incrementNovelViewsApi(novelId: string, chapterNumber: number = 1): Promise<string> {
  const res = await recordNovelReadingApi(novelId, chapterNumber);
  return res.views;
}

/**
 * Edit tags and genre for a novel (Community curator privilege).
 */
export async function editNovelTagsGenreApi(
  novelId: string,
  tags: string[],
  genre?: string
): Promise<Novel> {
  return safeInvoke(
    "edit_novel_tags_genre",
    { novelId, tags, genre: genre || null },
    async () => {
      const current = await getNovelDetail(novelId);
      return {
        ...current,
        tags,
      };
    }
  );
}

/**
 * Edit lore and world-building notes for a novel.
 */
export async function editNovelLoreApi(
  novelId: string,
  title: string,
  description: string
): Promise<boolean> {
  return safeInvoke(
    "edit_novel_lore",
    { novelId, title, description },
    () => true
  );
}

/**
 * Delete a novel permanently from catalog (Admin privilege).
 */
export async function deleteNovelApi(
  id: string
): Promise<{ success: boolean; message: string }> {
  if (supabase) {
    try {
      const { error } = await supabase.from("novels").delete().eq("id", id);
      if (!error) {
        return {
          success: true,
          message: `Novel "${id}" berhasil dihapus secara permanen dari database.`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        message: e.message || "Gagal menghapus novel dari database.",
      };
    }
  }
  return { success: true, message: `Novel "${id}" dihapus.` };
}

/**
 * Update novel publication status (Ongoing vs Completed).
 */
export async function updateNovelStatusApi(
  id: string,
  status: "Ongoing" | "Completed"
): Promise<{ success: boolean; message: string }> {
  if (supabase) {
    try {
      const { error } = await supabase
        .from("novels")
        .update({ status })
        .eq("id", id);

      if (!error) {
        return {
          success: true,
          message: `Status novel "${id}" berhasil diperbarui ke "${status}".`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        message: e.message || "Gagal memperbarui status publikasi novel.",
      };
    }
  }
  return { success: true, message: `Status novel diperbarui ke "${status}".` };
}
