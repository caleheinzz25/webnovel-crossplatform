import { createSignal } from "solid-js";

export type AppTheme = "light" | "dark";

const getSavedTheme = (): AppTheme => {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = localStorage.getItem("autheria_theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch (_) {}
  return "dark";
};

const [themeSignal, setThemeSignal] = createSignal<AppTheme>(getSavedTheme());

export const currentTheme = () => themeSignal();

export function applyThemeToDom(theme: AppTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "light") {
    root.classList.add("light");
    root.classList.remove("dark");
    root.setAttribute("data-theme", "light");
    root.style.colorScheme = "light";
  } else {
    root.classList.add("dark");
    root.classList.remove("light");
    root.setAttribute("data-theme", "dark");
    root.style.colorScheme = "dark";
  }
}

export function setAppTheme(theme: AppTheme) {
  setThemeSignal(theme);
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem("autheria_theme", theme);
    } catch (_) {}
  }
  applyThemeToDom(theme);
}

export function initTheme() {
  const t = getSavedTheme();
  setThemeSignal(t);
  applyThemeToDom(t);
}
