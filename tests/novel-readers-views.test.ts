import { describe, it, expect } from "bun:test";
import { recordNovelReadingApi } from "../src/services/api";

describe("Unique Novel Reader & View Tracking", () => {
  const testNovelId = "test-unique-reader-novel-" + Date.now();

  it("should increment readers on first read by a user", async () => {
    // Simulate first read
    const result1 = await recordNovelReadingApi(testNovelId, 1);
    expect(result1.readers).toBeGreaterThanOrEqual(1);
    const initialReaders = result1.readers;

    // Simulate same user reading again (chapter 2)
    const result2 = await recordNovelReadingApi(testNovelId, 2);
    // Reader count MUST NOT increment for the same user
    expect(result2.readers).toBe(initialReaders);

    // Simulate same user refreshing / reading again
    const result3 = await recordNovelReadingApi(testNovelId, 1);
    expect(result3.readers).toBe(initialReaders);
  });

  it("should never duplicate reader count for the same user across multiple chapters", async () => {
    const novelId = "test-dedup-novel-" + Date.now();
    const firstRead = await recordNovelReadingApi(novelId, 1);
    const expectedReaderCount = firstRead.readers;

    for (let ch = 2; ch <= 10; ch++) {
      const readResult = await recordNovelReadingApi(novelId, ch);
      expect(readResult.readers).toBe(expectedReaderCount);
    }
  });
});
