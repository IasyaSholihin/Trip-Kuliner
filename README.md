# Kenangan

Aplikasi web (PWA) untuk menyimpan momen dan kenangan bersama pasangan, real-time.
Next.js 15 (App Router, TypeScript) + Tailwind CSS + Supabase (Auth, Postgres, Storage, Realtime).

## 1. Siapkan Supabase
1. Buat project baru di https://supabase.com.
2. Buka **SQL Editor**, tempel seluruh isi `supabase-schema.sql`, lalu **Run**.
   (Membuat tabel, RLS, bucket Storage privat `memories`, fungsi `create_space` / `join_space`, dan mengaktifkan Realtime.)
3. **Authentication > Providers**: pastikan Email aktif. Untuk uji coba cepat, matikan "Confirm email".
4. **Authentication > URL Configuration**: isi *Site URL* dengan domain Vercel kamu dan tambahkan
   `https://domain-kamu.vercel.app/auth/callback` (dan `http://localhost:3000/auth/callback`) ke *Redirect URLs*.
5. **Project Settings > API**: salin *Project URL* dan *anon public key*.

## 2. Jalankan lokal
```bash
cp .env.local.example .env.local   # isi URL dan anon key
npm install
npm run dev
```

## 3. Deploy ke Vercel
1. Push folder ini ke GitHub, lalu *Import Project* di Vercel (framework terdeteksi otomatis: Next.js).
2. Tambahkan Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy. Buka di HP, lalu pilih **Tambahkan ke Layar Utama** untuk memasang PWA.

## Cara pakai berdua
- Orang pertama daftar, pilih **Buat ruang baru**, lalu bagikan kode 6 karakter (ada di Beranda dan Profil).
- Pasangan daftar, pilih **Gabung ke ruang**, masukkan kode. Data langsung sinkron real-time.
- Setiap list/kenangan punya visibilitas **Bersama** atau **Pribadi** (pribadi hanya terlihat oleh penambahnya).
