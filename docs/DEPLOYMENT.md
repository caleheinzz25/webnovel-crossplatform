# Build & Deployment Guide

This guide covers environment configuration, running tests, and building production artifacts for **Web**, **Desktop**, and **Signed Android**.

---

## 1. Environment Variables

Copy `.env.example` to `.env` and configure your Supabase project:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DATABASE_URL=postgresql://postgres.your-project-ref:your-password@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
```

> **Note:** Never commit `.env`, `src-tauri/gen/android/key.properties`, or `*.jks` keystore files to version control.

---

## 2. Testing

Run the full test suite (18 test files covering search, offline SQLite, upload validation, deduplication, AI analysis, translation, auth, XP/levels, and Supabase schema health):

```bash
bun test
```

For network-dependent Supabase integration/upload tests on slower connections:

```bash
bun test --timeout 15000 tests/upload-validation.test.ts
```

---

## 3. Web Production Build

```bash
bun run build
```

Outputs static assets to `dist/` (including `dist/sql-wasm.wasm` from `public/`). Preview locally with:

```bash
bun run serve
```

---

## 4. Desktop Build (Tauri v2)

Ensure Rust (`cargo`) and Tauri platform dependencies are installed, then run:

```bash
bun run tauri build
```

---

## 5. Signed Android Build (APK & AAB)

### Prerequisites
- **Android SDK** (`ANDROID_HOME`, e.g., `~/Android/Sdk`)
- **Android NDK** (`NDK_HOME`, e.g., `~/Android/Sdk/ndk/30.0.16248370`)
- **Rust `aarch64-linux-android` target:**
  ```bash
  rustup target add aarch64-linux-android
  ```
- **Release Keystore & Config** in `src-tauri/gen/android/`:
  - `autheria-release.jks`
  - `key.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`), loaded automatically by `src-tauri/gen/android/app/build.gradle.kts`.

### Build Commands
```bash
# Build both signed APK and AAB (aarch64)
ANDROID_HOME=~/Android/Sdk NDK_HOME=~/Android/Sdk/ndk/30.0.16248370 bun run build:android

# Or build separately:
bun run build:android:apk
bun run build:android:aab
```

### Build Outputs
- **Signed APK:** `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`
- **Signed AAB:** `src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`

### Verify APK Signature
```bash
~/Android/Sdk/build-tools/<version>/apksigner verify --print-certs \
  src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk
```
