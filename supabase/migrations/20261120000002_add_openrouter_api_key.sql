-- Migration: Add openrouter_api_key to profiles for global AI features
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS openrouter_api_key TEXT;
COMMENT ON COLUMN public.profiles.openrouter_api_key IS 'User OpenRouter API Key for global AI analysis, translation, and novel utilities';
