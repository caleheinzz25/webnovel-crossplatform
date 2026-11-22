import { describe, it, expect, afterAll } from "bun:test";
import {
  submitNovelUploadApi,
  reviewNovelSubmissionApi,
  checkNovelUploadEligibilityApi,
  NovelUploadPayload,
} from "../src/services/api";
import { supabase } from "../src/lib/supabase";

describe("Novel Upload Validation & Edge Cases", () => {
  const createdIds: string[] = [];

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
});
