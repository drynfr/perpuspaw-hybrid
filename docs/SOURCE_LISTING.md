# Listing Kode Inti — PerpusPAW (Tugas 5 PAW)

> Dokumen ini merangkum berkas-berkas inti arsitektur backend, frontend, dan integrasi Android Capacitor. Tidak ada berkas `.env` maupun kredensial rahasia yang disertakan.

---

## 1. Backend — Security Middleware & Rate Limiting (`backend/src/app.ts`)

```ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env";
import { logger } from "./middlewares/logger";
import { notFound, errorHandler } from "./middlewares/error-handler";
import { HttpError } from "./utils/http-error";
import routes from "./routes";

const app = express();

app.set("trust proxy", 1);
app.use(logger);
app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, "Origin tidak diizinkan oleh CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

const rateLimitResponse = {
  success: false,
  message: "Terlalu banyak permintaan, coba lagi nanti.",
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
  skip: (req) => req.path === "/auth/login" || req.path === "/auth/register",
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api", apiLimiter);
app.use(express.json({ limit: "2mb" }));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

export default app;
```

---

## 2. Backend — Koneksi PostgreSQL Lokal & Cloud SSL (`backend/src/config/data-source.ts`)

```ts
import { DataSource } from "typeorm";
import { env } from "./env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";

export const AppDataSource = new DataSource({
  type: "postgres",
  ...(env.db.url
    ? { url: env.db.url }
    : {
        host: env.db.host,
        port: env.db.port,
        username: env.db.user,
        password: env.db.password,
        database: env.db.name,
      }),
  ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
  synchronize: true,
  logging: false,
  entities: [Anggota, Buku, Peminjaman],
});
```

---

## 3. Backend — Entity `Peminjaman` dengan Kolom Native (`backend/src/entities/Peminjaman.ts`)

```ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  type Relation,
} from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

@Entity({ name: "peminjaman" })
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Anggota, (anggota) => anggota.peminjaman, {
    eager: true,
    onDelete: "RESTRICT",
  })
  anggota: Relation<Anggota>;

  @ManyToOne(() => Buku, (buku) => buku.peminjaman, {
    eager: true,
    onDelete: "RESTRICT",
  })
  buku: Relation<Buku>;

  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "varchar", length: 20, default: "dipinjam" })
  status: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  lokasiPinjam: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  lokasiKembali: string | null;

  @Column({ type: "text", nullable: true })
  buktiKembali: string | null;
}
```

---

## 4. Backend — RBAC Buku & Anti-IDOR Peminjaman

### `backend/src/routes/buku.routes.ts`
```ts
router.get("/", listBuku);
router.get("/:id", detailBuku);
router.post("/", authMiddleware, requireRole("admin"), createBuku);
router.put("/:id", authMiddleware, requireRole("admin"), updateBuku);
router.delete("/:id", authMiddleware, requireRole("admin"), deleteBuku);
```

### `backend/src/controllers/peminjaman.controller.ts` (Inti Anti-IDOR & Kolom Native)
```ts
// GET /api/peminjaman
const user = req.user!;
const daftar =
  user.role === "admin"
    ? await peminjamanRepo().find({ order: { id: "ASC" } })
    : await peminjamanRepo().find({
        where: { anggota: { id: user.sub } },
        order: { id: "ASC" },
      });

// POST /api/peminjaman — tolak peminjaman atas nama anggota lain
if (user.role !== "admin" && data.anggotaId !== user.sub) {
  throw new HttpError(
    403,
    "Akses ditolak: tidak dapat meminjam atas nama anggota lain"
  );
}

// PUT /api/peminjaman/:id — tolak pengembalian milik anggota lain
if (user.role !== "admin" && peminjaman.anggota.id !== user.sub) {
  throw new HttpError(403, "Akses ditolak");
}
```

### `backend/src/schemas/peminjaman.schema.ts`
```ts
const koordinatRegex = /^-?\d{1,2}(?:\.\d+)?,\s*-?\d{1,3}(?:\.\d+)?$/;

const lokasiSchema = z
  .string({ invalid_type_error: "Lokasi harus berupa teks koordinat" })
  .trim()
  .max(100, "Lokasi maksimal 100 karakter")
  .regex(koordinatRegex, 'Format koordinat tidak valid (contoh: "-7.298500, 112.766800")')
  .refine((val) => {
    const [latStr, lngStr] = val.split(",").map((s) => s.trim());
    const lat = Number(latStr);
    const lng = Number(lngStr);
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }, "Nilai latitude (-90..90) atau longitude (-180..180) di luar batas");

const buktiKembaliSchema = z
  .string({ invalid_type_error: "Bukti foto harus berupa Data URL base64" })
  .max(1_800_000, "Ukuran foto bukti terlalu besar (maksimal ~1.3 MB)")
  .regex(
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/,
    "Format foto bukti harus Data URL base64 (JPEG, PNG, atau WebP)"
  );
```

---

## 5. Frontend — Wrapper Native GPS & Kamera Belakang (`frontend/src/lib/native.ts`)

- `adalahPlatformNative()` -> deteksi `Capacitor.isNativePlatform()`.
- `ambilKoordinatGps()` -> `@capacitor/geolocation` (`enableHighAccuracy: true, timeout: 10000`) dengan fallback `navigator.geolocation` pada browser web, mengembalikan format `"lat.toFixed(6), lng.toFixed(6)"`.
- `ambilFotoBuktiRak()` -> `@capacitor/camera` (`source: CameraSource.Camera`, `direction: CameraDirection.Rear`, `resultType: CameraResultType.DataUrl`) dengan fallback web `<input type="file" accept="image/*" capture="environment">`.
- `kompresGambarDataUrl()` -> kompresi HTML5 Canvas lebar maks `800px` & JPEG quality `0.6` (`< 250 KB`).

---

## 6. Mobile — Konfigurasi Capacitor & Manifest Android

### `frontend/capacitor.config.ts`
```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'id.my.drynfr.perpuspaw',
	appName: 'PerpusPAW',
	webDir: 'build'
};

export default config;
```

### `frontend/android/app/src/main/AndroidManifest.xml` (Permission)
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```
