import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env";
import { logger } from "./middlewares/logger";
import { notFound, errorHandler } from "./middlewares/error-handler";
import { HttpError } from "./utils/http-error";
import routes from "./routes";

const app = express();

// Percayai 1 hop reverse proxy (Cloudflare / Tunnel / Render) agar IP asli pengguna terbaca akurat
app.set("trust proxy", 1);

// 1. Logger request (paling awal)
app.use(logger);

// 2. HTTP security headers standar
app.use(helmet());

// 3. Pengaturan CORS sesuai daftar origin di .env (Web, Vite Dev, & Capacitor WebView)
app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (mis. Postman/curl/mobile native) atau origin yang terdaftar
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, "Origin tidak diizinkan oleh CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 4. Rate limiting terstruktur mengikuti envelope respons API
const rateLimitResponse = {
  success: false,
  message: "Terlalu banyak permintaan, coba lagi nanti.",
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse,
  skip: (req) => req.path === "/auth/login" || req.path === "/auth/register",
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api", apiLimiter);

// 5. Parser JSON body (2 MB untuk mengakomodasi foto bukti pengembalian terkompresi)
app.use(express.json({ limit: "2mb" }));

// 6. Routing utama API
app.use("/api", routes);

// 7. Penanganan route 404 dan error terpusat
app.use(notFound);
app.use(errorHandler);

export default app;
