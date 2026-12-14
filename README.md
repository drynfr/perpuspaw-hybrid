# PerpusPAW — Aplikasi Hybrid Perpustakaan Kampus (Web + Android APK)

![SvelteKit 3](https://img.shields.io/badge/SvelteKit-3-FF3E00?logo=svelte&logoColor=white)
![Svelte 5](https://img.shields.io/badge/Svelte-5%20Runes-FF3E00?logo=svelte&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-TypeORM-4169E1?logo=postgresql&logoColor=white)
![Capacitor Android](https://img.shields.io/badge/Capacitor-8%20Android-119EFF?logo=capacitor&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e)

Aplikasi sistem manajemen perpustakaan hybrid berbasis **Web SPA (SvelteKit 3 + Svelte 5 Runes)** dan **Mobile Android (Capacitor 8)** yang terhubung ke **REST API Express + TypeORM + PostgreSQL**. Dirancang terbuka dengan lisensi **MIT** agar bersih, aman, terdokumentasi rapi, dan siap diadopsi untuk kebutuhan nyata perpustakaan kampus.

- **Web Produksi (Cloudflare Pages)**: `https://perpusapkpaw.drynfr.my.id`
- **REST API Produksi (Vercel Serverless `sin1` + Supabase PostgreSQL `ap-southeast-1`)**: `https://api-perpuspaw.drynfr.my.id/api`
- **Email OTP Transaksional (Resend)**: `noreply@drynfr.my.id` (toggle global ON/OFF oleh Admin)
- **Unduh APK Android (GitHub Releases)**: [`PerpusPAW_Tugas5.apk`](https://github.com/drynfr/perpuspaw-hybrid/releases/latest/download/PerpusPAW_Tugas5.apk) (`id.my.drynfr.perpuspaw`, `8.62 MB`, `9,041,648` bytes)
  - **SHA-256**: `7B3684EF31ACA73E26B8772CEAB049435C3F44E3AB8B3AF381CE9E8E78F2C522`

---

## Arsitektur Sistem

```mermaid
flowchart TB
    Web["Browser Web SPA<br/>https://perpusapkpaw.drynfr.my.id<br/>(Cloudflare Pages + _redirects)"]
    APK["Aplikasi Android APK<br/>PerpusPAW (Capacitor 8)<br/>GPS + Kamera Belakang"]
    API["Vercel Serverless (sin1)<br/>Express 4 REST API • https://api-perpuspaw.drynfr.my.id/api<br/>Helmet • Rate Limit • JWT RBAC/IDOR • OTP SHA-256"]
    DB[("Supabase PostgreSQL (ap-southeast-1)<br/>Session Pooler :5432 • DB_SSL=true<br/>anggota, buku, peminjaman, app_settings, auth_tokens")]
    Mail["Resend Email API<br/>noreply@drynfr.my.id<br/>(OTP Verifikasi, Login, Reset Password)"]

    Web -->|HTTPS REST + Bearer JWT| API
    APK -->|HTTPS REST + Bearer JWT| API
    API -->|TCP SSL :5432| DB
    API -->|HTTPS REST| Mail
```

### Mengapa Tetap Express + PostgreSQL (Bukan Cloudflare Workers + D1)?
- Basis data relasional menggunakan **PostgreSQL** (`pg` + TypeORM di **Supabase `ap-southeast-1`**) untuk mendukung integritas `FOREIGN KEY`, `CHECK`, transaksi `pessimistic_write`, dan kepatuhan penuh pada spesifikasi sistem (Cloudflare D1 berbasis SQLite).
- Frontend statis disajikan global oleh **Cloudflare Pages** (`static/_redirects` berisi `/* /index.html 200`), sedangkan API Express berjalan 24/7 di **Vercel Serverless (`sin1`)** melalui custom domain Cloudflare DNS `api-perpuspaw.drynfr.my.id` (`CNAME cname.vercel-dns.com`).

---

## Fitur Utama

1. **Autentikasi, Email OTP, & Otorisasi (JWT + RBAC + Anti-IDOR)**
   - Registrasi akun anggota, login JWT (`bcryptjs` 10 rounds), show/hide password (`PasswordInput.svelte`), konfirmasi password di Register/Reset Password, dan verifikasi sesi `/api/auth/me`.
   - **Pengaturan Global Mode Email oleh Admin (`ON`/`OFF`)**: saat **ON**, registrasi wajib verifikasi OTP 6 digit (`noreply@drynfr.my.id` via Resend), login mendukung passwordless OTP, dan tersedia fitur Lupa Password mandiri (`/lupa-password`); saat **OFF**, registrasi langsung aktif, login wajib password, dan reset password diarahkan ke staf perpustakaan.
   - Pemisahan hak akses tegas antara `admin` dan `anggota` di sisi API maupun UI, serta proteksi Anti-IDOR berbasis `req.user.sub` pada seluruh transaksi peminjaman.
2. **Manajemen Katalog Buku**
   - CRUD lengkap khusus `admin` (tampilan Kartu & Tabel responsif `@container`).
   - Katalog bersih untuk `anggota` (pencarian judul/penulis/ISBN, **filter indeks awalan `Semua`, `A–Z`, `0–9`, `Simbol`**, pengurutan A–Z/Z–A/Stok, dan pagination `8`/`12`/`24` item per halaman).
   - Sampul buku geometris offline deterministik (`BookCover.svelte`).
3. **Manajemen Anggota (Khusus Admin)**
   - CRUD akun anggota/admin lengkap dengan validasi Zod dan sanitasi respons (hash password tidak pernah dikirim).
4. **Peminjaman & Pengembalian + 2 Fitur Native Android**
   - Sinkronisasi stok buku otomatis dalam transaksi PostgreSQL (`pessimistic_write`).
   - **Fitur Native 1 — Geolokasi GPS (`@capacitor/geolocation`)**: merekam koordinat `lokasiPinjam` & `lokasiKembali` dengan pratinjau peta (`MapPreview.svelte` / Google Maps Embed API opsional + fallback koordinat & tautan Google Maps).
   - **Fitur Native 2 — Kamera Belakang (`@capacitor/camera`)**: mengambil foto bukti buku di rak saat pengembalian (`buktiKembali`), dilengkapi fallback `<input type="file" capture="environment">` di web dan kompresi HTML5 Canvas (`<= 800px`, JPEG `quality 0.6`, `< 250 KB`).
5. **Security Hardening**
   - `trust proxy = 1`, `helmet()`, `express-rate-limit` (Auth `20/15m`, API `200/15m`), batas payload JSON `2mb`, validasi Zod ketat, dan CORS allowlist. Detail lengkap tersedia di [`docs/SECURITY.md`](docs/SECURITY.md).

---

## Matriks Endpoint REST API & Hak Akses

| Method | Endpoint | Publik | Anggota | Admin | Keterangan |
|---|---|:---:|:---:|:---:|---|
| `GET` | `/api/health` | Ya | Ya | Ya | Healthcheck server & timestamp ISO |
| `POST` | `/api/auth/register` | Ya | Ya | Ya | Registrasi akun baru (`role: "anggota"`, kirim OTP bila mode Email ON) |
| `POST` | `/api/auth/login` | Ya | Ya | Ya | Login email + password dan menerima Bearer JWT |
| `POST` | `/api/auth/login-otp/request` & `/verify` | Ya | Ya | Ya | Login passwordless OTP 6 digit (hanya saat mode Email ON) |
| `POST` | `/api/auth/verify-email` & `/resend-verification` | Ya | Ya | Ya | Verifikasi OTP pendaftaran & kirim ulang OTP |
| `POST` | `/api/auth/forgot-password` & `/reset-password` | Ya | Ya | Ya | Reset password mandiri via OTP (ditolak `403` saat mode Email OFF) |
| `GET` | `/api/auth/me` | `401` | Ya | Ya | Profil pengguna dari JWT aktif |
| `GET` | `/api/settings/auth` | Ya | Ya | Ya | Cek status global mode Email (`emailAuthEnabled`, `senderAddress`) |
| `PATCH` | `/api/settings/auth` | `401` | `403` | Ya | Ubah toggle global mode Email ON/OFF |
| `GET` | `/api/buku` | Ya | Ya | Ya | Daftar buku (opsional `?q=`) |
| `GET` | `/api/buku/:id` | Ya | Ya | Ya | Detail satu buku |
| `POST` | `/api/buku` | `401` | `403` | Ya | Tambah buku baru |
| `PUT` | `/api/buku/:id` | `401` | `403` | Ya | Perbarui data/stok buku |
| `DELETE` | `/api/buku/:id` | `401` | `403` | Ya | Hapus buku |
| `GET/POST/PUT/DELETE` | `/api/anggota` & `/:id` | `401` | `403` | Ya | CRUD anggota perpustakaan |
| `GET` | `/api/peminjaman` | `401` | Milik sendiri | Semua | Daftar transaksi (anti-IDOR `req.user.sub`) |
| `GET` | `/api/peminjaman/:id` | `401` | Milik sendiri / `403` | Semua | Detail transaksi |
| `POST` | `/api/peminjaman` | `401` | Diri sendiri / `403` | Semua | Pinjam buku (+ `lokasiPinjam` GPS) |
| `PUT` | `/api/peminjaman/:id` | `401` | Milik sendiri / `403` | Semua | Kembalikan buku (+ `lokasiKembali` & `buktiKembali`) |

---

## Panduan Instalasi Lokal

### Prasyarat
- **Node.js** `>= 20` & **npm**
- **PostgreSQL** `>= 14` (lokal atau cloud seperti Neon/Supabase)
- **Android SDK** (API 35/36) & **JDK 21** (Gradle otomatis menyediakan JDK 21 melalui plugin `foojay-resolver-convention` apabila belum terpasang)

### 1. Setup Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env
```
Sesuaikan koneksi PostgreSQL dan `JWT_SECRET` pada `backend/.env` (gunakan `DB_SSL=false` untuk lokal atau `DB_SSL=true` + `DATABASE_URL` untuk Cloud PostgreSQL). Lalu buat database `tugas5_paw`, jalankan seed data awal, dan nyalakan server:
```bash
npm run seed
npm run dev
```
> **Akun *Local Seed* Pengembangan** (hanya untuk database lokal hasil `npm run seed`, bukan kredensial produksi):
> - Admin lokal: `admin@perpus.test` / `Admin123!`
> - Anggota lokal: `budi@perpus.test` / `Budi12345!`

### 2. Setup Frontend (`frontend/`)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Variabel opsional di `frontend/.env`:
- `PUBLIC_API_URL` — URL dasar REST API (default lokal `http://localhost:3000/api`).
- `PUBLIC_APK_URL` — tautan unduh berkas APK pada banner Beranda.
- `PUBLIC_GOOGLE_MAPS_API_KEY` — opsional untuk menampilkan peta interaktif Google Maps Embed API (`view` mode); bila kosong, otomatis tampil kartu koordinat + tombol salin & tautan Google Maps.

### 3. Build APK Android (Capacitor 8)
```bash
cd frontend
npm run build
npx cap sync android
cd android
# Windows PowerShell:
.\gradlew.bat assembleDebug
# Linux / macOS:
./gradlew assembleDebug
```
Berkas APK hasil kompilasi berada di `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.
Untuk pengujian lokal di HP Android via kabel USB dengan backend lokal (`localhost:3000`), jalankan:
```bash
adb reverse tcp:3000 tcp:3000
adb install -r frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Panduan Deployment Produksi (Cloudflare Pages + Vercel + Supabase + Resend)

1. **Database PostgreSQL (`Supabase ap-southeast-1`)**:
   - Gunakan connection string **Session Pooler** (port `5432`, IPv4) pada variabel `DATABASE_URL` dengan `DB_SSL=true`.
   - Jalankan `npm run seed` satu kali untuk membuat data awal (`admin@perpus.test`, `budi@perpus.test`, 5 buku).
2. **Backend API (`https://api-perpuspaw.drynfr.my.id/api` di Vercel Serverless `sin1`)**:
   - Hubungkan repo `drynfr/perpuspaw-hybrid` ke Vercel dengan Root Directory `backend` (entrypoint `backend/api/index.js`, konfigurasi `backend/vercel.json`, `public/robots.txt`).
   - Atur env vars: `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CORS_ORIGIN=https://perpusapkpaw.drynfr.my.id,https://localhost,capacitor://localhost`, `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM=noreply@drynfr.my.id`.
   - Arahkan CNAME Cloudflare DNS `api-perpuspaw.drynfr.my.id` → `cname.vercel-dns.com` (DNS only), lalu verifikasi `GET https://api-perpuspaw.drynfr.my.id/api/health`.
3. **Frontend Web Static (`https://perpusapkpaw.drynfr.my.id` di Cloudflare Pages)**:
   - Atur `PUBLIC_API_URL=https://api-perpuspaw.drynfr.my.id/api` dan `PUBLIC_APK_URL=https://github.com/drynfr/perpuspaw-hybrid/releases/latest/download/PerpusPAW_Tugas5.apk`.
   - Build (`npm run build` di `frontend/`) lalu deploy folder `build/` (termasuk `_redirects`) ke Cloudflare Pages (`--branch=main`).
4. **APK Android Produksi**:
   - Pastikan `PUBLIC_API_URL=https://api-perpuspaw.drynfr.my.id/api` dan tidak ada `server.url` dev di `capacitor.config.ts`.
   - Jalankan `npm run build && npx cap sync android` lalu build APK melalui Gradle dan unggah ke **GitHub Releases**.

---

## Dokumentasi Tambahan

- [`docs/SCHEMA.sql`](docs/SCHEMA.sql) — DDL PostgreSQL lengkap & diagram ERD Mermaid
- [`docs/SECURITY.md`](docs/SECURITY.md) — Dokumentasi keamanan (JWT, RBAC, Anti-IDOR, Rate Limit, WAF)
- [`docs/STRUKTUR.txt`](docs/STRUKTUR.txt) — Pohon direktori monorepo bersih
- [`docs/CATATAN.md`](docs/CATATAN.md) — Keputusan arsitektur & teknis
- [`docs/SOURCE_LISTING.md`](docs/SOURCE_LISTING.md) — Ringkasan kode inti aplikasi
- [`docs/HASIL_UJI.md`](docs/HASIL_UJI.md) — Matriks hasil pengujian backend, web, & Android APK

---

## Lisensi

Proyek ini dirilis di bawah lisensi **[MIT License](LICENSE)** — Copyright (c) 2026 Dary Ahnaf Risqullah.
