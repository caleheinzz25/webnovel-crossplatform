import { describe, it, expect } from "bun:test";

export function calculateLevelFromXp(xp: number, role: string): { level: number; xpToNext: number } {
  if (role.toLowerCase() === "admin") {
    return { level: 3, xpToNext: 5000 };
  }
  if (xp < 2000) {
    return { level: 1, xpToNext: 2000 };
  } else if (xp < 5000) {
    return { level: 2, xpToNext: 5000 };
  } else {
    return { level: 3, xpToNext: 5000 };
  }
}

describe("Level & Role Progression System", () => {
  it("should calculate Level 1 for 0 - 1,999 XP", () => {
    expect(calculateLevelFromXp(0, "Member")).toEqual({ level: 1, xpToNext: 2000 });
    expect(calculateLevelFromXp(1420, "Supporter VIP")).toEqual({ level: 1, xpToNext: 2000 });
    expect(calculateLevelFromXp(1999, "Member")).toEqual({ level: 1, xpToNext: 2000 });
  });

  it("should calculate Level 2 for 2,000 - 4,999 XP", () => {
    expect(calculateLevelFromXp(2000, "Member")).toEqual({ level: 2, xpToNext: 5000 });
    expect(calculateLevelFromXp(3500, "Supporter VIP")).toEqual({ level: 2, xpToNext: 5000 });
    expect(calculateLevelFromXp(4999, "Member")).toEqual({ level: 2, xpToNext: 5000 });
  });

  it("should calculate Level 3 for 5,000+ XP (Max Level 3 Cap)", () => {
    expect(calculateLevelFromXp(5000, "Member")).toEqual({ level: 3, xpToNext: 5000 });
    expect(calculateLevelFromXp(9999, "Elder")).toEqual({ level: 3, xpToNext: 5000 });
  });

  it("should enforce fixed Max Level 3 for Admin regardless of XP", () => {
    expect(calculateLevelFromXp(0, "Admin")).toEqual({ level: 3, xpToNext: 5000 });
    expect(calculateLevelFromXp(150, "admin")).toEqual({ level: 3, xpToNext: 5000 });
    expect(calculateLevelFromXp(999999, "ADMIN")).toEqual({ level: 3, xpToNext: 5000 });
  });

  it("should gate Novel Release Voting to Level 2 and above", () => {
    const canVote = (level: number, role: string) => level >= 2 || role.toLowerCase() === "admin";
    expect(canVote(1, "Member")).toBe(false);
    expect(canVote(2, "Member")).toBe(true);
    expect(canVote(3, "Member")).toBe(true);
    expect(canVote(1, "Admin")).toBe(true);
  });

  it("should gate Novel Uploading to Level 2 and above", () => {
    const canUpload = (level: number, role: string) => level >= 2 || role.toLowerCase() === "admin";
    expect(canUpload(1, "Member")).toBe(false);
    expect(canUpload(2, "Member")).toBe(true);
    expect(canUpload(3, "Member")).toBe(true);
    expect(canUpload(1, "Admin")).toBe(true);
  });

  it("should enforce 1 upload per week (7-day cooldown)", () => {
    const checkWeeklyCooldown = (lastUploadDaysAgo: number | null): boolean => {
      if (lastUploadDaysAgo === null) return true;
      return lastUploadDaysAgo >= 7;
    };

    expect(checkWeeklyCooldown(null)).toBe(true); // never uploaded
    expect(checkWeeklyCooldown(0)).toBe(false); // uploaded today
    expect(checkWeeklyCooldown(3)).toBe(false); // uploaded 3 days ago
    expect(checkWeeklyCooldown(6)).toBe(false); // uploaded 6 days ago
    expect(checkWeeklyCooldown(7)).toBe(true); // 7 days passed
    expect(checkWeeklyCooldown(14)).toBe(true); // 14 days passed
  });

  it("should gate Community Edit, Lore Edit, and Tags Edit to Level 3 and above", () => {
    const canEdit = (level: number, role: string) => level >= 3 || role.toLowerCase() === "admin";
    expect(canEdit(1, "Member")).toBe(false);
    expect(canEdit(2, "Member")).toBe(false);
    expect(canEdit(3, "Member")).toBe(true);
    expect(canEdit(1, "Admin")).toBe(true);
  });
});
