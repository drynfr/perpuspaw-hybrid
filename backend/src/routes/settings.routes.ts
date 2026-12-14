import { Router } from "express";
import {
  getAuthSettings,
  updateAuthSettings,
} from "../controllers/settings.controller";
import { authMiddleware, requireRole } from "../middlewares/auth";

const router = Router();

router.get("/auth", getAuthSettings);
router.patch("/auth", authMiddleware, requireRole("admin"), updateAuthSettings);

export default router;
