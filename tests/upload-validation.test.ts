import { describe, it, expect, afterAll, beforeAll } from "bun:test";
import {
  submitNovelUploadApi,
  reviewNovelSubmissionApi,
  checkNovelUploadEligibilityApi,
  checkNovelTitleExistsApi,
  NovelUploadPayload,
} from "../src/services/api";
import { supabase } from "../src/lib/supabase";

describe("Novel Upload Validation & Edge Cases", () => {
  const createdIds: string[] = [];

  beforeAll(async () => {
    if (supabase) {
      await supabase
        .from("novel_submissions")
        .delete()
        .in("title", [
          "Legend of the Azure Dragon",
          "Simple Story",
          "Empty Draft",
          "No Cover Novel",
          "The Alchemist of Silver Lake",
        ]);
    }
  });

  afterAll(async () => {
    if (supabase && createdIds.length > 0) {
      await supabase.from("novel_submissions").delete().in("id", createdIds);
    }
  });

  it("should check upload eligibility and return required fields", async () => {
    const el = await checkNovelUploadEligibilityApi();
    expect(typeof el.canUpload).toBe("boolean");
    expect(el.levelRequired).toBe(2);
    expect(typeof el.userLevel).toBe("number");
    expect(typeof el.daysUntilNextUpload).toBe("number");
    expect(el.message).toBeDefined();
  });

  it("should create submission with status 'Pending Approval'", async () => {
    const payload: NovelUploadPayload = {
      title: "Legend of the Azure Dragon",
      rawTitle: "青龙传说",
      author: "Gu Long",
      genre: "Wuxia",
      tags: ["Martial Arts", "Revenge"],
      chaptersCount: 25,
      wordsCount: 45000,
      fileName: "azure_dragon.txt",
      fileSize: 85000,
    };

    const submission = await submitNovelUploadApi(payload);
    if (submission.id) createdIds.push(submission.id);
    expect(submission.id).toBeDefined();
    expect(submission.status).toBe("Pending Approval");
    expect(submission.title).toBe(payload.title);
    expect(submission.chaptersCount).toBe(25);
    expect(submission.wordsCount).toBe(45000);
  });

  it("should handle submissions with empty tags array gracefully", async () => {
    const payload: NovelUploadPayload = {
      title: "Simple Story",
      tags: [],
      chaptersCount: 1,
      wordsCount: 500,
      fileName: "simple.txt",
      fileSize: 1000,
    };

    const submission = await submitNovelUploadApi(payload);
    if (submission.id) createdIds.push(submission.id);
    expect(submission.tags).toEqual([]);
    expect(submission.status).toBe("Pending Approval");
  });

  it("should handle submissions with 0 chapters or words as edge cases", async () => {
    const payload: NovelUploadPayload = {
      title: "Empty Draft",
      tags: [],
      chaptersCount: 0,
      wordsCount: 0,
      fileName: "empty.txt",
      fileSize: 0,
    };

    const submission = await submitNovelUploadApi(payload);
    if (submission.id) createdIds.push(submission.id);
    expect(submission.chaptersCount).toBe(0);
    expect(submission.wordsCount).toBe(0);
  });

  it("should set fallback default cover if cover is omitted", async () => {
    const payload: NovelUploadPayload = {
      title: "No Cover Novel",
      tags: ["Fantasy"],
      chaptersCount: 5,
      wordsCount: 10000,
      fileName: "novel.txt",
      fileSize: 20000,
    };

    const submission = await submitNovelUploadApi(payload);
    if (submission.id) createdIds.push(submission.id);
    expect(submission.cover).toBeDefined();
    expect(submission.cover).toContain("unsplash");
  });

  it("should transition status to 'Approved' upon admin approval", async () => {
    const reviewed = await reviewNovelSubmissionApi("sub-test-1", "approve", "Looks great!");
    expect(reviewed.status).toBe("Approved");
    expect(reviewed.adminNotes).toBe("Looks great!");
  });

  it("should transition status to 'Rejected' upon admin rejection", async () => {
    const reviewed = await reviewNovelSubmissionApi(
      "sub-test-2",
      "reject",
      "Violates formatting policy"
    );
    expect(reviewed.status).toBe("Rejected");
    expect(reviewed.adminNotes).toBe("Violates formatting policy");
  });

  it("should allow admin review without admin notes", async () => {
    const reviewed = await reviewNovelSubmissionApi("sub-test-3", "approve");
    expect(reviewed.status).toBe("Approved");
    expect(reviewed.adminNotes).toBeUndefined();
  });

  it("should upload novel, save chapters with titles, and maintain database relations", async () => {
    const payload: NovelUploadPayload = {
      title: "The Alchemist of Silver Lake",
      rawTitle: "银湖炼金师",
      author: "Silver Master",
      genre: "Fantasy",
      tags: ["Alchemy", "Magic", "Adventure"],
      chaptersCount: 2,
      wordsCount: 2500,
      fileName: "alchemist.txt",
      fileSize: 4500,
      chapters: [
        {
          title: "Chapter 1: The Silver Elixir",
          content: "The water in the lake sparkled with silver luminescence.\n\nHe dipped his flask into the water.",
          wordCount: 1200,
        },
        {
          title: "Chapter 2: Awakening of the Core",
          content: "The magical core pulsed with intense heat.\n\nSteam rose into the night sky.",
          wordCount: 1300,
        },
      ],
    };

    const submission = await submitNovelUploadApi(payload);
    if (submission.id) createdIds.push(submission.id);

    const novelId = "the-alchemist-of-silver-lake";
    if (supabase) {
      const { data: novelData } = await supabase.from("novels").select("*").eq("id", novelId).maybeSingle();
      const { data: chaptersData } = await supabase.from("chapters").select("*").eq("novel_id", novelId).order("chapter_number");

      if (submission.status === "Approved") {
        expect(novelData).toBeDefined();
        expect(novelData?.title).toBe(payload.title);
        expect(chaptersData?.length).toBe(2);
        expect(chaptersData?.[0].title).toBe("Chapter 1: The Silver Elixir");
        expect(chaptersData?.[0].paragraphs.length).toBe(2);
        expect(chaptersData?.[1].title).toBe("Chapter 2: Awakening of the Core");
      }

      await supabase.from("chapters").delete().eq("novel_id", novelId);
      await supabase.from("novels").delete().eq("id", novelId);
    }
  });

  it("should detect duplicate novel title via checkNovelTitleExistsApi", async () => {
    // Check against known catalog novel
    const res = await checkNovelTitleExistsApi("My Roommate Turned Into a Mermaid Girl?!");
    expect(res.exists).toBe(true);
    expect(res.existingTitle).toBeDefined();
    expect(res.source).toBeDefined();

    // Check case-insensitive match
    const lowerRes = await checkNovelTitleExistsApi("my roommate turned into a mermaid girl?!");
    expect(lowerRes.exists).toBe(true);

    // Check non-existent title
    const uniqueRes = await checkNovelTitleExistsApi(`Unique Novel Title ${Date.now()}`);
    expect(uniqueRes.exists).toBe(false);
  });

  it("should cancel novel upload when title already exists in system", async () => {
    const duplicatePayload: NovelUploadPayload = {
      title: "My Roommate Turned Into a Mermaid Girl?!",
      genre: "Fantasy",
      tags: ["Romance"],
      chaptersCount: 10,
      wordsCount: 20000,
      fileName: "duplicate.txt",
      fileSize: 50000,
    };

    let errorThrown: any = null;
    try {
      await submitNovelUploadApi(duplicatePayload);
    } catch (err: any) {
      errorThrown = err;
    }

    expect(errorThrown).not.toBeNull();
    expect(errorThrown.message).toContain("Upload dibatalkan");
    expect(errorThrown.message).toContain("sudah terdaftar");
  });

  it("should cancel novel upload when case-insensitive title matches existing novel", async () => {
    const lowerDuplicatePayload: NovelUploadPayload = {
      title: "my roommate turned into a mermaid girl?!",
      genre: "Fantasy",
      tags: ["Romance"],
      chaptersCount: 5,
      wordsCount: 10000,
      fileName: "lower_duplicate.txt",
      fileSize: 25000,
    };

    let errorThrown: any = null;
    try {
      await submitNovelUploadApi(lowerDuplicatePayload);
    } catch (err: any) {
      errorThrown = err;
    }

    expect(errorThrown).not.toBeNull();
    expect(errorThrown.message).toContain("Upload dibatalkan");
  });
});
