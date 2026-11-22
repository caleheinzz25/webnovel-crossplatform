import { describe, it, expect } from "bun:test";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://rihnnczsnqliwvhleqlh.supabase.co";
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_GUb6GikHPda4EKGC1v0xPQ_ZvA6_WVU";
const supabase = createClient(supabaseUrl, supabaseKey);

describe("Supabase PostgreSQL Integration & Schema Health", () => {
  it("should connect to Supabase and query public.novels", async () => {
    let result = await supabase.from("novels").select("id, title, status, chapters").limit(5);
    if (result.error) {
      result = await supabase.from("novels").select("id, title, status, chapters").limit(5);
    }
    expect(result.error).toBeNull();
    expect(result.data).toBeDefined();
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data!.length).toBeGreaterThan(0);
  }, 30000);

  it("should verify public.profiles table and admin user", async () => {
    const { data, error } = await supabase.from("profiles").select("*");
    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(Array.isArray(data)).toBe(true);
    expect(data!.length).toBeGreaterThan(0);

    const hasAdmin = data!.some(
      (p: any) => p.role?.toLowerCase() === "admin" || p.email === "admin@autheria.com"
    );
    expect(hasAdmin).toBe(true);
  }, 15000);

  it("should query public.vote_candidates table", async () => {
    const { data, error } = await supabase.from("vote_candidates").select("id, title, votes");
    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(Array.isArray(data)).toBe(true);
  });

  it("should query public.reader_settings table", async () => {
    const { data, error } = await supabase.from("reader_settings").select("id, theme, font_family").limit(1);
    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(Array.isArray(data)).toBe(true);
  });

  it("should verify public.library_novels table exists and is accessible", async () => {
    const { error } = await supabase.from("library_novels").select("id").limit(1);
    expect(error).toBeNull();
  });

  it("should verify public.community_posts table exists and is accessible", async () => {
    const { error } = await supabase.from("community_posts").select("id").limit(1);
    expect(error).toBeNull();
  });

  it("should verify public.novel_requests table exists and is accessible", async () => {
    const { error } = await supabase.from("novel_requests").select("id").limit(1);
    expect(error).toBeNull();
  });

  it("should verify public.novel_submissions table exists and is accessible", async () => {
    const { error } = await supabase.from("novel_submissions").select("id").limit(1);
    expect(error).toBeNull();
  });
});
