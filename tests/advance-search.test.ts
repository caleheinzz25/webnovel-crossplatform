import { describe, it, expect } from "bun:test";
import { MOCK_NOVELS, Novel } from "../src/data/mockNovels";

describe("Advance Search & Filter Engine", () => {
  const normalizeTag = (t: string) => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  const filterNovels = (
    list: Novel[],
    opts: {
      query?: string;
      descOnly?: boolean;
      status?: string;
      releaseStatus?: string;
      chapterType?: "Chapter" | "Character";
      chapterBound?: "Min" | "Max";
      chapterCount?: string;
      minRating?: string;
      minReviews?: string;
      selectedGenres?: string[];
      genreLogic?: "AND" | "OR";
      selectedTag?: string;
      excludedTag?: string;
      sortBy?: string;
      sortOrder?: "Ascending" | "Descending";
    }
  ) => {
    const q = (opts.query || "").trim().toLowerCase();
    const isDescOnly = Boolean(opts.descOnly);

    const filtered = list.filter((novel) => {
      // 1. Text Query
      if (q) {
        const titleMatch = (novel.title || "").toLowerCase().includes(q);
        const rawMatch = (novel.rawTitle || "").toLowerCase().includes(q);
        const authorStr = (
          typeof novel.author === "string"
            ? novel.author
            : `${novel.author?.raw || ""} ${novel.author?.pinyin || ""}`
        ).toLowerCase();
        const authorMatch = authorStr.includes(q);
        const synopsisMatch = (novel.synopsis || "").toLowerCase().includes(q);
        const tagsMatch =
          (novel.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          (novel.genre || "").toLowerCase().includes(q);

        if (isDescOnly) {
          if (!synopsisMatch) return false;
        } else {
          if (!titleMatch && !rawMatch && !authorMatch && !synopsisMatch && !tagsMatch) {
            return false;
          }
        }
      }

      // 2. Status
      if (opts.status && opts.status !== "All") {
        if ((novel.status || "").toLowerCase() !== opts.status.toLowerCase()) {
          return false;
        }
      }

      // 3. Release Status
      if (opts.releaseStatus && opts.releaseStatus !== "All") {
        const isVoting =
          novel.status === "In Voting" ||
          (novel as any).releaseStatus === "In Voting" ||
          Boolean((novel as any).isVoting);
        if (opts.releaseStatus === "In Voting" && !isVoting) return false;
        if (opts.releaseStatus === "Released" && isVoting) return false;
      }

      // 4. Chapters & Length
      if (opts.chapterCount && opts.chapterCount !== "Any Chapters") {
        const threshold = parseInt(opts.chapterCount) || 0;
        const isMin = (opts.chapterBound || "Min") === "Min";
        if ((opts.chapterType || "Chapter") === "Chapter") {
          const chapters = novel.chapters || 0;
          if (isMin && chapters < threshold) return false;
          if (!isMin && chapters > threshold) return false;
        } else {
          const words = (novel as any).wordsCount || (novel.chapters || 0) * 2000;
          const wordThreshold = threshold * 1000;
          if (isMin && words < wordThreshold) return false;
          if (!isMin && words > wordThreshold) return false;
        }
      }

      // 5. Min Rating
      if (opts.minRating && opts.minRating !== "Any") {
        const rThreshold = parseFloat(opts.minRating);
        if (!isNaN(rThreshold) && (novel.rating || 0) < rThreshold) return false;
      }

      // 6. Min Reviews / Readers
      if (opts.minReviews && opts.minReviews !== "Any") {
        const revThreshold = parseInt(opts.minReviews) || 0;
        const count =
          (novel as any).reviewsCount ||
          novel.readers ||
          (typeof novel.views === "number" ? novel.views : parseInt(String(novel.views)) || 0);
        if (count < revThreshold) return false;
      }

      // Normalized tags
      const novelTags = [
        novel.genre || "",
        ...(novel.tags || []),
        novel.characters || "",
      ].map(normalizeTag);

      // 7. Genres
      if (opts.selectedGenres && opts.selectedGenres.length > 0) {
        const matchesGenre = (g: string) => {
          const target = normalizeTag(g);
          return novelTags.some((t) => t.includes(target) || target.includes(t));
        };

        if (opts.genreLogic === "AND") {
          const hasAll = opts.selectedGenres.every(matchesGenre);
          if (!hasAll) return false;
        } else {
          const hasAny = opts.selectedGenres.some(matchesGenre);
          if (!hasAny) return false;
        }
      }

      // 8. Tag
      if (opts.selectedTag) {
        const target = normalizeTag(opts.selectedTag);
        const hasTag = novelTags.some((t) => t.includes(target) || target.includes(t));
        if (!hasTag) return false;
      }

      // 9. Excluded Tag
      if (opts.excludedTag) {
        const target = normalizeTag(opts.excludedTag);
        const hasExcluded = novelTags.some((t) => t.includes(target) || target.includes(t));
        if (hasExcluded) return false;
      }

      return true;
    });

    // 10. Sorting
    const sortField = opts.sortBy || "Date Added";
    const sortOrder = opts.sortOrder || "Descending";

    return filtered.sort((a, b) => {
      let diff = 0;
      if (sortField === "Date Added") {
        const timeA = new Date((a as any).createdAt || a.addedDate || a.updatedAt || 0).getTime() || 0;
        const timeB = new Date((b as any).createdAt || b.addedDate || b.updatedAt || 0).getTime() || 0;
        diff = timeB - timeA;
      } else if (sortField === "Rating") {
        diff = (b.rating || 0) - (a.rating || 0);
      } else if (sortField === "Total Chapters") {
        diff = (b.chapters || 0) - (a.chapters || 0);
      } else if (sortField === "Readers") {
        const rA = a.readers || (typeof a.views === "number" ? a.views : parseInt(String(a.views)) || 0);
        const rB = b.readers || (typeof b.views === "number" ? b.views : parseInt(String(b.views)) || 0);
        diff = rB - rA;
      }
      return sortOrder === "Ascending" ? -diff : diff;
    });
  };

  const sampleNovels: Novel[] = [
    {
      id: "novel-1",
      title: "Lord of the Mysteries",
      rawTitle: "诡秘之主",
      cover: "https://example.com/cover1.jpg",
      status: "Completed",
      views: 120000,
      chapters: 1432,
      rating: 4.9,
      readers: 85000,
      characters: "Klein Moretti",
      gems: 5000,
      aiProgress: 100,
      gender: "Male",
      tags: ["Mystery", "Fantasy", "Steampunk", "Historical", "Action"],
      genre: "Fantasy",
      synopsis: "With the rising tide of steam power and machinery, who can come close to being a Beyonder? Shrouded in the fog of history and mysteries...",
      author: { raw: "爱潜水的乌贼", pinyin: "Cuttlefish That Loves Diving" },
      addedDate: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "novel-2",
      title: "Martial World",
      rawTitle: "武极天下",
      cover: "https://example.com/cover2.jpg",
      status: "Ongoing",
      views: 75000,
      chapters: 85,
      rating: 4.2,
      readers: 32000,
      characters: "Lin Ming",
      gems: 2100,
      aiProgress: 80,
      gender: "Male",
      tags: ["Martial Arts", "Action", "Cultivation", "Adventure"],
      genre: "Action",
      synopsis: "In the Divine Realm, countless legends clash. A young man sets out on a path of martial arts transcendence.",
      author: { raw: "蚕茧里的牛", pinyin: "Cocooned Cow" },
      addedDate: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "novel-3",
      title: "The Pampered Heiress",
      rawTitle: "豪门千金",
      cover: "https://example.com/cover3.jpg",
      status: "Completed",
      views: 45000,
      chapters: 45,
      rating: 3.8,
      readers: 15000,
      characters: "Gu Yan",
      gems: 900,
      aiProgress: 100,
      gender: "Female",
      tags: ["Romance", "Drama", "Slice of Life", "Tragedy"],
      genre: "Romance",
      synopsis: "Reborn into a wealthy merchant family in modern Hong Kong, seeking revenge against betrayal.",
      author: { raw: "月下独酌", pinyin: "Yue Xia" },
      addedDate: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
    },
  ];

  it("should filter novels by title, rawTitle, or author", () => {
    const results = filterNovels(sampleNovels, { query: "Lord" });
    expect(results.length).toBe(1);
    expect(results[0].title).toBe("Lord of the Mysteries");

    const cjkResults = filterNovels(sampleNovels, { query: "诡秘之主" });
    expect(cjkResults.length).toBe(1);

    const authorResults = filterNovels(sampleNovels, { query: "Cuttlefish" });
    expect(authorResults.length).toBe(1);
  });

  it("should filter strictly by description only when descOnly is true", () => {
    const descResults = filterNovels(sampleNovels, {
      query: "Beyonder",
      descOnly: true,
    });
    expect(descResults.length).toBe(1);
    expect(descResults[0].id).toBe("novel-1");

    const titleOnlyQuery = filterNovels(sampleNovels, {
      query: "Lord",
      descOnly: true,
    });
    expect(titleOnlyQuery.length).toBe(0);
  });

  it("should filter by publication status (Ongoing vs Completed)", () => {
    const ongoing = filterNovels(sampleNovels, { status: "Ongoing" });
    expect(ongoing.length).toBe(1);
    expect(ongoing[0].status).toBe("Ongoing");

    const completed = filterNovels(sampleNovels, { status: "Completed" });
    expect(completed.length).toBe(2);
    expect(completed.every((n) => n.status === "Completed")).toBe(true);
  });

  it("should filter by chapter count boundaries (Min & Max)", () => {
    const min100 = filterNovels(sampleNovels, {
      chapterType: "Chapter",
      chapterBound: "Min",
      chapterCount: "100+",
    });
    expect(min100.length).toBe(1);
    expect(min100[0].chapters).toBe(1432);

    const max100 = filterNovels(sampleNovels, {
      chapterType: "Chapter",
      chapterBound: "Max",
      chapterCount: "100+",
    });
    expect(max100.length).toBe(2);
    expect(max100.every((n) => n.chapters <= 100)).toBe(true);
  });

  it("should filter by minimum rating", () => {
    const highRated = filterNovels(sampleNovels, { minRating: "4.5" });
    expect(highRated.length).toBe(1);
    expect(highRated[0].rating).toBe(4.9);
  });

  it("should match hyphenated genres flexibly against spaced tags (e.g. Martial-Arts -> Martial Arts)", () => {
    const res = filterNovels(sampleNovels, {
      selectedGenres: ["Martial-Arts"],
      genreLogic: "OR",
    });
    expect(res.length).toBe(1);
    expect(res[0].id).toBe("novel-2");
  });

  it("should support AND logic across multiple selected genres", () => {
    const andResults = filterNovels(sampleNovels, {
      selectedGenres: ["Fantasy", "Mystery"],
      genreLogic: "AND",
    });
    expect(andResults.length).toBe(1);
    expect(andResults[0].id).toBe("novel-1");
  });

  it("should exclude novels containing excludedTag", () => {
    const excluded = filterNovels(sampleNovels, { excludedTag: "Tragedy" });
    expect(excluded.length).toBe(2);
    expect(excluded.every((n) => !n.tags.includes("Tragedy"))).toBe(true);
  });

  it("should sort novels by Rating descending and ascending", () => {
    const desc = filterNovels(sampleNovels, { sortBy: "Rating", sortOrder: "Descending" });
    for (let i = 0; i < desc.length - 1; i++) {
      expect(desc[i].rating).toBeGreaterThanOrEqual(desc[i + 1].rating);
    }

    const asc = filterNovels(sampleNovels, { sortBy: "Rating", sortOrder: "Ascending" });
    for (let i = 0; i < asc.length - 1; i++) {
      expect(asc[i].rating).toBeLessThanOrEqual(asc[i + 1].rating);
    }
  });

  it("should sort novels by Total Chapters", () => {
    const chaptersDesc = filterNovels(sampleNovels, {
      sortBy: "Total Chapters",
      sortOrder: "Descending",
    });
    expect(chaptersDesc[0].chapters).toBe(1432);
    expect(chaptersDesc[chaptersDesc.length - 1].chapters).toBe(45);
  });
});
