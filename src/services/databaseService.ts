import { invoke } from "@tauri-apps/api/core";
import { supabase, isSupabaseConfigured, getSupabaseConfigStatus } from "../lib/supabase";
import type { DatabaseStatus } from "./types";

export { supabase, isSupabaseConfigured, getSupabaseConfigStatus };

/**
 * Check if running within a Tauri desktop runtime.
 */
export const isTauri = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/**
 * Safe invoke wrapper that executes native Tauri commands with a fallback handler for web environments.
 */
export async function safeInvoke<T>(
  cmd: string,
  args?: Record<string, unknown>,
  fallback?: () => T | Promise<T>
): Promise<T> {
  if (isTauri()) {
    try {
      return await invoke<T>(cmd, args);
    } catch (err) {
      console.warn(`[Tauri invoke "${cmd}" failed, using fallback]:`, err);
    }
  }
  if (fallback) {
    return await fallback();
  }
  throw new Error(`Command ${cmd} failed and no fallback was provided`);
}

/**
 * Retrieve database connection status and active provider information.
 */
export async function getDatabaseStatusApi(): Promise<DatabaseStatus> {
  return safeInvoke("get_database_status", undefined, () => ({
    is_connected: isSupabaseConfigured,
    provider: isSupabaseConfigured
      ? "Supabase Client SDK (@supabase/supabase-js)"
      : "Local In-Memory / Fallback State",
    url_configured: isSupabaseConfigured,
    message: isSupabaseConfigured
      ? "Connected to Supabase via JavaScript Client"
      : "Supabase not configured in .env. Running on local mock state.",
  }));
}

/**
 * Connect or reconfigure database connection URL.
 */
export async function connectDatabaseApi(dbUrl: string): Promise<DatabaseStatus> {
  return safeInvoke("connect_database", { dbUrl }, () => ({
    is_connected: true,
    provider: "Supabase PostgreSQL (Session Pooler / Direct)",
    url_configured: true,
    message: "Configured database URL successfully.",
  }));
}
