# Supabase Database Guide

Direktori ini berisi skrip migrasi SQL untuk database Supabase pada proyek **Webnovel Crossplatform**.

---

## 1. Setup Awal (Initial Schema)
File: [`schema.sql`](./schema.sql) atau [`migrations/20261120000000_initial_schema.sql`](./migrations/20261120000000_initial_schema.sql)

**Cara Menjalankan:**
1. Buka dashboard proyek Supabase Anda: `https://supabase.com/dashboard/project/_/sql`
2. Buka menu **SQL Editor**.
3. Salin dan tempel isi file `schema.sql`, lalu klik **Run**.
4. Skrip ini akan membuat tabel (`novels`, `chapters`, `library_novels`, `vote_candidates`, `novel_requests`, `community_posts`, `profiles`, `reader_settings`), mengaktifkan RLS, serta memasukkan data awal (seed data).

---

## 2. Cleanup / Reset Migration
File: [`cleanup.sql`](./cleanup.sql) atau [`migrations/20261120000001_cleanup.sql`](./migrations/20261120000001_cleanup.sql)

**Cara Menjalankan:**
Jika Anda ingin menghapus seluruh tabel, relasi foreign key, dan policy untuk mengembalikan database ke keadaan bersih:
1. Buka menu **SQL Editor** di dashboard Supabase.
2. Salin dan tempel isi file `cleanup.sql`, lalu klik **Run**.
3. Setelah dibersihkan, Anda dapat menjalankan kembali `schema.sql` kapan saja.

---

## 3. Menggunakan Supabase CLI (Opsional)
Jika Anda menggunakan CLI lokal Supabase:
```bash
# Reset database lokal dan terapkan initial migration
supabase db reset

# Push migration ke remote project Supabase
supabase db push
```
