import { describe, it, expect, beforeEach, mock } from "bun:test";
import {
  parseAIJsonResponse,
  analyzeNovelWithOpenRouter,
  OPENROUTER_MODEL,
  NovelAnalysisResult,
} from "../src/services/openrouter";

describe("OpenRouter Novel Analysis Integration (particle-ai/particle-1:free)", () => {
  it("should parse direct JSON string without markdown correctly", () => {
    const raw = JSON.stringify({
      suggestedTitle: "The Celestial Sovereign",
      primaryGenre: "Xianxia",
      subGenres: ["Action", "Cultivation World"],
      tags: ["Overpowered MC", "Martial Arts"],
      synopsis: "Chen Feng terbangun di dunia fana...",
      characters: [
        { name: "Chen Feng", role: "Protagonis Utama", description: "Reinkarnasi sang kaisar langit" },
      ],
      targetAudience: "Shounen",
      contentRating: "Remaja (13+)",
      sourceLanguage: "Mandarin (Raw)",
    });

    const parsed = parseAIJsonResponse(raw);
    expect(parsed.suggestedTitle).toBe("The Celestial Sovereign");
    expect(parsed.primaryGenre).toBe("Xianxia");
    expect(parsed.characters.length).toBe(1);
  });

  it("should strip markdown code fences (```json ... ```) gracefully", () => {
    const raw = "```json\n" + JSON.stringify({
      suggestedTitle: "Solo Leveling Reborn",
      primaryGenre: "LitRPG / GameLit",
      subGenres: ["Dungeon Crawler"],
      tags: ["System / Status Screen"],
      synopsis: "Sebuah gate terbuka...",
      characters: [],
      targetAudience: "Shounen",
      contentRating: "Semua Umur",
      sourceLanguage: "Korean (Raw)",
    }) + "\n```";

    const parsed = parseAIJsonResponse(raw);
    expect(parsed.suggestedTitle).toBe("Solo Leveling Reborn");
    expect(parsed.primaryGenre).toBe("LitRPG / GameLit");
  });

  it("should reject empty or missing API key with clear error", async () => {
    await expect(
      analyzeNovelWithOpenRouter({
        apiKey: "",
        sampleText: "Bab 1: Permulaan...",
      })
    ).rejects.toThrow("OpenRouter API Key belum dimasukkan");
  });

  it("should reject empty sample text with clear error", async () => {
    await expect(
      analyzeNovelWithOpenRouter({
        apiKey: "sk-or-v1-fakekey",
        sampleText: "   ",
      })
    ).rejects.toThrow("Naskah novel kosong");
  });

  it("should execute POST to OpenRouter with particle-ai/particle-1:free and return normalized result", async () => {
    const mockApiResponse = {
      id: "gen-12345",
      choices: [
        {
          message: {
            content: JSON.stringify({
              suggestedTitle: "Immortal Swordsman of Qingyun",
              rawTitle: "青云剑仙",
              author: "Gu Zhen Ren",
              primaryGenre: "Xianxia",
              subGenres: ["Eastern Fantasy", "Sword & Sorcery"],
              tags: ["Cultivation", "Overpowered MC", "Sword Dao"],
              synopsis: "Kisah seorang pendekar pedang yang menembus sembilan surga.",
              characters: [
                {
                  name: "Ye Chen",
                  role: "Protagonis Utama (MC)",
                  description: "Pemuda yatim piatu dengan pedang kuno.",
                },
                {
                  name: "Elder Liu",
                  role: "Mentor",
                  description: "Tetua sekte pedang Qingyun.",
                },
              ],
              targetAudience: "Shounen",
              contentRating: "Remaja (13+)",
              sourceLanguage: "Mandarin (Raw)",
              worldLore: "Dunia kultivasi dengan 9 ranah alam fana menuju alam keabadian.",
            }),
          },
        },
      ],
    };

    // Spy on global fetch
    const originalFetch = globalThis.fetch;
    let interceptedUrl = "";
    let interceptedOptions: any = null;

    globalThis.fetch = async (url: any, options: any) => {
      interceptedUrl = String(url);
      interceptedOptions = options;
      return new Response(JSON.stringify(mockApiResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    try {
      const result = await analyzeNovelWithOpenRouter({
        apiKey: "sk-or-v1-testkey123",
        sampleText: "Bab 1: Puncak Qingyun berkabut tebal. Ye Chen memegang pedangnya.",
        fileName: "qingyun_raw.txt",
        availableGenres: ["Xianxia", "Fantasy"],
        availableTags: ["Cultivation", "Overpowered MC"],
      });

      expect(interceptedUrl).toBe("https://openrouter.ai/api/v1/chat/completions");
      expect(interceptedOptions.method).toBe("POST");
      expect(interceptedOptions.headers["Authorization"]).toBe("Bearer sk-or-v1-testkey123");

      const body = JSON.parse(interceptedOptions.body);
      expect(body.model).toBe(OPENROUTER_MODEL);
      expect(body.model).toBe("particle-ai/particle-1:free");

      expect(result.suggestedTitle).toBe("Immortal Swordsman of Qingyun");
      expect(result.rawTitle).toBe("青云剑仙");
      expect(result.author).toBe("Gu Zhen Ren");
      expect(result.primaryGenre).toBe("Xianxia");
      expect(result.subGenres).toContain("Eastern Fantasy");
      expect(result.tags).toContain("Cultivation");
      expect(result.characters.length).toBe(2);
      expect(result.characters[0].name).toBe("Ye Chen");
      expect(result.targetAudience).toBe("Shounen");
      expect(result.contentRating).toBe("Remaja (13+)");
      expect(result.worldLore).toContain("Dunia kultivasi");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should handle 401 Unauthorized from OpenRouter gracefully", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(JSON.stringify({ error: { message: "Invalid API Key" } }), {
        status: 401,
      });
    };

    try {
      await expect(
        analyzeNovelWithOpenRouter({
          apiKey: "invalid-key",
          sampleText: "Sample chapter content...",
        })
      ).rejects.toThrow("OpenRouter API Key tidak valid (401 Unauthorized)");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should automatically failover to secondary free model when encountering 429 Rate Limit", async () => {
    const originalFetch = globalThis.fetch;
    const attemptedModels: string[] = [];

    globalThis.fetch = async (_url: any, options: any) => {
      const body = JSON.parse(options.body);
      attemptedModels.push(body.model);

      if (body.model === "particle-ai/particle-1:free") {
        // Simulate 429 Rate Limit on particle-ai
        return new Response(JSON.stringify({ error: { message: "Rate limit exceeded (429)" } }), {
          status: 429,
        });
      }

      // Fallback model succeeds
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  suggestedTitle: "The Heavenly Sovereign",
                  primaryGenre: "Xianxia",
                  subGenres: ["Action"],
                  tags: ["Cultivation"],
                  synopsis: "Sinopsis berhasil via failover...",
                  characters: [],
                  targetAudience: "Shounen",
                  contentRating: "Semua Umur",
                  sourceLanguage: "Mandarin (Raw)",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    try {
      const result = await analyzeNovelWithOpenRouter({
        apiKey: "sk-or-v1-testkey123",
        sampleText: "Bab 1: Permulaan kisah sang pendekar di alam fana.",
        fileName: "failover_test.txt",
      });

      expect(attemptedModels.length).toBeGreaterThanOrEqual(2);
      expect(attemptedModels[0]).toBe("particle-ai/particle-1:free");
      expect(result.suggestedTitle).toBe("The Heavenly Sovereign");
      expect(result.usedModel).not.toBe("particle-ai/particle-1:free");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should persist and retrieve openrouter_api_key in user profile database", async () => {
    // Provide a mocked localStorage for test runtime
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) || null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    };

    const { updateUserOpenRouterKeyApi, getUserProfileApi } = await import("../src/services/api");

    const testKey = "sk-or-v1-global-database-test-key-99999";
    const updated = await updateUserOpenRouterKeyApi(testKey);
    expect(updated.openrouterApiKey).toBe(testKey);

    const retrieved = await getUserProfileApi();
    expect(retrieved.openrouterApiKey).toBe(testKey);
  }, 15000);

  it("should analyze novel using Google Gemini via analyzeNovelUniversal", async () => {
    const originalFetch = globalThis.fetch;
    const mockGeminiResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  suggestedTitle: "Ascension of the Star God",
                  rawTitle: "星神飞升",
                  author: "I Eat Tomatoes",
                  primaryGenre: "Xianxia",
                  subGenres: ["Eastern Fantasy", "Adventure"],
                  tags: ["Cultivation", "God MC", "Ancient Relic"],
                  synopsis: "Chen Feng mengarungi bintang-bintang untuk mencapai takhta dewa tertinggi.",
                  characters: [
                    {
                      name: "Chen Feng",
                      role: "Protagonis Utama",
                      description: "Pewaris cincin dewa bintang.",
                    },
                  ],
                  targetAudience: "Shounen",
                  contentRating: "Remaja (13+)",
                  sourceLanguage: "Mandarin (Raw)",
                  worldLore: "Kekaisaran Bintang sembilan lapis.",
                }),
              },
            ],
          },
        },
      ],
    };

    let requestedUrl = "";
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      requestedUrl = String(url);
      return new Response(JSON.stringify(mockGeminiResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as any;

    try {
      const { analyzeNovelUniversal } = await import("../src/services/openrouter");
      const result = await analyzeNovelUniversal({
        provider: "gemini",
        apiKey: "AIzaSyFakeGeminiTestKey123",
        sampleText: "Bab 1: Bintang jatuh di padang rumput hijau.",
        fileName: "star_god.txt",
      });

      expect(requestedUrl).toContain("generativelanguage.googleapis.com");
      expect(result.suggestedTitle).toBe("Ascension of the Star God");
      expect(result.usedProvider).toBe("Google Gemini");
      expect(result.characters.length).toBe(1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should analyze novel using DeepSeek via analyzeNovelUniversal", async () => {
    const originalFetch = globalThis.fetch;
    const mockDeepSeekResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              suggestedTitle: "Lord of Mystery & Shadows",
              rawTitle: "诡秘之主",
              author: "Cuttlefish That Loves Diving",
              primaryGenre: "Mystery / Thriller",
              subGenres: ["Supernatural", "Steampunk"],
              tags: ["Secret Organization", "Tarot Club"],
              synopsis: "Klein terbangun di era revolusi industri penuh misteri magis.",
              characters: [
                {
                  name: "Klein Moretti",
                  role: "Protagonis Utama",
                  description: "Transmigran pemegang kartu The Fool.",
                },
              ],
              targetAudience: "Seinen",
              contentRating: "Dewasa (17+)",
              sourceLanguage: "Mandarin (Raw)",
              worldLore: "Dunia berlatar era Victorian dengan 22 jalur sekte Beyonder.",
            }),
          },
        },
      ],
    };

    let requestedUrl = "";
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      requestedUrl = String(url);
      return new Response(JSON.stringify(mockDeepSeekResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as any;

    try {
      const { analyzeNovelUniversal } = await import("../src/services/openrouter");
      const result = await analyzeNovelUniversal({
        provider: "deepseek",
        apiKey: "sk-deepseek-test-key-12345",
        sampleText: "Bab 1: Jam saku kuno berdetak di malam berkabut.",
        fileName: "mystery.txt",
      });

      expect(requestedUrl).toContain("api.deepseek.com");
      expect(result.suggestedTitle).toBe("Lord of Mystery & Shadows");
      expect(result.usedProvider).toBe("DeepSeek");
      expect(result.characters[0].name).toBe("Klein Moretti");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should persist multi-provider AI settings (gemini, deepseek, ai_provider) in user profile database", async () => {
    const { updateUserAiSettingsApi, getUserProfileApi } = await import("../src/services/api");

    const updated = await updateUserAiSettingsApi({
      provider: "gemini",
      geminiApiKey: "AIzaSy-Test-Gemini-Key-999",
      deepseekApiKey: "sk-test-deepseek-key-888",
    });

    expect(updated.aiProvider).toBe("gemini");
    expect(updated.geminiApiKey).toBe("AIzaSy-Test-Gemini-Key-999");
    expect(updated.deepseekApiKey).toBe("sk-test-deepseek-key-888");

    const profile = await getUserProfileApi();
    expect(profile.aiProvider).toBe("gemini");
    expect(profile.geminiApiKey).toBe("AIzaSy-Test-Gemini-Key-999");
    expect(profile.deepseekApiKey).toBe("sk-test-deepseek-key-888");
  }, 15000);

  it("should determine whether a novel is Ongoing or Completed with reason", async () => {
    const originalFetch = globalThis.fetch;
    const mockCompletedResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              suggestedTitle: "The End of the Realm",
              primaryGenre: "Fantasy",
              subGenres: ["Action"],
              tags: ["Completed", "Finale"],
              synopsis: "Cerita telah berakhir dengan damai.",
              characters: [],
              targetAudience: "Shounen",
              contentRating: "Semua Umur",
              sourceLanguage: "Mandarin (Raw)",
              publicationStatus: "Completed",
              statusReason: "Bab penutup memuat epilog akhir cerita dan ucapan terima kasih dari pengarang.",
            }),
          },
        },
      ],
    };

    globalThis.fetch = (async () => {
      return new Response(JSON.stringify(mockCompletedResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as any;

    try {
      const { analyzeNovelUniversal } = await import("../src/services/openrouter");
      const result = await analyzeNovelUniversal({
        provider: "deepseek",
        apiKey: "sk-mock-key",
        sampleText: "Bab 200: Epilog Akhir. Seluruh perang berakhir. Tamat.",
        fileName: "complete_story.txt",
      });

      expect(result.publicationStatus).toBe("Completed");
      expect(result.statusReason).toContain("epilog");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
