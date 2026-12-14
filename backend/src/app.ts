import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { logger } from "./middlewares/logger";
import { notFound, errorHandler } from "./middlewares/error-handler";
import { HttpError } from "./utils/http-error";
import routes from "./routes";

const app = express();

// 1. Logger request (paling awal)
app.use(logger);

// 2. Pengaturan CORS sesuai daftar origin di .env
app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (mis. Postman/curl) atau origin yang terdaftar
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, "Origin tidak diizinkan oleh CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 3. Parser JSON body dengan batas ukuran aman
app.use(express.json({ limit: "100kb" }));

// 4. Routing utama API
app.use("/api", routes);

// 5. Penanganan route 404 dan error terpusat
app.use(notFound);
app.use(errorHandler);

export default app;
