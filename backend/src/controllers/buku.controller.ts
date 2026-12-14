import { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Buku } from "../entities/Buku";
import { createBukuSchema, updateBukuSchema } from "../schemas/buku.schema";
import { parseIdParam } from "../middlewares/validate-id";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

const bukuRepo = () => AppDataSource.getRepository(Buku);

// GET /api/buku — daftar buku dengan pencarian opsional ?q= (parameterized query)
export const listBuku = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  const qb = bukuRepo().createQueryBuilder("buku").orderBy("buku.id", "ASC");

  if (q.length > 0) {
    // Gunakan parameter bernama agar aman dari SQL Injection
    qb.where("buku.judul ILIKE :q OR buku.penulis ILIKE :q", {
      q: `%${q}%`,
    });
  }

  const daftarBuku = await qb.getMany();

  res.json({
    success: true,
    data: daftarBuku,
  });
});

// GET /api/buku/:id — detail satu buku
export const detailBuku = asyncHandler(async (req: Request, res: Response) => {
  const id = parseIdParam(req.params.id);
  const buku = await bukuRepo().findOne({ where: { id } });

  if (!buku) {
    throw new HttpError(404, "Buku tidak ditemukan");
  }

  res.json({
    success: true,
    data: buku,
  });
});

// POST /api/buku — tambah buku baru (butuh token)
export const createBuku = asyncHandler(async (req: Request, res: Response) => {
  const data = createBukuSchema.parse(req.body);

  const existing = await bukuRepo().findOne({ where: { isbn: data.isbn } });
  if (existing) {
    throw new HttpError(409, "ISBN sudah terdaftar");
  }

  const bukuBaru = bukuRepo().create(data);
  const saved = await bukuRepo().save(bukuBaru);

  res.status(201).json({
    success: true,
    message: "Buku berhasil ditambahkan",
    data: saved,
  });
});

// PUT /api/buku/:id — ubah data buku (butuh token)
export const updateBuku = asyncHandler(async (req: Request, res: Response) => {
  const id = parseIdParam(req.params.id);
  const data = updateBukuSchema.parse(req.body);

  const buku = await bukuRepo().findOne({ where: { id } });
  if (!buku) {
    throw new HttpError(404, "Buku tidak ditemukan");
  }

  if (data.isbn && data.isbn !== buku.isbn) {
    const duplicateIsbn = await bukuRepo().findOne({
      where: { isbn: data.isbn },
    });
    if (duplicateIsbn) {
      throw new HttpError(409, "ISBN sudah terdaftar");
    }
  }

  Object.assign(buku, data);
  const updated = await bukuRepo().save(buku);

  res.json({
    success: true,
    message: "Buku berhasil diperbarui",
    data: updated,
  });
});

// DELETE /api/buku/:id — hapus buku (khusus admin)
export const deleteBuku = asyncHandler(async (req: Request, res: Response) => {
  const id = parseIdParam(req.params.id);
  const buku = await bukuRepo().findOne({ where: { id } });

  if (!buku) {
    throw new HttpError(404, "Buku tidak ditemukan");
  }

  await bukuRepo().remove(buku);

  res.json({
    success: true,
    message: "Buku berhasil dihapus",
    data: null,
  });
});
