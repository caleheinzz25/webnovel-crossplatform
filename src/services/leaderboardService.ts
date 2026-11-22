import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { ReadersChoiceItem, TopSpenderItem } from "./types";
import { READERS_CHOICE, TOP_SPENDERS } from "../data/mockNovels";

/**
 * Fetch Reader's Choice top novels based on ratings / votes.
 */
export async function getReadersChoiceApi(): Promise<ReadersChoiceItem[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novels")
        .select("*")
        .order("rating", { ascending: false })
        .limit(3);
      if (!error && data && data.length > 0) {
        return data.map((n, idx) => ({
          rank: idx + 1,
          title: n.title,
          points: Number(n.votes) || 100 - idx * 10,
          votes: `${n.votes || 100}`,
          category:
            Array.isArray(n.tags) && n.tags.length > 0
              ? n.tags.slice(0, 2).join(" / ")
              : "Webnovel",
        }));
      }
    } catch (e) {
      console.warn("[getReadersChoiceApi] Supabase query failed, falling back:", e);
    }
  }
  return safeInvoke("get_readers_choice", undefined, () => [...READERS_CHOICE]);
}

/**
 * Fetch Top Spenders leaderboard based on Apple balance.
 */
export async function getTopSpendersApi(): Promise<TopSpenderItem[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, apples, role")
        .order("apples", { ascending: false })
        .limit(5);
      if (!error && data && data.length > 0) {
        return data.map((p, idx) => ({
          rank: idx + 1,
          name: p.username || `Reader_${idx + 1}`,
          tickets: Number(p.apples || 0).toLocaleString(),
          tier: (idx === 0 ? "platinum" : idx === 1 ? "gold" : idx === 2 ? "silver" : "bronze") as any,
        }));
      }
    } catch (e) {
      console.warn("[getTopSpendersApi] Supabase query failed, falling back:", e);
    }
  }
  return safeInvoke("get_top_spenders", undefined, () => [...TOP_SPENDERS]);
}
