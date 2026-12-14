# Dokumentasi Keamanan — PerpusPAW

Dokumen ini merangkum seluruh kontrol keamanan yang diterapkan pada backend REST API (`main/backend`), frontend SvelteKit SPA & Capacitor Android (`main/frontend`), serta lapisan jaringan Cloudflare.

---

## 1. Autentikasi & Manajemen Kata Sandi

- **Hashing Kata Sandi (`bcryptjs`)**: Setiap kata sandi di-hash menggunakan `bcrypt.genSalt(10)` sebelum disimpan ke PostgreSQL.
- **Proteksi Kebocoran Hash**: Kolom `password` pada entity `Anggota` diberi `@Column({ select: false })` dan respons mutasi melewati helper `sanitizeAnggota()`, sehingga hash kata sandi tidak pernah ikut terkirim dalam respons JSON.
- **JSON Web Token (`jsonwebtoken`)**:
  - Payload token minimal: `{ sub: number, email: string, role: string }`.
  - Kunci penandatanganan (`JWT_SECRET`) dan masa berlaku (`JWT_EXPIRES_IN`) dimuat secara wajib dari `.env` tanpa fallback hardcoded.
  - Token kedaluwarsa (`TokenExpiredError`) atau rusak (`JsonWebTokenError`) ditangani terpusat di `middlewares/error-handler.ts` dengan status `401 Unauthorized`.

---

## 2. Otorisasi Berbasis Peran (RBAC)

Middleware `requireRole("admin")` ditegakkan di sisi server sehingga manipulasi UI/browser tidak dapat menembus hak akses:

| Resource | Endpoint | Publik | Anggota (`role: "anggota"`) | Admin (`role: "admin"`) |
|---|---|---|---|---|
| Health | `GET /api/health` | Izinkan | Izinkan | Izinkan |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/login-otp/request`, `POST /api/auth/login-otp/verify`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Izinkan (OTP/reset wajib mode Email ON) | Izinkan | Izinkan |
| Auth | `GET /api/auth/me` | `401` | Milik sendiri | Milik sendiri |
| Settings | `GET /api/settings/auth` | Izinkan | Izinkan | Izinkan |
| Settings | `PATCH /api/settings/auth` | `401` | **`403 Akses ditolak`** | Izinkan |
| Buku | `GET /api/buku`, `GET /api/buku/:id` | Izinkan | Izinkan | Izinkan |
| Buku | `POST /api/buku`, `PUT /api/buku/:id`, `DELETE /api/buku/:id` | `401` | **`403 Akses ditolak`** | Izinkan |
| Anggota | `GET/POST/PUT/DELETE /api/anggota/*` | `401` | **`403 Akses ditolak`** | Izinkan |
| Peminjaman | `GET /api/peminjaman` | `401` | Hanya milik `req.user.sub` | Semua transaksi |
| Peminjaman | `GET /api/peminjaman/:id` | `401` | Milik sendiri / **`403`** | Semua transaksi |
| Peminjaman | `POST /api/peminjaman` | `401` | `anggotaId === req.user.sub` / **`403`** | Untuk anggota mana pun |
| Peminjaman | `PUT /api/peminjaman/:id` | `401` | Milik sendiri / **`403`** | Semua transaksi |

---

## 3. Mitigasi Anti-IDOR (Insecure Direct Object Reference)

Seluruh operasi peminjaman mengacu pada klaim identitas terverifikasi `req.user!.sub` (bukan parameter yang dapat dipalsukan pengguna):

1. `GET /api/peminjaman`: pengguna `anggota` otomatis disaring dengan `where: { anggota: { id: req.user!.sub } }`.
2. `GET /api/peminjaman/:id`: jika `user.role !== "admin"` dan `peminjaman.anggota.id !== user.sub`, server langsung menolak `403 Akses ditolak`.
3. `POST /api/peminjaman`: jika `user.role !== "admin"` dan `body.anggotaId !== user.sub`, server menolak `403` untuk mencegah peminjaman atas nama akun lain.
4. `PUT /api/peminjaman/:id`: pengecekan kepemilikan dilakukan di dalam transaksi sebelum pemeriksaan status sehingga status transaksi milik pengguna lain tidak bocor.

---

## 4. Proteksi HTTP, Rate Limiting, & Reverse Proxy

- **`app.set("trust proxy", 1)`**: memastikan Express dan `express-rate-limit` membaca alamat IP asli pengguna dari header proxy (`X-Forwarded-For`) di balik Cloudflare Proxy / Tunnel / Render.
- **HTTP Security Headers (`helmet`)**: mengaktifkan header pertahanan bawaan (`X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Strict-Transport-Security`, dll.).
- **Rate Limiting (`express-rate-limit`)**:
  - Endpoint autentikasi (`/api/auth/login`, `/api/auth/register`): maksimal **20 permintaan / 15 menit / IP** (mitigasi brute-force & credential stuffing).
  - Endpoint OTP & email (`/api/auth/login-otp/*`, `/api/auth/verify-email`, `/api/auth/resend-verification`, `/api/auth/forgot-password`, `/api/auth/reset-password`): maksimal **10 permintaan / 15 menit / IP**.
  - Endpoint API umum (`/api/*`): maksimal **200 permintaan / 15 menit / IP** (mengecualikan path auth agar tidak dihitung ganda).
  - Respons `429 Too Many Requests` mengikuti envelope standar `{ "success": false, "message": "Terlalu banyak permintaan, coba lagi nanti." }`.
- **Verifikasi Email & Reset Password (`noreply@drynfr.my.id`)**:
  - Dikendalikan secara global oleh Admin melalui `PATCH /api/settings/auth` (`app_settings.email_auth_enabled`) dan ditegakkan di sisi server (saat OFF, `forgot-password`/`reset-password` ditolak `403` dan anggota diarahkan ke staf perpustakaan).
  - Kode OTP 6 digit dibuat dengan `crypto.randomInt`, disimpan di tabel `auth_tokens` dalam bentuk **hash SHA-256** (bukan plaintext), berlaku 15 menit, sekali pakai (`usedAt`), dan otomatis menginvalidasi token lama.
  - Anti user-enumeration: `forgot-password` dan `resend-verification` selalu mengembalikan respons `200 OK` generik.
  - Pengiriman email menggunakan **Resend REST API** (`EMAIL_PROVIDER=resend`, pengirim `noreply@drynfr.my.id` dengan DNS SPF/DKIM terverifikasi di Cloudflare; mendukung fallback Cloudflare Email Sending) dengan kredensial disimpan di environment variables server.
- **CORS Allowlist (`CORS_ORIGIN`)**: hanya mengizinkan origin terdaftar (Web produksi `https://perpusapkpaw.drynfr.my.id`, Vite dev lokal, dan WebView Capacitor `https://localhost` / `capacitor://localhost`).

---

## 5. Validasi Input, Integritas Transaksi, & Payload Cap

- **Validasi Skema Zod**: seluruh body request divalidasi ketat sebelum menyentuh database:
  - `lokasiPinjam` & `lokasiKembali`: string koordinat `"lat, lng"` maks 100 karakter dengan rentang valid latitude `[-90, 90]` dan longitude `[-180, 180]`.
  - `buktiKembali`: wajib diawali `data:image/(jpeg|png|webp);base64,` dengan panjang maks `1_800_000` karakter (~1,3 MB).
- **Batas Body & Kompresi Klien**: `express.json({ limit: "2mb" })` dengan penanganan `413 Payload Too Large` terstruktur; di frontend, foto kamera dikompresi ulang via HTML5 Canvas (`maksLebar = 800px`, JPEG `quality = 0.6`, rata-rata `< 250 KB`).
- **Anti-SQL Injection**: query pencarian `?q=` memakai TypeORM QueryBuilder parameterized (`:q`), tanpa konkatenasi string SQL mentah.
- **Anti-Race Condition Stok**: pengurangan dan pengembalian stok buku dijalankan dalam `AppDataSource.transaction()` dengan kunci `pessimistic_write`.
- **Anti-XSS**: frontend Svelte 5 menerapkan auto-escaping template secara menyeluruh tanpa `{@html}`.

---

## 6. Keamanan Jaringan (Cloudflare) & Mobile Android

- **Cloudflare TLS, Vercel Serverless, & Supabase SSL**:
  - Frontend disajikan lewat HTTPS di `https://perpusapkpaw.drynfr.my.id` (Cloudflare Pages).
  - API berjalan 24/7 pada **Vercel Serverless (`sin1`)** melalui custom domain HTTPS `https://api-perpuspaw.drynfr.my.id` (Cloudflare DNS `CNAME cname.vercel-dns.com`) dan terhubung ke **Supabase PostgreSQL (`ap-southeast-1`)** dengan enkripsi `DB_SSL=true`.
- **Android Manifest Isolation**:
  - `main/AndroidManifest.xml` tidak mengaktifkan `usesCleartextTraffic` (hanya koneksi HTTPS pada build produksi).
  - `src/debug/AndroidManifest.xml` mengaktifkan `usesCleartextTraffic="true"` khusus build debug lokal (`adb reverse tcp:3000 tcp:3000`).
- **Zero Hardcoded Secrets**: seluruh `.env`, `android/local.properties`, dan file `.apk`/keystore diabaikan oleh `.gitignore`.
