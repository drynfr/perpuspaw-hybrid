import { z } from "zod";

// Skema validasi untuk tambah anggota oleh admin
export const createAnggotaSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Format email tidak valid")
    .max(150, "Email maksimal 150 karakter"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.enum(["admin", "anggota"]).optional().default("anggota"),
});

// Skema validasi untuk ubah anggota oleh admin (semua field opsional)
export const updateAnggotaSchema = createAnggotaSchema.partial();
