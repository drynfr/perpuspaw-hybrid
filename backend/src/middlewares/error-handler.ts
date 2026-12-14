import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { HttpError } from "../utils/http-error";

// Middleware untuk route yang tidak ditemukan (404)
export function notFound(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(new HttpError(404, "Endpoint tidak ditemukan"));
}

// Middleware penanganan error terpusat
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 1. Validasi Zod gagal
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Data tidak valid",
      errors: err.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
    return;
  }

  // 2. Payload melebihi batas express.json({ limit: "2mb" })
  if (
    (err as { type?: string; status?: number })?.type === "entity.too.large" ||
    (err as { status?: number })?.status === 413
  ) {
    res.status(413).json({
      success: false,
      message: "Ukuran data melebihi batas maksimal (2 MB)",
    });
    return;
  }

  // 3. JSON body tidak valid dari express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      message: "Format JSON tidak valid",
    });
    return;
  }

  // 3. Error JWT (token salah / kedaluwarsa)
  if (err instanceof TokenExpiredError) {
    res.status(401).json({
      success: false,
      message: "Token sudah kedaluwarsa",
    });
    return;
  }

  if (err instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: "Token tidak valid",
    });
    return;
  }

  // 4. HttpError yang dilempar secara eksplisit
  if (err instanceof HttpError) {
    res.status(err.status).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // 5. Duplikat data unik PostgreSQL (kode 23505)
  const pgCode =
    (err as { driverError?: { code?: string }; code?: string })?.driverError
      ?.code ?? (err as { code?: string })?.code;

  if (pgCode === "23505") {
    const detail = String(
      (err as { driverError?: { detail?: string }; detail?: string })
        ?.driverError?.detail ??
        (err as { detail?: string })?.detail ??
        ""
    ).toLowerCase();

    let message = "Data sudah terdaftar";
    if (detail.includes("email")) {
      message = "Email sudah terdaftar";
    } else if (detail.includes("isbn")) {
      message = "ISBN sudah terdaftar";
    }

    res.status(409).json({
      success: false,
      message,
    });
    return;
  }

  // 6. Error tak terduga: catat di console, jangan bocor ke client
  console.error("[SERVER ERROR]", err);
  res.status(500).json({
    success: false,
    message: "Terjadi kesalahan pada server",
  });
}
