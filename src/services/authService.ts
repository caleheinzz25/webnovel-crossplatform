import { supabase } from "../lib/supabase";
import type { AuthResponse } from "./types";

/**
 * Sign in user using username or email along with password.
 */
export async function loginUserApi(identifier: string, password: string): Promise<AuthResponse> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return { success: false, message: "Username atau email tidak boleh kosong." };
  }
  if (!password) {
    return { success: false, message: "Password tidak boleh kosong." };
  }

  if (supabase) {
    try {
      let emailToUse = trimmed;
      if (!trimmed.includes("@")) {
        // Resolve username to email from profiles table
        const { data: profile } = await supabase
          .from("profiles")
          .select("email")
          .ilike("username", trimmed)
          .limit(1)
          .maybeSingle();

        if (profile?.email) {
          emailToUse = profile.email;
        } else if (trimmed.toLowerCase() === "caleheinzz") {
          emailToUse = "caleheinzz@gmail.com";
        } else if (trimmed.toLowerCase() === "maquia_2504") {
          emailToUse = "maquia2504@autheria.com";
        } else if (trimmed.toLowerCase() === "admin") {
          emailToUse = "admin@autheria.com";
        } else {
          return {
            success: false,
            message: `Akun dengan username "${trimmed}" tidak ditemukan.`,
          };
        }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });

      if (error) {
        return { success: false, message: error.message };
      }

      if (typeof localStorage !== "undefined") {
        localStorage.setItem("autheria_active_user", trimmed);
      }

      return { success: true, user: data.user, message: "Login berhasil!" };
    } catch (e: any) {
      return { success: false, message: e.message || "Gagal menghubungi server autentikasi." };
    }
  }

  // Fallback offline mock credentials
  if (
    ((trimmed.toLowerCase() === "caleheinzz" ||
      trimmed.toLowerCase() === "maquia_2504" ||
      trimmed.toLowerCase() === "admin") &&
      password === "Maquia_2504") ||
    (trimmed.toLowerCase() === "louiscalvin" && password === "fireflies2244")
  ) {
    return {
      success: true,
      user: { email: `${trimmed}@autheria.com`, id: trimmed },
      message: "Login berhasil (Mode offline)!",
    };
  }

  return { success: false, message: "Kredensial tidak valid (offline mode)." };
}

/**
 * Register a new user account.
 */
export async function registerUserApi(
  username: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanUsername || cleanUsername.length < 3) {
    return { success: false, message: "Username minimal 3 karakter." };
  }
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, message: "Format email tidak valid." };
  }
  if (!password || password.length < 6) {
    return { success: false, message: "Password minimal 6 karakter." };
  }

  if (supabase) {
    try {
      // Check if username already taken
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanUsername)
        .limit(1)
        .maybeSingle();

      if (existingUser) {
        return { success: false, message: `Username "${cleanUsername}" sudah digunakan.` };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { username: cleanUsername },
        },
      });

      if (error) {
        return { success: false, message: error.message };
      }

      if (data.user) {
        // Create initial profile in public.profiles
        await supabase.from("profiles").upsert({
          id: data.user.id,
          username: cleanUsername,
          email: cleanEmail,
          role: "Member",
          level: 1,
          xp: 0,
          xp_to_next: 2000,
          bio: "Autheria reader.",
          avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
          badges: ["New Reader"],
          apples: 100,
          tickets: 5,
          gems: 20,
          novels_read: 0,
          chapters_read: 0,
          reading_streak_days: 1,
        });
      }

      return {
        success: true,
        user: data.user,
        message: "Pendaftaran berhasil! Akun Anda siap digunakan.",
      };
    } catch (e: any) {
      return { success: false, message: e.message || "Gagal mendaftar akun." };
    }
  }

  return { success: true, message: "Pendaftaran berhasil (Mode offline)!" };
}

/**
 * Sign out active user session.
 */
export async function signOutUserApi(): Promise<void> {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem("autheria_active_user");
  }
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("SignOut error:", e);
    }
  }
}
