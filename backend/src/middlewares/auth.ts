import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

export interface JwtUserPayload {
  sub: number;
  email: string;
  role: string;
}

// Perluas tipe Express Request agar memiliki properti user
declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}

// Middleware autentikasi: memverifikasi Bearer JWT pada header Authorization
export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new HttpError(401, "Token autentikasi tidak ditemukan"));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new HttpError(401, "Token autentikasi tidak ditemukan"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret) as jwt.JwtPayload;
    req.user = {
      sub: Number(decoded.sub),
      email: String(decoded.email),
      role: String(decoded.role),
    };
    next();
  } catch (error) {
    // Teruskan JsonWebTokenError / TokenExpiredError ke errorHandler terpusat
    next(error);
  }
}

// Middleware otorisasi berdasarkan role pengguna
export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new HttpError(403, "Akses ditolak"));
      return;
    }
    next();
  };
}
