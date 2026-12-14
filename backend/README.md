# Backend REST API Sistem Perpustakaan (Tugas 3 PAW)

Backend REST API sederhana menggunakan **Node.js**, **Express 4**, **TypeScript (CommonJS)**, **TypeORM**, **PostgreSQL**, **Zod**, **bcryptjs**, dan **JWT** dengan arsitektur **MVC**.

## Fitur Utama

- Autentikasi & otorisasi berbasis JWT (`admin` dan `anggota`) serta hash password dengan `bcryptjs`.
- CRUD Data **Buku**, **Anggota** (khusus admin), dan transaksi **Peminjaman / Pengembalian** (transaksi database untuk menjaga konsistensi stok).
- Validasi input menggunakan **Zod** dengan format error terstruktur.
- Middleware **Logger** kustom, **CORS**, penanganan error terpusat, dan perlindungan dasar **SQL Injection** melalui parameterized query TypeORM.

## Cara Menjalankan

1. **Install dependency**
   ```bash
   npm install
   ```

2. **Siapkan file `.env`**
   Salin `.env.example` menjadi `.env`, lalu isi `DB_PASSWORD` (password PostgreSQL) dan `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
   Pastikan database `tugas3_paw` sudah dibuat di PostgreSQL.

3. **Isi data awal (seed)**
   ```bash
   npm run seed
   ```
   Akun bawaan:
   - Admin: `admin@perpus.test` / `Admin123!`
   - Anggota: `budi@perpus.test` / `Budi12345!`

4. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Server berjalan di `http://localhost:3000` dengan base path `/api`.

## Dokumentasi

- Dokumentasi endpoint lengkap: [`docs/API.md`](docs/API.md)
- Koleksi & environment Postman: [`docs/postman_collection.json`](docs/postman_collection.json) dan [`docs/postman_environment.json`](docs/postman_environment.json)
