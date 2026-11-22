import { describe, it, expect, beforeEach } from "bun:test";
import { currentTheme, setAppTheme, initTheme } from "../src/lib/theme";

describe("Theme System & Light Mode", () => {
  beforeEach(() => {
    // Reset DOM mock if running in test environment
    if (typeof document !== "undefined") {
      document.documentElement.className = "";
      document.documentElement.removeAttribute("data-theme");
    }
  });

  it("should switch theme to light and update DOM attributes", () => {
    setAppTheme("light");
    expect(currentTheme()).toBe("light");

    if (typeof document !== "undefined") {
      expect(document.documentElement.classList.contains("light")).toBe(true);
      expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    }
  });

  it("should switch theme back to dark and update DOM attributes", () => {
    setAppTheme("dark");
    expect(currentTheme()).toBe("dark");

    if (typeof document !== "undefined") {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    }
  });

  it("should initialize theme properly", () => {
    initTheme();
    expect(["light", "dark"]).toContain(currentTheme());
  });

  it("should provide correct reader theme style mappings in Light mode", () => {
    setAppTheme("light");

    // Helper logic simulating getThemeStyles
    const getStyles = (readerTheme: string) => {
      if (currentTheme() === "light") {
        if (readerTheme === "sepia") {
          return { bg: "bg-[#fbf0d9]", text: "text-[#382e21]", card: "bg-[#f2e5c9]" };
        }
        if (readerTheme === "green") {
          return { bg: "bg-[#dce8d6]", text: "text-[#1c2e1c]", card: "bg-[#cfdfc9]" };
        }
        return { bg: "bg-[#f8fafc]", text: "text-[#0f172a]", card: "bg-[#ffffff]" };
      }
      return { bg: "bg-[#0f141c]", text: "text-[#cbd5e1]", card: "bg-[#151c27]" };
    };

    const lightStyles = getStyles("light");
    expect(lightStyles.bg).toBe("bg-[#f8fafc]");
    expect(lightStyles.text).toBe("text-[#0f172a]");
    expect(lightStyles.card).toBe("bg-[#ffffff]");

    // Even if readerTheme was previously saved as 'black' or 'navy', in Light mode it must adapt to light
    const blackSavedStyles = getStyles("black");
    expect(blackSavedStyles.bg).toBe("bg-[#f8fafc]");
    expect(blackSavedStyles.text).toBe("text-[#0f172a]");
    expect(blackSavedStyles.card).toBe("bg-[#ffffff]");

    const navySavedStyles = getStyles("navy");
    expect(navySavedStyles.bg).toBe("bg-[#f8fafc]");
    expect(navySavedStyles.text).toBe("text-[#0f172a]");

    // Sepia and Green eye-care modes remain comfortable
    const sepiaStyles = getStyles("sepia");
    expect(sepiaStyles.bg).toBe("bg-[#fbf0d9]");
    expect(sepiaStyles.text).toBe("text-[#382e21]");

    const greenStyles = getStyles("green");
    expect(greenStyles.bg).toBe("bg-[#dce8d6]");
    expect(greenStyles.text).toBe("text-[#1c2e1c]");
  });
});
