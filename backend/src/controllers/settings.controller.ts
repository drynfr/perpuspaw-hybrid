import { Request, Response } from "express";
import { env } from "../config/env";
import { updateAuthSettingsSchema } from "../schemas/auth.schema";
import { isEmailConfigured } from "../services/email.service";
import {
  isEmailAuthEnabled,
  setEmailAuthEnabled,
} from "../services/settings.service";
import { HttpError } from "../utils/http-error";
import { asyncHandler } from "../utils/async-handler";

// GET /api/settings/auth — status global mode email (publik agar form login/register bisa menyesuaikan)
export const getAuthSettings = asyncHandler(
  async (_req: Request, res: Response) => {
    const emailAuthEnabled = await isEmailAuthEnabled();
    res.json({
      success: true,
      data: {
        emailAuthEnabled,
        emailConfigured: isEmailConfigured(),
        senderAddress: env.email.fromAddress,
      },
    });
  }
);

// PATCH /api/settings/auth — aktif/nonaktifkan mode email (khusus Admin)
export const updateAuthSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const { emailAuthEnabled } = updateAuthSettingsSchema.parse(req.body);

    if (emailAuthEnabled && !isEmailConfigured()) {
      throw new HttpError(
        400,
        "Tidak dapat mengaktifkan mode Email sebelum CF_ACCOUNT_ID dan CF_EMAIL_API_TOKEN diisi di .env server."
      );
    }

    const updated = await setEmailAuthEnabled(emailAuthEnabled);

    res.json({
      success: true,
      message: updated
        ? `Mode Email (${env.email.fromAddress}) diaktifkan: registrasi butuh verifikasi OTP & reset password mandiri aktif.`
        : "Mode Email dinonaktifkan: anggota baru langsung aktif & reset password wajib melalui staf perpustakaan.",
      data: {
        emailAuthEnabled: updated,
        emailConfigured: isEmailConfigured(),
        senderAddress: env.email.fromAddress,
      },
    });
  }
);
