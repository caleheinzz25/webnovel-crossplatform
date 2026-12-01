# Autheria — Cross-Platform Webnovel Platform

**Autheria** is a modern, cross-platform webnovel reading, translation, and publishing application built for **Web**, **Desktop** (Linux / macOS / Windows via Tauri v2), and **Android** (APK / AAB). It combines a fast SolidJS frontend, Supabase PostgreSQL cloud backend, WebAssembly SQLite local offline storage, and multi-provider AI translation & metadata analysis.

---

## Key Features

- **Cross-Platform Native & Web Experience**
  - Single codebase compiled to Web (`vite build`), Desktop (`tauri build`), and signed Android (`app-universal-release.apk` / `.aab` via `aarch64`).
  - Adaptive **Dark** and **Light** UI themes, plus customizable Reader themes (Dark, Light, Sepia, Midnight) with font size, line height, and reading progress persistence.
- **Multi-Provider AI Translation & Cloud Key Sync**
  - Supports **Google Gemini**, **DeepSeek**, and **OpenRouter** (including free-tier fallback chains) for real-time chapter translation and automatic novel metadata/synopsis/character analysis.
  - API keys and preferred AI provider are persisted both locally (`localStorage`) and synced to the user's Supabase Cloud profile (`profiles` table).
- **Private Offline SQLite Storage & Multi-Format Export**
  - Upload `.txt` or `.epub` novels privately into an in-browser/on-device **SQLite 3 WebAssembly (`sql.js`)** database—accessible only to the local user without internet or level requirements.
  - Read offline novels directly in the **Library (`Offline (SQLite)` tab)** and export the entire collection as `.sqlite`, `.zip` (SQLite binary + `.txt` chapters + `metadata.json` + manifest), or `.json`.
- **Single & Batch Archive Uploading with Strict Deduplication**
  - Supports single `.txt` / `.epub` uploads and bulk `.zip` / `.rar` archive extraction (`fflate` / `unrar-js`) with configurable chapter heading presets (`auto`, CJK, Japanese, Korean, English, Indonesian, numeric, custom regex, or fixed word count).
  - Strict deduplication (`normalizeTitleForDedup`) prevents duplicate novels across cloud catalog, submission queue, same-batch archives, and local SQLite—handling `_Unicode` suffixes, bracketed tags, Traditional/Simplified CJK variants, and `title` vs `raw_title` cross-checks.
- **Advance Search & Catalog Discovery**
  - Real-time filtering by query, description-only search, publication status, release status, chapter/character bounds, date added, minimum rating/readers, genre/tag `AND`/`OR` matching, excluded tags, and multi-field sorting in List or Grid view.
- **Progression, Roles & Moderation**
  - XP & Level system (`Level 1` -> `Level 2` at 2,000 XP -> `Level 3` at 5,000 XP) gating community voting, cloud uploads (with 7-day cooldown for members), and community edits.
  - Full **Admin Dashboard** (`/admin`) for reviewing pending submissions, managing the catalog, and moderating users.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | [SolidJS](https://www.solidjs.com/) + TypeScript |
| **Routing & Data** | [TanStack Solid Router](https://tanstack.com/router) & [TanStack Solid Query](https://tanstack.com/query) |
| **Styling & Icons** | [Tailwind CSS v4](https://tailwindcss.com/) + [Lucide Solid](https://lucide.dev/) |
| **Desktop & Mobile Shell** | [Tauri v2](https://v2.tauri.app/) (Rust + Android Studio / Gradle) |
| **Cloud Backend** | [Supabase](https://supabase.com/) (PostgreSQL + Auth) |
| **Offline Database** | [sql.js](https://sql.js.org/) (SQLite 3 WebAssembly) |
| **Archive & Parsing** | `fflate` (ZIP / EPUB) + `unrar-js` (RAR) |
| **Runtime & Build** | [Bun](https://bun.sh/) + [Vite v8](https://vite.dev/) |

---

## Quick Start

### 1. Prerequisites
- **Bun** (`>= 1.x`)
- **Rust & Cargo** (for Tauri desktop/Android builds)
- **Android SDK & NDK** (for Android builds; see [Deployment Guide](docs/DEPLOYMENT.md))

### 2. Installation & Environment Setup
```bash
git clone git@github.com:caleheinzz25/webnovel-crossplatform.git
cd webnovel-crossplatform
bun install
cp .env.example .env
```
Fill in `.env` with your Supabase credentials (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, etc.).

### 3. Run Development Server
```bash
# Web development server
bun run dev

# Tauri desktop development
bun run tauri dev
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `bun run dev` | Start Vite development server |
| `bun run build` | Build production web bundle (`dist/`) |
| `bun run serve` | Preview production web build |
| `bun run tauri` | Run Tauri CLI |
| `bun run build:android:apk` | Build signed Android APK (`aarch64`) |
| `bun run build:android:aab` | Build signed Android AAB (`aarch64`) |
| `bun run build:android` | Build both signed Android APK & AAB (`aarch64`) |
| `bun test` | Run all 18 unit & integration test suites |

---

## Project Structure

```text
webnovel-crossplatform/
├── docs/                       # Detailed technical documentation
├── public/                     # Static assets including sql-wasm.wasm
├── src/
│   ├── components/             # Reusable UI components (admin, novel, profile, reader, upload)
│   ├── data/                   # Fallback mock data
│   ├── lib/                    # Core utilities (Supabase client, processors, AI store, theme)
│   ├── routes/                 # File-based TanStack Router pages
│   └── services/               # Domain API & storage services (Supabase, SQLite, AI)
├── src-tauri/                  # Tauri v2 Rust backend & Android Gradle project
├── supabase/                   # PostgreSQL schema, migrations, and cleanup scripts
└── tests/                      # Bun test suites (18 files)
```

---

## Documentation

For in-depth technical details, see the `docs/` directory:

- **[Architecture Overview](docs/ARCHITECTURE.md)** — Routing, service layer, state management, Tauri Rust bridge, and offline/cloud data flow.
- **[Features & Workflows](docs/FEATURES.md)** — AI translation & cloud key sync, SQLite offline storage & export, batch archive upload, deduplication, advance search, and XP/role gating.
- **[Database Schema](docs/DATABASE.md)** — Supabase PostgreSQL tables, migrations, and local SQLite WASM schema.
- **[Build & Deployment](docs/DEPLOYMENT.md)** — Environment setup, Web/Desktop builds, and signed Android APK/AAB generation.
