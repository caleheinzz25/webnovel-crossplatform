-- ====================================================================
-- SUPABASE SCHEMA FOR WEBNOVEL CROSSPLATFORM
-- ====================================================================
-- You can run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 2. User Profiles Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY DEFAULT 'caleheinzz',
    username TEXT NOT NULL DEFAULT 'caleheinzz',
    email TEXT DEFAULT 'caleheinzz@example.com',
    avatar TEXT DEFAULT 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
    bio TEXT DEFAULT 'Lover of Xianxia, Wuxia, and Sci-Fi novels. Daily active reader on Autheria.',
    role TEXT DEFAULT 'Supporter VIP',
    level INTEGER DEFAULT 2,
    xp INTEGER DEFAULT 1420,
    xp_to_next INTEGER DEFAULT 2000,
    badges TEXT[] DEFAULT ARRAY['Top Supporter', 'Early Adopter', 'Bookworm'],
    apples NUMERIC DEFAULT 3108.83,
    tickets INTEGER DEFAULT 42,
    gems INTEGER DEFAULT 150,
    novels_read INTEGER DEFAULT 24,
    chapters_read INTEGER DEFAULT 1480,
    reading_streak_days INTEGER DEFAULT 18,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 3. Reader Settings Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reader_settings (
    id TEXT PRIMARY KEY DEFAULT 'caleheinzz',
    theme TEXT DEFAULT 'navy',
    font_family TEXT DEFAULT 'Nunito',
    font_size INTEGER DEFAULT 16,
    line_height TEXT DEFAULT 'default',
    term_colors_enabled BOOLEAN DEFAULT TRUE,
    translation_mode TEXT DEFAULT 'Standard',
    web_engine TEXT DEFAULT 'Google',
    auto_unlock BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 4. Novels Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.novels (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    raw_title TEXT,
    cover TEXT,
    status TEXT DEFAULT 'Ongoing',
    views TEXT DEFAULT '0',
    chapters INTEGER DEFAULT 0,
    rating NUMERIC(3, 1) DEFAULT 4.8,
    readers INTEGER DEFAULT 0,
    characters TEXT DEFAULT '0K',
    gems INTEGER DEFAULT 0,
    ai_progress NUMERIC(5, 1) DEFAULT 0.0,
    unlocked_chapters INTEGER DEFAULT 50,
    total_ai_chapters INTEGER DEFAULT 0,
    gender TEXT DEFAULT 'Male',
    tags TEXT[] DEFAULT '{}',
    synopsis TEXT,
    author_raw TEXT,
    author_pinyin TEXT,
    latest_chapter TEXT,
    updated_at_text TEXT,
    votes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 5. Chapters Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chapters (
    id BIGSERIAL PRIMARY KEY,
    novel_id TEXT NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
    chapter_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    sub_title TEXT,
    model TEXT DEFAULT 'Standard',
    paragraphs TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (novel_id, chapter_number)
);

-- --------------------------------------------------------------------
-- 6. User Library Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.library_novels (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'caleheinzz',
    novel_id TEXT NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
    current_chapter INTEGER DEFAULT 1,
    total_chapters INTEGER DEFAULT 1,
    folder TEXT DEFAULT 'Reading',
    last_read_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, novel_id)
);

-- --------------------------------------------------------------------
-- 7. Vote Candidates Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vote_candidates (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    raw_title TEXT,
    genre TEXT,
    votes INTEGER DEFAULT 0,
    cover TEXT,
    description TEXT,
    requested_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 8. Novel Requests Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.novel_requests (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    raw_title TEXT,
    genre TEXT,
    source_url TEXT,
    reason TEXT,
    upvotes INTEGER DEFAULT 1,
    status TEXT DEFAULT 'Pending Review',
    requested_by TEXT DEFAULT 'caleheinzz',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 9. Community Posts Table
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_posts (
    id BIGSERIAL PRIMARY KEY,
    author TEXT NOT NULL,
    author_avatar TEXT,
    author_tier TEXT DEFAULT 'Member',
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'Discussions',
    likes INTEGER DEFAULT 0,
    replies INTEGER DEFAULT 0,
    pinned_badge TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reader_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.novels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_novels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vote_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.novel_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

-- Allow public read access to all catalog/content data
CREATE POLICY "Public read novels" ON public.novels FOR SELECT USING (true);
CREATE POLICY "Public read chapters" ON public.chapters FOR SELECT USING (true);
CREATE POLICY "Public read vote_candidates" ON public.vote_candidates FOR SELECT USING (true);
CREATE POLICY "Public read requests" ON public.novel_requests FOR SELECT USING (true);
CREATE POLICY "Public read community_posts" ON public.community_posts FOR SELECT USING (true);
CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Public read reader_settings" ON public.reader_settings FOR SELECT USING (true);
CREATE POLICY "Public read library_novels" ON public.library_novels FOR SELECT USING (true);

-- Allow authenticated/anon write access for interaction
CREATE POLICY "Allow all to update vote" ON public.vote_candidates FOR UPDATE USING (true);
CREATE POLICY "Allow all to insert requests" ON public.novel_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all to update requests" ON public.novel_requests FOR UPDATE USING (true);
CREATE POLICY "Allow all to insert community" ON public.community_posts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all to update community" ON public.community_posts FOR UPDATE USING (true);
CREATE POLICY "Allow all to insert library" ON public.library_novels FOR ALL USING (true);
CREATE POLICY "Allow all to update profile" ON public.profiles FOR ALL USING (true);
CREATE POLICY "Allow all to update settings" ON public.reader_settings FOR ALL USING (true);

-- ====================================================================
-- SEED DATA (Mock Data Pre-populated)
-- ====================================================================

-- 1. Profile & Settings
INSERT INTO public.profiles (id, username, bio) 
VALUES ('caleheinzz', 'caleheinzz', 'Lover of Xianxia, Wuxia, and Sci-Fi novels. Daily active reader on Autheria.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reader_settings (id, theme) 
VALUES ('caleheinzz', 'navy')
ON CONFLICT (id) DO NOTHING;

-- 2. Initial Novels
INSERT INTO public.novels (id, title, raw_title, cover, status, views, chapters, rating, readers, characters, ai_progress, unlocked_chapters, total_ai_chapters, gender, tags, synopsis, author_raw, author_pinyin, latest_chapter, updated_at_text, votes)
VALUES 
(
    'pampered-heiress-1960s',
    'THE PAMPERED HEIRESS TAKES ON HONG KONG IN THE 1960S',
    '穿成六零娇小姐: 带空间勇闯香江',
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80',
    'Completed',
    '166',
    333,
    4.8,
    32,
    '629K',
    15.0,
    50,
    333,
    'Female',
    ARRAY['Female', 'Business Management', 'Transmigration', 'Drama', 'Historical', 'Josei', 'Romance', 'Slice-Of-Life', 'Urban-Life'],
    '[Time Travel, Historical Fiction, Sweet Romance, 1v1, Both Virgins, Space, Entrepreneurial Riches] Su Manman transmigrated into the body of a pampered young lady from the Su family with the same name but a different fate...',
    '爱吃三华李的猫',
    'Ai Chi San Hua Li De Mao',
    'Bab 333 (Selesai) - Masa Depan Cerah di Victoria Harbour',
    '10 menit yang lalu',
    104
),
(
    'where-are-magical-relics',
    'WHERE ARE THE MAGICAL RELICS?',
    '神奇的遗物在哪里',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
    'Ongoing',
    '89.4K',
    53,
    4.9,
    2,
    '105K',
    94.3,
    50,
    53,
    'Male',
    ARRAY['Transmigration', 'Adventure', 'Fantasy', 'Mystery', 'Urban-Life'],
    'Welcome to Vientiane City. Here, talent abounds: people are eloquent and capable. Opportunities abound, and every industry is thriving. With a skill, you can achieve great success and reach new heights...',
    '虚鸣',
    'Xu Ming',
    'Bab 53 - Ruang Penyimpanan Rahasia Distrik 7',
    '25 menit yang lalu',
    91
),
(
    'witcher-dragonborn-skyrim',
    'THE WITCHER: DRAGONBORN OF SKYRIM',
    '猎魔人：天际的龙裔',
    'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=400&auto=format&fit=crop&q=80',
    'Ongoing',
    '42.1K',
    169,
    4.7,
    3,
    '322K',
    29.6,
    50,
    169,
    'Male',
    ARRAY['Action', 'Adventure', 'Fantasy', 'Fan-Fiction', 'Game'],
    'Crossing into the world of Skyrim as a Witcher with mutant witcher signs and an alchemy laboratory system. From Helgen to the High Hrothgar, unraveling ancient dragon prophecies...',
    '天际行者',
    'Tian Ji Xing Zhe',
    'Bab 169 - Panggilan Suara Abu di Solstheim',
    '45 menit yang lalu',
    86
)
ON CONFLICT (id) DO NOTHING;

-- 3. Initial Chapters
INSERT INTO public.chapters (novel_id, chapter_number, title, sub_title, model, paragraphs)
VALUES (
    'where-are-magical-relics',
    1,
    '#1 Chapter 1 Thank you, bro',
    'Chapter 1: Thank you, Bro',
    'Standard',
    ARRAY[
        '"Where did this bring me?" Zheng Yichen rubbed his arms, looking around at the alien surroundings where he stood.',
        'It was dark and damp here, with sticky moss clinging to the walls emitting a faint greenish fluorescent glow.',
        'Creatures resembling snails were hanging above, yet they weren''t white or soft.',
        'Their surfaces were oily and black. Before he could observe them more closely, a rat the size of a cat dashed out and snatched the ''snail'' he was staring at.',
        'This was the first time in Zheng Yichen''s life seeing a rat of this size in person!'
    ]
)
ON CONFLICT (novel_id, chapter_number) DO NOTHING;

-- 4. Initial Vote Candidates
INSERT INTO public.vote_candidates (title, raw_title, genre, votes, cover, description, requested_by)
VALUES 
('I Cultivate Immortality Through Science', '我在修仙界搞科研', 'Sci-Fi / Xianxia', 1840, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&q=80', 'Using quantum mechanics and genetic engineering to decode ancient spiritual qi techniques.', 'DaoistScientist'),
('Rebuilding the Sect in the Cyber Era', '赛博修仙：开局重构护山大阵', 'Cyberpunk / Cultivation', 1420, 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=200&q=80', 'Neon lights, cybernetic meridians, and artificial intelligence sword spirits.', 'NeonSword'),
('The Alchemist of the Wasteland', '废土炼金师', 'Post-Apocalyptic / Fantasy', 980, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=200&q=80', 'Surviving nuclear ruins by purifying radiation with forbidden ancient alchemy circles.', 'RadioactiveSage');
