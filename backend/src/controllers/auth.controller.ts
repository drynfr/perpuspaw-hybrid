import crypto from "crypto";
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { IsNull } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { Anggota } from "../entities/Anggota";
import { AuthToken, type AuthTokenPurpose } from "../entities/AuthToken";
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  emailOnlySchema,
  resetPasswordSchema,
} from "../schemas/auth.schema";
import {
  sendVerificationOtpEmail,
  sendResetPasswordOtpEmail,
  sendLoginOtpEmail,
} from "../services/email.service";
import { isEmailAuthEnabled } from "../services/settings.service";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

const anggotaRepo = () => AppDataSource.getRepository(Anggota);
const tokenRepo = () => AppDataSource.getRepository(AuthToken);

const OTP_TTL_MS = 15 * 60 * 1000; // 15 menit

function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function issueJwt(user: Anggota): string {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn as jwt.SignOptions["expiresIn"],
  });
}

async function createOneTimeOtp(
  anggotaId: number,
  purpose: AuthTokenPurpose
): Promise<string> {
  // Invalidasi token lama yang belum terpakai untuk tujuan yang sama
  await tokenRepo().update(
    { anggotaId, purpose, usedAt: IsNull() },
    { usedAt: new Date() }
  );

  const otp = generateOtp();
  const record = tokenRepo().create({
    anggotaId,
    purpose,
    tokenHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    usedAt: null,
  });
  await tokenRepo().save(record);
  return otp;
}

// POST /api/auth/register — daftar akun baru (role selalu anggota)
export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);
  const emailAuthEnabled = await isEmailAuthEnabled();

  const existing = await anggotaRepo().findOne({
    where: { email: data.email },
  });
  if (existing) {
    throw new HttpError(409, "Email sudah terdaftar");
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(data.password, salt);

  const anggotaBaru = anggotaRepo().create({
    nama: data.nama,
    email: data.email,
    password: hashedPassword,
    role: "anggota",
    emailVerified: !emailAuthEnabled,
  });

  const saved = await anggotaRepo().save(anggotaBaru);

  if (emailAuthEnabled) {
    try {
      const otp = await createOneTimeOtp(saved.id, "verify_email");
      await sendVerificationOtpEmail(saved.email, saved.nama, otp);
    } catch (err) {
      // Rollback akun belum terverifikasi jika pengiriman email gagal agar user tidak terjebak 409
      await anggotaRepo().delete({ id: saved.id }).catch(() => {});
      throw err;
    }

    res.status(201).json({
      success: true,
      message:
        "Registrasi berhasil. Kode OTP verifikasi telah dikirim ke email Anda.",
      data: {
        id: saved.id,
        nama: saved.nama,
        email: saved.email,
        role: saved.role,
        requiresVerification: true,
      },
    });
    return;
  }

  res.status(201).json({
    success: true,
    message: "Registrasi berhasil",
    data: {
      id: saved.id,
      nama: saved.nama,
      email: saved.email,
      role: saved.role,
      requiresVerification: false,
    },
  });
});

// POST /api/auth/verify-email — verifikasi OTP 6 digit setelah registrasi
export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { email, code } = verifyEmailSchema.parse(req.body);

  const user = await anggotaRepo().findOne({ where: { email } });
  if (!user) {
    throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
  }

  if (user.emailVerified) {
    const token = issueJwt(user);
    res.json({
      success: true,
      message: "Email sudah terverifikasi",
      data: {
        token,
        anggota: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
        },
      },
    });
    return;
  }

  const record = await tokenRepo().findOne({
    where: {
      anggotaId: user.id,
      purpose: "verify_email",
      tokenHash: hashOtp(code),
      usedAt: IsNull(),
    },
    order: { createdAt: "DESC" },
  });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
  }

  record.usedAt = new Date();
  await tokenRepo().save(record);

  user.emailVerified = true;
  await anggotaRepo().save(user);

  const token = issueJwt(user);

  res.json({
    success: true,
    message: "Email berhasil diverifikasi",
    data: {
      token,
      anggota: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    },
  });
});

// POST /api/auth/resend-verification — kirim ulang OTP verifikasi (anti user-enumeration)
export const resendVerification = asyncHandler(
  async (req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    if (!emailAuthEnabled) {
      throw new HttpError(
        403,
        "Mode verifikasi email sedang nonaktif oleh Admin."
      );
    }

    const { email } = emailOnlySchema.parse(req.body);
    const user = await anggotaRepo().findOne({ where: { email } });

    if (user && !user.emailVerified) {
      const otp = await createOneTimeOtp(user.id, "verify_email");
      await sendVerificationOtpEmail(user.email, user.nama, otp);
    }

    res.json({
      success: true,
      message:
        "Jika email terdaftar dan belum terverifikasi, kode OTP baru telah dikirim.",
    });
  }
);

// POST /api/auth/login — autentikasi dan kembalikan JWT
export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);
  const emailAuthEnabled = await isEmailAuthEnabled();

  // Ambil kolom password secara eksplisit karena default select: false
  const user = await anggotaRepo()
    .createQueryBuilder("anggota")
    .addSelect("anggota.password")
    .where("anggota.email = :email", { email: data.email })
    .getOne();

  if (!user) {
    throw new HttpError(401, "Email atau password salah");
  }

  const passwordMatch = await bcrypt.compare(data.password, user.password);
  if (!passwordMatch) {
    throw new HttpError(401, "Email atau password salah");
  }

  if (emailAuthEnabled && !user.emailVerified) {
    res.status(403).json({
      success: false,
      code: "EMAIL_NOT_VERIFIED",
      message:
        "Email belum diverifikasi. Masukkan kode OTP yang dikirim ke email Anda.",
    });
    return;
  }

  const token = issueJwt(user);

  res.json({
    success: true,
    message: "Login berhasil",
    data: {
      token,
      anggota: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    },
  });
});

// POST /api/auth/login-otp/request — minta OTP login passwordless (wajib mode email ON)
export const requestLoginOtp = asyncHandler(
  async (req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    if (!emailAuthEnabled) {
      throw new HttpError(
        403,
        "Login dengan OTP email sedang nonaktif. Silakan masuk menggunakan email dan password."
      );
    }

    const { email } = emailOnlySchema.parse(req.body);
    const user = await anggotaRepo().findOne({ where: { email } });

    if (user) {
      const otp = await createOneTimeOtp(user.id, "login_otp");
      await sendLoginOtpEmail(user.email, user.nama, otp);
    }

    // Respons generik untuk mencegah user enumeration
    res.json({
      success: true,
      message:
        "Jika email terdaftar, kode OTP masuk telah dikirim ke kotak masuk Anda.",
    });
  }
);

// POST /api/auth/login-otp/verify — verifikasi OTP 6 digit untuk login (wajib mode email ON)
export const verifyLoginOtp = asyncHandler(
  async (req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    if (!emailAuthEnabled) {
      throw new HttpError(
        403,
        "Login dengan OTP email sedang nonaktif. Silakan masuk menggunakan email dan password."
      );
    }

    const { email, code } = verifyEmailSchema.parse(req.body);
    const user = await anggotaRepo().findOne({ where: { email } });

    if (!user) {
      throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
    }

    const record = await tokenRepo().findOne({
      where: {
        anggotaId: user.id,
        purpose: "login_otp",
        tokenHash: hashOtp(code),
        usedAt: IsNull(),
      },
      order: { createdAt: "DESC" },
    });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
    }

    record.usedAt = new Date();
    await tokenRepo().save(record);

    if (!user.emailVerified) {
      user.emailVerified = true;
      await anggotaRepo().save(user);
    }

    const token = issueJwt(user);

    res.json({
      success: true,
      message: "Login OTP berhasil",
      data: {
        token,
        anggota: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
        },
      },
    });
  }
);

// POST /api/auth/forgot-password — minta OTP reset password (wajib mode email ON)
export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    if (!emailAuthEnabled) {
      throw new HttpError(
        403,
        "Reset password mandiri sedang nonaktif. Silakan datang ke staf perpustakaan untuk bantuan reset password."
      );
    }

    const { email } = emailOnlySchema.parse(req.body);
    const user = await anggotaRepo().findOne({ where: { email } });

    if (user) {
      const otp = await createOneTimeOtp(user.id, "reset_password");
      await sendResetPasswordOtpEmail(user.email, user.nama, otp);
    }

    // Respons generik untuk mencegah user enumeration
    res.json({
      success: true,
      message:
        "Jika email terdaftar, kode OTP reset password telah dikirim ke kotak masuk Anda.",
    });
  }
);

// POST /api/auth/reset-password — ganti password dengan OTP 6 digit
export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    if (!emailAuthEnabled) {
      throw new HttpError(
        403,
        "Reset password mandiri sedang nonaktif. Silakan datang ke staf perpustakaan untuk bantuan reset password."
      );
    }

    const { email, code, newPassword } = resetPasswordSchema.parse(req.body);
    const user = await anggotaRepo().findOne({ where: { email } });

    if (!user) {
      throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
    }

    const record = await tokenRepo().findOne({
      where: {
        anggotaId: user.id,
        purpose: "reset_password",
        tokenHash: hashOtp(code),
        usedAt: IsNull(),
      },
      order: { createdAt: "DESC" },
    });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new HttpError(400, "Kode OTP tidak valid atau sudah kedaluwarsa");
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.emailVerified = true;
    await anggotaRepo().save(user);

    record.usedAt = new Date();
    await tokenRepo().save(record);

    res.json({
      success: true,
      message: "Password berhasil diubah. Silakan login dengan password baru.",
    });
  }
);

// GET /api/auth/me — profil pengguna dari token JWT
export const me = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.sub;
  const user = await anggotaRepo().findOne({ where: { id: userId } });

  if (!user) {
    throw new HttpError(404, "Anggota tidak ditemukan");
  }

  res.json({
    success: true,
    data: {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    },
  });
});
