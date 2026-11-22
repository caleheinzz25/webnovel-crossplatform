import { supabase } from "../lib/supabase";
import { safeInvoke } from "./databaseService";
import type { CommunityPost } from "./types";

/**
 * Fetch community posts with optional category filter.
 */
export async function getCommunityPostsApi(category?: string): Promise<CommunityPost[]> {
  if (supabase) {
    try {
      let q = supabase.from("community_posts").select("*").order("created_at", { ascending: false });
      if (category && category !== "All") {
        q = q.eq("category", category);
      }
      const { data, error } = await q;
      if (!error && data) {
        return data.map((p: any) => ({
          id: p.id,
          author: p.author || "Reader",
          authorAvatar: p.author_avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
          authorTier: p.author_tier || "VIP Gold",
          title: p.title,
          content: p.content,
          category: p.category || "General",
          time: p.created_at ? new Date(p.created_at).toLocaleDateString("id-ID") : "Baru saja",
          likes: p.likes || 0,
          replies: p.replies || 0,
          isLiked: false,
          pinnedBadge: p.pinned_badge || undefined,
        }));
      }
    } catch (e) {
      console.warn("[getCommunityPostsApi] Supabase query failed:", e);
    }
  }
  return safeInvoke("get_community_posts", { category: category || null }, () => [
    {
      id: 1,
      author: "caleheinzz",
      authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
      authorTier: "VIP Gold",
      title: "Cultivation Terminology Discussion: Which translations preserve esoteric Daoist terms best?",
      content:
        "I've been analyzing the translations on Chapter 50 of Where Are The Magical Relics. The handling of esoteric Daoist terms is surprisingly well done, and the dialogue flow feels very natural!",
      category: "Discussions",
      time: "2 hours ago",
      likes: 38,
      replies: 14,
      isLiked: false,
      pinnedBadge: "Featured",
    },
    {
      id: 2,
      author: "Daoist_Cloud",
      authorAvatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&q=80",
      authorTier: "VIP Gold",
      title: "Best novel recommendations for lovers of historical transmigration?",
      content:
        "Just finished Pampered Heiress Takes on Hong Kong in the 1960s. Need more smart female lead business-building novels in 70s-80s era!",
      category: "Recommendations",
      time: "5 hours ago",
      likes: 21,
      replies: 9,
      isLiked: false,
    },
  ]);
}

/**
 * Publish a new community post.
 */
export async function createCommunityPostApi(data: {
  title: string;
  content: string;
  category: string;
}): Promise<CommunityPost> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const author = sessionData?.session?.user?.user_metadata?.username || "caleheinzz";
      const { data: inserted, error } = await supabase
        .from("community_posts")
        .insert({
          author,
          author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
          author_tier: "VIP Gold",
          title: data.title,
          content: data.content,
          category: data.category,
          likes: 0,
          replies: 0,
        })
        .select()
        .maybeSingle();
      if (!error && inserted) {
        return {
          id: inserted.id,
          author: inserted.author,
          authorAvatar: inserted.author_avatar,
          authorTier: inserted.author_tier,
          title: inserted.title,
          content: inserted.content,
          category: inserted.category,
          time: "Baru saja",
          likes: 0,
          replies: 0,
          isLiked: false,
        };
      }
    } catch (e) {
      console.warn("[createCommunityPostApi] Supabase insert failed:", e);
    }
  }
  return safeInvoke("create_community_post", data, () => ({
    id: Date.now(),
    author: "caleheinzz",
    authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
    authorTier: "VIP Gold",
    title: data.title,
    content: data.content,
    category: data.category,
    time: "Just now",
    likes: 0,
    replies: 0,
    isLiked: false,
  }));
}

/**
 * Like a community post.
 */
export async function likeCommunityPostApi(postId: number): Promise<CommunityPost> {
  if (supabase) {
    try {
      const { data } = await supabase
        .from("community_posts")
        .select("*")
        .eq("id", postId)
        .maybeSingle();
      if (data) {
        const newLikes = (data.likes || 0) + 1;
        await supabase
          .from("community_posts")
          .update({ likes: newLikes })
          .eq("id", postId);
        return {
          id: data.id,
          author: data.author,
          authorAvatar: data.author_avatar,
          authorTier: data.author_tier,
          title: data.title,
          content: data.content,
          category: data.category,
          time: "Baru saja",
          likes: newLikes,
          replies: data.replies || 0,
          isLiked: true,
        };
      }
    } catch (e) {
      console.warn("[likeCommunityPostApi] Supabase update failed:", e);
    }
  }
  return safeInvoke("like_community_post", { postId }, () => ({
    id: postId,
    author: "",
    authorAvatar: "",
    authorTier: "",
    title: "",
    content: "",
    category: "",
    time: "",
    likes: 39,
    replies: 0,
    isLiked: true,
  }));
}

/**
 * Edit a community post.
 */
export async function editCommunityPostApi(
  postId: number,
  title: string,
  content: string
): Promise<CommunityPost> {
  return safeInvoke("edit_community_post", { postId, title, content }, () => ({
    id: postId,
    author: "caleheinzz",
    authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
    authorTier: "VIP Gold",
    title,
    content,
    category: "Discussions",
    time: "Edited just now",
    likes: 0,
    replies: 0,
    isLiked: false,
  }));
}
