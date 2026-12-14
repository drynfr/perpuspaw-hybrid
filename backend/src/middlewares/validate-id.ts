import { z } from "zod";

const idSchema = z.coerce
  .number({ invalid_type_error: "ID harus berupa angka" })
  .int("ID harus berupa bilangan bulat")
  .positive("ID harus lebih dari 0");

// Validasi parameter :id menjadi bilangan bulat positif
export function parseIdParam(rawId: string | string[]): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  return idSchema.parse(value);
}
