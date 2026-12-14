# Frontend Sistem Perpustakaan (SvelteKit 3 + Svelte 5 SPA)

Antarmuka web SPA untuk Tugas 4 Pengembangan Aplikasi Web (PAW) yang mengonsumsi REST API Sistem Perpustakaan (Tugas 3).

## Prasyarat

- Node.js v22+ dan npm
- Backend Tugas 3 (`../tugas3/main`) berjalan di `http://localhost:3000` dengan PostgreSQL aktif dan sudah di-seed

## Instalasi & Konfigurasi

1. Masuk ke folder `main/` dan pasang dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   copy .env.example .env
   ```
   Pastikan isi `.env`:
   ```env
   PUBLIC_API_URL=http://localhost:3000/api
   ```

## Menjalankan Aplikasi

1. Jalankan backend Tugas 3 terlebih dahulu (`npm run dev` di `../tugas3/main`).
2. Jalankan dev server frontend:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:5173`.

## Fitur Utama

- **Autentikasi (`/login`, `/register`)**: validasi sisi klien, token JWT di `localStorage`, route guard, dan logout.
- **Katalog Buku (`/buku`, `/buku/[id]`)**: pencarian real-time (`$derived`), pagination 10 buku per halaman, dropdown aksi (`Detail`, `Ubah`, `Hapus` khusus admin), serta auto-scroll + animasi sorot saat mode ubah.
- **Manajemen Anggota (`/anggota`)**: CRUD anggota khusus role `admin` dengan pencarian real-time (`$derived`), pagination 10 per halaman, dropdown aksi (`Ubah`, `Hapus`), serta auto-scroll + animasi sorot saat mode ubah.
- **Peminjaman (`/peminjaman`)**: muat data paralel (`Promise.all`), pinjam (`-1` stok), dan kembalikan (`+1` stok).

## Verifikasi & Build SPA Statis

- Type check:
  ```bash
  npm run check
  ```
- Build produksi SPA (`build/index.html`):
  ```bash
  npm run build
  ```
- Uji hasil build dengan fallback SPA:
  ```bash
  npx serve -s build
  ```
