export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
export const bad = (m, d) => new HttpError(400, m, d);
export const notFound = (m = 'No encontrado') => new HttpError(404, m);
export const forbidden = (m = 'No tienes permiso') => new HttpError(403, m);
export const conflict = (m) => new HttpError(409, m);

// Envuelve controladores async para mandar errores al middleware
export const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Valida con zod y devuelve los datos limpios
export const check = (schema, data) => {
  const r = schema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0];
    throw bad(first?.message || 'Datos no válidos', r.error.issues);
  }
  return r.data;
};

export const slugify = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'negocio';

export const initials = (s) => {
  const w = String(s).trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[1][0] : String(s).trim().slice(0, 2)).toUpperCase();
};
