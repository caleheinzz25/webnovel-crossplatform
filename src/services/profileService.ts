import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { UserProfile, UpdateAiSettingsParams, LevelInfo } from "./types";

export const GUEST_USER_PROFILE: UserProfile = {
  username: "Guest",
  email: "",
  avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
  bio: "Guest Reader on Autheria.",
  joined: "November 2026",
  role: "Guest",
  level: 1,
  xp: 0,
  xpToNext: 2000,
  badges: ["Guest"],
  apples: 0,
  tickets: 0,
  gems: 0,
  novelsRead: 0,
  chaptersRead: 0,
  readingStreakDays: 0,
  openrouterApiKey: "",
  geminiApiKey: "",
  deepseekApiKey: "",
  aiProvider: "gemini",
};

/**
 * Fetch profile data for the active user session or guest fallback.
 */
export async function getUserProfileApi(): Promise<UserProfile> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;

      // Look up user either from active session or cached active username in localStorage
      const searchId = session?.user?.id;
      const searchEmail = session?.user?.email;
      const searchUsername =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_active_user")
          : null;

      if (searchId || searchEmail || searchUsername) {
        let query = supabase.from("profiles").select("*");
        if (searchId && searchEmail) {
          query = query.or(`id.eq.${searchId},email.eq.${searchEmail}`);
        } else if (searchEmail) {
          query = query.eq("email", searchEmail);
        } else if (searchUsername) {
          query = query.or(
            `username.ilike.${searchUsername},email.ilike.${searchUsername},id.eq.${searchUsername}`
          );
        }

        const { data: profile, error } = await query
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (profile && !error) {
          const xp = profile.xp ?? 0;
          const isUserAdmin =
            profile.role?.toLowerCase() === "admin" ||
            profile.username?.toLowerCase() === "caleheinzz" ||
            profile.username?.toLowerCase() === "maquia_2504" ||
            searchUsername?.toLowerCase() === "caleheinzz" ||
            searchUsername?.toLowerCase() === "maquia_2504";

          const calculatedLevel = Math.min(
            3,
            Math.max(
              isUserAdmin ? 3 : 1,
              profile.level ?? 1,
              xp >= 5000 ? 3 : xp >= 2000 ? 2 : 1
            )
          );

          // Sync cloud keys down to local storage if present in cloud profile
          if (typeof localStorage !== "undefined") {
            if (profile.gemini_api_key) {
              localStorage.setItem("autheria_gemini_api_key", profile.gemini_api_key);
            }
            if (profile.deepseek_api_key) {
              localStorage.setItem("autheria_deepseek_api_key", profile.deepseek_api_key);
            }
            if (profile.openrouter_api_key) {
              localStorage.setItem("autheria_openrouter_api_key", profile.openrouter_api_key);
            }
            if (profile.ai_provider) {
              localStorage.setItem("autheria_ai_provider", profile.ai_provider);
            }
          }

          return {
            username:
              profile.username ||
              session?.user?.user_metadata?.username ||
              searchUsername ||
              "Reader",
            email: profile.email || session?.user?.email || "",
            avatar:
              profile.avatar ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
            bio: profile.bio || "Autheria reader.",
            joined: profile.created_at
              ? new Date(profile.created_at).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })
              : "November 2026",
            role: isUserAdmin ? "Admin" : profile.role || "Member",
            level: calculatedLevel,
            xp: xp,
            xpToNext:
              profile.xp_to_next ??
              (calculatedLevel >= 2 ? 5000 : 2000),
            badges: profile.badges || (isUserAdmin ? ["Admin", "System Admin"] : ["Reader"]),
            apples: Number(profile.apples ?? 0),
            tickets: profile.tickets ?? 0,
            gems: profile.gems ?? 0,
            novelsRead: profile.novels_read ?? 0,
            chaptersRead: profile.chapters_read ?? 0,
            readingStreakDays: profile.reading_streak_days ?? 0,
            openrouterApiKey:
              profile.openrouter_api_key ||
              (typeof localStorage !== "undefined"
                ? localStorage.getItem("autheria_openrouter_api_key")
                : "") ||
              "",
            geminiApiKey:
              profile.gemini_api_key ||
              (typeof localStorage !== "undefined"
                ? localStorage.getItem("autheria_gemini_api_key")
                : "") ||
              "",
            deepseekApiKey:
              profile.deepseek_api_key ||
              (typeof localStorage !== "undefined"
                ? localStorage.getItem("autheria_deepseek_api_key")
                : "") ||
              "",
            aiProvider:
              profile.ai_provider ||
              (typeof localStorage !== "undefined"
                ? (localStorage.getItem("autheria_ai_provider") as any)
                : "") ||
              "gemini",
          };
        }
      }
      // Explicitly return Guest with local openrouter/gemini/deepseek keys if there is no active session
      const localOpenRouterKey =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_openrouter_api_key") || ""
          : "";
      const localGeminiKey =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_gemini_api_key") || ""
          : "";
      const localDeepSeekKey =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_deepseek_api_key") || ""
          : "";
      const localAiProvider =
        typeof localStorage !== "undefined"
          ? (localStorage.getItem("autheria_ai_provider") as any) || "gemini"
          : "gemini";

      return {
        ...GUEST_USER_PROFILE,
        openrouterApiKey: localOpenRouterKey,
        geminiApiKey: localGeminiKey,
        deepseekApiKey: localDeepSeekKey,
        aiProvider: localAiProvider,
      };
    } catch (e) {
      console.warn("[getUserProfileApi] Supabase session lookup:", e);
    }
  }

  const fallbackOpenRouterKey =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("autheria_openrouter_api_key") || ""
      : "";
  const fallbackGeminiKey =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("autheria_gemini_api_key") || ""
      : "";
  const fallbackDeepSeekKey =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("autheria_deepseek_api_key") || ""
      : "";
  const fallbackAiProvider =
    typeof localStorage !== "undefined"
      ? (localStorage.getItem("autheria_ai_provider") as any) || "gemini"
      : "gemini";

  return safeInvoke("get_user_profile", undefined, () => ({
    ...GUEST_USER_PROFILE,
    openrouterApiKey: fallbackOpenRouterKey,
    geminiApiKey: fallbackGeminiKey,
    deepseekApiKey: fallbackDeepSeekKey,
    aiProvider: fallbackAiProvider,
  }));
}

/**
 * Update user AI translation & API provider settings.
 */
export async function updateUserAiSettingsApi(
  params: UpdateAiSettingsParams
): Promise<UserProfile> {
  const { provider, geminiApiKey, deepseekApiKey, openrouterApiKey } = params;

  if (typeof localStorage !== "undefined") {
    if (provider !== undefined) localStorage.setItem("autheria_ai_provider", provider);
    if (geminiApiKey !== undefined) localStorage.setItem("autheria_gemini_api_key", geminiApiKey.trim());
    if (deepseekApiKey !== undefined) localStorage.setItem("autheria_deepseek_api_key", deepseekApiKey.trim());
    if (openrouterApiKey !== undefined) localStorage.setItem("autheria_openrouter_api_key", openrouterApiKey.trim());
  }

  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;
      const searchId = session?.user?.id;
      const searchEmail = session?.user?.email;
      const searchUsername =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_active_user") || "caleheinzz"
          : "caleheinzz";

      const updateData: any = {
        updated_at: new Date().toISOString(),
      };
      if (provider !== undefined) updateData.ai_provider = provider;
      if (geminiApiKey !== undefined) updateData.gemini_api_key = geminiApiKey.trim();
      if (deepseekApiKey !== undefined) updateData.deepseek_api_key = deepseekApiKey.trim();
      if (openrouterApiKey !== undefined) updateData.openrouter_api_key = openrouterApiKey.trim();

      let updateQuery = supabase.from("profiles").update(updateData);
      if (searchId) {
        updateQuery = updateQuery.eq("id", searchId);
      } else if (searchEmail) {
        updateQuery = updateQuery.eq("email", searchEmail);
      } else {
        updateQuery = updateQuery.or(
          `username.ilike.${searchUsername},email.ilike.${searchUsername}`
        );
      }
      await updateQuery;
    } catch (e) {
      console.warn("[updateUserAiSettingsApi] Supabase update:", e);
    }
  }

  return getUserProfileApi();
}

/**
 * Update user profile information.
 */
export async function updateUserProfileApi(
  username: string,
  bio: string,
  openrouterApiKey?: string,
  geminiApiKey?: string,
  deepseekApiKey?: string,
  avatar?: string
): Promise<UserProfile> {
  const cleanOpenRouterKey = openrouterApiKey !== undefined ? openrouterApiKey.trim() : undefined;
  const cleanGeminiKey = geminiApiKey !== undefined ? geminiApiKey.trim() : undefined;
  const cleanDeepSeekKey = deepseekApiKey !== undefined ? deepseekApiKey.trim() : undefined;

  if (typeof localStorage !== "undefined") {
    if (cleanOpenRouterKey !== undefined) {
      localStorage.setItem("autheria_openrouter_api_key", cleanOpenRouterKey);
    }
    if (cleanGeminiKey !== undefined) {
      localStorage.setItem("autheria_gemini_api_key", cleanGeminiKey);
    }
    if (cleanDeepSeekKey !== undefined) {
      localStorage.setItem("autheria_deepseek_api_key", cleanDeepSeekKey);
    }
  }

  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;
      const searchId = session?.user?.id;
      const searchEmail = session?.user?.email;
      const searchUsername =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("autheria_active_user") || "caleheinzz"
          : "caleheinzz";

      const updateData: any = {
        username,
        bio,
        updated_at: new Date().toISOString(),
      };
      if (avatar) {
        updateData.avatar = avatar;
      }
      if (cleanOpenRouterKey !== undefined) {
        updateData.openrouter_api_key = cleanOpenRouterKey;
      }
      if (cleanGeminiKey !== undefined) {
        updateData.gemini_api_key = cleanGeminiKey;
      }
      if (cleanDeepSeekKey !== undefined) {
        updateData.deepseek_api_key = cleanDeepSeekKey;
      }

      let updateQuery = supabase.from("profiles").update(updateData);
      if (searchId) {
        updateQuery = updateQuery.eq("id", searchId);
      } else if (searchEmail) {
        updateQuery = updateQuery.eq("email", searchEmail);
      } else {
        updateQuery = updateQuery.or(
          `username.ilike.${searchUsername},email.ilike.${searchUsername}`
        );
      }
      await updateQuery;
    } catch (e) {
      console.warn("[updateUserProfileApi] Supabase update:", e);
    }
  }

  return getUserProfileApi();
}

/**
 * Convenience helper to set OpenRouter API key.
 */
export async function updateUserOpenRouterKeyApi(apiKey: string): Promise<UserProfile> {
  return updateUserAiSettingsApi({ openrouterApiKey: apiKey });
}

/**
 * Calculate user progression LevelInfo based on XP points.
 */
export function calculateLevelInfo(xp: number, role?: string): LevelInfo {
  if (role?.toLowerCase() === "admin") {
    return {
      level: 3,
      xpToNext: 5000,
      canVote: true,
      canEditChatLoreGenreTag: true,
      roleLabel: "Administrator",
      nextUnlock: "Level Maksimal (Semua Fitur Terbuka)",
    };
  }

  if (xp < 2000) {
    return {
      level: 1,
      xpToNext: 2000,
      canVote: false,
      canEditChatLoreGenreTag: false,
      roleLabel: "Pengguna Awal",
      nextUnlock: "Level 2 (2.000 XP): Voting & Upload Novel",
    };
  }

  if (xp < 5000) {
    return {
      level: 2,
      xpToNext: 5000,
      canVote: true,
      canEditChatLoreGenreTag: false,
      roleLabel: "Active Voter & Uploader",
      nextUnlock: "Level 3 (5.000 XP): Edit Chat, Lore, Genre & Tag",
    };
  }

  return {
    level: 3,
    xpToNext: 5000,
    canVote: true,
    canEditChatLoreGenreTag: true,
    roleLabel: "Kurator Komunitas",
    nextUnlock: "Level Maksimal (Semua Fitur Terbuka)",
  };
}

/**
 * Add reading XP upon completing a chapter.
 */
export async function addReadingXpApi(
  novelId: string,
  chapterNumber: number
): Promise<UserProfile> {
  return safeInvoke(
    "add_reading_xp",
    { novelId, chapterNumber },
    async () => {
      const current = await getUserProfileApi();
      const newXp = current.xp + 1;
      const lvlInfo = calculateLevelInfo(newXp, current.role);
      return {
        ...current,
        xp: newXp,
        level: current.role === "Admin" ? current.level : lvlInfo.level,
        xpToNext: current.role === "Admin" ? current.xpToNext : lvlInfo.xpToNext,
        chaptersRead: current.chaptersRead + 1,
      };
    }
  );
}
