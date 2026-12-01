# Architecture Overview

Autheria is structured as a modular **SolidJS** application powered by **TanStack Router** (file-based routing), **TanStack Query** (caching & async state), a **Service Layer** abstracting Supabase/Tauri/SQLite, and a **Tauri v2** native shell for Desktop and Android.

---

## 1. High-Level Data Flow

```text
┌────────────────────────────────────────────────────────────────────┐
│                        UI Layer (SolidJS)                          │
│         src/routes/*   &   src/components/*                        │
└───────────────────────────────┬────────────────────────────────────┘
                                │ TanStack Query / Signals
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│                      Service Layer (src/services/)                 │
│  novelService │ chapterService │ libraryService │ profileService   │
│  sqliteService│ openrouter     │ adminService   │ authService      │
└───────┬───────────────────────┬──────────────────────────┬─────────┘
        │                       │                          │
        ▼                       ▼                          ▼
┌───────────────┐     ┌──────────────────┐      ┌────────────────────┐
│   Supabase    │     │  SQLite 3 WASM   │      │   Tauri v2 Rust    │
│  PostgreSQL   │     │ (sql.js + local) │      │ (src-tauri/src/*)  │
└───────────────┘     └──────────────────┘      └────────────────────┘
```

---

## 2. Routing (`src/routes/`)

TanStack Router maps files in `src/routes/` directly to application URLs:

| Route File | Path | Purpose |
| :--- | :--- | :--- |
| `__root.tsx` | `/` (layout) | Root shell, `Header`, `Footer`, `SidebarDrawer`, theme initialization |
| `index.tsx` | `/` | Home discovery feed, trending & recently updated novels |
| `novels.tsx` | `/novels` | Browse full novel catalog |
| `search.tsx` | `/search` | Advance Search with multi-criteria filtering, chips, sorting, and List/Grid views |
| `novel.$id.tsx` | `/novel/:id` | Novel detail page (synopsis, tags, chapters, reviews, library actions) |
| `read.$novelId.tsx` | `/read/:novelId` | Distraction-free reader with AI translation, TTS/theme/font settings |
| `library.tsx` | `/library` | Cloud library folders + dedicated `Offline (SQLite)` tab + Export All modal |
| `upload.tsx` | `/upload` | Single `.txt`/`.epub` upload (Offline SQLite or Cloud) + Batch `.zip`/`.rar` tab |
| `profile.tsx` | `/profile` | User profile, XP/level progress, AI API key settings, library & apple tabs |
| `admin.tsx` | `/admin` | Admin moderation dashboard (submissions review, catalog management, users) |
| `vote.tsx` | `/vote` | Release voting for Level 2+ users |
| `ranking.tsx`, `leaderboard.tsx`, `tier-list.tsx` | `/ranking`, `/leaderboard`, `/tier-list` | Rankings, XP leaderboard, and curated tier lists |
| `community.tsx`, `request.tsx`, `news.tsx` | `/community`, `/request`, `/news` | Community discussions, novel requests, and announcements |
| `for-you.tsx`, `random.tsx` | `/for-you`, `/random` | Personalized recommendations & random novel picker |
| `login.tsx`, `register.tsx` | `/login`, `/register` | Supabase authentication pages |
| `about.tsx`, `faq.tsx` | `/about`, `/faq` | About & FAQ pages |

---

## 3. Service Layer (`src/services/`)

All external I/O and persistence is encapsulated in `src/services/` and re-exported through `src/services/api.ts` and `src/services/index.ts`:

- **`novelService.ts`**: Catalog queries (`getNovels`, `getNovelDetail`, `searchNovelsApi`), reader/view tracking, and strict deduplication (`normalizeTitleForDedup`, `checkNovelTitleExistsApi`).
- **`chapterService.ts`**: Chapter list & content fetching for both cloud (`chapters` table) and offline (`offline-*` IDs routed to `sqliteService.ts`).
- **`sqliteService.ts`**: Manages the `sql.js` WebAssembly database (`autheria_sqlite_db_binary` in `localStorage`), offline CRUD (`saveOfflineNovel`, `getOfflineNovels`, `deleteOfflineNovel`), and export (`exportAllNovelsAsSqlite`, `exportAllNovelsAsZip`, `exportAllNovelsAsJson`).
- **`libraryService.ts`**: Cloud `library_novels` folder management (`Reading`, `Read Later`, `Completed`, custom folders) and reading progress syncing.
- **`profileService.ts`**: User profile retrieval, XP/level calculation, and syncing AI settings (`gemini_api_key`, `deepseek_api_key`, `openrouter_api_key`, `ai_provider`) between Supabase `profiles` and `localStorage`.
- **`openrouter.ts`**: Unified AI client supporting Google Gemini, DeepSeek, and OpenRouter (with automatic free-model fallback chain on rate limits), plus key persistence helpers that sync to Supabase.
- **`adminService.ts`**: Submission queue (`novel_submissions`), approval/rejection workflows, and direct catalog publishing (`publishNovelAndChaptersToDatabase`).
- **`authService.ts`**: Supabase Auth session handling (`signIn`, `signUp`, `signOut`) and active user tracking.

---

## 4. Processing Libraries (`src/lib/`)

- **`textProcessor.ts`**: Splits raw `.txt` files into chapters using encoding detection, word-count chunking, or regex heading presets (`auto`, `chinese`, `japanese`, `korean`, `episode`, `indonesian`, `english`, `numeric`, or custom regex).
- **`epubProcessor.ts`**: Extracts metadata (title, author), spine order, and XHTML chapter text from `.epub` files using `fflate`.
- **`batchArchiveProcessor.ts` & `batchUploadStore.ts`**: Unpacks `.zip` and `.rar` archives, parses each contained novel, runs AI metadata analysis, enforces intra-batch & cloud deduplication, and publishes sequentially with live terminal logs.
- **`translationService.ts`**: Detects source language (Chinese Hanzi, Japanese Kana, Korean Hangul, Russian Cyrillic, Indonesian, English) and routes paragraphs to the configured AI provider.
- **`theme.ts`**: Global Dark/Light theme state synced to `document.documentElement` attributes and `localStorage`.

---

## 5. Tauri v2 Native Backend (`src-tauri/`)

- **`src-tauri/src/lib.rs` & `main.rs`**: Initializes the Tauri v2 runtime, plugins (`tauri-plugin-opener`), and command handlers in `commands/`.
- **`src-tauri/tauri.conf.json`**: Configures product name (`Autheria`), bundle identifier (`com.autheria.app`), dev URL (`http://localhost:1420`), and multi-platform bundle targets.
- **`src-tauri/gen/android/`**: Generated Android Studio / Gradle project targeting `compileSdk = 37`, `minSdk = 24`, `targetSdk = 37`, and `aarch64-linux-android`.
