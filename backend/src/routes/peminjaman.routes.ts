import { Router } from "express";
import {
  listPeminjaman,
  detailPeminjaman,
  createPeminjaman,
  kembalikanPeminjaman,
} from "../controllers/peminjaman.controller";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

// Seluruh endpoint peminjaman wajib login
router.use(authMiddleware);

router.get("/", listPeminjaman);
router.get("/:id", detailPeminjaman);
router.post("/", createPeminjaman);
router.put("/:id", kembalikanPeminjaman);

export default router;
