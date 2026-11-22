import { describe, expect, it } from "bun:test";
import {
  detectSourceLanguage,
  translateNovelParagraphs,
  clearTranslationCache,
  SUPPORTED_LANGUAGES,
  getLanguageByCode,
} from "../src/lib/translationService";

describe("Translation Service & Language Detection", () => {
  it("should detect Chinese Hanzi source language accurately", () => {
    const text = "李志强只是一个普通的大学生，在失去双亲后独立生活。";
    expect(detectSourceLanguage(text)).toBe("zh-CN");
  });

  it("should detect Japanese Hiragana/Katakana source language accurately", () => {
    const text = "こんにちは、世界！ 这是ライトノベルのテストです。";
    expect(detectSourceLanguage(text)).toBe("ja");
  });

  it("should detect Korean Hangul source language accurately", () => {
    const text = "안녕하세요, 웹소설 번역 테스트입니다.";
    expect(detectSourceLanguage(text)).toBe("ko");
  });

  it("should detect Russian Cyrillic source language accurately", () => {
    const text = "Привет, это тестовый перевод веб-новеллы.";
    expect(detectSourceLanguage(text)).toBe("ru");
  });

  it("should detect Indonesian language accurately", () => {
    const text = "Ini adalah bab pertama dan permulaan yang baru.";
    expect(detectSourceLanguage(text)).toBe("id");
  });

  it("should detect English for western text", () => {
    const text = "The ancient sovereign opened his eyes after ten thousand years of slumber.";
    expect(detectSourceLanguage(text)).toBe("en");
  });

  it("should return original paragraphs immediately when target language is 'original'", async () => {
    const paras = ["第1章 觉醒", "这是一个全新的开始。"];
    const result = await translateNovelParagraphs(paras, "original");
    expect(result).toEqual(paras);
  });

  it("should return original paragraphs immediately if source matches target language", async () => {
    const paras = ["Bab 1 Kebangkitan", "Ini adalah permulaan yang baru di ibukota."];
    const result = await translateNovelParagraphs(paras, "id");
    expect(result).toEqual(paras);
  });

  it("should never return 'AUTO' IS AN INVALID SOURCE LANGUAGE error text", async () => {
    clearTranslationCache();
    // Simulate translation call with Chinese text
    const paras = ["李志强只是一个普通的大学生。"];
    const result = await translateNovelParagraphs(paras, "id", "test_cache");
    expect(result.length).toBe(1);
    expect(result[0]).not.toContain("INVALID SOURCE LANGUAGE");
    expect(result[0]).not.toContain("MYMEMORY WARNING");
  }, 15000);

  it("should support all required languages in UI", () => {
    expect(SUPPORTED_LANGUAGES.some((l) => l.code === "id")).toBe(true);
    expect(SUPPORTED_LANGUAGES.some((l) => l.code === "en")).toBe(true);
    expect(getLanguageByCode("id").name).toBe("Indonesia");
  });
});
