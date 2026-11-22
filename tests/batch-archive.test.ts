import { describe, it, expect } from "bun:test";
import * as fflate from "fflate";
import {
  cleanTitleFromFilename,
  extractArchiveFiles,
  parseExtractedNovelFile,
  analyzeBatchNovelWithAI,
  BatchParsedNovel,
} from "../src/lib/batchArchiveProcessor";

describe("Batch Archive Processing (.zip / .rar)", () => {
  it("should cleanly format title from raw filename", () => {
    expect(cleanTitleFromFilename("[RAW] Supreme_Magus.txt")).toBe("Supreme Magus");
    expect(cleanTitleFromFilename("martial_world_ep1.txt")).toBe("martial world ep1");
    expect(cleanTitleFromFilename("[Fanqie] My_Novel.epub")).toBe("My Novel");
    expect(cleanTitleFromFilename("simple.txt")).toBe("simple");
  });

  it("should extract only .epub and .txt novel files from a zip archive", async () => {
    // Construct in-memory zip archive with various files
    const zipArchive = fflate.zipSync({
      "novel1.txt": fflate.strToU8("Chapter 1: The Beginning\nParagraph one.\n\nChapter 2: The Journey\nParagraph two."),
      "subfolder/novel2.txt": fflate.strToU8("Bab 1: Awal Mula\nParagraf satu.\n\nBab 2: Petualangan\nParagraf dua."),
      "ignored_image.png": new Uint8Array([1, 2, 3, 4]),
      "ignored_doc.pdf": new Uint8Array([5, 6, 7, 8]),
      "__MACOSX/._novel1.txt": new Uint8Array([0, 0]),
    });

    const extracted = await extractArchiveFiles(zipArchive.buffer as ArrayBuffer, "batch_novels.zip");

    expect(extracted.length).toBe(2);
    expect(extracted.map((e) => e.name).sort()).toEqual(["novel1.txt", "novel2.txt"]);
  });

  it("should parse an extracted txt novel into chapters, metadata, and AI sampleText", async () => {
    const txtContent = "Chapter 1: The Awakening\nOnce upon a time in a distant realm.\n\nChapter 2: The Trial\nA grand battle commenced.";
    const file = {
      name: "Supreme_Magus.txt",
      data: fflate.strToU8(txtContent),
      size: txtContent.length,
    };

    const parsed = await parseExtractedNovelFile(file, "Action");

    expect(parsed.title).toBe("Supreme Magus");
    expect(parsed.format).toBe("txt");
    expect(parsed.genre).toBe("Action");
    expect(parsed.chapters.length).toBe(2);
    expect(parsed.chapters[0].title).toContain("Chapter 1");
    expect(parsed.chapters[1].title).toContain("Chapter 2");
    expect(parsed.wordsCount).toBeGreaterThan(10);
    expect(parsed.sampleText).toContain("Chapter 1");
    expect(parsed.aiAnalyzed).toBe(false);
  });

  it("should throw a descriptive error when unsupported archive format is provided", async () => {
    expect(async () => {
      await extractArchiveFiles(new ArrayBuffer(10), "invalid.7z");
    }).toThrow("Format arsip tidak didukung");
  });

  it("should analyze a batch novel using AI or graceful fallback", async () => {
    const dummyNovel: BatchParsedNovel = {
      id: "batch-test-1",
      fileName: "reborn_as_a_dragon.txt",
      fileSize: 1024,
      format: "txt",
      title: "Reborn As A Dragon",
      author: "Unknown Author",
      genre: "Fantasy",
      tags: ["Fantasy", "TXT", "Batch Upload"],
      chapters: [
        { title: "Chapter 1", content: "He awoke in a deep ancient cave as a great silver dragon.", wordCount: 12 },
      ],
      chaptersCount: 1,
      wordsCount: 12,
      status: "pending",
      sampleText: "He awoke in a deep ancient cave as a great silver dragon.",
    };

    // Analyze with empty API key should gracefully fall back to ready state without crashing
    const result = await analyzeBatchNovelWithAI(dummyNovel, {
      apiKey: "",
      provider: "gemini",
    });

    expect(result).toBeDefined();
    expect(result.id).toBe("batch-test-1");
    expect(result.status).toBe("ready");
  });

  it("should extract both beginning and ending excerpts in sampleText for AI status determination", async () => {
    const multiChapterText =
      "Bab 1: Permulaan\nLi Ming memulai latihannya di kaki gunung.\n\n" +
      "Bab 2: Pertengahan\nPerjalanan panjang memakan waktu bertahun-tahun.\n\n" +
      "Bab 100: Epilog Akhir (Tamat)\nAkhirnya kedamaian kembali ke seluruh benua. Li Ming tersenyum dan hidup bahagia selamanya. Tamat.";

    const file = {
      name: "Legend_Li_Ming.txt",
      data: fflate.strToU8(multiChapterText),
      size: multiChapterText.length,
    };

    const parsed = await parseExtractedNovelFile(file, "Fantasy");

    expect(parsed.sampleText).toContain("[BAGIAN AWAL NASKAH]");
    expect(parsed.sampleText).toContain("Bab 1");
    expect(parsed.sampleText).toContain("[BAGIAN AKHIR / BAB PENUTUP]");
    expect(parsed.sampleText).toContain("Bab 100");
    expect(parsed.publicationStatus).toBe("Completed");
  });
});
