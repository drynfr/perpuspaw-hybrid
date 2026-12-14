import { Request, Response } from "express";
import { AppDataSource } from "../config/data-source";
import { Anggota } from "../entities/Anggota";
import { Buku } from "../entities/Buku";
import { Peminjaman } from "../entities/Peminjaman";
import {
  createPeminjamanSchema,
  kembalikanPeminjamanSchema,
} from "../schemas/peminjaman.schema";
import { parseIdParam } from "../middlewares/validate-id";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

const peminjamanRepo = () => AppDataSource.getRepository(Peminjaman);

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

// GET /api/peminjaman — daftar transaksi peminjaman (admin: semua, anggota: milik sendiri)
export const listPeminjaman = asyncHandler(
  async (req: Request, res: Response) => {
    const user = req.user!;
    const daftar =
      user.role === "admin"
        ? await peminjamanRepo().find({ order: { id: "ASC" } })
        : await peminjamanRepo().find({
            where: { anggota: { id: user.sub } },
            order: { id: "ASC" },
          });

    res.json({
      success: true,
      data: daftar,
    });
  }
);

// GET /api/peminjaman/:id — detail transaksi peminjaman (dilindungi anti-IDOR)
export const detailPeminjaman = asyncHandler(
  async (req: Request, res: Response) => {
    const user = req.user!;
    const id = parseIdParam(req.params.id);
    const peminjaman = await peminjamanRepo().findOne({ where: { id } });

    if (!peminjaman) {
      throw new HttpError(404, "Peminjaman tidak ditemukan");
    }

    if (user.role !== "admin" && peminjaman.anggota.id !== user.sub) {
      throw new HttpError(403, "Akses ditolak");
    }

    res.json({
      success: true,
      data: peminjaman,
    });
  }
);

// POST /api/peminjaman — pinjam buku (mengurangi stok dalam transaksi + anti-IDOR)
export const createPeminjaman = asyncHandler(
  async (req: Request, res: Response) => {
    const user = req.user!;
    const data = createPeminjamanSchema.parse(req.body);

    // Anti-IDOR: anggota biasa hanya boleh meminjam untuk dirinya sendiri
    if (user.role !== "admin" && data.anggotaId !== user.sub) {
      throw new HttpError(
        403,
        "Akses ditolak: tidak dapat meminjam atas nama anggota lain"
      );
    }

    const saved = await AppDataSource.transaction(async (manager) => {
      const anggota = await manager.findOne(Anggota, {
        where: { id: data.anggotaId },
      });
      if (!anggota) {
        throw new HttpError(404, "Anggota tidak ditemukan");
      }

      const buku = await manager.findOne(Buku, {
        where: { id: data.bukuId },
        lock: { mode: "pessimistic_write" },
      });
      if (!buku) {
        throw new HttpError(404, "Buku tidak ditemukan");
      }

      if (buku.stok <= 0) {
        throw new HttpError(400, "Stok buku habis, tidak dapat dipinjam");
      }

      buku.stok -= 1;
      await manager.save(buku);

      const peminjaman = manager.create(Peminjaman, {
        anggota,
        buku,
        tanggalPinjam: data.tanggalPinjam ?? todayDate(),
        tanggalKembali: null,
        status: "dipinjam",
        lokasiPinjam: data.lokasiPinjam ?? null,
        lokasiKembali: null,
        buktiKembali: null,
      });

      return manager.save(peminjaman);
    });

    res.status(201).json({
      success: true,
      message: "Peminjaman berhasil dibuat",
      data: saved,
    });
  }
);

// PUT /api/peminjaman/:id — kembalikan buku (menambah stok + simpan GPS & foto bukti rak + anti-IDOR)
export const kembalikanPeminjaman = asyncHandler(
  async (req: Request, res: Response) => {
    const user = req.user!;
    const id = parseIdParam(req.params.id);
    const body = kembalikanPeminjamanSchema.parse(req.body ?? {});

    const updated = await AppDataSource.transaction(async (manager) => {
      const peminjaman = await manager.findOne(Peminjaman, {
        where: { id },
      });
      if (!peminjaman) {
        throw new HttpError(404, "Peminjaman tidak ditemukan");
      }

      // Anti-IDOR: anggota biasa hanya boleh mengembalikan transaksi miliknya sendiri
      if (user.role !== "admin" && peminjaman.anggota.id !== user.sub) {
        throw new HttpError(403, "Akses ditolak");
      }

      if (peminjaman.status !== "dipinjam") {
        throw new HttpError(400, "Peminjaman ini sudah dikembalikan");
      }

      const buku = await manager.findOne(Buku, {
        where: { id: peminjaman.buku.id },
        lock: { mode: "pessimistic_write" },
      });
      if (buku) {
        buku.stok += 1;
        await manager.save(buku);
        peminjaman.buku = buku;
      }

      peminjaman.status = "dikembalikan";
      peminjaman.tanggalKembali = body.tanggalKembali ?? todayDate();
      if (body.lokasiKembali !== undefined) {
        peminjaman.lokasiKembali = body.lokasiKembali;
      }
      if (body.buktiKembali !== undefined) {
        peminjaman.buktiKembali = body.buktiKembali;
      }

      return manager.save(peminjaman);
    });

    res.json({
      success: true,
      message: "Buku berhasil dikembalikan",
      data: updated,
    });
  }
);
