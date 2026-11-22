-- ====================================================================
-- SUPABASE CLEANUP & RESET MIGRATION
-- ====================================================================
-- Use this script in your Supabase SQL Editor (or via CLI) if you want
-- to completely wipe all tables, relationships, and RLS policies created
-- for Webnovel Crossplatform and return to a clean database state.
-- ====================================================================

-- 1. Drop Dependent Child Tables First (or with CASCADE)
DROP TABLE IF EXISTS public.chapter_comments CASCADE;
DROP TABLE IF EXISTS public.community_comments CASCADE;
DROP TABLE IF EXISTS public.community_discussions CASCADE;
DROP TABLE IF EXISTS public.novel_characters CASCADE;
DROP TABLE IF EXISTS public.novel_reports CASCADE;
DROP TABLE IF EXISTS public.novel_revisions CASCADE;
DROP TABLE IF EXISTS public.novel_import_jobs CASCADE;
DROP TABLE IF EXISTS public.power_stone_votes CASCADE;
DROP TABLE IF EXISTS public.reading_history CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.user_notifications CASCADE;
DROP TABLE IF EXISTS public.user_reader_settings CASCADE;
DROP TABLE IF EXISTS public.bookmarks CASCADE;
DROP TABLE IF EXISTS public.novel_tags CASCADE;
DROP TABLE IF EXISTS public.tags CASCADE;
DROP TABLE IF EXISTS public.library_novels CASCADE;
DROP TABLE IF EXISTS public.chapters CASCADE;
DROP TABLE IF EXISTS public.community_posts CASCADE;
DROP TABLE IF EXISTS public.novel_requests CASCADE;
DROP TABLE IF EXISTS public.vote_candidates CASCADE;

-- 2. Drop Parent Tables
DROP TABLE IF EXISTS public.novels CASCADE;
DROP TABLE IF EXISTS public.reader_settings CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 3. Drop Custom Sequences or Extensions if necessary
-- (uuid-ossp is usually kept for other Supabase features, so we leave it intact)

-- 4. Verification & Output Notice
DO $$
BEGIN
    RAISE NOTICE '=======================================================';
    RAISE NOTICE 'Cleanup complete: All Webnovel tables and policies dropped.';
    RAISE NOTICE 'You can now re-run schema.sql to re-initialize.';
    RAISE NOTICE '=======================================================';
END $$;
