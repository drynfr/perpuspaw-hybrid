import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  register,
  login,
  me,
  verifyEmail,
  resendVerification,
  requestLoginOtp,
  verifyLoginOtp,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

// Rate limiter ketat khusus aksi OTP / email agar kuota noreply tidak disalahgunakan
const emailOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak permintaan OTP/email. Coba lagi dalam 15 menit.",
  },
});

router.post("/register", register);
router.post("/login", login);
router.post("/login-otp/request", emailOtpLimiter, requestLoginOtp);
router.post("/login-otp/verify", emailOtpLimiter, verifyLoginOtp);
router.post("/verify-email", emailOtpLimiter, verifyEmail);
router.post("/resend-verification", emailOtpLimiter, resendVerification);
router.post("/forgot-password", emailOtpLimiter, forgotPassword);
router.post("/reset-password", emailOtpLimiter, resetPassword);
router.get("/me", authMiddleware, me);

export default router;
