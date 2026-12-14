import "reflect-metadata";
import { env } from "./config/env";
import { AppDataSource } from "./config/data-source";
import app from "./app";

// Inisialisasi database terlebih dahulu sebelum menjalankan server HTTP
async function bootstrap(): Promise<void> {
  try {
    await AppDataSource.initialize();
    console.log("Koneksi ke PostgreSQL berhasil dan tabel tersinkronisasi.");
  } catch (error) {
    console.error("[DB ERROR] Gagal terhubung ke PostgreSQL:", error);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`Server berjalan di http://localhost:${env.port}`);
  });
}

bootstrap();
