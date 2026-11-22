export interface ProcessedChapter {
  title: string;
  content: string;
  wordCount: number;
}

export type HeadingPreset =
  | "auto"
  | "chinese"
  | "japanese"
  | "korean"
  | "episode"
  | "cjk"
  | "indonesian"
  | "english"
  | "numeric"
  | "custom";

/**
 * Count words in a text string.
 * Supports CJK (Chinese, Japanese, Korean) characters and Latin/spaced words.
 */
export function countWords(text: string): number {
  if (!text) return 0;
  const cjkMatches = text.match(
    /[\u4e00-\u9fa5\u3400-\u4dbf\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/g,
  );
  const cjkCount = cjkMatches ? cjkMatches.length : 0;

  const nonCjkText = text.replace(
    /[\u4e00-\u9fa5\u3400-\u4dbf\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/g,
    " ",
  );
  const latinWords = nonCjkText
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;

  return cjkCount + latinWords;
}

/**
 * Builds chapter regex pattern based on preset or custom regex.
 */
export function buildChapterRegex(
  preset: HeadingPreset = "auto",
  customPattern: string = "",
): RegExp {
  if (preset === "custom" && customPattern.trim()) {
    try {
      const pattern = customPattern.trim();
      return new RegExp(`(?:^|\\n)[ \\t]*(${pattern}[^\\n]*)`, "gi");
    } catch {
      const escaped = customPattern
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?:^|\\n)[ \\t]*(${escaped}[^\\n]*)`, "gi");
    }
  }

  if (preset === "chinese") {
    return /(?:^|\n)[ \t]*((?:第\s*[0-9１-９零〇一二三四五六七八九十百千万]+\s*[章回节卷集部篇折]|(?:序章|终章|尾声|番外|后记|前言|楔子|引子))[^\n]*)/gi;
  }

  if (preset === "japanese") {
    return /(?:^|\n)[ \t]*((?:第\s*[0-9１-９零〇一二三四五六七八九十百千万]+\s*[話话章幕節巻篇]|(?:[0-9１-９]+|[零〇一二三四五六七八九十]+)\s*[話话]|(?:プロローグ|エピローグ|幕間|あとがき|序章|終章))[^\n]*)/gi;
  }

  if (preset === "episode") {
    return /(?:^|\n)[ \t]*([\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?[^\n]*)/gi;
  }

  if (preset === "korean") {
    return /(?:^|\n)[ \t]*((?:[\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?|(?:제\s*[0-9]+\s*[화장편부회]|[0-9]+\s*[화장편부회])(?:[.:\s-]|$)|(?:프롤로그|에필로그|외전|후기|서막))[^\n]*)/gi;
  }

  if (preset === "cjk") {
    return /(?:^|\n)[ \t]*((?:[\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?|(?:(?:제\s*[0-9]+\s*[화장편부회]|[0-9]+\s*[화장편부회])(?:[.:\s-]|$)|(?:第\s*[0-9１-９零〇一二三四五六七八九十百千万]+\s*[章回节卷集部话話幕篇折]|(?:[0-9１-９]+|[零〇一二三四五六七八九十]+)\s*[話话])|(?:프롤로그|에필로그|외전|후기|서막|プロローグ|エピローグ|幕間|あとがき|序章|終章|终章|尾声|番外|后记|前言|楔子|引子)))[^\n]*)/gi;
  }

  if (preset === "indonesian") {
    return /(?:^|\n)[ \t]*((?:[\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?|(?:(?:Bab|BAB|Bagian|BAGIAN)\s+(?:[0-9IVXLCDM]+|Satu|Dua|Tiga|Empat|Lima)|(?:Prolog|PROLOG|Epilog|EPILOG)))[^\n]*)/gi;
  }

  if (preset === "english") {
    return /(?:^|\n)[ \t]*((?:[\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?|(?:(?:Chapter|CHAPTER|Ch\.|Ch|Part|PART|Book|BOOK|Volume|VOLUME|Vol\.|Act|ACT|Section|SECTION)\s+(?:[0-9IVXLCDM]+|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)|(?:Prologue|PROLOGUE|Epilogue|EPILOGUE|Interlude|INTERLUDE|Afterword)))[^\n]*)/gi;
  }

  if (preset === "numeric") {
    return /(?:^|\n)[ \t]*((?:[0-9]{1,4}|[IVXLCDM]+)[.、\-:：\s][^\n]*)/gi;
  }

  // Auto preset covering all common web novel formats
  return /(?:^|\n)[ \t]*((?:[\[(【<〔]?\s*(?:EP|Ep|ep|EPISODE|Episode|episode)\.?\s*[-_:：]?\s*[0-9]+[\])】>〕]?|(?:제\s*[0-9]+\s*[화장편부회]|[0-9]+\s*[화장편부회])(?:[.:\s-]|$)|(?:第\s*[0-9１-９零〇一二三四五六七八九十百千万]+\s*[章回节卷集部话話幕篇折]|(?:[0-9１-９]+|[零〇一二三四五六七八九十]+)\s*[話话])|(?:Chapter|CHAPTER|Ch\.|Ch|Bab|BAB|Bagian|BAGIAN|Part|PART|Book|BOOK|Volume|VOLUME|Vol\.|Act|ACT|Section|SECTION)\s+(?:[0-9IVXLCDM]+|[零〇一二三四五六七八九十百千万]+|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)|(?:프롤로그|에필로그|외전|후기|서막|プロローグ|エピローグ|幕間|あとがき|Prologue|PROLOGUE|Prolog|PROLOG|Epilogue|EPILOGUE|Epilog|EPILOG|Interlude|INTERLUDE|Afterword|序章|終章|终章|尾声|番外|后记|前言|楔子|引子))[^\n]*)/gi;
}

/**
 * Split text into chapters based on headings or word count.
 */
export function splitNovelIntoChapters(
  text: string,
  wordsPerChapter: number = 2000,
  forceWordSplit: boolean = false,
  headingPreset: HeadingPreset = "auto",
  customPattern: string = "",
): ProcessedChapter[] {
  const normalizedText = text.replace(/\r\n/g, "\n").trim();
  if (!normalizedText) {
    return [];
  }

  const chapterRegex = buildChapterRegex(headingPreset, customPattern);
  const matches = [...normalizedText.matchAll(chapterRegex)];

  if (!forceWordSplit && matches.length >= 2) {
    const chapters: ProcessedChapter[] = [];

    const firstMatch = matches[0];
    const firstMatchStart =
      firstMatch.index! + (firstMatch[0].startsWith("\n") ? 1 : 0);
    const prologue = normalizedText.slice(0, firstMatchStart).trim();

    if (prologue.length > 0) {
      chapters.push({
        title: "Prologue / Pengantar",
        content: prologue,
        wordCount: countWords(prologue),
      });
    }

    for (let i = 0; i < matches.length; i++) {
      const title = matches[i][1].trim();
      const startIndex =
        matches[i].index! + (matches[i][0].startsWith("\n") ? 1 : 0);
      const endIndex =
        i + 1 < matches.length
          ? matches[i + 1].index! + (matches[i + 1][0].startsWith("\n") ? 1 : 0)
          : normalizedText.length;
      const content = normalizedText.slice(startIndex, endIndex).trim();

      chapters.push({
        title,
        content,
        wordCount: countWords(content),
      });
    }

    return chapters;
  }

  // Fallback: split by words per chapter
  const paragraphs = normalizedText.split(/\n/);
  const chapters: ProcessedChapter[] = [];
  let currentParagraphs: string[] = [];
  let currentWordCount = 0;

  for (let i = 0; i < paragraphs.length; i++) {
    const paragraph = paragraphs[i];
    const paragraphWordCount = countWords(paragraph);

    if (
      currentWordCount + paragraphWordCount > wordsPerChapter &&
      currentParagraphs.length > 0
    ) {
      chapters.push({
        title: `Chapter ${chapters.length + 1}`,
        content: currentParagraphs.join("\n"),
        wordCount: currentWordCount,
      });

      currentParagraphs = [];
      currentWordCount = 0;
    }

    currentParagraphs.push(paragraph);
    currentWordCount += paragraphWordCount;
  }

  if (currentParagraphs.length > 0) {
    chapters.push({
      title: `Chapter ${chapters.length + 1}`,
      content: currentParagraphs.join("\n"),
      wordCount: currentWordCount,
    });
  }

  return chapters;
}

/**
 * Automatically formats and cleans a human-readable novel title from a filename.
 * Removes file extensions, brackets/tags ([RAW], [Fanqie], 【完结】, etc.),
 * chapter ranges, author suffixes, cleans underscores/hyphens, and formats casing cleanly.
 */
export function formatTitleFromFilename(
  fileName: string,
  options?: { capitalize?: boolean }
): string {
  if (!fileName || !fileName.trim()) return "Untitled Novel";

  let name = fileName.trim();

  // 1. Remove file extensions (.txt, .epub, .zip, .rar, etc.)
  name = name.replace(/\.[a-zA-Z0-9]{2,5}$/i, "");

  // 2. Remove common bracketed prefixes like [RAW], [Fanqie], [MTL], [EPUB], [TXT], 【精校】, (RAW), etc.
  name = name.replace(/^(\[[^\]]+\]|【[^】]+】|\([^\)]+\)|（[^）]+）)\s*/g, "");

  // 3. Remove common bracketed suffixes like [Completed], 【完结】, [Tamat], [1-500], (Ch. 1-200), (1~500), etc.
  const suffixRegex = /\s*(\[[^\]]*(completed|tamat|end|finale|full|完结|全本|全|精校|校对|\d+)[^\]]*\]|【[^】]*(completed|tamat|end|finale|full|完结|全本|全|精校|校对|\d+)[^】]*】|\([^)]*(ch\.?|\d+[-~]\d+|tamat|completed|end)[^)]*\)|（[^）]*(ch\.?|\d+[-~]\d+|完结|全本)[^）]*）)\s*$/gi;
  while (suffixRegex.test(name)) {
    name = name.replace(suffixRegex, "");
  }

  // 4. If author or site is separated by " - " (e.g. "Martial Peak - Momo" or "My Novel - Webnovel")
  if (name.includes(" - ")) {
    const parts = name.split(" - ");
    if (parts.length >= 2 && parts[0].trim().length > 1) {
      name = parts[0].trim();
    }
  }

  // 5. Replace underscores and dots with spaces
  name = name.replace(/[_\.]/g, " ");
  // If no spaces exist and dashes are used as word separators (e.g. "gadis-hantu-berbaju-merah")
  if (!name.includes(" ") && name.includes("-")) {
    name = name.replace(/-/g, " ");
  }

  // 6. Normalize multiple spaces
  name = name.replace(/\s+/g, " ").trim();

  // 7. Smart Title Case if all uppercase or all lowercase
  const shouldCapitalize = options?.capitalize !== false;
  if (shouldCapitalize) {
    const isAllUpper = name === name.toUpperCase() && /[a-zA-Z]/.test(name);
    const isAllLower = name === name.toLowerCase() && /[a-zA-Z]/.test(name);
    // Don't format CJK-only titles
    const hasCjk = /[\u4e00-\u9fa5\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af]/.test(name);

    if (!hasCjk && (isAllUpper || isAllLower)) {
      const minorWords = new Set([
        "a", "an", "the", "and", "but", "or", "for", "nor", "on", "at", "to", "from",
        "by", "with", "in", "of", "di", "ke", "dari", "dan", "atau", "yang"
      ]);
      name = name
        .toLowerCase()
        .split(" ")
        .map((word, idx) => {
          if (!word) return "";
          if (idx > 0 && minorWords.has(word)) return word;
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(" ");
    }
  }

  return name || "Untitled Novel";
}
