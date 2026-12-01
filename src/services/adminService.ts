import { supabase } from "../lib/supabase";
import type { UploadEligibility, NovelUploadPayload, NovelSubmission, UserProfile } from "./types";
import { getUserProfileApi } from "./profileService";
import { publishNovelAndChaptersToDatabase } from "./chapterService";
import { checkNovelTitleExistsApi } from "./novelService";

/**
 * Check whether current user is eligible to upload a novel.
 */
export async function checkNovelUploadEligibilityApi(): Promise<UploadEligibility> {
  const profile = await getUserProfileApi();
  const isAdmin =
    profile.role.toLowerCase() === "admin" ||
    profile.username.toLowerCase() === "caleheinzz" ||
    profile.username.toLowerCase() === "maquia_2504";

  const userLevel = Math.max(
    profile.level,
    (profile.xp ?? 0) >= 5000 ? 3 : (profile.xp ?? 0) >= 2000 ? 2 : 1
  );
  const canLevel = userLevel >= 2 || isAdmin;

  let daysUntilNextUpload = 0;
  let lastUploadedAt: string | undefined = undefined;
  let canUpload = canLevel;
  let message = canLevel
    ? (isAdmin
        ? "Hak akses Admin aktif: Kuota tidak terbatas untuk mempublikasikan novel."
        : "Memenuhi syarat: Kuota unggah novel mingguan tersedia.")
    : "Akses ditolak: Fitur unggah novel memerlukan akun minimal Level 2 (2.000 XP).";

  if (supabase && profile.username && !isAdmin && canLevel) {
    try {
      const { data: lastSub } = await supabase
        .from("novel_submissions")
        .select("created_at")
        .eq("user_id", profile.username)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastSub?.created_at) {
        const lastDate = new Date(lastSub.created_at).getTime();
        const diffDays = (Date.now() - lastDate) / (1000 * 3600 * 24);
        if (diffDays < 7) {
          canUpload = false;
          daysUntilNextUpload = Math.ceil(7 - diffDays);
          lastUploadedAt = new Date(lastSub.created_at).toLocaleDateString("id-ID");
          message = `Batas kuota mingguan aktif: Anda sudah mengunggah novel minggu ini. Coba lagi dalam ${daysUntilNextUpload} hari.`;
        }
      }
    } catch (e) {
      console.warn("Error checking submissions rate limit:", e);
    }
  }

  return {
    canUpload,
    levelRequired: 2,
    userLevel: isAdmin ? Math.max(3, userLevel) : userLevel,
    isAdmin,
    daysUntilNextUpload,
    lastUploadedAt,
    message,
  };
}

/**
 * Submit a novel for publication or moderation.
 */
export async function submitNovelUploadApi(
  payload: NovelUploadPayload
): Promise<NovelSubmission> {
  // Check whether a novel with an identical title already exists; if found, cancel upload
  const titleCheck = await checkNovelTitleExistsApi(payload.title, payload.rawTitle);
  if (titleCheck.exists) {
    throw new Error(
      titleCheck.message ||
        `Upload dibatalkan: Novel dengan judul "${titleCheck.existingTitle || payload.title}" sudah terdaftar di ${
          titleCheck.source === "catalog" ? "katalog" : "antrean pengajuan"
        }.`
    );
  }

  const profile = await getUserProfileApi();
  const isAdmin =
    profile.role.toLowerCase() === "admin" ||
    profile.username.toLowerCase() === "caleheinzz" ||
    profile.username.toLowerCase() === "maquia_2504";

  const submission: NovelSubmission = {
    id: `sub-${Date.now()}`,
    userId: profile.username || "caleheinzz",
    title: payload.title,
    rawTitle: payload.rawTitle,
    author: payload.author,
    genre: payload.genre,
    tags: payload.tags,
    cover:
      payload.cover ||
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80",
    synopsis: payload.synopsis,
    chaptersCount: payload.chaptersCount,
    wordsCount: payload.wordsCount,
    fileName: payload.fileName,
    fileSize: payload.fileSize,
    status: isAdmin ? "Approved" : "Pending Approval",
    createdAt: new Date().toISOString(),
  };

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novel_submissions")
        .insert({
          id: submission.id,
          user_id: submission.userId,
          title: submission.title,
          raw_title: submission.rawTitle || null,
          author: submission.author || null,
          genre: submission.genre,
          tags: submission.tags,
          cover: submission.cover,
          synopsis: submission.synopsis || null,
          chapters_count: submission.chaptersCount,
          words_count: submission.wordsCount,
          file_name: submission.fileName,
          file_size: submission.fileSize,
          status: submission.status,
          chapters_data: payload.chapters || null,
          created_at: submission.createdAt,
        })
        .select()
        .maybeSingle();

      if (!error && data) {
        // If approved (e.g. uploaded by Admin), publish novel and chapters directly
        if (submission.status === "Approved" && payload.chapters && payload.chapters.length > 0) {
          const finalPubStatus =
            payload.publicationStatus ||
            (payload.tags?.some((t) => t.toLowerCase() === "completed" || t.toLowerCase() === "tamat")
              ? "Completed"
              : "Ongoing");

          await publishNovelAndChaptersToDatabase({
            ...payload,
            status: finalPubStatus,
            chapters: payload.chapters,
          });
        }

        return {
          ...submission,
          id: data.id,
          createdAt: data.created_at,
        };
      } else if (error) {
        console.warn("[submitNovelUploadApi] Supabase insert returned error:", error);
      }
    } catch (e) {
      console.warn("Supabase novel_submissions insert error:", e);
    }
  }

  return submission;
}

/**
 * Fetch all submitted novels awaiting review.
 */
export async function getNovelSubmissionsApi(): Promise<NovelSubmission[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novel_submissions")
        .select("*")
        .order("created_at", { ascending: false });

      if (data && !error) {
        return data.map((d: any) => ({
          id: d.id,
          userId: d.user_id,
          title: d.title,
          rawTitle: d.raw_title,
          author: d.author,
          genre: d.genre,
          tags: d.tags || [],
          cover: d.cover,
          synopsis: d.synopsis,
          chaptersCount: d.chapters_count || 1,
          wordsCount: d.words_count || 0,
          fileName: d.file_name || "",
          fileSize: d.file_size || 0,
          status: d.status || "Pending Approval",
          adminNotes: d.admin_notes,
          reviewedBy: d.reviewed_by,
          createdAt: d.created_at,
        }));
      }
    } catch (e) {
      console.warn("Supabase getNovelSubmissions error:", e);
    }
  }
  return [];
}

/**
 * Review novel submission (Approve or Reject).
 */
export async function reviewNovelSubmissionApi(
  submissionId: string,
  action: "approve" | "reject",
  adminNotes?: string
): Promise<NovelSubmission> {
  const newStatus = action === "approve" ? "Approved" : "Rejected";
  const profile = await getUserProfileApi();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("novel_submissions")
        .update({
          status: newStatus,
          admin_notes: adminNotes || null,
          reviewed_by: profile.username || "caleheinzz",
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId)
        .select()
        .maybeSingle();

      if (data && !error) {
        if (action === "approve" && Array.isArray(data.chapters_data) && data.chapters_data.length > 0) {
          await publishNovelAndChaptersToDatabase({
            title: data.title,
            rawTitle: data.raw_title,
            author: data.author,
            genre: data.genre,
            tags: data.tags,
            cover: data.cover,
            synopsis: data.synopsis,
            chapters: data.chapters_data,
          });
        }

        return {
          id: data.id,
          userId: data.user_id,
          title: data.title,
          rawTitle: data.raw_title,
          author: data.author,
          genre: data.genre,
          tags: data.tags || [],
          cover: data.cover,
          synopsis: data.synopsis,
          chaptersCount: data.chapters_count || 1,
          wordsCount: data.words_count || 0,
          fileName: data.file_name || "",
          fileSize: data.file_size || 0,
          status: data.status,
          adminNotes: data.admin_notes,
          reviewedBy: data.reviewed_by,
          createdAt: data.created_at,
        };
      }
    } catch (e) {
      console.warn("Supabase reviewNovelSubmission error:", e);
    }
  }

  return {
    id: submissionId,
    userId: "caleheinzz",
    title: "Novel Submission",
    tags: [],
    chaptersCount: 1,
    wordsCount: 0,
    fileSize: 0,
    status: newStatus,
    adminNotes,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Fetch all registered user profiles for the admin panel.
 */
export async function getAllProfilesApi(): Promise<UserProfile[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("xp", { ascending: false });

      if (!error && data && data.length > 0) {
        const seenUsernames = new Set<string>();
        const uniqueProfiles: UserProfile[] = [];

        for (const profile of data) {
          const unameLower = (profile.username || "reader").toLowerCase();
          if (seenUsernames.has(unameLower)) continue;
          seenUsernames.add(unameLower);

          const xp = profile.xp ?? 0;
          const isUserAdmin =
            profile.role?.toLowerCase() === "admin" ||
            unameLower === "caleheinzz" ||
            unameLower === "maquia_2504";

          const calculatedLevel = Math.min(
            3,
            Math.max(
              isUserAdmin ? 3 : 1,
              profile.level ?? 1,
              xp >= 5000 ? 3 : xp >= 2000 ? 2 : 1
            )
          );

          uniqueProfiles.push({
            username: profile.username || "Reader",
            email: profile.email || "",
            avatar:
              profile.avatar ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
            bio: profile.bio || "Autheria reader.",
            joined: profile.created_at
              ? new Date(profile.created_at).toLocaleDateString("id-ID", {
                  month: "short",
                  year: "numeric",
                })
              : "Nov 2026",
            role: isUserAdmin ? "Admin" : profile.role || "Member",
            level: calculatedLevel,
            xp: xp,
            xpToNext: calculatedLevel >= 3 ? 5000 : calculatedLevel === 2 ? 5000 : 2000,
            badges: profile.badges || (isUserAdmin ? ["Admin", "System Admin"] : ["Reader"]),
            apples: Number(profile.apples ?? 0),
            tickets: profile.tickets ?? 0,
            gems: profile.gems ?? 0,
            novelsRead: profile.novels_read ?? 0,
            chaptersRead: profile.chapters_read ?? 0,
            readingStreakDays: profile.reading_streak_days ?? 0,
          });
        }
        return uniqueProfiles;
      }
    } catch (e) {
      console.warn("[getAllProfilesApi] Supabase error:", e);
    }
  }

  // Fallback to active admin profiles if query fails
  const activeProfile = await getUserProfileApi();
  return [activeProfile];
}

/**
 * Update user role and tier level (Admin).
 */
export async function updateUserRoleOrLevelApi(
  username: string,
  role: string,
  level: number
): Promise<{ success: boolean; message: string }> {
  const cappedLevel = Math.min(3, Math.max(1, level));
  if (supabase) {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          role,
          level: cappedLevel,
          updated_at: new Date().toISOString(),
        })
        .ilike("username", username);

      if (!error) {
        return {
          success: true,
          message: `Berhasil memperbarui hak akses pengguna ${username} ke ${role} (LV ${cappedLevel}).`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        message: e.message || "Gagal memperbarui profil pengguna di database.",
      };
    }
  }
  return {
    success: true,
    message: `Profil diperbarui: ${username} ke role ${role} (LV ${cappedLevel}).`,
  };
}

/**
 * Add or set user Apple balance (Admin).
 */
export async function updateUserApplesApi(
  username: string,
  amount: number,
  mode: "add" | "set" = "add"
): Promise<{ success: boolean; newApples: number; message: string }> {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));

  if (supabase) {
    try {
      let targetApples = safeAmount;
      if (mode === "add") {
        const { data: currentProfile } = await supabase
          .from("profiles")
          .select("apples")
          .ilike("username", username)
          .maybeSingle();

        const currentApples = Number(currentProfile?.apples ?? 0);
        targetApples = Math.max(0, currentApples + safeAmount);
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          apples: targetApples,
          updated_at: new Date().toISOString(),
        })
        .ilike("username", username);

      if (!error) {
        return {
          success: true,
          newApples: targetApples,
          message:
            mode === "add"
              ? `Berhasil menambahkan +${safeAmount.toLocaleString()} Apple ke @${username}. Saldo sekarang: ${targetApples.toLocaleString()} 🍎`
              : `Berhasil mengubah saldo Apple @${username} menjadi ${targetApples.toLocaleString()} 🍎`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        newApples: 0,
        message: e?.message || "Gagal memperbarui saldo Apple di database.",
      };
    }
  }

  return {
    success: true,
    newApples: safeAmount,
    message: `Saldo Apple @${username} berhasil diperbarui menjadi ${safeAmount.toLocaleString()} 🍎.`,
  };
}
