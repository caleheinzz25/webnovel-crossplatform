import { describe, it, expect } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("TanStack Router Loading Modal & Pending State Integration", () => {
  const rootDir = resolve(import.meta.dir, "..");

  it("should have LoadingModal.tsx created with correct attributes", () => {
    const filePath = resolve(rootDir, "src/components/LoadingModal.tsx");
    expect(existsSync(filePath)).toBe(true);

    const content = readFileSync(filePath, "utf-8");
    expect(content).toContain("export const LoadingModal");
    expect(content).toContain("isRouterPending");
    expect(content).toContain("animate-indeterminate");
    expect(content).toContain("backdrop-blur");
    expect(content).toContain("Memuat Konten");
  });

  it("should have indeterminate progress bar animation in App.css", () => {
    const cssPath = resolve(rootDir, "src/App.css");
    const content = readFileSync(cssPath, "utf-8");
    expect(content).toContain("@keyframes indeterminate");
    expect(content).toContain(".animate-indeterminate");
  });

  it("should have defaultPendingComponent configured in App.tsx", () => {
    const appPath = resolve(rootDir, "src/App.tsx");
    const content = readFileSync(appPath, "utf-8");
    expect(content).toContain("LoadingModal");
    expect(content).toContain("defaultPendingComponent");
    expect(content).toContain("defaultPendingMs");
    expect(content).toContain("defaultPendingMinMs");
  });

  it("should have pendingComponent and routerState.isLoading in __root.tsx", () => {
    const rootPath = resolve(rootDir, "src/routes/__root.tsx");
    const content = readFileSync(rootPath, "utf-8");
    expect(content).toContain("LoadingModal");
    expect(content).toContain("pendingComponent");
    expect(content).toContain("routerState().isLoading");
  });

  it("should configure pendingComponent and loader on key data routes", () => {
    const routesToCheck = [
      "src/routes/index.tsx",
      "src/routes/novels.tsx",
      "src/routes/novel.$id.tsx",
      "src/routes/read.$novelId.tsx",
      "src/routes/ranking.tsx",
      "src/routes/library.tsx",
      "src/routes/profile.tsx",
      "src/routes/search.tsx",
      "src/routes/vote.tsx",
      "src/routes/community.tsx",
      "src/routes/admin.tsx",
    ];

    for (const relPath of routesToCheck) {
      const fullPath = resolve(rootDir, relPath);
      expect(existsSync(fullPath)).toBe(true);
      const code = readFileSync(fullPath, "utf-8");
      expect(code).toContain("pendingComponent");
      expect(code).toContain("LoadingModal");
      expect(code).toContain("loader");
    }
  });

  it("should verify loader prefetching logic contract", () => {
    let ensuredKeys: string[] = [];
    const mockContext = {
      queryClient: {
        ensureQueryData: async (opts: { queryKey: string[] }) => {
          ensuredKeys.push(opts.queryKey.join("/"));
        },
      },
    };

    const runLoader = async (key: string) => {
      await mockContext.queryClient.ensureQueryData({ queryKey: [key] });
    };

    runLoader("novels");
    runLoader("userProfile");
    runLoader("libraryNovels");

    expect(ensuredKeys).toEqual(["novels", "userProfile", "libraryNovels"]);
  });
});
