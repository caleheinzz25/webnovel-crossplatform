import { describe, it, expect, beforeEach, afterAll } from "bun:test";
import {
  initSqliteDatabase,
  saveOfflineNovel,
  getOfflineNovels,
  getOfflineNovelDetail,
  getOfflineChapterContent,
  getOfflineChaptersList,
  checkOfflineNovelTitleExists,
  exportAllNovelsAsSqlite,
  exportAllNovelsAsJson,
  exportAllNovelsAsZip,
  deleteOfflineNovel,
} from "../src/services/sqliteService";
import type { NovelUploadPayload } from "../src/services/types";

describe("SQLite Offline Storage & Novel Export System", () => {
  const createdOfflineIds: string[] = [];

  afterAll(async () => {
    for (const id of createdOfflineIds) {
      await deleteOfflineNovel(id);
    }
  });

  it("should initialize SQLite database and create required schema tables", async () => {
    const db = await initSqliteDatabase();
    expect(db).toBeDefined();

    // Verify tables exist in SQLite sqlite_master
    const tablesRes = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('offline_novels', 'offline_chapters')"
    );
    expect(tablesRes.length).toBeGreaterThan(0);
    const tableNames = tablesRes[0].values.map((v) => v[0]);
    expect(tableNames).toContain("offline_novels");
    expect(tableNames).toContain("offline_chapters");
  });

  it("should save an offline novel and chapters into local SQLite database", async () => {
    const payload: NovelUploadPayload = {
      title: "Rahasia Lembah Naga Giok",
      rawTitle: "玉龙秘谷",
      author: "Master Xiao",
      genre: "Xianxia",
      tags: ["Kultivasi", "Pedang", "Rahasia"],
      synopsis: "Kisah rahasia seorang pendekar yang menemukan makam kuno di Lembah Naga Giok.",
      chaptersCount: 2,
      wordsCount: 3000,
      fileName: "giok_dragon.txt",
      fileSize: 6000,
      chapters: [
        {
          title: "Bab 1: Penemuan Giok Kuno",
          content: "Di tengah kabut tebal lembah, giok itu berpendar hijau terang.\n\nXiao Chen melangkah mendekat.",
          wordCount: 1500,
        },
        {
          title: "Bab 2: Warisan Sang Leluhur",
          content: "Suara guntur menggelegar dari dasar tebing.\n\nPusaka pedang terhunus dari sarungnya.",
          wordCount: 1500,
        },
      ],
    };

    const res = await saveOfflineNovel(payload, true);
    expect(res.success).toBe(true);
    expect(res.novelId).toBeDefined();
    expect(res.novelId.startsWith("offline-")).toBe(true);
    expect(res.chaptersCount).toBe(2);
    createdOfflineIds.push(res.novelId);

    // Verify novel detail in SQLite
    const detail = await getOfflineNovelDetail(res.novelId);
    expect(detail).not.toBeNull();
    expect(detail?.title).toBe(payload.title);
    expect(detail?.author.raw).toBe("Master Xiao");
    expect(detail?.chapters).toBe(2);
    expect(detail?.isOffline).toBe(true);

    // Verify chapters content in SQLite
    const ch1 = await getOfflineChapterContent(res.novelId, 1);
    expect(ch1).not.toBeNull();
    expect(ch1?.title).toBe("Bab 1: Penemuan Giok Kuno");
    expect(ch1?.paragraphs.length).toBe(2);
    expect(ch1?.paragraphs[0]).toContain("Di tengah kabut tebal lembah");

    const ch2 = await getOfflineChapterContent(res.novelId, 2);
    expect(ch2).not.toBeNull();
    expect(ch2?.title).toBe("Bab 2: Warisan Sang Leluhur");

    // Verify chapters list in SQLite
    const chList = await getOfflineChaptersList(res.novelId);
    expect(chList.length).toBe(2);
    expect(chList[0].chapterNumber).toBe(1);
    expect(chList[1].chapterNumber).toBe(2);
  });

  it("should prevent duplicate title uploads in offline SQLite database", async () => {
    const duplicatePayload: NovelUploadPayload = {
      title: "Rahasia Lembah Naga Giok",
      author: "Master Xiao Clone",
      genre: "Xianxia",
      tags: [],
      chaptersCount: 1,
      wordsCount: 500,
      fileName: "duplicate.txt",
      fileSize: 1000,
    };

    const res = await saveOfflineNovel(duplicatePayload, true);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.error).toContain("Upload dibatalkan");
  });

  it("should detect duplicate offline titles via checkOfflineNovelTitleExists", async () => {
    const check1 = await checkOfflineNovelTitleExists("rahasia lembah naga giok");
    expect(check1.exists).toBe(true);
    expect(check1.existingTitle).toBe("Rahasia Lembah Naga Giok");

    const check2 = await checkOfflineNovelTitleExists("Judul Yang Benar-Benar Baru");
    expect(check2.exists).toBe(false);
  });

  it("should retrieve all offline novels from SQLite list", async () => {
    const list = await getOfflineNovels();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(0);
    const found = list.find((n) => n.title === "Rahasia Lembah Naga Giok");
    expect(found).toBeDefined();
    expect(found?.isOffline).toBe(true);
  });

  it("should export all novels as a valid SQLite database binary file", async () => {
    const binary = await exportAllNovelsAsSqlite();
    expect(binary).toBeDefined();
    expect(binary instanceof Uint8Array).toBe(true);
    expect(binary.length).toBeGreaterThan(1000);

    // Verify SQLite header magic bytes "SQLite format 3\0"
    const headerStr = String.fromCharCode(...binary.slice(0, 16));
    expect(headerStr).toContain("SQLite format 3");
  });

  it("should export all novels as a complete JSON backup string", async () => {
    const jsonStr = await exportAllNovelsAsJson();
    expect(typeof jsonStr).toBe("string");
    expect(jsonStr.length).toBeGreaterThan(50);

    const parsed = JSON.parse(jsonStr);
    expect(parsed.appName).toBe("Autheria Webnovel");
    expect(parsed.databaseType).toBe("SQLite WebAssembly");
    expect(Array.isArray(parsed.novels)).toBe(true);
    expect(parsed.novels.length).toBeGreaterThan(0);

    const novel = parsed.novels.find((n: any) => n.title === "Rahasia Lembah Naga Giok");
    expect(novel).toBeDefined();
    expect(Array.isArray(novel.chaptersData)).toBe(true);
    expect(novel.chaptersData.length).toBe(2);
    expect(novel.chaptersData[0].title).toBe("Bab 1: Penemuan Giok Kuno");
  });

  it("should export all novels as a zipped archive (.zip) containing .sqlite, metadata, and chapters", async () => {
    const zipBytes = await exportAllNovelsAsZip();
    expect(zipBytes).toBeDefined();
    expect(zipBytes instanceof Uint8Array).toBe(true);
    expect(zipBytes.length).toBeGreaterThan(200);

    // Verify zip header magic bytes "PK\x03\x04"
    expect(zipBytes[0]).toBe(0x50); // P
    expect(zipBytes[1]).toBe(0x4b); // K
    expect(zipBytes[2]).toBe(0x03);
    expect(zipBytes[3]).toBe(0x04);
  });

  it("should delete offline novel and cascade delete its chapters from SQLite", async () => {
    // Create a temporary novel
    const tempPayload: NovelUploadPayload = {
      title: "Novel Sementara Untuk Dihapus",
      chaptersCount: 1,
      wordsCount: 300,
      fileName: "temp.txt",
      fileSize: 600,
      tags: [],
      chapters: [{ title: "Bab 1", content: "Isi sementara" }],
    };

    const res = await saveOfflineNovel(tempPayload, true);
    expect(res.success).toBe(true);

    const deleted = await deleteOfflineNovel(res.novelId);
    expect(deleted).toBe(true);

    const detailAfter = await getOfflineNovelDetail(res.novelId);
    expect(detailAfter).toBeNull();

    const chAfter = await getOfflineChapterContent(res.novelId, 1);
    expect(chAfter).toBeNull();
  });
});
