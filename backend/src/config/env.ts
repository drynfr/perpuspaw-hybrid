import dotenv from "dotenv";

// Muat variabel lingkungan dari file .env
dotenv.config();

const requiredEnvVars = [
  "PORT",
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "CORS_ORIGIN",
] as const;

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

const port = Number(process.env.PORT);
const dbPort = Number(process.env.DB_PORT);

if (Number.isNaN(port) || port <= 0) {
  console.error("[ENV ERROR] PORT harus berupa angka positif.");
  process.exit(1);
}

if (Number.isNaN(dbPort) || dbPort <= 0) {
  console.error("[ENV ERROR] DB_PORT harus berupa angka positif.");
  process.exit(1);
}

export const env = {
  port,
  db: {
    host: process.env.DB_HOST as string,
    port: dbPort,
    user: process.env.DB_USER as string,
    password: process.env.DB_PASSWORD as string,
    name: process.env.DB_NAME as string,
  },
  jwt: {
    secret: process.env.JWT_SECRET as string,
    expiresIn: process.env.JWT_EXPIRES_IN as string,
  },
  corsOrigins: (process.env.CORS_ORIGIN as string)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
