import { Router } from "express";
import {
  listAnggota,
  detailAnggota,
  createAnggota,
  updateAnggota,
  deleteAnggota,
} from "../controllers/anggota.controller";
import { authMiddleware, requireRole } from "../middlewares/auth";

const router = Router();

// Seluruh endpoint anggota hanya boleh diakses oleh admin
router.use(authMiddleware, requireRole("admin"));

router.get("/", listAnggota);
router.get("/:id", detailAnggota);
router.post("/", createAnggota);
router.put("/:id", updateAnggota);
router.delete("/:id", deleteAnggota);

export default router;
