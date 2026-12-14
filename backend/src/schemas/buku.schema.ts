import { z } from "zod";

// Skema validasi untuk tambah buku
export const createBukuSchema = z.object({
  judul: z
    .string()
    .trim()
    .min(1, "Judul wajib diisi")
    .max(200, "Judul maksimal 200 karakter"),
  penulis: z
    .string()
    .trim()
    .min(1, "Penulis wajib diisi")
    .max(150, "Penulis maksimal 150 karakter"),
  isbn: z
    .string()
    .trim()
    .min(5, "ISBN minimal 5 karakter")
    .max(30, "ISBN maksimal 30 karakter"),
  stok: z
    .number({ invalid_type_error: "Stok harus berupa angka" })
    .int("Stok harus bilangan bulat")
    .min(0, "Stok minimal 0"),
});

// Skema validasi untuk ubah buku (semua field opsional)
export const updateBukuSchema = createBukuSchema.partial();
