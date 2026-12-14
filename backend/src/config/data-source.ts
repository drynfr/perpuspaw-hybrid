import { DataSource } from "typeorm";
import { env } from "./env";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";

// Konfigurasi koneksi PostgreSQL menggunakan TypeORM
export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.db.host,
  port: env.db.port,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  // synchronize: true hanya untuk pengembangan; produksi gunakan migration
  synchronize: true,
  logging: false,
  entities: [Anggota, Buku, Peminjaman],
});
