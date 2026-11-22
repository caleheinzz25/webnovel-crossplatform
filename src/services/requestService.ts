import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { NovelRequest } from "./types";

/**
 * Fetch all community novel requests.
 */
export async function getNovelRequestsApi(): Promise<NovelRequest[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novel_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((r: any) => ({
          id: r.id,
          title: r.title,
          rawTitle: r.raw_title || "",
          genre: r.genre || "",
          sourceUrl: r.source_url || "",
          reason: r.reason || "",
          upvotes: r.upvotes || 0,
          status: r.status || "Pending Review",
          requestedBy: r.requested_by || "User",
          createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString("id-ID") : "Baru saja",
        }));
      }
    } catch (e) {
      console.warn("[getNovelRequestsApi] Supabase query failed:", e);
    }
  }
  return [];
}

/**
 * Submit a new novel request to the community board.
 */
export async function submitNovelRequestApi(data: {
  title: string;
  rawTitle: string;
  genre: string;
  sourceUrl: string;
  reason: string;
}): Promise<NovelRequest> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const requester = sessionData?.session?.user?.user_metadata?.username || "caleheinzz";
      const { data: inserted, error } = await supabase
        .from("novel_requests")
        .insert({
          title: data.title,
          raw_title: data.rawTitle,
          genre: data.genre,
          source_url: data.sourceUrl,
          reason: data.reason,
          upvotes: 1,
          status: "Pending Review",
          requested_by: requester,
        })
        .select()
        .maybeSingle();
      if (!error && inserted) {
        return {
          id: inserted.id,
          title: inserted.title,
          rawTitle: inserted.raw_title || "",
          genre: inserted.genre || "",
          sourceUrl: inserted.source_url || "",
          reason: inserted.reason || "",
          upvotes: inserted.upvotes || 1,
          status: inserted.status || "Pending Review",
          requestedBy: inserted.requested_by || requester,
          createdAt: "Baru saja",
        };
      }
    } catch (e) {
      console.warn("[submitNovelRequestApi] Supabase insert failed:", e);
    }
  }
  return safeInvoke(
    "submit_novel_request",
    {
      title: data.title,
      rawTitle: data.rawTitle,
      genre: data.genre,
      sourceUrl: data.sourceUrl,
      reason: data.reason,
    },
    () => ({
      id: Date.now(),
      title: data.title,
      rawTitle: data.rawTitle,
      genre: data.genre,
      sourceUrl: data.sourceUrl,
      reason: data.reason,
      upvotes: 1,
      status: "Pending Review",
      requestedBy: "caleheinzz",
      createdAt: "Just now",
    })
  );
}

/**
 * Upvote an existing novel request.
 */
export async function upvoteNovelRequestApi(requestId: number): Promise<NovelRequest> {
  if (supabase) {
    try {
      const { data } = await supabase
        .from("novel_requests")
        .select("*")
        .eq("id", requestId)
        .maybeSingle();
      if (data) {
        const newVotes = (data.upvotes || 0) + 1;
        await supabase
          .from("novel_requests")
          .update({ upvotes: newVotes })
          .eq("id", requestId);
        return {
          id: data.id,
          title: data.title,
          rawTitle: data.raw_title || "",
          genre: data.genre || "",
          sourceUrl: data.source_url || "",
          reason: data.reason || "",
          upvotes: newVotes,
          status: data.status || "Pending Review",
          requestedBy: data.requested_by || "",
          createdAt: "Baru saja",
        };
      }
    } catch (e) {
      console.warn("[upvoteNovelRequestApi] Supabase update failed:", e);
    }
  }
  return safeInvoke("upvote_novel_request", { requestId }, () => ({
    id: requestId,
    title: "",
    rawTitle: "",
    genre: "",
    sourceUrl: "",
    reason: "",
    upvotes: 49,
    status: "Pending Review",
    requestedBy: "",
    createdAt: "",
  }));
}

/**
 * Review status of novel request (Admin).
 */
export async function reviewNovelRequestApi(
  id: number,
  status: "Approved" | "Rejected" | "Translating"
): Promise<{ success: boolean; message: string }> {
  if (supabase) {
    try {
      const { error } = await supabase
        .from("novel_requests")
        .update({ status })
        .eq("id", id);

      if (!error) {
        return {
          success: true,
          message: `Status permintaan novel #${id} berhasil diubah menjadi "${status}".`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        message: e.message || "Gagal memperbarui status permintaan novel.",
      };
    }
  }
  return {
    success: true,
    message: `Status permintaan novel #${id} diubah menjadi "${status}".`,
  };
}
