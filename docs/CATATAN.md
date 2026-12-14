# Catatan Keputusan Arsitektur & Teknis — PerpusPAW

Dokumen ini mencatat alasan teknis di balik keputusan arsitektur, integrasi mobile Capacitor, desain antarmuka, dan deployment produksi pada Tugas 5 PAW.

---

## 1. Pilihan Backend Express + PostgreSQL di Balik Cloudflare (Bukan Workers + D1)

- **Kepatuhan Ketentuan Soal**: Spesifikasi Tugas 5 mewajibkan basis data **PostgreSQL**. Cloudflare D1 berbasis SQLite sehingga tidak memenuhi syarat relasional PostgreSQL.
- **Strategi Hybrid Cloud**:
  - Frontend statis (`frontend/build`) di-host di **Cloudflare Pages** (`https://perpusapkpaw.drynfr.my.id`) dengan berkas `static/_redirects` (`/* /index.html 200`) agar routing SPA SvelteKit tidak menghasilkan `404` saat refresh halaman.
  - Backend Express + TypeORM + PostgreSQL berjalan di host Node.js (Homelab via `cloudflared` Cloudflare Tunnel atau Render + Neon/Supabase PostgreSQL dengan `DB_SSL=true`) dan diekspos melalui subdomain 1-level `https://api-perpuspaw.drynfr.my.id/api` agar otomatis tercakup Universal SSL gratis (`*.drynfr.my.id`), DNS Proxy, dan perlindungan WAF Cloudflare.
- **Konfigurasi Proxy**: `app.set("trust proxy", 1)` diaktifkan pada Express agar `express-rate-limit` menghitung kuota berdasarkan IP asli pengguna, bukan IP edge server Cloudflare.

---

## 2. Identitas Token `req.user.sub` & Anti-IDOR

- Middleware autentikasi menaruh ID anggota bertipe `number` pada klaim standar JWT `req.user.sub` (bukan `req.user.id`).
- Seluruh query daftar, detail, pembuatan, dan pengembalian peminjaman untuk role `anggota` wajib mencocokkan `req.user!.sub`. Permintaan lintas akun langsung ditolak `403 Akses ditolak`.
- Penambahan, pengubahan, dan penghapusan buku di `/api/buku` dikunci dengan `requireRole("admin")` agar konsisten antara backend dan UI frontend.

---

## 3. Strategi Fitur Native Hybrid (`src/lib/native.ts`)

1. **Deteksi Platform**: `Capacitor.isNativePlatform()` membedakan runtime Android APK dari browser web secara otomatis.
2. **Geolokasi GPS (`@capacitor/geolocation@^8`)**:
   - Di Android native: memeriksa dan meminta izin runtime `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` sebelum mengambil koordinat akurasi tinggi (`timeout: 10000`).
   - Di browser web: fallback ke `navigator.geolocation.getCurrentPosition` dengan pemetaan kode galat ke pesan Bahasa Indonesia yang jelas.
3. **Kamera Belakang (`@capacitor/camera@^8`) + Kompresi Canvas**:
   - Di Android native: memaksa `CameraSource.Camera` & `CameraDirection.Rear` agar pengguna memotret langsung buku di rak perpustakaan.
   - Di browser web: fallback ke `<input type="file" accept="image/*" capture="environment">`.
   - Baik foto native maupun web melewati kompresi HTML5 Canvas (`maksLebar = 800px`, JPEG `quality = 0.6`, fallback `0.45` bila > 1,4 MB) sehingga ukuran payload selalu ringan (`< 250 KB`) dan jauh di bawah batas `express.json({ limit: "2mb" })` serta batas Zod `1_800_000` karakter.

---

## 4. Konfigurasi Build Android Capacitor 8

- **Keselarasan Versi Plugin**: Seluruh paket Capacitor (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/camera`, `@capacitor/geolocation`) dikunci pada mayor **v8** agar kompatibel dengan Android Gradle Plugin & Gradle `8.14.3`.
- **Auto-Toolchain JDK 21**: Plugin `org.gradle.toolchains.foojay-resolver-convention` ditambahkan pada `frontend/android/settings.gradle` agar Gradle dapat menyediakan JDK 21 secara otomatis pada mesin pengembang mana pun tanpa konfigurasi manual yang rumit.
- **Isolasi Cleartext HTTP**: `android:usesCleartextTraffic="true"` hanya diletakkan pada `android/app/src/debug/AndroidManifest.xml` untuk memudahkan uji coba lokal (`adb reverse tcp:3000 tcp:3000`), sedangkan manifest utama tetap memaksa HTTPS untuk rilis produksi.

---

## 5. Desain Antarmuka & Standar Modern Web

- **Sistem Desain**: Diadaptasi dari referensi *Figma Books Store* (`#ffffff`, `#e4e4e7`, `#eef2ff`, `#6366f1`, `#1e1b4b`, `#18181b`, `#fef9c3`, `#09090b`) memakai Vanilla Scoped CSS tanpa menambah dependensi CSS framework berat.
- **Komponen Offline & Peta**:
  - `BookCover.svelte`: sampul geometris tipografi deterministik berbasis ID buku (100% tampil offline di APK tanpa gambar eksternal yang rawan rusak).
  - `MapPreview.svelte`: mendukung Google Maps Embed API (`view` mode) saat `PUBLIC_GOOGLE_MAPS_API_KEY` diisi, serta fallback kartu koordinat GPS + tombol `Salin` + tautan `Google Maps ↗` saat kunci API tidak dipasang.
- **Aksesibilitas & Mobile UX**:
  - Tabel responsif berbasis CSS Container Queries (`@container (inline-size < 620px)`) yang berubah menjadi kartu vertikal berlabel `data-label`.
  - Modal native `<dialog>` dengan `showModal()`, `closedby="any"` + fallback klik-luar, serta `overscroll-behavior: contain`.
  - Katalog `/buku` dilengkapi filter indeks awalan judul (`Semua`, `A`–`Z`, `0–9`, `Simbol`), pengurutan (`Default`, `Judul A–Z`, `Judul Z–A`, `Stok Terbanyak`), dan pagination (`8` / `12` / `24` per halaman + elipsis).
- **Keterbukaan & Privasi Kredensial**: Repositori berlisensi **MIT** dan hanya mencantumkan akun *local seed* (`npm run seed`) di `README.md` tanpa membocorkan kredensial atau secret produksi.
