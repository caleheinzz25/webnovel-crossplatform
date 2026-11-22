import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { VoteCandidate } from "./types";

/**
 * Fetch candidate novels available for community voting.
 */
export async function getVoteCandidatesApi(): Promise<VoteCandidate[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("vote_candidates")
        .select("*")
        .order("votes", { ascending: false });
      if (!error && data) {
        return data.map((v: any) => ({
          id: v.id,
          title: v.title,
          rawTitle: v.raw_title || "",
          genre: v.genre || "",
          votes: v.votes || 0,
          cover: v.cover || "",
          description: v.description || "",
          requestedBy: v.requested_by || "Community",
          hasVoted: false,
        }));
      }
    } catch (e) {
      console.warn("[getVoteCandidatesApi] Supabase query failed:", e);
    }
  }
  return safeInvoke("get_vote_candidates", undefined, () => [
    {
      id: 1,
      title: "I Cultivate Immortality Through Science",
      rawTitle: "我在修仙界搞科研",
      genre: "Sci-Fi / Xianxia",
      votes: 1840,
      cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&q=80",
      description: "Using quantum mechanics and genetic engineering to decode ancient spiritual qi techniques.",
      requestedBy: "DaoistScientist",
      hasVoted: false,
    },
    {
      id: 2,
      title: "Rebuilding the Sect in the Cyber Era",
      rawTitle: "赛博修仙：开局重构护山大阵",
      genre: "Cyberpunk / Cultivation",
      votes: 1420,
      cover: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=200&q=80",
      description: "Neon lights, cybernetic meridians, and artificial intelligence sword spirits.",
      requestedBy: "NeonSword",
      hasVoted: false,
    },
    {
      id: 3,
      title: "The Alchemist of the Wasteland",
      rawTitle: "废土炼金师",
      genre: "Post-Apocalyptic / Fantasy",
      votes: 980,
      cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=200&q=80",
      description: "Surviving nuclear ruins by purifying radiation with forbidden ancient alchemy circles.",
      requestedBy: "RadioactiveSage",
      hasVoted: false,
    },
  ]);
}

/**
 * Submit vote for a novel candidate.
 */
export async function voteCandidateApi(candidateId: number): Promise<VoteCandidate> {
  if (supabase) {
    try {
      const { data } = await supabase
        .from("vote_candidates")
        .select("*")
        .eq("id", candidateId)
        .maybeSingle();
      if (data) {
        const newVotes = (data.votes || 0) + 1;
        await supabase
          .from("vote_candidates")
          .update({ votes: newVotes })
          .eq("id", candidateId);
        return {
          id: data.id,
          title: data.title,
          rawTitle: data.raw_title || "",
          genre: data.genre || "",
          votes: newVotes,
          cover: data.cover || "",
          description: data.description || "",
          requestedBy: data.requested_by || "User",
          hasVoted: true,
        };
      }
    } catch (e) {
      console.warn("[voteCandidateApi] Supabase update failed:", e);
    }
  }
  return safeInvoke("vote_candidate", { candidateId }, () => {
    return {
      id: candidateId,
      title: "Voted Candidate",
      rawTitle: "",
      genre: "Cultivation",
      votes: 1841,
      cover: "",
      description: "",
      requestedBy: "User",
      hasVoted: true,
    };
  });
}
