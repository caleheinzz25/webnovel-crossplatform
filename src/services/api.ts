/**
 * Autheria Backend Service Facade
 * 
 * Re-exports all domain services and types from modular services under src/services/*.
 * This facade provides 100% backward compatibility for all existing imports.
 */

export * from "./index";
export { supabase, isSupabaseConfigured, getSupabaseConfigStatus } from "../lib/supabase";
