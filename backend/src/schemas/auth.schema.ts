import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid")
  .max(150, "Email maksimal 150 karakter");

const otpCodeField = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Kode OTP harus 6 digit angka");

// Skema validasi untuk pendaftaran akun anggota baru
export const registerSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: emailField,
  password: z.string().min(8, "Password minimal 8 karakter"),
});

// Skema validasi untuk login
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password wajib diisi"),
});

// Skema verifikasi OTP email setelah registrasi
export const verifyEmailSchema = z.object({
  email: emailField,
  code: otpCodeField,
});

// Skema permintaan kirim ulang OTP atau lupa password
export const emailOnlySchema = z.object({
  email: emailField,
});

// Skema reset password dengan kode OTP
export const resetPasswordSchema = z.object({
  email: emailField,
  code: otpCodeField,
  newPassword: z.string().min(8, "Password baru minimal 8 karakter"),
});

// Skema pengaturan global autentikasi email (khusus Admin)
export const updateAuthSettingsSchema = z.object({
  emailAuthEnabled: z.boolean(),
});
