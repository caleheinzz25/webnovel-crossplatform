import { describe, it, expect } from "bun:test";
import {
  getLibraryNovels,
  addToLibraryApi,
  getLibraryFoldersApi,
  addLibraryFolderApi,
  updateLibraryFolderApi,
  updateLibraryProgressApi,
  removeFromLibraryApi,
} from "../src/services/api";

describe("Library State & Folder Management", () => {
  it("should retrieve library novels as an array", async () => {
    const library = await getLibraryNovels();
    expect(Array.isArray(library)).toBe(true);
  }, 15000);

  it("should add a novel to the library with a specified folder", async () => {
    const added = await addToLibraryApi("my-roommate-turned-into-a-mermaid-girl", "Reading");
    expect(added).toBeDefined();
    expect(added.id).toBe("my-roommate-turned-into-a-mermaid-girl");
    expect(added.folder).toBe("Reading");
    expect(added.title).toBeDefined();
    expect(typeof added.currentChapter).toBe("number");
    expect(typeof added.totalChapters).toBe("number");
  }, 15000);

  it("should allow adding novel to 'Read Later' or 'Completed' folder", async () => {
    const readLater = await addToLibraryApi("my-roommate-turned-into-a-mermaid-girl", "Read Later");
    expect(readLater.folder).toBe("Read Later");

    const completed = await addToLibraryApi("my-roommate-turned-into-a-mermaid-girl", "Completed");
    expect(completed.folder).toBe("Completed");
  }, 15000);

  it("should update a novel folder to a new folder", async () => {
    const updated = await updateLibraryFolderApi("my-roommate-turned-into-a-mermaid-girl", "Favorites");
    expect(updated).toBeDefined();
    expect(updated.folder).toBe("Favorites");
  }, 15000);

  it("should retrieve standard library folders", async () => {
    const folders = await getLibraryFoldersApi();
    expect(Array.isArray(folders)).toBe(true);
    expect(folders).toContain("Reading");
    expect(folders).toContain("Read Later");
    expect(folders).toContain("Completed");
  });

  it("should allow adding a custom library folder", async () => {
    const folders = await addLibraryFolderApi("Cultivation");
    expect(folders).toContain("Cultivation");
  });

  it("should update reading progress for a novel and reflect the new chapter", async () => {
    const updated = await updateLibraryProgressApi("the-red-clothed-ghost-girl-returns-a-gender-bent-magical-life", 7);
    expect(updated).toBeDefined();
    expect(updated.currentChapter).toBe(7);

    const library = await getLibraryNovels();
    const novelInLib = library.find((n) => n.id === "the-red-clothed-ghost-girl-returns-a-gender-bent-magical-life");
    expect(novelInLib).toBeDefined();
    expect(novelInLib?.currentChapter).toBeGreaterThanOrEqual(7);
  }, 15000);

  it("should automatically add unadded novel to library with reading progress when updated", async () => {
    const updated = await updateLibraryProgressApi("unadded-test-novel-xyz", 3);
    expect(updated).toBeDefined();
    expect(updated.currentChapter).toBe(3);
    expect(updated.folder).toBe("Reading");
  }, 15000);

  it("should remove a novel from library safely", async () => {
    // Add first to ensure existence
    await addToLibraryApi("unadded-test-novel-xyz", "Trash");
    const result = await removeFromLibraryApi("unadded-test-novel-xyz");
    expect(typeof result).toBe("boolean");
  }, 15000);

  it("should display offline SQLite novels in library and allow reading progress and folder updates", async () => {
    const { saveOfflineNovel } = await import("../src/services/sqliteService");
    const novelPayload = {
      title: "Novel Offline Eksklusif User " + Date.now(),
      author: "Penulis Lokal",
      synopsis: "Sinopsis novel offline yang tersimpan di SQLite lokal.",
      cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c",
      genre: "Fantasy",
      tags: ["Offline", "SQLite", "Private"],
      status: "Ongoing" as const,
      gender: "Male" as const,
      chapters: [
        {
          chapterNumber: 1,
          title: "Bab 1: Permulaan Rahasia",
          content: "Ini adalah paragraf pertama bab satu rahasia.",
        },
        {
          chapterNumber: 2,
          title: "Bab 2: Petualangan Berlanjut",
          content: "Ini adalah paragraf bab dua.",
        },
      ],
    };

    const saved = await saveOfflineNovel(novelPayload);
    expect(saved.success).toBe(true);
    expect(saved.novelId).toBeDefined();
    expect(saved.novelId.startsWith("offline-")).toBe(true);

    // 1. Should appear in library novels list
    const library = await getLibraryNovels();
    const offlineItem = library.find((n) => n.id === saved.novelId);
    expect(offlineItem).toBeDefined();
    expect(offlineItem?.title).toBe(novelPayload.title);
    expect(offlineItem?.lastReadAt).toBe("Offline (SQLite)");

    // 2. Should allow updating reading progress
    const progressUpdated = await updateLibraryProgressApi(saved.novelId, 2);
    expect(progressUpdated.currentChapter).toBe(2);

    // 3. Should allow updating folder
    const folderUpdated = await updateLibraryFolderApi(saved.novelId, "Completed");
    expect(folderUpdated.folder).toBe("Completed");

    // 4. Should remove cleanly from library and SQLite
    const removed = await removeFromLibraryApi(saved.novelId);
    expect(removed).toBe(true);

    const afterRemove = await getLibraryNovels();
    expect(afterRemove.find((n) => n.id === saved.novelId)).toBeUndefined();
  }, 15000);
});
