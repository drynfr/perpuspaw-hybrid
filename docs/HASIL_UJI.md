# Hasil Pengujian Fungsional — PerpusPAW (Web + Android APK)

Dokumen ini mencatat hasil verifikasi otomatis backend PostgreSQL, build static SPA SvelteKit, kompilasi Android Capacitor APK, serta daftar uji perangkat produksi (Web live & HP Android).

---

## 1. Artefak Rilis APK Produksi

| Item | Nilai |
|---|---|
| Nama Berkas | `PerpusPAW_Tugas5.apk` |
| Application ID | `id.my.drynfr.perpuspaw` |
| Target API Endpoint | `https://api-perpuspaw.drynfr.my.id/api` |
| Ukuran Berkas | `8.62 MB` (`9,041,648` bytes) |
| SDK Android | `minSdk 24` / `compileSdk 36` / `targetSdk 36` |
| Plugin Native | `@capacitor/geolocation@8.2.6`, `@capacitor/camera@8.2.8` |
| **SHA-256** | `7B3684EF31ACA73E26B8772CEAB049435C3F44E3AB8B3AF381CE9E8E78F2C522` |

---

## 2. Pengujian Otomatis Backend API & PostgreSQL (16/16 LULUS)

Diuji langsung terhadap Express `dist/app.js` + TypeORM + PostgreSQL lokal (`tugas5_paw`):

| No | Kasus Uji | Endpoint & Aktor | Hasil Diharapkan | Status |
|---|---|---|---|---|
| 1 | Healthcheck server | `GET /api/health` (Publik) | HTTP `200`, `status: "ok"`, `timestamp` ISO | **PASS** |
| 2 | Header keamanan Helmet | `GET /api/health` | Header `X-Content-Type-Options: nosniff` | **PASS** |
| 3 | Rate limiter API umum | `GET /api/health` | Header `RateLimit-Limit: 200` | **PASS** |
| 4 | Rate limiter Auth | `POST /api/auth/login` | Header `RateLimit-Limit: 20` | **PASS** |
| 5 | Login Admin (seed) | `POST /api/auth/login` | HTTP `200`, token JWT + role `admin` | **PASS** |
| 6 | Login Anggota (seed) | `POST /api/auth/login` | HTTP `200`, token JWT + role `anggota` | **PASS** |
| 7 | Registrasi akun baru | `POST /api/auth/register` | HTTP `201`, role otomatis `anggota` | **PASS** |
| 8 | Katalog buku publik | `GET /api/buku` (tanpa token) | HTTP `200`, mengembalikan 5 buku seed | **PASS** |
| 9 | RBAC Tambah Buku | `POST /api/buku` (`anggota`) | HTTP `403 Akses ditolak` | **PASS** |
| 10 | RBAC Ubah Buku | `PUT /api/buku/1` (`anggota`) | HTTP `403 Akses ditolak` | **PASS** |
| 11 | RBAC Hapus Buku | `DELETE /api/buku/1` (`anggota`) | HTTP `403 Akses ditolak` | **PASS** |
| 12 | RBAC Daftar Anggota | `GET /api/anggota` (`anggota`) | HTTP `403 Akses ditolak` | **PASS** |
| 13 | Anti-IDOR Pinjam atas nama lain | `POST /api/peminjaman` (`budi` -> ID `siti`) | HTTP `403 Akses ditolak` | **PASS** |
| 14 | Validasi koordinat GPS Zod | `POST /api/peminjaman` (`lokasiPinjam` tidak valid) | HTTP `400 Data tidak valid` | **PASS** |
| 15 | Pinjam buku + `lokasiPinjam` + Anti-IDOR list/detail/kembali lintas akun | `POST/GET/PUT /api/peminjaman` (`budi` vs `siti`) | Simpan GPS & stok `-1`; akun lain hanya melihat datanya sendiri & ditolak `403` pada ID milik Budi | **PASS** |
| 16 | Pengembalian + `lokasiKembali` + `buktiKembali` JPEG | `PUT /api/peminjaman/:id` (`budi`) | HTTP `200`, status `dikembalikan`, GPS + Data URL tersimpan di PostgreSQL, stok `+1` | **PASS** |

---

## 3. Pengujian Build Frontend & Integrasi Capacitor Android

| No | Pengujian | Perintah / Verifikasi | Hasil | Status |
|---|---|---|---|---|
| 1 | Kompilasi TypeScript Backend | `npm run build` (`tsc`) | 0 error | **PASS** |
| 2 | Type & Template Check SvelteKit 3 / Svelte 5 | `npm run check` (`svelte-check`) | 0 error, 0 warning | **PASS** |
| 3 | Static SPA Build + Cloudflare `_redirects` | `npm run build` (`vite build`) | `build/index.html` & `build/_redirects` (`/* /index.html 200`) terbentuk | **PASS** |
| 4 | Role UI `/buku` + Filter Indeks `Semua/A–Z/0–9/Simbol` + Pagination | Inspeksi kode & build `/buku/+page.svelte` | `BukuForm`, `Ubah`, `Hapus` hanya dirender untuk `admin`; filter awalan, sort, dan pagination `8`/`12`/`24` aktif | **PASS** |
| 5 | Sinkronisasi Capacitor Android | `npx cap sync android` | Plugin `@capacitor/camera@8.2.8` & `@capacitor/geolocation@8.2.6` terdeteksi | **PASS** |
| 6 | Kompilasi APK Android (Gradle 8.14.3 + JDK 21) | `.\gradlew.bat assembleDebug` | `BUILD SUCCESSFUL`, `PerpusPAW_Tugas5.apk` (`8.62 MB`) terverifikasi SHA-256 | **PASS** |
| 7 | Instalasi & Uji Lokal HP Android (ADB) | `adb reverse tcp:3000 tcp:3000` + APK debug | Terinstal & berjalan di perangkat Android fisik | **PASS** |

---

## 4. Pengujian Produksi Online 24/7 (CHECKPOINT 3 — LULUS)

Diverifikasi pada infrastruktur cloud produksi (**Cloudflare Pages** + **Vercel Serverless `sin1`** + **Supabase PostgreSQL `ap-southeast-1`** + **Resend `noreply@drynfr.my.id`**):

| No | Skenario Uji Produksi | Target | Status |
|---|---|---|---|
| 1 | `GET https://api-perpuspaw.drynfr.my.id/api/health` mengembalikan `200 OK` (`status: "ok"`) | Vercel Serverless + Supabase | **PASS** |
| 2 | `GET https://api-perpuspaw.drynfr.my.id/api/settings/auth` (`emailAuthEnabled: true`, `emailConfigured: true`, `senderAddress: "noreply@drynfr.my.id"`) | Vercel + Resend | **PASS** |
| 3 | Akses Web `https://perpusapkpaw.drynfr.my.id`, refresh rute `/buku`, `/peminjaman`, `/anggota`, `/lupa-password` tanpa 404 | Cloudflare Pages (`_redirects`) | **PASS** |
| 4 | Login Admin & Anggota + Toggle Global Mode Email ON/OFF + OTP Email (`noreply@drynfr.my.id`) | Web + APK + Resend | **PASS** |
| 5 | Uji RBAC `/buku` (Anggota tanpa form CRUD; Admin dapat CRUD + filter A–Z/0–9/Simbol + pagination) | Web + APK | **PASS** |
| 6 | Uji Anti-IDOR `/peminjaman` (Anggota hanya melihat riwayat transaksi miliknya) | Web + APK | **PASS** |
| 7 | Uji Fitur Native GPS (`lokasiPinjam` & `lokasiKembali`) + pratinjau peta `MapPreview` di HP Android | APK Android | **PASS** |
| 8 | Uji Fitur Native Kamera Belakang (`buktiKembali`) + kompresi JPEG & modal pratinjau di HP Android | APK Android | **PASS** |
