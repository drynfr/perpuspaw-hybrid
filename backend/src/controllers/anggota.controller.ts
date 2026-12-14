import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import {
  createAnggotaSchema,
  updateAnggotaSchema,
} from "../schemas/anggota.schema";
import { parseIdParam } from "../middlewares/validate-id";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

const anggotaRepo = () => AppDataSource.getRepository(Anggota);

// Helper untuk memastikan field password tidak pernah ikut dalam response
function sanitizeAnggota(anggota: Anggota) {
  return {
    id: anggota.id,
    nama: anggota.nama,
    email: anggota.email,
    role: anggota.role,
    createdAt: anggota.createdAt,
  };
}

// GET /api/anggota — daftar semua anggota (admin)
export const listAnggota = asyncHandler(async (_req: Request, res: Response) => {
  const daftar = await anggotaRepo().find({ order: { id: "ASC" } });
  res.json({
    success: true,
    data: daftar,
  });
});

// GET /api/anggota/:id — detail anggota (admin)
export const detailAnggota = asyncHandler(
  async (req: Request, res: Response) => {
    const id = parseIdParam(req.params.id);
    const anggota = await anggotaRepo().findOne({ where: { id } });

    if (!anggota) {
      throw new HttpError(404, "Anggota tidak ditemukan");
    }

    res.json({
      success: true,
      data: anggota,
    });
  }
);

// POST /api/anggota — tambah anggota baru (admin)
export const createAnggota = asyncHandler(
  async (req: Request, res: Response) => {
    const data = createAnggotaSchema.parse(req.body);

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
      role: data.role,
    });

    const saved = await anggotaRepo().save(anggotaBaru);

    res.status(201).json({
      success: true,
      message: "Anggota berhasil ditambahkan",
      data: sanitizeAnggota(saved),
    });
  }
);

// PUT /api/anggota/:id — ubah data anggota (admin)
export const updateAnggota = asyncHandler(
  async (req: Request, res: Response) => {
    const id = parseIdParam(req.params.id);
    const data = updateAnggotaSchema.parse(req.body);

    const anggota = await anggotaRepo().findOne({ where: { id } });
    if (!anggota) {
      throw new HttpError(404, "Anggota tidak ditemukan");
    }

    if (data.email && data.email !== anggota.email) {
      const duplicate = await anggotaRepo().findOne({
        where: { email: data.email },
      });
      if (duplicate) {
        throw new HttpError(409, "Email sudah terdaftar");
      }
    }

    if (data.nama !== undefined) anggota.nama = data.nama;
    if (data.email !== undefined) anggota.email = data.email;
    if (data.role !== undefined) anggota.role = data.role;
    if (data.password !== undefined) {
      const salt = await bcrypt.genSalt(10);
      anggota.password = await bcrypt.hash(data.password, salt);
    }

    const updated = await anggotaRepo().save(anggota);

    res.json({
      success: true,
      message: "Anggota berhasil diperbarui",
      data: sanitizeAnggota(updated),
    });
  }
);

// DELETE /api/anggota/:id — hapus anggota (admin)
export const deleteAnggota = asyncHandler(
  async (req: Request, res: Response) => {
    const id = parseIdParam(req.params.id);
    const anggota = await anggotaRepo().findOne({ where: { id } });

    if (!anggota) {
      throw new HttpError(404, "Anggota tidak ditemukan");
    }

    await anggotaRepo().remove(anggota);

    res.json({
      success: true,
      message: "Anggota berhasil dihapus",
      data: null,
    });
  }
);
