import { z } from "zod";

const tanggalSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

// Skema validasi untuk membuat peminjaman baru
export const createPeminjamanSchema = z.object({
  anggotaId: z
    .number({ invalid_type_error: "anggotaId harus berupa angka" })
    .int("anggotaId harus bilangan bulat")
    .positive("anggotaId harus lebih dari 0"),
  bukuId: z
    .number({ invalid_type_error: "bukuId harus berupa angka" })
    .int("bukuId harus bilangan bulat")
    .positive("bukuId harus lebih dari 0"),
  tanggalPinjam: tanggalSchema.optional(),
});

// Skema validasi untuk pengembalian buku
export const kembalikanPeminjamanSchema = z.object({
  tanggalKembali: tanggalSchema.optional(),
});
