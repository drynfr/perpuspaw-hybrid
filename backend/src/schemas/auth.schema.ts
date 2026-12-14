import { z } from "zod";

// Skema validasi untuk pendaftaran akun anggota baru
export const registerSchema = z.object({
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
});

// Skema validasi untuk login
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});
