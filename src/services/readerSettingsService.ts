import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { ReaderSettings } from "./types";

/**
 * Fetch active reader settings.
 */
export async function getReaderSettingsApi(): Promise<ReaderSettings> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id || "caleheinzz";
      const { data, error } = await supabase
        .from("reader_settings")
        .select("*")
        .or(`id.eq.${userId},id.eq.caleheinzz`)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data && !error) {
        return {
          theme: data.theme || "navy",
          fontFamily: data.font_family || "Nunito",
          fontSize: data.font_size || 16,
          lineHeight: data.line_height || "default",
          termColorsEnabled: data.term_colors_enabled ?? true,
          translationMode: data.translation_mode || "Standard",
          webEngine: data.web_engine || "Google",
          autoUnlock: data.auto_unlock ?? true,
          targetLanguage: data.target_language || "id",
        };
      }
    } catch (e) {
      console.warn("getReaderSettingsApi supabase lookup error:", e);
    }
  }

  return safeInvoke("get_reader_settings", undefined, () => ({
    theme: "navy",
    fontFamily: "Nunito",
    fontSize: 16,
    lineHeight: "default",
    termColorsEnabled: true,
    translationMode: "Standard",
    webEngine: "Google",
    autoUnlock: true,
    targetLanguage: "id",
  }));
}

/**
 * Persist updated reader settings.
 */
export async function updateReaderSettingsApi(
  settings: ReaderSettings
): Promise<ReaderSettings> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id || "caleheinzz";
      await supabase.from("reader_settings").upsert({
        id: userId,
        theme: settings.theme,
        font_family: settings.fontFamily,
        font_size: settings.fontSize,
        line_height: settings.lineHeight,
        term_colors_enabled: settings.termColorsEnabled,
        translation_mode: settings.translationMode,
        web_engine: settings.webEngine,
        auto_unlock: settings.autoUnlock,
        target_language: settings.targetLanguage || "id",
        updated_at: new Date().toISOString(),
      });
    } catch (e) {
      console.warn("updateReaderSettingsApi supabase error:", e);
    }
  }

  return safeInvoke("update_reader_settings", { settings }, () => settings);
}
