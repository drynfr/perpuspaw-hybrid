import { Router } from "express";
import authRoutes from "./auth.routes";
import bukuRoutes from "./buku.routes";
import anggotaRoutes from "./anggota.routes";
import peminjamanRoutes from "./peminjaman.routes";

const router = Router();

// Endpoint cek kesehatan server & konektivitas Web/APK
router.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
});

router.use("/auth", authRoutes);
router.use("/buku", bukuRoutes);
router.use("/anggota", anggotaRoutes);
router.use("/peminjaman", peminjamanRoutes);

export default router;
