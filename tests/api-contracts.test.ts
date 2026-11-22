import { describe, it, expect } from "bun:test";
import {
  getNovels,
  getNovelDetail,
  searchNovelsApi,
  getReadersChoiceApi,
  getTopSpendersApi,
  getRecentChaptersApi,
  getChapterContentApi,
  getLibraryNovels,
  addToLibraryApi,
  getVoteCandidatesApi,
  getNovelRequestsApi,
  getCommunityPostsApi,
  getUserProfileApi,
  getReaderSettingsApi,
  addReadingXpApi,
  editNovelLoreApi,
} from "../src/services/api";

describe("Frontend API Contracts & Fallbacks", () => {
  it("should fetch novels list with complete attributes", async () => {
    const novels = await getNovels();
    expect(Array.isArray(novels)).toBe(true);
    expect(novels.length).toBeGreaterThan(0);

    const first = novels[0];
    expect(first).toHaveProperty("id");
    expect(first).toHaveProperty("title");
    expect(first).toHaveProperty("cover");
    expect(first).toHaveProperty("rating");
    expect(typeof first.rating).toBe("number");
  }, 15000);

  it("should fetch specific novel detail", async () => {
    const detail = await getNovelDetail("my-roommate-turned-into-a-mermaid-girl");
    expect(detail).toBeDefined();
    expect(detail.id).toBe("my-roommate-turned-into-a-mermaid-girl");
    expect(detail.chapters).toBeGreaterThan(0);
  });

  it("should search novels by query", async () => {
    const results = await searchNovelsApi({ query: "mermaid" });
    expect(Array.isArray(results)).toBe(true);
    expect(results.some((n) => n.title.toLowerCase().includes("mermaid"))).toBe(true);
  });

  it("should fetch user profile with level and role", async () => {
    const profile = await getUserProfileApi();
    expect(profile).toBeDefined();
    expect(profile).toHaveProperty("username");
    expect(profile).toHaveProperty("level");
    expect(profile).toHaveProperty("xp");
    expect(profile).toHaveProperty("role");
  });

  it("should simulate reading XP award", async () => {
    const updated = await addReadingXpApi("my-roommate-turned-into-a-mermaid-girl", 1);
    expect(updated).toBeDefined();
    expect(updated.xp).toBeGreaterThan(0);
    expect(updated.chaptersRead).toBeGreaterThan(0);
  });

  it("should fetch chapter content with paragraphs", async () => {
    const chapter = await getChapterContentApi("my-roommate-turned-into-a-mermaid-girl", 1);
    expect(chapter).toBeDefined();
    expect(chapter.chapterNumber).toBe(1);
    expect(Array.isArray(chapter.paragraphs)).toBe(true);
    expect(chapter.paragraphs.length).toBeGreaterThan(0);
  });

  it("should fetch and manage library novels", async () => {
    const library = await getLibraryNovels();
    expect(Array.isArray(library)).toBe(true);

    const added = await addToLibraryApi("my-roommate-turned-into-a-mermaid-girl", "Reading");
    expect(added).toBeDefined();
    expect(added.id).toBe("my-roommate-turned-into-a-mermaid-girl");
  });

  it("should fetch vote candidates", async () => {
    const candidates = await getVoteCandidatesApi();
    expect(Array.isArray(candidates)).toBe(true);
  });

  it("should fetch community posts", async () => {
    const posts = await getCommunityPostsApi();
    expect(Array.isArray(posts)).toBe(true);
  });

  it("should fetch novel requests", async () => {
    const requests = await getNovelRequestsApi();
    expect(Array.isArray(requests)).toBe(true);
    expect(requests.length).toBeGreaterThanOrEqual(0);
  });

  it("should check novel upload eligibility", async () => {
    const { checkNovelUploadEligibilityApi } = await import("../src/services/api");
    const eligibility = await checkNovelUploadEligibilityApi();
    expect(eligibility).toBeDefined();
    expect(typeof eligibility.canUpload).toBe("boolean");
    expect(eligibility.levelRequired).toBe(2);
  });

  it("should submit a novel upload payload", async () => {
    const { submitNovelUploadApi } = await import("../src/services/api");
    const { supabase } = await import("../src/lib/supabase");
    const submission = await submitNovelUploadApi({
      title: "The Heavenly Realm Chronicles",
      rawTitle: "天域纪元",
      author: "Test Author",
      genre: "Xianxia",
      tags: ["Cultivation", "Action"],
      chaptersCount: 15,
      wordsCount: 30000,
      fileName: "novel.txt",
      fileSize: 45000,
    });
    expect(submission).toBeDefined();
    expect(submission.title).toBe("The Heavenly Realm Chronicles");
    expect(submission.status).toBe("Pending Approval");
    expect(submission.chaptersCount).toBe(15);

    // Clean up test submission so production database stays pristine
    if (supabase && submission.id) {
      await supabase.from("novel_submissions").delete().eq("id", submission.id);
    }
  });

  it("should review novel submissions as admin", async () => {
    const { reviewNovelSubmissionApi } = await import("../src/services/api");
    const reviewed = await reviewNovelSubmissionApi("sub-12345", "approve", "Approved by staff");
    expect(reviewed).toBeDefined();
    expect(reviewed.status).toBe("Approved");
  });
});
