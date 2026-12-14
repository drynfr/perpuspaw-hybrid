import { Request, Response, NextFunction, RequestHandler } from "express";

// Pembungkus controller async agar error otomatis diteruskan ke errorHandler
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
