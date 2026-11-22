import { describe, it, expect } from "bun:test";
import {
  countWords,
  buildChapterRegex,
  splitNovelIntoChapters,
  formatTitleFromFilename,
  HeadingPreset,
} from "../src/lib/textProcessor";

describe("Text Processor — countWords", () => {
  it("should return 0 for empty string or null/undefined", () => {
    expect(countWords("")).toBe(0);
    expect(countWords(null as any)).toBe(0);
    expect(countWords(undefined as any)).toBe(0);
  });

  it("should return 0 for whitespace-only text", () => {
    expect(countWords("   \t  \n  \r\n  ")).toBe(0);
  });

  it("should count Latin words accurately", () => {
    expect(countWords("Hello world")).toBe(2);
    expect(countWords("The quick brown fox jumps over the lazy dog.")).toBe(9);
    expect(countWords("  Multiple   spaces   between   words  ")).toBe(4);
  });

  it("should count each CJK character as 1 word", () => {
    // 5 Chinese characters
    expect(countWords("穿成六零娇")).toBe(5);
    // 4 Japanese Hiragana/Katakana characters
    expect(countWords("こんにちは")).toBe(5);
    // 3 Korean Hangul characters
    expect(countWords("안녕하세요")).toBe(5);
  });

  it("should count mixed CJK and Latin words accurately", () => {
    // "Chapter 1" (2 latin words) + "穿成六零" (4 Chinese characters) = 6 words
    expect(countWords("Chapter 1 穿成六零")).toBe(6);
    // "Bab 1: 勇闯香江" -> "Bab", "1:" (2 words) + 4 Chinese chars = 6 words
    expect(countWords("Bab 1: 勇闯香江")).toBe(6);
  });

  it("should count alphanumeric strings as Latin words", () => {
    expect(countWords("100 200 300 items")).toBe(4);
  });
});

describe("Text Processor — buildChapterRegex Presets", () => {
  it("should match Chinese chapter headings with 'chinese' preset", () => {
    const regex = buildChapterRegex("chinese");
    const sample = "\n第1章 初入修真界\n第十章 筑基圆满\n尾声";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches).toContain("第1章 初入修真界");
    expect(matches).toContain("第十章 筑基圆满");
    expect(matches).toContain("尾声");
  });

  it("should match Japanese chapter headings with 'japanese' preset", () => {
    const regex = buildChapterRegex("japanese");
    const sample = "\n第1話 異世界転生\nプロローグ\n第2幕 決戦";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches).toContain("第1話 異世界転生");
    expect(matches).toContain("プロローグ");
    expect(matches).toContain("第2幕 決戦");
  });

  it("should match Korean chapter headings with 'korean' preset", () => {
    const regex = buildChapterRegex("korean");
    const sample = "\n제1화 새로운 시작\n프롤로그\nEP. 2 각성";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches).toContain("제1화 새로운 시작");
    expect(matches).toContain("프롤로그");
    expect(matches).toContain("EP. 2 각성");
  });

  it("should match Episode markers with 'episode' preset", () => {
    const regex = buildChapterRegex("episode");
    const sample = "\nEP.1 Awakening\n[Episode 2] The Journey Begins\nEp-3 Return";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it("should match Indonesian chapter headings with 'indonesian' preset", () => {
    const regex = buildChapterRegex("indonesian");
    const sample = "\nProlog\nBab 1 Awal Perjalanan\nBAB 2 Pertemuan Misterius\nEpilog";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches).toContain("Prolog");
    expect(matches).toContain("Bab 1 Awal Perjalanan");
    expect(matches).toContain("BAB 2 Pertemuan Misterius");
    expect(matches).toContain("Epilog");
  });

  it("should match English chapter headings with 'english' preset", () => {
    const regex = buildChapterRegex("english");
    const sample = "\nPrologue\nChapter 1 The Beginning\nCHAPTER 2 The Descent\nInterlude\nEpilogue";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches).toContain("Prologue");
    expect(matches).toContain("Chapter 1 The Beginning");
    expect(matches).toContain("CHAPTER 2 The Descent");
    expect(matches).toContain("Interlude");
    expect(matches).toContain("Epilogue");
  });

  it("should match Numeric chapter markers with 'numeric' preset", () => {
    const regex = buildChapterRegex("numeric");
    const sample = "\n1. Introduction\n2. The Secret\nIII. Awakening";
    const matches = [...sample.matchAll(regex)].map((m) => m[1].trim());
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it("should handle custom regex pattern safely", () => {
    const validRegex = buildChapterRegex("custom", "Bagian \\d+");
    const sample = "\nBagian 1: Pembuka\nBagian 2: Inti";
    const matches = [...sample.matchAll(validRegex)].map((m) => m[1].trim());
    expect(matches).toContain("Bagian 1: Pembuka");
    expect(matches).toContain("Bagian 2: Inti");
  });

  it("should escape special characters in invalid custom regex safely", () => {
    const brokenPattern = "[Unclosed bracket";
    expect(() => buildChapterRegex("custom", brokenPattern)).not.toThrow();
  });

  it("should match international headings with 'auto' preset", () => {
    const autoRegex = buildChapterRegex("auto");
    const sample = "\nChapter 1 English\nBab 2 Indonesia\n第3章 Chinese\n제4화 Korean";
    const matches = [...sample.matchAll(autoRegex)].map((m) => m[1].trim());
    expect(matches.length).toBe(4);
  });
});

describe("Text Processor — splitNovelIntoChapters", () => {
  it("should return empty array for empty string", () => {
    expect(splitNovelIntoChapters("")).toEqual([]);
    expect(splitNovelIntoChapters("   \n\n  ")).toEqual([]);
  });

  it("should extract prologue if text precedes the first chapter heading", () => {
    const text = `Ini adalah kata pengantar dari penulis sebelum cerita dimulai.
    
Chapter 1: A New Dawn
Hari itu matahari terbit perlahan di ufuk timur.

Chapter 2: The Path
Dia melangkah ke depan tanpa ragu.`;

    const chapters = splitNovelIntoChapters(text, 2000, false, "english");
    expect(chapters.length).toBe(3);
    expect(chapters[0].title).toBe("Prologue / Pengantar");
    expect(chapters[0].content).toContain("kata pengantar dari penulis");
    expect(chapters[1].title).toBe("Chapter 1: A New Dawn");
    expect(chapters[2].title).toBe("Chapter 2: The Path");
  });

  it("should split chapters by heading without prologue if starting with chapter 1", () => {
    const text = `Chapter 1: The Start
Baris pertama cerita.

Chapter 2: The Second
Baris kedua cerita.`;

    const chapters = splitNovelIntoChapters(text, 2000, false, "english");
    expect(chapters.length).toBe(2);
    expect(chapters[0].title).toBe("Chapter 1: The Start");
    expect(chapters[1].title).toBe("Chapter 2: The Second");
  });

  it("should correctly calculate wordCount for each processed chapter", () => {
    const text = `Chapter 1: One
One two three four five.

Chapter 2: Two
Six seven eight nine ten.`;

    const chapters = splitNovelIntoChapters(text, 2000, false, "english");
    expect(chapters.length).toBe(2);
    expect(chapters[0].wordCount).toBeGreaterThan(0);
    expect(chapters[1].wordCount).toBeGreaterThan(0);
  });

  it("should fall back to word count split if less than 2 headings are found", () => {
    const longParagraph = "Kata ".repeat(300);
    const text = `Just random text without chapter headings.\n\n${longParagraph}\n\n${longParagraph}`;

    const chapters = splitNovelIntoChapters(text, 200, false, "auto");
    expect(chapters.length).toBeGreaterThan(1);
    expect(chapters[0].title).toBe("Chapter 1");
    expect(chapters[1].title).toBe("Chapter 2");
  });

  it("should force word split when forceWordSplit is true even if headings exist", () => {
    const text = `Chapter 1: First
${"Kata ".repeat(150)}

Chapter 2: Second
${"Kata ".repeat(150)}`;

    const chapters = splitNovelIntoChapters(text, 100, true, "english");
    expect(chapters.length).toBeGreaterThanOrEqual(2);
    expect(chapters[0].title).toBe("Chapter 1");
  });

  it("should normalize Windows CRLF (\\r\\n) to Unix LF (\\n)", () => {
    const text = "Chapter 1: Windows\r\nBaris pertama.\r\n\r\nChapter 2: End\r\nBaris akhir.";
    const chapters = splitNovelIntoChapters(text, 2000, false, "english");
    expect(chapters.length).toBe(2);
    expect(chapters[0].content).not.toContain("\r");
  });
});

describe("Text Processor — formatTitleFromFilename", () => {
  it("should extract clean title from bracketed prefix and file extensions", () => {
    expect(formatTitleFromFilename("[RAW] Teman Sekamar Saya Berubah Menjadi Gadis Duyung.txt")).toBe(
      "Teman Sekamar Saya Berubah Menjadi Gadis Duyung"
    );
    expect(formatTitleFromFilename("[Fanqie] Lord of the Mysteries.epub")).toBe(
      "Lord of the Mysteries"
    );
    expect(formatTitleFromFilename("【精校】诡秘之主.txt")).toBe("诡秘之主");
  });

  it("should strip bracketed suffixes and chapter ranges", () => {
    expect(formatTitleFromFilename("Solo Leveling [Completed].epub")).toBe("Solo Leveling");
    expect(formatTitleFromFilename("Shadow Slave (Ch. 1-1800).txt")).toBe("Shadow Slave");
    expect(formatTitleFromFilename("Supreme Magus (1~1000) [Tamat].txt")).toBe("Supreme Magus");
    expect(formatTitleFromFilename("Martial World 【完结】.txt")).toBe("Martial World");
  });

  it("should clean underscores and kebab-case into natural title casing", () => {
    expect(formatTitleFromFilename("gadis_hantu_berbaju_merah_kembali.txt")).toBe(
      "Gadis Hantu Berbaju Merah Kembali"
    );
    expect(formatTitleFromFilename("the-legendary-mechanic.epub")).toBe(
      "The Legendary Mechanic"
    );
    expect(formatTitleFromFilename("OVERPOWERED SWORDMASTER.txt")).toBe(
      "Overpowered Swordmaster"
    );
  });

  it("should strip author name if separated by ' - '", () => {
    expect(formatTitleFromFilename("Martial Peak - Momo.txt")).toBe("Martial Peak");
    expect(formatTitleFromFilename("诡秘之主 - 爱潜水的乌贼.txt")).toBe("诡秘之主");
  });

  it("should return fallback for empty or whitespace-only filenames", () => {
    expect(formatTitleFromFilename("")).toBe("Untitled Novel");
    expect(formatTitleFromFilename("   ")).toBe("Untitled Novel");
  });
});
