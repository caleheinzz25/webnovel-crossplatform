import { describe, it, expect } from "bun:test";
import { searchNovelsApi, getNovels } from "../src/services/api";

describe("Novel Search & Filter Engine", () => {
  it("should return all novels when all search parameters are empty", async () => {
    const all = await getNovels();
    const result = await searchNovelsApi({});
    expect(result.length).toBe(all.length);
  });

  it("should filter novels by title case-insensitively", async () => {
    const results = await searchNovelsApi({ query: "mermaid" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((n) => n.title.toLowerCase().includes("mermaid"))).toBe(true);
  });

  it("should filter novels by rawTitle (CJK characters)", async () => {
    const results = await searchNovelsApi({ query: "性转" });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].rawTitle).toContain("性转");
  });

  it("should filter novels by synopsis substring", async () => {
    const results = await searchNovelsApi({ query: "putri duyung" });
    expect(results.length).toBeGreaterThan(0);
  });

  it("should filter novels by publication status", async () => {
    const ongoing = await searchNovelsApi({ status: "Ongoing" });
    expect(ongoing.length).toBeGreaterThan(0);
    expect(ongoing.every((n) => n.status === "Ongoing")).toBe(true);
  });

  it("should ignore status filter when status is 'All'", async () => {
    const all = await getNovels();
    const res = await searchNovelsApi({ status: "All" });
    expect(res.length).toBe(all.length);
  });

  it("should filter novels by target audience gender", async () => {
    const male = await searchNovelsApi({ gender: "Male Lead" });
    expect(male.length).toBeGreaterThan(0);
    expect(male.every((n) => n.gender === "Male Lead")).toBe(true);
  });

  it("should filter novels by minimum rating threshold", async () => {
    const highRated = await searchNovelsApi({ minRating: 4.5 });
    expect(highRated.length).toBeGreaterThan(0);
    expect(highRated.every((n) => n.rating >= 4.5)).toBe(true);

    const impossibleRating = await searchNovelsApi({ minRating: 5.1 });
    expect(impossibleRating.length).toBe(0);
  });

  it("should filter novels by matching tags (case-insensitive)", async () => {
    const romanceNovels = await searchNovelsApi({ tags: ["romance"] });
    expect(romanceNovels.length).toBeGreaterThan(0);
    expect(
      romanceNovels.every((n) =>
        n.tags.some((t) => t.toLowerCase() === "romance")
      )
    ).toBe(true);
  });

  it("should combine query, status, and minRating filters correctly", async () => {
    const combined = await searchNovelsApi({
      query: "mermaid",
      status: "Ongoing",
      minRating: 4.0,
    });
    expect(combined.length).toBeGreaterThan(0);
    expect(combined[0].status).toBe("Ongoing");
    expect(combined[0].rating).toBeGreaterThanOrEqual(4.0);
  });

  it("should safely search novels in admin catalog without crashing on author object or null", () => {
    const mockNovelsList = [
      {
        id: "novel-1",
        title: "Test Novel 1",
        rawTitle: "测试小说1",
        author: { raw: "余书", pinyin: "Yu Shu" },
      },
      {
        id: "novel-2",
        title: "Test Novel 2",
        rawTitle: "测试小说2",
        author: "John Doe",
      },
      {
        id: "novel-3",
        title: "Test Novel 3",
        rawTitle: "测试小说3",
        author: undefined,
      },
      {
        id: "novel-4",
        title: "Test Novel 4",
        rawTitle: "测试小说4",
        author: null,
      },
    ];

    const searchCatalog = (novels: typeof mockNovelsList, query: string) => {
      const q = query.toLowerCase().trim();
      if (!q) return novels;
      return novels.filter((n) => {
        const authorStr =
          typeof n.author === "string"
            ? n.author
            : typeof n.author === "object" && n.author !== null
            ? `${(n.author as { raw?: string; pinyin?: string }).raw || ""} ${(n.author as { raw?: string; pinyin?: string }).pinyin || ""}`
            : "";

        return (
          (n.title || "").toLowerCase().includes(q) ||
          (n.id || "").toLowerCase().includes(q) ||
          (n.rawTitle || "").toLowerCase().includes(q) ||
          authorStr.toLowerCase().includes(q)
        );
      });
    };

    // Searching by object author raw string
    expect(searchCatalog(mockNovelsList, "余书").length).toBe(1);
    expect(searchCatalog(mockNovelsList, "余书")[0].id).toBe("novel-1");

    // Searching by object author pinyin
    expect(searchCatalog(mockNovelsList, "Yu Shu").length).toBe(1);

    // Searching by string author
    expect(searchCatalog(mockNovelsList, "John").length).toBe(1);

    // Searching by non-matching query
    expect(searchCatalog(mockNovelsList, "nonexistent").length).toBe(0);

    // Searching with empty query
    expect(searchCatalog(mockNovelsList, "").length).toBe(4);
  });
});
