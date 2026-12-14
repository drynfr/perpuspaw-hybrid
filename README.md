# PerpusPAW — Aplikasi Hybrid Perpustakaan Kampus (Web + Android APK)

![SvelteKit 3](https://img.shields.io/badge/SvelteKit-3-FF3E00?logo=svelte&logoColor=white)
![Svelte 5](https://img.shields.io/badge/Svelte-5%20Runes-FF3E00?logo=svelte&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-TypeORM-4169E1?logo=postgresql&logoColor=white)
![Capacitor Android](https://img.shields.io/badge/Capacitor-8%20Android-119EFF?logo=capacitor&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e)

Aplikasi sistem manajemen perpustakaan hybrid berbasis **Web SPA (SvelteKit 3 + Svelte 5 Runes)** dan **Mobile Android (Capacitor 8)** yang terhubung ke **REST API Express + TypeORM + PostgreSQL**. Dirancang terbuka dengan lisensi **MIT** agar bersih, aman, terdokumentasi rapi, dan siap diadopsi untuk kebutuhan nyata perpustakaan kampus.

- **Web Produksi (Cloudflare Pages)**: `https://perpusapkpaw.drynfr.my.id`
- **REST API Produksi (Cloudflare Proxy + Express + PostgreSQL)**: `https://api-perpuspaw.drynfr.my.id/api`
- **Unduh APK Android**: `PerpusPAW_Tugas5.apk` (`id.my.drynfr.perpuspaw`, `8.62 MB`)
  - **SHA-256**: `9B1B21B3E1A71E5337A41D9BD31578858F53335A2638C7193AC203D0AA03D99E`

---

## Arsitektur Sistem

```mermaid
flowchart TB
    Web["Browser Web SPA<br/>https://perpusapkpaw.drynfr.my.id<br/>(Cloudflare Pages + _redirects)"]
    APK["Aplikasi Android APK<br/>PerpusPAW (Capacitor 8)<br/>GPS + Kamera Belakang"]
    CF["Cloudflare Edge<br/>Universal SSL TLS • DNS Proxy • WAF"]
    API["Express 4 REST API<br/>https://api-perpuspaw.drynfr.my.id/api<br/>trust proxy = 1 • Helmet • Rate Limit • JWT RBAC/IDOR"]
    DB[("PostgreSQL<br/>Tabel: anggota, buku, peminjaman<br/>(TypeORM + SSL opsional)")]

    Web -->|HTTPS REST + Bearer JWT| CF
    APK -->|HTTPS REST + Bearer JWT| CF
    CF -->|Proxy / Tunnel| API
    API -->|TCP / SSL| DB
```

### Mengapa Tetap Express + PostgreSQL (Bukan Cloudflare Workers + D1)?
- Basis data relasional menggunakan **PostgreSQL** (`pg` + TypeORM) untuk mendukung integritas `FOREIGN KEY`, `CHECK`, transaksi `pessimistic_write`, dan kepatuhan penuh pada spesifikasi sistem (Cloudflare D1 berbasis SQLite).
- Frontend statis disajikan global oleh **Cloudflare Pages** (`static/_redirects` berisi `/* /index.html 200`), sedangkan API PostgreSQL dilindungi **Cloudflare DNS Proxy + Universal SSL + WAF** pada subdomain 1-level `api-perpuspaw.drynfr.my.id`.

---

## Fitur Utama

1. **Autentikasi & Otorisasi (JWT + RBAC + Anti-IDOR)**
   - Registrasi akun anggota, login JWT (`bcryptjs` 10 rounds), dan verifikasi sesi `/api/auth/me`.
   - Pemisahan hak akses tegas antara `admin` dan `anggota` di sisi API maupun UI.
   - Proteksi Anti-IDOR berbasis `req.user.sub` pada seluruh transaksi peminjaman.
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
| `POST` | `/api/auth/register` | Ya | Ya | Ya | Registrasi akun baru (`role: "anggota"`) |
| `POST` | `/api/auth/login` | Ya | Ya | Ya | Login dan menerima Bearer JWT |
| `GET` | `/api/auth/me` | `401` | Ya | Ya | Profil pengguna dari JWT aktif |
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

## Panduan Deployment Produksi (Cloudflare + PostgreSQL)

1. **Backend + PostgreSQL (`https://api-perpuspaw.drynfr.my.id/api`)**:
   - Jalankan `npm run build` di `backend/` dan deploy ke host Node.js (Render / VPS / Homelab + `cloudflared` Tunnel) yang terhubung ke PostgreSQL (`DB_SSL=true` untuk Neon/Supabase).
   - Pastikan `CORS_ORIGIN` memuat `https://perpusapkpaw.drynfr.my.id,https://localhost,capacitor://localhost`.
   - Verifikasi `GET https://api-perpuspaw.drynfr.my.id/api/health`.
2. **Frontend Web Static (`https://perpusapkpaw.drynfr.my.id`)**:
   - Atur `PUBLIC_API_URL=https://api-perpuspaw.drynfr.my.id/api` pada environment build Cloudflare Pages.
   - Root directory `frontend`, build command `npm run build`, output directory `build` (file `static/_redirects` otomatis disalin ke `build/_redirects`).
3. **APK Android Produksi**:
   - Pastikan `PUBLIC_API_URL=https://api-perpuspaw.drynfr.my.id/api` dan tidak ada `server.url` dev di `capacitor.config.ts`.
   - Jalankan `npm run build && npx cap sync android` lalu build APK melalui Gradle.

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
