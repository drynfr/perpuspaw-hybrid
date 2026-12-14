import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

// Cek apakah kredensial provider email aktif (Resend atau Cloudflare) sudah terisi di .env
export function isEmailConfigured(): boolean {
  if (!env.email.fromAddress) return false;
  if (env.email.provider === "resend") {
    return Boolean(env.email.resendApiKey);
  }
  return Boolean(env.email.cfAccountId && env.email.cfApiToken);
}

// Kirim email transaksional via provider aktif (Resend / Cloudflare Email Service REST API)
export async function sendEmail(payload: SendEmailPayload): Promise<void> {
  if (!isEmailConfigured()) {
    const hint =
      env.email.provider === "resend"
        ? "RESEND_API_KEY"
        : "CF_ACCOUNT_ID / CF_EMAIL_API_TOKEN";
    throw new HttpError(
      503,
      `Layanan email belum dikonfigurasi di server (${hint}).`
    );
  }

  const isResend = env.email.provider === "resend";
  const endpoint = isResend
    ? "https://api.resend.com/emails"
    : `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
        env.email.cfAccountId
      )}/email/sending/send`;

  const token = isResend ? env.email.resendApiKey : env.email.cfApiToken;
  const body = isResend
    ? {
        from: `${env.email.fromName} <${env.email.fromAddress}>`,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }
    : {
        from: {
          address: env.email.fromAddress,
          name: env.email.fromName,
        },
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    const providerLabel = isResend ? "Resend" : "Cloudflare Email Sending";
    console.error(
      `[EMAIL ERROR] ${providerLabel} gagal (${response.status}): ${errBody.slice(0, 300)}`
    );
    throw new HttpError(
      502,
      "Gagal mengirim email verifikasi/reset. Coba lagi beberapa saat."
    );
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendVerificationOtpEmail(
  to: string,
  nama: string,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(nama);
  await sendEmail({
    to,
    subject: "Kode Verifikasi Akun PerpusPAW",
    text: `Halo ${nama},\n\nGunakan kode OTP berikut untuk memverifikasi email akun PerpusPAW Anda:\n\n${otp}\n\nKode ini berlaku selama 15 menit dan hanya dapat digunakan satu kali.\nJika Anda tidak merasa mendaftar, abaikan email ini.\n\n— PerpusPAW`,
    html: `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
        <h2 style="margin:0 0 12px;color:#111827">Verifikasi Email PerpusPAW</h2>
        <p>Halo <strong>${safeName}</strong>,</p>
        <p>Masukkan kode OTP berikut untuk menyelesaikan pendaftaran akun PerpusPAW Anda:</p>
        <div style="margin:20px 0;padding:16px;background:#f3f4f6;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#111827">
          ${otp}
        </div>
        <p style="font-size:13px;color:#6b7280">Kode berlaku selama <strong>15 menit</strong> dan hanya bisa dipakai sekali. Jangan bagikan kode ini kepada siapa pun.</p>
      </div>
    `,
  });
}

export async function sendResetPasswordOtpEmail(
  to: string,
  nama: string,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(nama);
  await sendEmail({
    to,
    subject: "Kode Reset Password PerpusPAW",
    text: `Halo ${nama},\n\nKami menerima permintaan reset password untuk akun PerpusPAW Anda. Gunakan kode OTP berikut:\n\n${otp}\n\nKode berlaku selama 15 menit dan hanya dapat digunakan satu kali.\nJika Anda tidak meminta reset password, abaikan email ini.\n\n— PerpusPAW`,
    html: `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
        <h2 style="margin:0 0 12px;color:#111827">Reset Password PerpusPAW</h2>
        <p>Halo <strong>${safeName}</strong>,</p>
        <p>Masukkan kode OTP berikut untuk mengatur ulang password akun PerpusPAW Anda:</p>
        <div style="margin:20px 0;padding:16px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#991b1b">
          ${otp}
        </div>
        <p style="font-size:13px;color:#6b7280">Kode berlaku selama <strong>15 menit</strong> dan hanya bisa dipakai sekali. Abaikan email ini jika Anda tidak meminta reset password.</p>
      </div>
    `,
  });
}

export async function sendLoginOtpEmail(
  to: string,
  nama: string,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(nama);
  await sendEmail({
    to,
    subject: "Kode OTP Masuk PerpusPAW",
    text: `Halo ${nama},\n\nGunakan kode OTP berikut untuk masuk ke akun PerpusPAW Anda:\n\n${otp}\n\nKode berlaku selama 15 menit dan hanya dapat digunakan satu kali.\nJika Anda tidak mencoba masuk, abaikan email ini.\n\n— PerpusPAW`,
    html: `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
        <h2 style="margin:0 0 12px;color:#111827">Kode Masuk PerpusPAW</h2>
        <p>Halo <strong>${safeName}</strong>,</p>
        <p>Masukkan kode OTP berikut untuk masuk ke akun PerpusPAW Anda tanpa password:</p>
        <div style="margin:20px 0;padding:16px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#312e81">
          ${otp}
        </div>
        <p style="font-size:13px;color:#6b7280">Kode berlaku selama <strong>15 menit</strong> dan hanya bisa dipakai sekali. Jangan bagikan kode ini kepada siapa pun.</p>
      </div>
    `,
  });
}
