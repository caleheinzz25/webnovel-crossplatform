import { describe, it, expect } from "bun:test";
import { calculateLevelFromXp } from "./levels-and-roles.test";
import { addReadingXpApi, getUserProfileApi } from "../src/services/api";

describe("XP Level Boundary & Transition Rigorous Testing", () => {
  it("should enforce exact boundary at 1,999 XP (Lv 1) to 2,000 XP (Lv 2)", () => {
    const at1999 = calculateLevelFromXp(1999, "Member");
    expect(at1999.level).toBe(1);
    expect(at1999.xpToNext).toBe(2000);

    const at2000 = calculateLevelFromXp(2000, "Member");
    expect(at2000.level).toBe(2);
    expect(at2000.xpToNext).toBe(5000);
  });

  it("should enforce exact boundary at 4,999 XP (Lv 2) to 5,000 XP (Lv 3)", () => {
    const at4999 = calculateLevelFromXp(4999, "Member");
    expect(at4999.level).toBe(2);
    expect(at4999.xpToNext).toBe(5000);

    const at5000 = calculateLevelFromXp(5000, "Member");
    expect(at5000.level).toBe(3);
    expect(at5000.xpToNext).toBe(5000);
  });

  it("should award +1 XP per chapter read via addReadingXpApi", async () => {
    const initial = await getUserProfileApi();
    const updated = await addReadingXpApi("my-roommate-turned-into-a-mermaid-girl", 1);
    expect(updated.xp).toBe(initial.xp + 1);
    expect(updated.chaptersRead).toBe(initial.chaptersRead + 1);
  });

  it("should keep Admin at max level 3 regardless of XP value", () => {
    expect(calculateLevelFromXp(0, "Admin").level).toBe(3);
    expect(calculateLevelFromXp(1999, "Admin").level).toBe(3);
    expect(calculateLevelFromXp(4999, "Admin").level).toBe(3);
    expect(calculateLevelFromXp(5000, "Admin").level).toBe(3);
  });

  it("should defensively handle zero or negative XP gracefully", () => {
    const zero = calculateLevelFromXp(0, "Member");
    expect(zero.level).toBe(1);

    const negative = calculateLevelFromXp(-100, "Member");
    expect(negative.level).toBe(1);
  });

  it("should simulate progression over thousands of chapter reads", () => {
    let xp = 0;
    let level = 1;

    // Simulate reading 2,000 chapters
    xp += 2000;
    let res = calculateLevelFromXp(xp, "Member");
    expect(res.level).toBe(2);

    // Simulate reading another 3,000 chapters
    xp += 3000; // total 5000
    res = calculateLevelFromXp(xp, "Member");
    expect(res.level).toBe(3);
  });
});
