import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

// Campos JSON guardados como texto (SQLite)
export const parse = (v, fb) => {
  try { return v == null ? fb : JSON.parse(v); } catch { return fb; }
};
export const str = (v) => JSON.stringify(v ?? null);
