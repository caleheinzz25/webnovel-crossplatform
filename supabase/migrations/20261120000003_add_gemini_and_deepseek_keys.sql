-- Migration: Add gemini_api_key, deepseek_api_key, and ai_provider to profiles for multi-provider AI support
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gemini_api_key TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS deepseek_api_key TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ai_provider TEXT DEFAULT 'gemini';

COMMENT ON COLUMN public.profiles.gemini_api_key IS 'User Google Gemini API Key for zero rate-limit fast analysis';
COMMENT ON COLUMN public.profiles.deepseek_api_key IS 'User DeepSeek API Key for high reasoning and deep analysis';
COMMENT ON COLUMN public.profiles.ai_provider IS 'Active default AI provider (gemini, deepseek, or openrouter)';
