import jwt from 'jsonwebtoken';
import { prisma } from '../lib/db.js';
import { HttpError } from '../lib/http.js';

const SECRET = () => process.env.JWT_SECRET || 'dev-secret-turnia';

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, SECRET(), { expiresIn: '30d' });

async function load(req) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) return null;
  try {
    const p = jwt.verify(token, SECRET());
    return await prisma.user.findUnique({ where: { id: p.sub }, include: { business: true } });
  } catch {
    return null;
  }
}

// Adjunta req.user si hay token válido, sin exigirlo
export const optionalAuth = async (req, _res, next) => {
  req.user = await load(req);
  next();
};

export const requireAuth = (role) => async (req, _res, next) => {
  const user = await load(req);
  if (!user) return next(new HttpError(401, 'Inicia sesión para continuar'));
  if (role && user.role !== role) return next(new HttpError(403, 'Esta sección es para otro tipo de cuenta'));
  if (role === 'business' && !user.business) return next(new HttpError(403, 'Tu cuenta no tiene un negocio'));
  req.user = user;
  req.biz = user.business || null;
  next();
};
