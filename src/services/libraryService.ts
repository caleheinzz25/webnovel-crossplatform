import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import { getNovelDetail } from "./novelService";
import type { LibraryNovel } from "./types";
import { MOCK_LIBRARY_NOVELS, getNovelById } from "../data/mockNovels";

function formatTimeAgo(dateInput?: string | Date | null): string {
  if (!dateInput) return "Baru saja";
  try {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSec < 60) return "Baru saja";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} mnt lalu`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `${diffDays} hari lalu`;
    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths} bln lalu`;
  } catch (_) {
    return "Baru saja";
  }
}

async function getCurrentUserId(): Promise<string> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.user?.id) {
        return sessionData.session.user.id;
      }
    } catch (_) {}
  }
  if (typeof localStorage !== "undefined") {
    try {
      const savedUser = localStorage.getItem("autheria_auth_user");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.username) return parsed.username;
        if (parsed?.id) return parsed.id;
      }
    } catch (_) {}
  }
  return "caleheinzz";
}

/**
 * Fetch all novels in user's library.
 */
export async function getLibraryNovels(): Promise<LibraryNovel[]> {
  let list: LibraryNovel[] = [];

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("library_novels")
        .select("*, novels(*)")
        .order("last_read_at", { ascending: false });

      if (!error && data) {
        list = data.map((row: any) => {
          let ch = row.current_chapter || 1;
          if (typeof localStorage !== "undefined") {
            try {
              const saved = Number(localStorage.getItem("autheria_last_ch_" + row.novel_id));
              if (saved && saved > 0) ch = Math.max(ch, saved);
            } catch (_) {}
          }

          return {
            id: row.novel_id,
            title: row.novels?.title || "Novel",
            cover: row.novels?.cover || "",
            rating:
              row.novels?.rating !== undefined && row.novels?.rating !== null
                ? Number(row.novels.rating)
                : 0,
            lastReadAt: formatTimeAgo(row.last_read_at),
            novelUpdated: row.novels?.updated_at_text || "Hari ini",
            currentChapter: ch,
            totalChapters: row.novels?.chapters || row.total_chapters || 100,
            folder: (row.folder || "Reading") as any,
          };
        });
      }
    } catch (e) {
      console.warn("[getLibraryNovels] Supabase query failed, falling back:", e);
    }
  }

  if (!list || list.length === 0) {
    list = safeInvoke("get_library_novels", undefined, () => {
      return MOCK_LIBRARY_NOVELS.map((novel) => {
        let ch = novel.currentChapter || 1;
        if (typeof localStorage !== "undefined") {
          try {
            const saved = Number(localStorage.getItem("autheria_last_ch_" + novel.id));
            if (saved && saved > 0) ch = Math.max(ch, saved);
          } catch (_) {}
        }
        return {
          ...novel,
          currentChapter: ch,
        };
      });
    });
  }

  // Merge offline SQLite novels so user's private offline novels appear in their library
  try {
    const { getOfflineNovels } = await import("./sqliteService");
    const offlineNovels = await getOfflineNovels();
    if (offlineNovels && offlineNovels.length > 0) {
      for (const off of offlineNovels) {
        if (!list.some((n) => n.id === off.id)) {
          let ch = 1;
          let folder: any = "Reading";
          if (typeof localStorage !== "undefined") {
            try {
              const saved = Number(localStorage.getItem("autheria_last_ch_" + off.id));
              if (saved && saved > 0) ch = Math.max(ch, saved);
              const savedFolder = localStorage.getItem("autheria_folder_" + off.id);
              if (savedFolder) folder = savedFolder;
            } catch (_) {}
          }
          list.push({
            id: off.id,
            title: off.title,
            cover: off.cover,
            rating: off.rating || 5.0,
            lastReadAt: "Offline (SQLite)",
            novelUpdated: "Offline Lokal",
            currentChapter: ch,
            totalChapters: off.chapters || 1,
            folder: folder,
          });
        }
      }
    }
  } catch (_) {}

  return list;
}

/**
 * Add a novel to the user's library and optionally assign to a folder.
 */
export async function addToLibraryApi(
  novelId: string,
  folder?: string
): Promise<LibraryNovel> {
  const userId = await getCurrentUserId();

  if (supabase) {
    try {
      const novel = await getNovelDetail(novelId);
      let initialCh = 1;
      if (typeof localStorage !== "undefined") {
        try {
          const saved = Number(localStorage.getItem("autheria_last_ch_" + novelId));
          if (saved && saved > 0) initialCh = saved;
        } catch (_) {}
      }

      await supabase.from("library_novels").upsert(
        {
          novel_id: novelId,
          user_id: userId,
          folder: folder || "Reading",
          current_chapter: initialCh,
          total_chapters: novel.chapters || 100,
          last_read_at: new Date().toISOString(),
        },
        { onConflict: "user_id,novel_id" }
      );

      // Automatically update readers count in public.novels
      const { count } = await supabase
        .from("library_novels")
        .select("*", { count: "exact", head: true })
        .eq("novel_id", novelId);

      const newReaders = Math.max(1, count || (Number(novel.readers) || 0) + 1);
      await supabase
        .from("novels")
        .update({ readers: newReaders })
        .eq("id", novelId);

      return {
        id: novel.id,
        title: novel.title,
        cover: novel.cover,
        rating: novel.rating,
        lastReadAt: "Baru saja",
        novelUpdated: novel.updatedAt || "Hari ini",
        currentChapter: initialCh,
        totalChapters: novel.chapters,
        folder: (folder as any) || "Reading",
      };
    } catch (e) {
      console.warn("[addToLibraryApi] Supabase upsert failed:", e);
    }
  }

  return safeInvoke(
    "add_to_library",
    { novelId, folder: folder || "Reading" },
    () => {
      const novel = getNovelById(novelId);
      let initialCh = 1;
      if (typeof localStorage !== "undefined") {
        try {
          const saved = Number(localStorage.getItem("autheria_last_ch_" + novelId));
          if (saved && saved > 0) initialCh = saved;
        } catch (_) {}
      }
      const existing = MOCK_LIBRARY_NOVELS.find((n) => n.id === novelId);
      if (existing) {
        existing.folder = (folder as any) || "Reading";
        return existing;
      }
      const newEntry: LibraryNovel = {
        id: novel.id,
        title: novel.title,
        cover: novel.cover,
        rating: novel.rating,
        lastReadAt: "Baru saja",
        novelUpdated: novel.updatedAt || "Hari ini",
        currentChapter: initialCh,
        totalChapters: novel.chapters,
        folder: (folder as any) || "Reading",
      };
      MOCK_LIBRARY_NOVELS.push(newEntry);
      return newEntry;
    }
  );
}

/**
 * Update reading progress for a novel in the library.
 */
export async function updateLibraryProgressApi(
  novelId: string,
  currentChapter: number
): Promise<LibraryNovel> {
  const userId = await getCurrentUserId();

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem("autheria_last_ch_" + novelId, String(currentChapter));
    } catch (_) {}
  }

  const inMemory = MOCK_LIBRARY_NOVELS.find((n) => n.id === novelId);
  if (inMemory) {
    inMemory.currentChapter = currentChapter;
    inMemory.lastReadAt = "Baru saja";
  }

  if (supabase) {
    try {
      // 1. First try to update existing record for this novel
      const { data: updated, error: updateError } = await supabase
        .from("library_novels")
        .update({
          current_chapter: currentChapter,
          last_read_at: new Date().toISOString(),
        })
        .eq("novel_id", novelId)
        .select("*, novels(*)");

      if (!updateError && updated && updated.length > 0) {
        const row = updated[0];
        return {
          id: row.novel_id,
          title: row.novels?.title || "Novel",
          cover: row.novels?.cover || "",
          rating:
            row.novels?.rating !== undefined && row.novels?.rating !== null
              ? Number(row.novels.rating)
              : 0,
          lastReadAt: "Baru saja",
          novelUpdated: row.novels?.updated_at_text || "Hari ini",
          currentChapter: row.current_chapter || currentChapter,
          totalChapters: row.novels?.chapters || row.total_chapters || 100,
          folder: (row.folder || "Reading") as any,
        };
      }

      // 2. If no record existed yet, auto-add to user's library in 'Reading' folder
      const novel = await getNovelDetail(novelId);
      const { data: inserted, error: insertError } = await supabase
        .from("library_novels")
        .upsert(
          {
            novel_id: novelId,
            user_id: userId,
            folder: "Reading",
            current_chapter: currentChapter,
            total_chapters: novel.chapters || 100,
            last_read_at: new Date().toISOString(),
          },
          { onConflict: "user_id,novel_id" }
        )
        .select("*, novels(*)");

      if (!insertError && inserted && inserted.length > 0) {
        const row = inserted[0];
        return {
          id: row.novel_id,
          title: row.novels?.title || novel.title,
          cover: row.novels?.cover || novel.cover,
          rating: Number(novel.rating) || 0,
          lastReadAt: "Baru saja",
          novelUpdated: novel.updatedAt || "Hari ini",
          currentChapter: row.current_chapter || currentChapter,
          totalChapters: novel.chapters || 100,
          folder: (row.folder || "Reading") as any,
        };
      }
    } catch (e) {
      console.warn("[updateLibraryProgressApi] Supabase update/upsert failed:", e);
    }
  }

  return safeInvoke(
    "update_library_progress",
    { novelId, currentChapter },
    () => {
      const item = MOCK_LIBRARY_NOVELS.find((n) => n.id === novelId);
      if (item) {
        item.currentChapter = currentChapter;
        item.lastReadAt = "Baru saja";
        return item;
      }
      return {
        id: novelId,
        title: "Novel",
        cover: "",
        rating: 0,
        lastReadAt: "Baru saja",
        novelUpdated: "Hari ini",
        currentChapter,
        totalChapters: 100,
        folder: "Reading",
      };
    }
  );
}

/**
 * Update folder placement for a novel in the library.
 */
export async function updateLibraryFolderApi(
  novelId: string,
  folder: string
): Promise<LibraryNovel> {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem("autheria_folder_" + novelId, folder);
    } catch (_) {}
  }

  if (novelId.startsWith("offline-")) {
    try {
      const { getOfflineNovelDetail } = await import("./sqliteService");
      const off = await getOfflineNovelDetail(novelId);
      if (off) {
        return {
          id: off.id,
          title: off.title,
          cover: off.cover,
          rating: off.rating || 5.0,
          lastReadAt: "Offline (SQLite)",
          novelUpdated: "Offline Lokal",
          currentChapter: 1,
          totalChapters: off.chapters || 1,
          folder: folder as any,
        };
      }
    } catch (_) {}
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("library_novels")
        .update({ folder })
        .eq("novel_id", novelId)
        .select("*, novels(*)");

      if (!error && data && data.length > 0) {
        const row = data[0];
        return {
          id: row.novel_id,
          title: row.novels?.title || "Novel",
          cover: row.novels?.cover || "",
          rating:
            row.novels?.rating !== undefined && row.novels?.rating !== null
              ? Number(row.novels.rating)
              : 0,
          lastReadAt: "Baru saja",
          novelUpdated: row.novels?.updated_at_text || "Hari ini",
          currentChapter: row.current_chapter || 1,
          totalChapters: row.novels?.chapters || row.total_chapters || 100,
          folder: (row.folder || folder) as any,
        };
      }
    } catch (e) {
      console.warn("[updateLibraryFolderApi] Supabase update failed:", e);
    }
  }
  return safeInvoke(
    "update_library_folder",
    { novelId, folder },
    () => {
      const item = MOCK_LIBRARY_NOVELS.find((n) => n.id === novelId);
      if (item) {
        item.folder = folder as any;
        return item;
      }
      const novel = getNovelById(novelId);
      const newEntry: LibraryNovel = {
        id: novel.id,
        title: novel.title,
        cover: novel.cover,
        rating: novel.rating,
        lastReadAt: "Baru saja",
        novelUpdated: novel.updatedAt || "Hari ini",
        currentChapter: 1,
        totalChapters: novel.chapters || 100,
        folder: folder as any,
      };
      MOCK_LIBRARY_NOVELS.push(newEntry);
      return newEntry;
    }
  );
}

/**
 * Remove a novel from the user's library.
 */
export async function removeFromLibraryApi(novelId: string): Promise<boolean> {
  if (novelId.startsWith("offline-")) {
    try {
      const { deleteOfflineNovel } = await import("./sqliteService");
      await deleteOfflineNovel(novelId);
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem("autheria_folder_" + novelId);
        localStorage.removeItem("autheria_last_ch_" + novelId);
      }
      return true;
    } catch (_) {}
  }
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id || "caleheinzz";
      await supabase
        .from("library_novels")
        .delete()
        .eq("novel_id", novelId)
        .eq("user_id", userId);

      // Automatically update readers count in public.novels
      const { count } = await supabase
        .from("library_novels")
        .select("*", { count: "exact", head: true })
        .eq("novel_id", novelId);

      const newReaders = Math.max(0, count || 0);
      await supabase
        .from("novels")
        .update({ readers: newReaders })
        .eq("id", novelId);

      return true;
    } catch (e) {
      console.warn("[removeFromLibraryApi] Supabase delete failed:", e);
    }
  }
  return safeInvoke("remove_from_library", { novelId }, () => {
    const idx = MOCK_LIBRARY_NOVELS.findIndex((n) => n.id === novelId);
    if (idx !== -1) {
      MOCK_LIBRARY_NOVELS.splice(idx, 1);
      return true;
    }
    return false;
  });
}

/**
 * Retrieve user's library folders.
 */
export async function getLibraryFoldersApi(): Promise<string[]> {
  return safeInvoke("get_library_folders", undefined, () => [
    "Reading",
    "Read Later",
    "Completed",
    "Trash",
    "Favorites",
  ]);
}

/**
 * Create a new folder in library.
 */
export async function addLibraryFolderApi(folderName: string): Promise<string[]> {
  return safeInvoke("add_library_folder", { folderName }, () => [
    "Reading",
    "Read Later",
    "Completed",
    "Trash",
    "Favorites",
    folderName,
  ]);
}
