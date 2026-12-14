-- ============================================================================
-- PerpusPAW — Skema Basis Data PostgreSQL (Tugas 5 PAW UNTAG Surabaya)
-- Lisensi: MIT License — Copyright (c) 2026 Dary Ahnaf Risqullah
-- ============================================================================
-- Catatan:
--   Penamaan kolom menggunakan camelCase berpetik ganda agar 100% selaras
--   dengan definisi Entity TypeORM (`backend/src/entities/*.ts`).
--   Relasi foreign key memakai ON DELETE RESTRICT untuk menjaga integritas
--   histori peminjaman.
--
-- Diagram ERD (Mermaid):
-- ```mermaid
-- erDiagram
--     ANGGOTA ||--o{ PEMINJAMAN : melakukan
--     BUKU ||--o{ PEMINJAMAN : dipinjam_dalam
--
--     ANGGOTA {
--         serial id PK
--         varchar(100) nama
--         varchar(150) email UK
--         varchar(255) password
--         varchar(20) role
--         timestamp createdAt
--     }
--
--     BUKU {
--         serial id PK
--         varchar(200) judul
--         varchar(150) penulis
--         varchar(30) isbn UK
--         int stok
--     }
--
--     PEMINJAMAN {
--         serial id PK
--         int anggotaId FK
--         int bukuId FK
--         date tanggalPinjam
--         date tanggalKembali
--         varchar(20) status
--         varchar(100) lokasiPinjam
--         varchar(100) lokasiKembali
--         text buktiKembali
--     }
-- ```
-- ============================================================================

-- 1. Tabel Anggota (sekaligus akun pengguna dengan RBAC admin / anggota)
CREATE TABLE IF NOT EXISTS "anggota" (
    "id"            SERIAL PRIMARY KEY,
    "nama"          VARCHAR(100) NOT NULL,
    "email"         VARCHAR(150) NOT NULL UNIQUE,
    "password"      VARCHAR(255) NOT NULL,
    "role"          VARCHAR(20)  NOT NULL DEFAULT 'anggota'
                    CHECK ("role" IN ('admin', 'anggota')),
    "emailVerified" BOOLEAN      NOT NULL DEFAULT TRUE,
    "createdAt"     TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 2. Tabel Buku (katalog koleksi perpustakaan)
CREATE TABLE IF NOT EXISTS "buku" (
    "id"        SERIAL PRIMARY KEY,
    "judul"     VARCHAR(200) NOT NULL,
    "penulis"   VARCHAR(150) NOT NULL,
    "isbn"      VARCHAR(30)  NOT NULL UNIQUE,
    "stok"      INTEGER      NOT NULL DEFAULT 0
                CHECK ("stok" >= 0)
);

-- 3. Tabel Peminjaman (transaksi pinjam/kembali + kolom native GPS & foto bukti rak)
CREATE TABLE IF NOT EXISTS "peminjaman" (
    "id"             SERIAL PRIMARY KEY,
    "anggotaId"      INTEGER     NOT NULL,
    "bukuId"         INTEGER     NOT NULL,
    "tanggalPinjam"  DATE        NOT NULL,
    "tanggalKembali" DATE        NULL,
    "status"         VARCHAR(20) NOT NULL DEFAULT 'dipinjam'
                     CHECK ("status" IN ('dipinjam', 'dikembalikan')),
    "lokasiPinjam"   VARCHAR(100) NULL,
    "lokasiKembali"  VARCHAR(100) NULL,
    "buktiKembali"   TEXT         NULL,

    CONSTRAINT "FK_peminjaman_anggota"
        FOREIGN KEY ("anggotaId")
        REFERENCES "anggota" ("id")
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT "FK_peminjaman_buku"
        FOREIGN KEY ("bukuId")
        REFERENCES "buku" ("id")
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

-- 4. Tabel Pengaturan Global Aplikasi (toggle mode Email ON/OFF oleh Admin)
CREATE TABLE IF NOT EXISTS "app_settings" (
    "key"       VARCHAR(64)  PRIMARY KEY,
    "value"     VARCHAR(255) NOT NULL,
    "updatedAt" TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 5. Tabel Token OTP Sekali Pakai (disimpan sebagai hash SHA-256, berlaku 15 menit)
CREATE TABLE IF NOT EXISTS "auth_tokens" (
    "id"        SERIAL PRIMARY KEY,
    "anggotaId" INTEGER     NOT NULL,
    "purpose"   VARCHAR(32) NOT NULL CHECK ("purpose" IN ('verify_email', 'reset_password', 'login_otp')),
    "tokenHash" VARCHAR(64) NOT NULL,
    "expiresAt" TIMESTAMP   NOT NULL,
    "usedAt"    TIMESTAMP   NULL,
    "createdAt" TIMESTAMP   NOT NULL DEFAULT NOW(),

    CONSTRAINT "FK_auth_tokens_anggota"
        FOREIGN KEY ("anggotaId")
        REFERENCES "anggota" ("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- Indeks pendukung performa filter anti-IDOR, status, OTP, dan pencarian katalog
CREATE INDEX IF NOT EXISTS "IDX_peminjaman_anggotaId" ON "peminjaman" ("anggotaId");
CREATE INDEX IF NOT EXISTS "IDX_peminjaman_bukuId"    ON "peminjaman" ("bukuId");
CREATE INDEX IF NOT EXISTS "IDX_peminjaman_status"    ON "peminjaman" ("status");
CREATE INDEX IF NOT EXISTS "IDX_buku_judul"           ON "buku" ("judul");
CREATE INDEX IF NOT EXISTS "IDX_auth_tokens_lookup"   ON "auth_tokens" ("anggotaId", "purpose");
