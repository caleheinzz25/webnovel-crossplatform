import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import { getUserProfileApi } from "./profileService";
import { MOCK_NOVELS, RECENT_CHAPTERS, getNovelById } from "../data/mockNovels";
import type { Novel, SearchFilterParams, RecentChapterItem, NovelTitleCheckResult } from "./types";
import { getOfflineNovels, getOfflineNovelDetail, checkOfflineNovelTitleExists } from "./sqliteService";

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
 * Fetch list of all published novels sorted by rating, merged with private SQLite offline novels.
 */
export async function getNovels(): Promise<Novel[]> {
  const offline = await getOfflineNovels().catch(() => []);
  let catalog: Novel[] = [];
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novels")
        .select("*")
        .order("rating", { ascending: false });
      if (!error && data) {
        catalog = data.map(mapDbNovelToNovel);
      }
    } catch (e) {
      console.warn("[getNovels] Supabase query failed, falling back:", e);
    }
  }
  if (catalog.length === 0) {
    catalog = await safeInvoke("get_novels", undefined, () => [...MOCK_NOVELS]);
  }
  return [...offline, ...catalog];
}

/**
 * Fetch detailed metadata of a specific novel by its ID (checking SQLite offline first if prefixed).
 */
export async function getNovelDetail(id: string): Promise<Novel> {
  if (id.startsWith("offline-")) {
    const offline = await getOfflineNovelDetail(id);
    if (offline) return offline;
  }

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

  const fallbackOffline = await getOfflineNovelDetail(id);
  if (fallbackOffline) return fallbackOffline;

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

const TRAD_TO_SIMP_MAP: Record<string, string> = {
  變: "变", 從: "从", 師: "师", 裡: "里", 國: "国", 說: "说", 這: "这", 個: "个", 們: "们",
  學: "学", 會: "会", 對: "对", 時: "时", 業: "业", 發: "发", 動: "动", 機: "机", 經: "经",
  過: "过", 還: "还", 進: "进", 問: "问", 間: "间", 開: "开", 關: "关", 門: "门", 長: "长",
  見: "见", 觀: "观", 覺: "觉", 讓: "让", 認: "认", 識: "识", 話: "话", 語: "语", 請: "请",
  誰: "谁", 謝: "谢", 戀: "恋", 愛: "爱", 惡: "恶", 龍: "龙", 鳳: "凤", 劍: "剑", 靈: "灵",
  聖: "圣", 戰: "战", 鬥: "斗", 殺: "杀", 兒: "儿", 媽: "妈", 爺: "爷", 總: "总", 醫: "医",
  藥: "药", 書: "书", 畫: "画", 夢: "梦", 淚: "泪", 聽: "听", 寫: "写", 讀: "读", 買: "买",
  賣: "卖", 錢: "钱", 億: "亿", 萬: "万", 兩: "两", 雙: "双", 單: "单", 體: "体", 頭: "头",
  臉: "脸", 腳: "脚", 願: "愿", 給: "给", 網: "网", 線: "线", 紅: "红", 藍: "蓝", 綠: "绿",
  黃: "黄", 銀: "银", 鐵: "铁", 鋼: "钢", 風: "风", 雲: "云", 電: "电", 聲: "声", 響: "响",
  樂: "乐", 歡: "欢", 傷: "伤", 鹹: "咸", 醜: "丑", 壞: "坏", 舊: "旧", 錯: "错", 無: "无",
  沒: "没", 與: "与", 為: "为", 雖: "虽", 卻: "却", 則: "则", 於: "于", 麼: "么", 嗎: "吗",
  唄: "呗",
};

/**
 * Normalize a novel title or raw title for strict deduplication:
 * strips filename suffixes (_Unicode, 【...】, (...)), converts common Traditional CJK
 * characters to Simplified, and removes punctuation/whitespace.
 */
export function normalizeTitleForDedup(input: string): string {
  if (!input) return "";
  let s = input
    .trim()
    .toLowerCase()
    .replace(/_unicode\b/gi, "")
    .replace(/【[^】]*】/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\(\s*\d+\s*\)\s*$/g, "")
    .replace(/（[^）]*）/g, "");
  s = s.replace(/[\u4e00-\u9fff]/g, (ch) => TRAD_TO_SIMP_MAP[ch] || ch);
  return s.replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Check whether a novel with an identical or matching title already exists
 * in the active novel catalog (Supabase novels table) or submissions queue.
 * Performs case-insensitive trimmed matching, cross-checks title vs raw_title,
 * normalized CJK/filename matching, and slug matching.
 */
export async function checkNovelTitleExistsApi(
  title: string,
  rawTitle?: string,
  excludeNovelId?: string,
  targetMode?: "cloud" | "offline"
): Promise<NovelTitleCheckResult> {
  const cleanTitle = (title || "").trim();
  const cleanRaw = (rawTitle || "").trim();

  if (!cleanTitle) {
    return { exists: false };
  }

  const cleanTitleLower = cleanTitle.toLowerCase();
  const cleanRawLower = cleanRaw.toLowerCase();
  const normTitle = normalizeTitleForDedup(cleanTitle);
  const normRaw = normalizeTitleForDedup(cleanRaw);
  const slugId = cleanTitleLower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // 1 & 2: Check Supabase catalog and submissions if target is cloud or unspecified
  if (targetMode !== "offline" && supabase) {
    try {
      // Fetch id, title, raw_title from novels catalog for thorough cross & normalized dedup
      const { data: allCatalogNovels, error: errCatalog } = await supabase
        .from("novels")
        .select("id, title, raw_title");

      if (!errCatalog && allCatalogNovels && allCatalogNovels.length > 0) {
        for (const n of allCatalogNovels) {
          if (excludeNovelId && n.id === excludeNovelId) continue;
          const nTitle = (n.title || "").trim();
          const nRaw = (n.raw_title || "").trim();
          const nTitleLower = nTitle.toLowerCase();
          const nRawLower = nRaw.toLowerCase();
          const nNormTitle = normalizeTitleForDedup(nTitle);
          const nNormRaw = normalizeTitleForDedup(nRaw);

          if (nTitleLower && nTitleLower === cleanTitleLower) {
            return {
              exists: true,
              existingTitle: nTitle,
              matchType: nTitle === cleanTitle ? "exact" : "case_insensitive",
              source: "catalog",
              novelId: n.id,
              message: `Upload dibatalkan: Novel dengan judul "${nTitle}" sudah terdaftar di katalog Autheria.`,
            };
          }

          if (slugId && n.id === slugId) {
            return {
              exists: true,
              existingTitle: nTitle,
              matchType: "slug",
              source: "catalog",
              novelId: n.id,
              message: `Upload dibatalkan: Novel dengan judul serupa ("${nTitle}") sudah terdaftar di katalog.`,
            };
          }

          if (cleanRawLower && nRawLower && nRawLower === cleanRawLower) {
            return {
              exists: true,
              existingTitle: nTitle || nRaw,
              matchType: "raw_title",
              source: "catalog",
              novelId: n.id,
              message: `Upload dibatalkan: Novel dengan judul asli ("${nRaw}") sudah ada di katalog: "${nTitle}".`,
            };
          }

          // Cross-check: new title matches existing raw_title OR new raw_title matches existing title
          if (
            (cleanRawLower && nTitleLower && cleanRawLower === nTitleLower) ||
            (cleanTitleLower && nRawLower && cleanTitleLower === nRawLower)
          ) {
            return {
              exists: true,
              existingTitle: nTitle || nRaw,
              matchType: "raw_title",
              source: "catalog",
              novelId: n.id,
              message: `Upload dibatalkan: Novel "${nTitle}" sudah terdaftar di katalog dengan judul asli yang sama.`,
            };
          }

          // Normalized matching (handles _Unicode, 【完结】, Simplified/Traditional CJK, punctuation)
          if (
            (normTitle && normTitle.length >= 2 && (normTitle === nNormTitle || (nNormRaw && normTitle === nNormRaw))) ||
            (normRaw && normRaw.length >= 2 && (normRaw === nNormRaw || (nNormTitle && normRaw === nNormTitle)))
          ) {
            return {
              exists: true,
              existingTitle: nTitle || nRaw,
              matchType: "raw_title",
              source: "catalog",
              novelId: n.id,
              message: `Upload dibatalkan: Novel serupa ("${nTitle}") sudah terdaftar di katalog Autheria.`,
            };
          }
        }
      }

      // 2. Check in Supabase "novel_submissions" table (active submissions not rejected)
      const { data: activeSubs, error: errSub } = await supabase
        .from("novel_submissions")
        .select("id, title, raw_title, status")
        .neq("status", "Rejected");

      if (!errSub && activeSubs && activeSubs.length > 0) {
        for (const s of activeSubs) {
          if (excludeNovelId && s.id === excludeNovelId) continue;
          const sTitle = (s.title || "").trim();
          const sRaw = (s.raw_title || "").trim();
          const sTitleLower = sTitle.toLowerCase();
          const sRawLower = sRaw.toLowerCase();
          const sNormTitle = normalizeTitleForDedup(sTitle);
          const sNormRaw = normalizeTitleForDedup(sRaw);

          const isMatch =
            (sTitleLower && sTitleLower === cleanTitleLower) ||
            (cleanRawLower && sRawLower && sRawLower === cleanRawLower) ||
            (cleanRawLower && sTitleLower && cleanRawLower === sTitleLower) ||
            (cleanTitleLower && sRawLower && cleanTitleLower === sRawLower) ||
            (normTitle && normTitle.length >= 2 && (normTitle === sNormTitle || normTitle === sNormRaw)) ||
            (normRaw && normRaw.length >= 2 && (normRaw === sNormRaw || normRaw === sNormTitle));

          if (isMatch) {
            return {
              exists: true,
              existingTitle: sTitle || sRaw,
              matchType: sTitle === cleanTitle ? "exact" : "case_insensitive",
              source: "submission",
              novelId: s.id,
              message: `Upload dibatalkan: Novel dengan judul "${sTitle || sRaw}" sudah ada di antrean unggahan (${s.status}).`,
            };
          }
        }
      }
    } catch (e) {
      console.warn("[checkNovelTitleExistsApi] Supabase check error:", e);
    }
  }

  // 3. Fallback check in MOCK_NOVELS (for offline/test environments if cloud mode)
  if (targetMode !== "offline") {
    const mockMatch = MOCK_NOVELS.find((n) => {
      if (excludeNovelId && n.id === excludeNovelId) return false;
      const nTitleLower = (n.title || "").trim().toLowerCase();
      const nRawLower = (n.rawTitle || "").trim().toLowerCase();
      const nSlug = nTitleLower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

      if (nTitleLower === cleanTitleLower) return true;
      if (slugId && nSlug === slugId) return true;
      if (cleanRaw && nRawLower && nRawLower === cleanRaw.toLowerCase()) return true;
      return false;
    });

    if (mockMatch) {
      return {
        exists: true,
        existingTitle: mockMatch.title,
        matchType: mockMatch.title === cleanTitle ? "exact" : "case_insensitive",
        source: "mock",
        novelId: mockMatch.id,
        message: `Upload dibatalkan: Novel dengan judul "${mockMatch.title}" sudah terdaftar di katalog.`,
      };
    }
  }

  // 4. Check in local SQLite offline database (only if target is offline or unspecified)
  if (targetMode !== "cloud") {
    try {
      const offlineCheck = await checkOfflineNovelTitleExists(cleanTitle, cleanRaw);
      if (offlineCheck.exists) {
        return {
          exists: true,
          existingTitle: offlineCheck.existingTitle,
          matchType: "case_insensitive",
          source: "mock",
          message: `Upload dibatalkan: Novel dengan judul "${offlineCheck.existingTitle}" sudah ada di database SQLite lokal Anda.`,
        };
      }
    } catch (e) {
      console.warn("[checkNovelTitleExistsApi] SQLite offline check error:", e);
    }
  }

  return { exists: false };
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
