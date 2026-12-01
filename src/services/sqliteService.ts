import initSqlJs, { Database, SqlJsStatic } from "sql.js";
import * as fflate from "fflate";
import type { Novel, ChapterContent, NovelUploadPayload } from "./types";
import { formatCharactersCount, normalizeTitleForDedup } from "./novelService";

const SQLITE_STORAGE_KEY = "autheria_sqlite_db_binary";
const SQLITE_META_KEY = "autheria_offline_novels_meta";

let sqlInstance: SqlJsStatic | null = null;
let activeDb: Database | null = null;

// Helper: Convert Uint8Array to Base64
function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof btoa !== "undefined"
    ? btoa(binary)
    : Buffer.from(bytes).toString("base64");
}

// Helper: Convert Base64 to Uint8Array
function base64ToUint8Array(base64: string): Uint8Array {
  if (typeof atob !== "undefined") {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/**
 * Initialize SQLite WebAssembly instance and restore saved database from local storage if available.
 */
export async function initSqliteDatabase(): Promise<Database> {
  if (activeDb) return activeDb;

  if (!sqlInstance) {
    try {
      sqlInstance = await initSqlJs({
        locateFile: (file) => {
          if (typeof window !== "undefined" && window.location) {
            return `/${file}`;
          }
          try {
            // Node / Bun test environment
            const path = require("path");
            return path.resolve(process.cwd(), "node_modules/sql.js/dist", file);
          } catch {
            return file;
          }
        },
      });
    } catch {
      // Fallback for direct loader
      sqlInstance = await initSqlJs();
    }
  }

  // Restore binary if previously saved
  let restored = false;
  if (typeof localStorage !== "undefined") {
    try {
      const savedBase64 = localStorage.getItem(SQLITE_STORAGE_KEY);
      if (savedBase64) {
        const u8 = base64ToUint8Array(savedBase64);
        activeDb = new sqlInstance.Database(u8);
        restored = true;
      }
    } catch (e) {
      console.warn("[SQLite] Failed to restore binary from localStorage:", e);
    }
  }

  if (!activeDb) {
    activeDb = new sqlInstance.Database();
  }

  // Create tables if not exists
  activeDb.run(`
    CREATE TABLE IF NOT EXISTS offline_novels (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      raw_title TEXT,
      author TEXT,
      genre TEXT,
      tags TEXT,
      cover TEXT,
      synopsis TEXT,
      status TEXT DEFAULT 'Ongoing',
      chapters_count INTEGER DEFAULT 0,
      words_count INTEGER DEFAULT 0,
      characters TEXT,
      rating REAL DEFAULT 0,
      readers INTEGER DEFAULT 0,
      views TEXT DEFAULT '0',
      votes INTEGER DEFAULT 0,
      gender TEXT DEFAULT 'male',
      file_name TEXT,
      file_size INTEGER,
      is_offline_only INTEGER DEFAULT 1,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS offline_chapters (
      id TEXT PRIMARY KEY,
      novel_id TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      sub_title TEXT,
      content TEXT,
      paragraphs TEXT,
      word_count INTEGER DEFAULT 0,
      created_at TEXT,
      FOREIGN KEY (novel_id) REFERENCES offline_novels(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_offline_chapters_novel_id ON offline_chapters(novel_id);
    CREATE INDEX IF NOT EXISTS idx_offline_chapters_number ON offline_chapters(novel_id, chapter_number);
  `);

  if (!restored) {
    persistSqliteDatabase();
  }

  return activeDb;
}

/**
 * Persist current SQLite binary state to local storage.
 */
export function persistSqliteDatabase(): void {
  if (!activeDb || typeof localStorage === "undefined") return;
  try {
    const binary = activeDb.export();
    const b64 = uint8ArrayToBase64(binary);
    localStorage.setItem(SQLITE_STORAGE_KEY, b64);
  } catch (err) {
    console.warn("[SQLite] Error saving database to localStorage:", err);
  }
}

/**
 * Check whether a novel with matching title exists in SQLite offline storage.
 */
export async function checkOfflineNovelTitleExists(
  title: string,
  rawTitle?: string
): Promise<{ exists: boolean; existingTitle?: string }> {
  const db = await initSqliteDatabase();
  const cleanTitle = (title || "").trim().toLowerCase();
  const cleanRaw = (rawTitle || "").trim().toLowerCase();
  const normTitle = normalizeTitleForDedup(title || "");
  const normRaw = normalizeTitleForDedup(rawTitle || "");

  if (!cleanTitle) return { exists: false };

  try {
    const res = db.exec("SELECT id, title, raw_title FROM offline_novels");
    if (res.length > 0 && res[0].values) {
      for (const row of res[0].values) {
        const rowTitleRaw = String(row[1] || "");
        const rowRawRaw = String(row[2] || "");
        const rowTitle = rowTitleRaw.trim().toLowerCase();
        const rowRaw = rowRawRaw.trim().toLowerCase();
        const rowNormTitle = normalizeTitleForDedup(rowTitleRaw);
        const rowNormRaw = normalizeTitleForDedup(rowRawRaw);

        if (
          rowTitle === cleanTitle ||
          (cleanRaw && rowRaw && rowRaw === cleanRaw) ||
          (cleanRaw && rowTitle && rowTitle === cleanRaw) ||
          (cleanTitle && rowRaw && rowRaw === cleanTitle) ||
          (normTitle && normTitle.length >= 2 && (normTitle === rowNormTitle || (rowNormRaw && normTitle === rowNormRaw))) ||
          (normRaw && normRaw.length >= 2 && (normRaw === rowNormRaw || (rowNormTitle && normRaw === rowNormTitle)))
        ) {
          return { exists: true, existingTitle: rowTitleRaw };
        }
      }
    }
  } catch (err) {
    console.warn("[SQLite] Error checking offline title:", err);
  }

  return { exists: false };
}

/**
 * Save novel and chapters into local SQLite database.
 * Private to this user and device only.
 */
export async function saveOfflineNovel(
  payload: NovelUploadPayload,
  isPrivateOnly: boolean = true
): Promise<{ success: boolean; novelId: string; chaptersCount: number; error?: string }> {
  const db = await initSqliteDatabase();

  const titleTrimmed = payload.title.trim();
  const slug = titleTrimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const novelId = `offline-${slug || Date.now()}`;

  // Check duplicate title in SQLite
  const check = await checkOfflineNovelTitleExists(payload.title, payload.rawTitle);
  if (check.exists) {
    return {
      success: false,
      novelId: "",
      chaptersCount: 0,
      error: `Upload dibatalkan: Novel dengan judul "${check.existingTitle}" sudah ada di database SQLite lokal Anda.`,
    };
  }

  const chaptersCount = payload.chapters ? payload.chapters.length : payload.chaptersCount || 1;
  const totalWords = payload.wordsCount || 1000;
  const formattedChars = formatCharactersCount(totalWords * 5, chaptersCount);
  const now = new Date().toISOString();

  const tags = payload.tags && payload.tags.length > 0 ? payload.tags : [payload.genre || "Webnovel"];
  if (!tags.some((t) => t.toLowerCase() === "offline")) {
    tags.unshift("Offline");
  }

  try {
    // 1. Insert Novel Record
    db.run(
      `INSERT INTO offline_novels (
        id, title, raw_title, author, genre, tags, cover, synopsis, status,
        chapters_count, words_count, characters, rating, readers, views, votes,
        gender, file_name, file_size, is_offline_only, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        novelId,
        titleTrimmed,
        payload.rawTitle?.trim() || null,
        payload.author?.trim() || "Penulis Offline",
        payload.genre || "Webnovel",
        JSON.stringify(tags),
        payload.cover || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80",
        payload.synopsis?.trim() || "Novel disimpan secara offline di database SQLite lokal.",
        payload.publicationStatus || "Completed",
        chaptersCount,
        totalWords,
        formattedChars,
        5.0, // Initial local rating
        1,   // Private reader
        "1",
        0,
        "male",
        payload.fileName || "offline_novel.txt",
        payload.fileSize || 0,
        isPrivateOnly ? 1 : 0,
        now,
        now,
      ]
    );

    // 2. Insert Chapter Records
    if (payload.chapters && payload.chapters.length > 0) {
      for (let i = 0; i < payload.chapters.length; i++) {
        const ch = payload.chapters[i];
        const chNumber = i + 1;
        const chId = `${novelId}-ch-${chNumber}`;
        const rawContent = ch.content || "";
        const paragraphs = rawContent
          ? rawContent.split(/\r?\n\r?\n/).map((p) => p.trim()).filter(Boolean)
          : [];

        db.run(
          `INSERT INTO offline_chapters (
            id, novel_id, chapter_number, title, sub_title, content, paragraphs, word_count, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            chId,
            novelId,
            chNumber,
            ch.title || `Bab ${chNumber}`,
            `Chapter ${chNumber}`,
            rawContent,
            JSON.stringify(paragraphs),
            ch.wordCount || rawContent.split(/\s+/).length,
            now,
          ]
        );
      }
    } else {
      // Fallback: at least 1 chapter
      db.run(
        `INSERT INTO offline_chapters (
          id, novel_id, chapter_number, title, sub_title, content, paragraphs, word_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `${novelId}-ch-1`,
          novelId,
          1,
          "Bab 1: Permulaan",
          "Chapter 1",
          payload.synopsis || "Bab awal novel offline.",
          JSON.stringify([payload.synopsis || "Bab awal novel offline."]),
          payload.wordsCount || 500,
          now,
        ]
      );
    }

    // Persist changes
    persistSqliteDatabase();

    return {
      success: true,
      novelId,
      chaptersCount,
    };
  } catch (err: any) {
    console.error("[SQLite] saveOfflineNovel error:", err);
    return {
      success: false,
      novelId: "",
      chaptersCount: 0,
      error: err?.message || "Gagal menyimpan novel ke database SQLite lokal.",
    };
  }
}

/**
 * Retrieve all offline novels from local SQLite database.
 */
export async function getOfflineNovels(): Promise<Novel[]> {
  const db = await initSqliteDatabase();
  try {
    const res = db.exec("SELECT * FROM offline_novels ORDER BY created_at DESC");
    if (!res || res.length === 0 || !res[0].values) return [];

    const cols = res[0].columns;
    return res[0].values.map((row) => {
      const getVal = (colName: string) => {
        const idx = cols.indexOf(colName);
        return idx !== -1 ? row[idx] : undefined;
      };

      let parsedTags: string[] = ["Offline"];
      try {
        parsedTags = JSON.parse(String(getVal("tags") || "[]"));
      } catch {
        parsedTags = ["Offline"];
      }

      return {
        id: String(getVal("id")),
        title: String(getVal("title")),
        rawTitle: getVal("raw_title") ? String(getVal("raw_title")) : undefined,
        author: {
          raw: String(getVal("author") || "Penulis Offline"),
          pinyin: "",
        },
        cover: String(
          getVal("cover") ||
            "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80"
        ),
        synopsis: String(getVal("synopsis") || ""),
        rating: Number(getVal("rating") || 5.0),
        readers: Number(getVal("readers") || 1),
        views: String(getVal("views") || "1"),
        votes: Number(getVal("votes") || 0),
        tags: parsedTags,
        chapters: Number(getVal("chapters_count") || 0),
        gender: (getVal("gender") as any) || "male",
        status: (getVal("status") as any) || "Completed",
        characters: String(getVal("characters") || "Lokal"),
        isOffline: true,
      };
    });
  } catch (err) {
    console.warn("[SQLite] getOfflineNovels error:", err);
    return [];
  }
}

/**
 * Retrieve detailed metadata of a specific offline novel from SQLite.
 */
export async function getOfflineNovelDetail(id: string): Promise<Novel | null> {
  const db = await initSqliteDatabase();
  try {
    const stmt = db.prepare("SELECT * FROM offline_novels WHERE id = :id");
    stmt.bind({ ":id": id });
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();

      let parsedTags: string[] = ["Offline"];
      try {
        parsedTags = JSON.parse(String(row.tags || "[]"));
      } catch {
        parsedTags = ["Offline"];
      }

      return {
        id: String(row.id),
        title: String(row.title),
        rawTitle: row.raw_title ? String(row.raw_title) : undefined,
        author: {
          raw: String(row.author || "Penulis Offline"),
          pinyin: "",
        },
        cover: String(
          row.cover ||
            "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80"
        ),
        synopsis: String(row.synopsis || ""),
        rating: Number(row.rating || 5.0),
        readers: Number(row.readers || 1),
        views: String(row.views || "1"),
        votes: Number(row.votes || 0),
        tags: parsedTags,
        chapters: Number(row.chapters_count || 0),
        gender: (row.gender as any) || "male",
        status: (row.status as any) || "Completed",
        characters: String(row.characters || "Lokal"),
        isOffline: true,
      };
    }
    stmt.free();
  } catch (err) {
    console.warn("[SQLite] getOfflineNovelDetail error:", err);
  }
  return null;
}

/**
 * Retrieve chapter content from SQLite for reader.
 */
export async function getOfflineChapterContent(
  novelId: string,
  chapterNumber: number
): Promise<ChapterContent | null> {
  const db = await initSqliteDatabase();
  try {
    const stmt = db.prepare(
      "SELECT * FROM offline_chapters WHERE novel_id = :nid AND chapter_number = :ch"
    );
    stmt.bind({ ":nid": novelId, ":ch": chapterNumber });
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();

      let paragraphs: string[] = [];
      try {
        paragraphs = JSON.parse(String(row.paragraphs || "[]"));
      } catch {
        paragraphs = row.content ? String(row.content).split("\n\n").filter(Boolean) : [];
      }

      return {
        novelId: String(row.novel_id),
        chapterNumber: Number(row.chapter_number),
        title: String(row.title || `Bab ${chapterNumber}`),
        subTitle: row.sub_title ? String(row.sub_title) : `Chapter ${chapterNumber}`,
        model: "SQLite Local (Offline)",
        paragraphs,
      };
    }
    stmt.free();
  } catch (err) {
    console.warn("[SQLite] getOfflineChapterContent error:", err);
  }
  return null;
}

/**
 * Retrieve chapter list of an offline novel from SQLite.
 */
export async function getOfflineChaptersList(
  novelId: string
): Promise<Array<{ chapterNumber: number; title: string; subTitle?: string }>> {
  const db = await initSqliteDatabase();
  try {
    const res = db.exec(
      `SELECT chapter_number, title, sub_title FROM offline_chapters WHERE novel_id = '${novelId.replace(/'/g, "''")}' ORDER BY chapter_number ASC`
    );
    if (res.length > 0 && res[0].values) {
      return res[0].values.map((row) => ({
        chapterNumber: Number(row[0]),
        title: String(row[1]),
        subTitle: row[2] ? String(row[2]) : undefined,
      }));
    }
  } catch (err) {
    console.warn("[SQLite] getOfflineChaptersList error:", err);
  }
  return [];
}

/**
 * Delete an offline novel and all its chapters from SQLite.
 */
export async function deleteOfflineNovel(id: string): Promise<boolean> {
  const db = await initSqliteDatabase();
  try {
    db.run("DELETE FROM offline_chapters WHERE novel_id = ?", [id]);
    db.run("DELETE FROM offline_novels WHERE id = ?", [id]);
    persistSqliteDatabase();
    return true;
  } catch (err) {
    console.error("[SQLite] deleteOfflineNovel error:", err);
    return false;
  }
}

/**
 * EXPORT 1: Export all novels and chapters as a raw SQLite Database binary (.sqlite).
 */
export async function exportAllNovelsAsSqlite(): Promise<Uint8Array> {
  const db = await initSqliteDatabase();
  return db.export();
}

/**
 * EXPORT 2: Export all novels and chapters as a complete JSON backup.
 */
export async function exportAllNovelsAsJson(): Promise<string> {
  const novels = await getOfflineNovels();
  const db = await initSqliteDatabase();

  const exportData: any[] = [];
  for (const novel of novels) {
    const chListRes = db.exec(
      `SELECT chapter_number, title, sub_title, content, paragraphs, word_count FROM offline_chapters WHERE novel_id = '${novel.id.replace(/'/g, "''")}' ORDER BY chapter_number ASC`
    );
    const chapters: any[] = [];
    if (chListRes.length > 0 && chListRes[0].values) {
      for (const row of chListRes[0].values) {
        let paragraphs: string[] = [];
        try {
          paragraphs = JSON.parse(String(row[4] || "[]"));
        } catch {
          paragraphs = row[3] ? String(row[3]).split("\n\n").filter(Boolean) : [];
        }
        chapters.push({
          chapterNumber: row[0],
          title: row[1],
          subTitle: row[2],
          content: row[3],
          paragraphs,
          wordCount: row[5],
        });
      }
    }
    exportData.push({
      ...novel,
      chaptersData: chapters,
    });
  }

  return JSON.stringify(
    {
      appName: "Autheria Webnovel",
      version: "1.0.0",
      exportDate: new Date().toISOString(),
      databaseType: "SQLite WebAssembly",
      totalNovels: exportData.length,
      novels: exportData,
    },
    null,
    2
  );
}

/**
 * EXPORT 3: Export all novels as an organized ZIP archive bundle (.zip)
 * containing .sqlite database file, metadata.json, and text chapters per novel.
 */
export async function exportAllNovelsAsZip(): Promise<Uint8Array> {
  const db = await initSqliteDatabase();
  const novels = await getOfflineNovels();
  const sqliteBinary = db.export();

  const zipFiles: Record<string, Uint8Array> = {
    "autheria_offline_database.sqlite": sqliteBinary,
  };

  const manifestNovels: any[] = [];

  for (const novel of novels) {
    const cleanFolder = novel.title.replace(/[\\/:*?"<>|]+/g, "_");
    const metaJson = JSON.stringify(novel, null, 2);
    zipFiles[`${cleanFolder}/metadata.json`] = fflate.strToU8(metaJson);

    manifestNovels.push({
      id: novel.id,
      title: novel.title,
      author: novel.author.raw,
      genre: novel.tags[0] || "Webnovel",
      chapters: novel.chapters,
    });

    const chRes = db.exec(
      `SELECT chapter_number, title, content FROM offline_chapters WHERE novel_id = '${novel.id.replace(/'/g, "''")}' ORDER BY chapter_number ASC`
    );

    if (chRes.length > 0 && chRes[0].values) {
      for (const row of chRes[0].values) {
        const chNum = String(row[0]).padStart(3, "0");
        const chTitle = String(row[1] || `Bab ${row[0]}`).replace(/[\\/:*?"<>|]+/g, "_");
        const content = String(row[2] || "");
        zipFiles[`${cleanFolder}/chapters/${chNum}_${chTitle}.txt`] = fflate.strToU8(content);
      }
    }
  }

  const manifest = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      database: "SQLite 3",
      totalNovels: manifestNovels.length,
      novels: manifestNovels,
    },
    null,
    2
  );
  zipFiles["manifest.json"] = fflate.strToU8(manifest);

  return fflate.zipSync(zipFiles);
}

/**
 * Trigger browser file download from Uint8Array or string.
 */
export function downloadFile(
  content: Uint8Array | string,
  fileName: string,
  mimeType: string = "application/octet-stream"
): void {
  if (typeof window === "undefined") return;

  const blob =
    content instanceof Uint8Array
      ? new Blob([content as any], { type: mimeType })
      : new Blob([content], { type: mimeType });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 150);
}

/**
 * Helper to download all novels in chosen format.
 */
export async function downloadAllNovelsExport(
  format: "sqlite" | "zip" | "json"
): Promise<{ success: boolean; message: string }> {
  try {
    const timestamp = new Date().toISOString().slice(0, 10);
    if (format === "sqlite") {
      const binary = await exportAllNovelsAsSqlite();
      downloadFile(binary, `autheria_database_${timestamp}.sqlite`, "application/vnd.sqlite3");
      return { success: true, message: "Database SQLite (.sqlite) berhasil diunduh!" };
    } else if (format === "zip") {
      const zipBytes = await exportAllNovelsAsZip();
      downloadFile(zipBytes, `autheria_all_novels_${timestamp}.zip`, "application/zip");
      return { success: true, message: "Arsip ZIP seluruh novel berhasil diunduh!" };
    } else {
      const jsonStr = await exportAllNovelsAsJson();
      downloadFile(jsonStr, `autheria_all_novels_${timestamp}.json`, "application/json");
      return { success: true, message: "Berkas cadangan JSON berhasil diunduh!" };
    }
  } catch (err: any) {
    console.error("[SQLite Export] Error:", err);
    return { success: false, message: err?.message || "Gagal mengekspor novel." };
  }
}
