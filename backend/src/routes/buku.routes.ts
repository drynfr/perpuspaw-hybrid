import { Router } from "express";
import {
  listBuku,
  detailBuku,
  createBuku,
  updateBuku,
  deleteBuku,
} from "../controllers/buku.controller";
import { authMiddleware, requireRole } from "../middlewares/auth";

const router = Router();

router.get("/", listBuku);
router.get("/:id", detailBuku);
router.post("/", authMiddleware, requireRole("admin"), createBuku);
router.put("/:id", authMiddleware, requireRole("admin"), updateBuku);
router.delete("/:id", authMiddleware, requireRole("admin"), deleteBuku);

export default router;
