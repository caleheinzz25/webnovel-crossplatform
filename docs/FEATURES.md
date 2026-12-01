# Features & Workflows

This document covers the core workflows implemented in Autheria.

---

## 1. Offline SQLite Storage & Multi-Format Export

Users can upload and store novels **privately on their own device** without requiring an internet connection, account level, or cloud moderation.

- **How it works (`src/services/sqliteService.ts`):**
  - Uses `sql.js` (`public/sql-wasm.wasm`) to run a full SQLite 3 database in WebAssembly.
  - Database binary is serialized and persisted to `localStorage` under `autheria_sqlite_db_binary`.
  - Offline novels are assigned IDs prefixed with `offline-` (e.g., `offline-1795...`).
  - `getNovels()`, `getNovelDetail()`, `getChapterList()`, and `getChapterContent()` automatically detect `offline-` IDs or merge offline entries so they open seamlessly in `/novel/:id` and `/read/:novelId`.
- **Library Isolation (`src/routes/library.tsx`):**
  - Offline SQLite novels are displayed in their own dedicated **Offline (SQLite)** tab inside `/library`, separate from cloud-synced library novels.
- **Export All Novels:**
  - Accessible from both `/upload` and `/library` via the **Export** modal:
    1. **`.sqlite`**: Raw SQLite 3 database binary (`autheria_database_<timestamp>.sqlite`).
    2. **`.zip`**: Archive containing `autheria_offline_database.sqlite`, per-novel `.txt` chapter files, `metadata.json`, and catalog manifest.
    3. **`.json`**: Complete JSON backup of all offline novels and chapters.

---

## 2. Single & Batch Novel Upload with Strict Deduplication

### Single Upload (`/upload`)
1. **Target Mode:** Choose between **Simpan Offline (SQLite Lokal)** or **Publik Cloud** (requires Level 2+ for Members; instant publish for Admins).
2. **File Parsing (Bagian 1):** Upload `.txt` or `.epub`. Supports auto-heading detection across 8 presets (`auto`, `chinese`, `japanese`, `korean`, `episode`, `indonesian`, `english`, `numeric`), custom regex, or fixed word-count splitting.
3. **Chapter Preview (Bagian 2):** Inspect, search, and edit individual chapter titles before saving.
4. **Metadata & AI Analysis (Bagian 3):** Auto-fill title, raw title, author, genre, tags, status, and synopsis—or click **Analisa AI** to generate them from sample excerpts (start & end of manuscript).

### Batch Archive Upload (`src/components/BatchUploadTab.tsx` & `src/lib/batchUploadStore.ts`)
- Accepts `.zip` (`fflate`) or `.rar` (`unrar-js`) archives containing multiple `.txt` / `.epub` novels.
- Extracts, parses, runs optional AI metadata analysis, and publishes novels sequentially with a live terminal log.

### Strict Deduplication (`normalizeTitleForDedup`)
To prevent duplicate novels from entering the catalog or offline storage:
- `normalizeTitleForDedup` in `src/services/novelService.ts` strips `_Unicode`, `【...】`, `[...]`, `(...)`, punctuation, and whitespace, and normalizes common Traditional Chinese characters to Simplified Chinese.
- `checkNovelTitleExistsApi` checks:
  - Exact & case-insensitive `title`
  - Slugified ID (`id === slugId`)
  - Exact & normalized `raw_title`
  - Cross-checks (`new title === existing raw_title` and `new raw_title === existing title`)
  - Both `novels` catalog and active `novel_submissions` (excluding `Rejected`).
- `batchUploadStore.ts` additionally tracks `seenInBatch` to block duplicate files within the same archive.

---

## 3. Multi-Provider AI & Cloud API Key Sync

Autheria supports three AI providers in `src/services/openrouter.ts`:
- **Google Gemini** (`autheria_gemini_api_key`)
- **DeepSeek** (`autheria_deepseek_api_key`)
- **OpenRouter** (`autheria_openrouter_api_key`, with automatic free-model fallback chain on HTTP 429 rate limits)

**Cloud Sync (`src/services/profileService.ts`):**
- Saving any API key or switching providers from `/profile`, the Profile Edit modal, or `/upload` automatically calls `updateUserAiSettingsApi`, persisting `gemini_api_key`, `deepseek_api_key`, `openrouter_api_key`, and `ai_provider` to the Supabase `profiles` table.
- When logging in on a new browser or device, `getUserProfileApi` automatically seeds the cloud-stored keys back into `localStorage`.

---

## 4. Advance Search (`/search`)

Implemented in `src/routes/search.tsx` and connected to `Header.tsx` quick search:
- **Text Query:** Matches `title`, `rawTitle`, `author.raw`, `author.pinyin`, `synopsis`, and `tags` (or strictly `synopsis` when `descOnly` is checked).
- **Filters:** Publication status (`Ongoing`, `Completed`, `Hiatus`, `Dropped`), release status (`Released`, `In Voting`), chapter/character bounds (`Min`/`Max` + quick presets), date added (`Past 24 Hours`, `Past Week`, `Past Month`, `Past Year`), minimum rating/reviews, genre & tag `AND`/`OR` matching, and excluded tags.
- **Display & Sorting:** Sort by `Date Added`, `Rating`, `Total Chapters`, or `Readers` (Ascending/Descending), with List (`NovelCard`) and Grid (`NovelGridCard`) view modes.

---

## 5. User Progression & Role Gating

- **Levels (based on XP, +1 XP per chapter read):**
  - **Level 1:** `0 – 1,999 XP` (Reading, Library, Offline SQLite)
  - **Level 2:** `2,000 – 4,999 XP` (Unlocks Release Voting & Cloud Novel Upload with 7-day cooldown)
  - **Level 3:** `5,000+ XP` (Unlocks Community Edit, Lore Edit, and Tags Edit)
- **Roles:**
  - `Member`: Subject to level requirements and weekly upload cooldown.
  - `Admin`: Fixed at Level 3, bypasses upload cooldowns, publishes directly to `novels`, and accesses `/admin`.
