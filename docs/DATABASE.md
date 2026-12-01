# Database Schema

Autheria uses **Supabase (PostgreSQL)** for cloud persistence and **SQLite 3 WebAssembly (`sql.js`)** for private local offline storage.

---

## 1. Cloud Database (Supabase PostgreSQL)

Schema definitions and incremental migrations live in `supabase/schema.sql` and `supabase/migrations/`:

| Migration File | Purpose |
| :--- | :--- |
| `20261120000000_initial_schema.sql` | Core tables, indexes, and initial setup |
| `20261120000001_cleanup.sql` | Cleanup utilities |
| `20261120000002_add_openrouter_api_key.sql` | Adds `openrouter_api_key` to `profiles` |
| `20261120000003_add_gemini_and_deepseek_keys.sql` | Adds `gemini_api_key`, `deepseek_api_key`, and `ai_provider` to `profiles` |

### Core Tables

- **`public.profiles`**
  - Stores user identity (`id`, `username`, `email`, `avatar`, `bio`, `role`), progression (`level`, `xp`, `xp_to_next`, `badges`, `apples`, `tickets`, `gems`), reading stats (`novels_read`, `chapters_read`, `reading_streak_days`), and synced AI configuration (`openrouter_api_key`, `gemini_api_key`, `deepseek_api_key`, `ai_provider`).
- **`public.novels`**
  - Master catalog of published novels (`id`, `title`, `raw_title`, `author`, `cover`, `synopsis`, `status`, `rating`, `readers`, `views`, `votes`, `chapters`, `tags`, `gender`, `created_at`).
- **`public.chapters`**
  - Chapter content linked by `novel_id` (`id`, `novel_id`, `chapter_number`, `title`, `sub_title`, `model`, `paragraphs`, `created_at`).
- **`public.library_novels`**
  - User bookmarks, custom folders (`Reading`, `Read Later`, `Completed`, etc.), and last-read chapter progress (`user_id`, `novel_id`, `folder`, `current_chapter`).
- **`public.novel_submissions`**
  - Moderation queue for Member-uploaded novels (`Pending Approval`, `Approved`, `Rejected`, `admin_notes`).
- **`public.reader_settings`**
  - Synced reader preferences (font size, theme, line height, translation target language).
- **`public.vote_candidates`**
  - Candidates for community release voting.
- **`public.novel_requests`**
  - User-submitted novel translation/upload requests.
- **`public.community_posts`**
  - Community discussions and posts.

---

## 2. Local Offline Database (SQLite 3 WASM)

Managed by `src/services/sqliteService.ts` using `sql.js` (`public/sql-wasm.wasm`) and persisted in `localStorage` (`autheria_sqlite_db_binary`):

- **`offline_novels`**
  - Stores private offline novel metadata (`id` prefixed with `offline-`, `title`, `raw_title`, `author`, `genre`, `tags`, `cover`, `synopsis`, `status`, `chapters_count`, `words_count`, `file_name`, `file_size`, `created_at`).
- **`offline_chapters`**
  - Stores full chapter text for each offline novel (`id`, `novel_id`, `chapter_number`, `title`, `content`, `words_count`, `created_at`), cascade-deleted when the parent offline novel is removed.
