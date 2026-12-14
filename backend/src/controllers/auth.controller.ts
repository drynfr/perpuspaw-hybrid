import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { Anggota } from "../entities/Anggota";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

const anggotaRepo = () => AppDataSource.getRepository(Anggota);

// POST /api/auth/register — daftar akun baru (role selalu anggota)
export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);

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
  });

  const saved = await anggotaRepo().save(anggotaBaru);

  res.status(201).json({
    success: true,
    message: "Registrasi berhasil",
    data: {
      id: saved.id,
      nama: saved.nama,
      email: saved.email,
      role: saved.role,
    },
  });
});

// POST /api/auth/login — autentikasi dan kembalikan JWT
export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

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

  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn as jwt.SignOptions["expiresIn"],
  });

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
      createdAt: user.createdAt,
    },
  });
});
