import dotenv from "dotenv";

// Muat variabel lingkungan dari file .env
dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim() || undefined;

const baseRequiredVars = [
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "CORS_ORIGIN",
] as const;

const dbHostVars = [
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
] as const;

const requiredEnvVars: readonly string[] = databaseUrl
  ? baseRequiredVars
  : [...baseRequiredVars, ...dbHostVars];

// Pastikan semua variabel wajib terisi sebelum server berjalan
const missing = requiredEnvVars.filter((key) => {
  const value = process.env[key];
  return !value || value.trim() === "";
});

if (missing.length > 0) {
  console.error(
    `[ENV ERROR] Variabel berikut belum diisi di .env: ${missing.join(", ")}`
  );
  process.exit(1);
}

const port = Number(process.env.PORT ?? "3000");
const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432;

if (Number.isNaN(port) || port <= 0) {
  console.error("[ENV ERROR] PORT harus berupa angka positif.");
  process.exit(1);
}

if (!databaseUrl && (Number.isNaN(dbPort) || dbPort <= 0)) {
  console.error("[ENV ERROR] DB_PORT harus berupa angka positif.");
  process.exit(1);
}

const dbSsl =
  (process.env.DB_SSL ?? "false").trim().toLowerCase() === "true" ||
  (process.env.DB_SSL ?? "").trim() === "1";

const rawEmailProvider = (process.env.EMAIL_PROVIDER ?? "").trim().toLowerCase();
const emailProvider: "resend" | "cloudflare" =
  rawEmailProvider === "resend" || rawEmailProvider === "cloudflare"
    ? rawEmailProvider
    : process.env.RESEND_API_KEY?.trim()
      ? "resend"
      : "cloudflare";

export const env = {
  port,
  db: {
    url: databaseUrl,
    host: (process.env.DB_HOST ?? "localhost").trim(),
    port: dbPort,
    user: (process.env.DB_USER ?? "postgres").trim(),
    password: process.env.DB_PASSWORD ?? "",
    name: (process.env.DB_NAME ?? "tugas5_paw").trim(),
    ssl: dbSsl,
  },
  jwt: {
    secret: process.env.JWT_SECRET as string,
    expiresIn: process.env.JWT_EXPIRES_IN as string,
  },
  corsOrigins: (process.env.CORS_ORIGIN as string)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  email: {
    provider: emailProvider,
    resendApiKey: (process.env.RESEND_API_KEY ?? "").trim(),
    cfAccountId: (process.env.CF_ACCOUNT_ID ?? "").trim(),
    cfApiToken: (process.env.CF_EMAIL_API_TOKEN ?? "").trim(),
    fromAddress: (process.env.EMAIL_FROM ?? "noreply@drynfr.my.id").trim(),
    fromName: (process.env.EMAIL_FROM_NAME ?? "PerpusPAW").trim(),
  },
};
