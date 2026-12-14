import { DataSource } from "typeorm";
import { env } from "./env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import { AppSetting } from "../entities/AppSetting";
import { AuthToken } from "../entities/AuthToken";

// Konfigurasi koneksi PostgreSQL menggunakan TypeORM (mendukung DB lokal maupun Cloud SSL)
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
  // synchronize: true untuk sinkronisasi skema otomatis; produksi skala besar gunakan migration
  synchronize: true,
  logging: false,
  entities: [Anggota, Buku, Peminjaman, AppSetting, AuthToken],
});
