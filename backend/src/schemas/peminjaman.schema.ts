import { z } from "zod";

const tanggalSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

const koordinatRegex = /^-?\d{1,2}(?:\.\d+)?,\s*-?\d{1,3}(?:\.\d+)?$/;

const lokasiSchema = z
  .string({ invalid_type_error: "Lokasi harus berupa teks koordinat" })
  .trim()
  .max(100, "Lokasi maksimal 100 karakter")
  .regex(
    koordinatRegex,
    'Format koordinat tidak valid (contoh: "-7.298500, 112.766800")'
  )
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
  lokasiPinjam: lokasiSchema.nullable().optional(),
});

// Skema validasi untuk pengembalian buku
export const kembalikanPeminjamanSchema = z.object({
  tanggalKembali: tanggalSchema.optional(),
  lokasiKembali: lokasiSchema.nullable().optional(),
  buktiKembali: buktiKembaliSchema.nullable().optional(),
});
