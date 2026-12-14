import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource } from "./config/data-source";
import { Anggota } from "./entities/Anggota";
import { Buku } from "./entities/Buku";

// Data seed idempotent: aman dijalankan berulang kali tanpa duplikasi
async function seed(): Promise<void> {
  await AppDataSource.initialize();

  try {
    const anggotaRepo = AppDataSource.getRepository(Anggota);
    const bukuRepo = AppDataSource.getRepository(Buku);

    const akunAwal = [
      {
        nama: "Admin Perpustakaan",
        email: "admin@perpus.test",
        passwordPlain: "Admin123!",
        role: "admin",
      },
      {
        nama: "Budi Santoso",
        email: "budi@perpus.test",
        passwordPlain: "Budi12345!",
        role: "anggota",
      },
    ];

    for (const akun of akunAwal) {
      const existing = await anggotaRepo.findOne({
        where: { email: akun.email },
      });
      if (!existing) {
        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash(akun.passwordPlain, salt);
        await anggotaRepo.save(
          anggotaRepo.create({
            nama: akun.nama,
            email: akun.email,
            password,
            role: akun.role,
          })
        );
        console.log(`[SEED] Akun dibuat: ${akun.email} (${akun.role})`);
      } else {
        console.log(`[SEED] Akun sudah ada, dilewati: ${akun.email}`);
      }
    }

    const bukuAwal = [
      {
        judul: "Membangun REST API dengan Node.js dan Express",
        penulis: "Andi Prasetyo",
        isbn: "978-602-0001-01-1",
        stok: 4,
      },
      {
        judul: "Panduan Praktis SvelteKit Modern",
        penulis: "Rina Wulandari",
        isbn: "978-602-0001-02-8",
        stok: 3,
      },
      {
        judul: "Arsitektur Aplikasi Web Skala Menengah",
        penulis: "Bambang Sudjatmiko",
        isbn: "978-602-0001-03-5",
        stok: 2,
      },
      {
        judul: "Perancangan Basis Data Relasional PostgreSQL",
        penulis: "Dewi Kartika",
        isbn: "978-602-0001-04-2",
        stok: 5,
      },
      {
        judul: "TypeScript untuk Pengembangan Backend",
        penulis: "Fajar Nugroho",
        isbn: "978-602-0001-05-9",
        stok: 3,
      },
    ];

    for (const item of bukuAwal) {
      const existing = await bukuRepo.findOne({ where: { isbn: item.isbn } });
      if (!existing) {
        await bukuRepo.save(bukuRepo.create(item));
        console.log(`[SEED] Buku dibuat: ${item.judul}`);
      } else {
        console.log(`[SEED] Buku sudah ada, dilewati: ${item.isbn}`);
      }
    }

    console.log("[SEED] Selesai.");
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error("[SEED ERROR]", error);
  process.exit(1);
});
