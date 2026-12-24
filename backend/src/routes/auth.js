import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma, parse, str } from '../lib/db.js';
import { h, check, bad, conflict, HttpError } from '../lib/http.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { sendEmail } from '../services/providers.js';
import { createBusiness } from '../services/business.js';

const r = Router();

const userOut = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  phone: u.phone,
  avatarUrl: u.avatarUrl,
  socials: parse(u.socials, {}),
  business: u.business ? { id: u.business.id, slug: u.business.slug, name: u.business.name } : null,
});

async function sendCode(email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  await prisma.otpCode.create({ data: { email, code, expiresAt: new Date(Date.now() + 15 * 60 * 1000) } });
  const res = await sendEmail({
    to: email,
    subject: 'Tu código de Turnia',
    text: `Tu código de verificación es ${code}. Vence en 15 minutos.`,
    html: `<div style="font-family:Arial,sans-serif;padding:24px"><h2>Tu código de Turnia</h2><p style="font-size:32px;letter-spacing:6px;font-weight:bold">${code}</p><p>Vence en 15 minutos.</p></div>`,
  });
  // En desarrollo, sin SMTP, devolvemos el código para poder probar
  return res.simulated && process.env.NODE_ENV !== 'production' ? code : undefined;
}

const email = z.string().trim().toLowerCase().email('Escribe un correo válido');
const password = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .regex(/\d/, 'La contraseña debe incluir un número')
  .regex(/[A-Z]/, 'La contraseña debe incluir una mayúscula');

r.post('/register', h(async (req, res) => {
  const d = check(
    z.object({
      name: z.string().trim().min(1, 'Escribe tu nombre'),
      email,
      password,
      role: z.enum(['client', 'business']).default('client'),
    }),
    req.body,
  );
  const ex = await prisma.user.findUnique({ where: { email: d.email } });
  if (ex?.verified) throw conflict('Ya existe una cuenta con ese correo. Inicia sesión.');
  const passwordHash = await bcrypt.hash(d.password, 10);
  if (ex) await prisma.user.update({ where: { id: ex.id }, data: { name: d.name, passwordHash, role: d.role } });
  else await prisma.user.create({ data: { name: d.name, email: d.email, passwordHash, role: d.role } });
  const devCode = await sendCode(d.email);
  res.status(201).json({ ok: true, message: `Enviamos un código de 6 dígitos a ${d.email}`, devCode });
}));

r.post('/resend', h(async (req, res) => {
  const { email: e } = check(z.object({ email }), req.body);
  const u = await prisma.user.findUnique({ where: { email: e } });
  if (!u || u.verified) throw bad('No hay un registro pendiente con ese correo');
  res.json({ ok: true, devCode: await sendCode(e) });
}));

r.post('/verify', h(async (req, res) => {
  const d = check(z.object({ email, code: z.string().regex(/^\d{6}$/, 'El código tiene 6 dígitos') }), req.body);
  const otp = await prisma.otpCode.findFirst({
    where: { email: d.email, code: d.code, used: false, expiresAt: { gt: new Date() } },
    orderBy: { id: 'desc' },
  });
  if (!otp) throw bad('Código incorrecto o vencido. Revisa el correo e inténtalo de nuevo');
  await prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } });
  let user = await prisma.user.update({ where: { email: d.email }, data: { verified: true }, include: { business: true } });

  if (user.role === 'business' && !user.business) {
    await createBusiness({ name: user.name, email: user.email }, user.id);
  }
  if (user.role === 'client') {
    // Vincula las fichas de cliente existentes con este correo
    await prisma.client.updateMany({ where: { email: user.email, userId: null }, data: { userId: user.id } });
  }
  user = await prisma.user.findUnique({ where: { id: user.id }, include: { business: true } });
  res.json({ token: signToken(user), user: userOut(user) });
}));

r.post('/login', h(async (req, res) => {
  const d = check(z.object({ email, password: z.string().min(1, 'Escribe tu contraseña') }), req.body);
  const user = await prisma.user.findUnique({ where: { email: d.email }, include: { business: true } });
  if (!user || !(await bcrypt.compare(d.password, user.passwordHash))) throw new HttpError(401, 'Correo o contraseña incorrectos');
  if (!user.verified) {
    const devCode = await sendCode(user.email);
    throw new HttpError(403, 'Verifica tu correo: te enviamos un nuevo código', { needsVerification: true, devCode });
  }
  res.json({ token: signToken(user), user: userOut(user) });
}));

r.get('/me', requireAuth(), h(async (req, res) => res.json(userOut(req.user))));

r.patch('/me', requireAuth(), h(async (req, res) => {
  const d = check(
    z.object({
      name: z.string().trim().min(1).optional(),
      phone: z.string().trim().regex(/^\+?\d{7,15}$/, 'El celular debe tener entre 7 y 15 dígitos').or(z.literal('')).optional(),
      avatarUrl: z.string().max(600000).nullable().optional(),
      // Redes: { ig, tt, x, fb } con usuario o enlace, y otr: [{ n, u }] con otras redes (máx. 4, enlace https)
      socials: z
        .object({
          ig: z.string().trim().max(120).optional(),
          tt: z.string().trim().max(120).optional(),
          x: z.string().trim().max(120).optional(),
          fb: z.string().trim().max(120).optional(),
          otr: z
            .array(z.object({ n: z.string().trim().min(1, 'Escribe el nombre de la otra red').max(40), u: z.string().trim().regex(/^https:\/\/\S+$/, 'El enlace de la otra red debe empezar con https://').max(300) }))
            .max(4, 'Máximo 4 redes adicionales')
            .optional(),
        })
        .optional(),
    }),
    req.body,
  );
  const data = { ...d, socials: d.socials ? str(d.socials) : undefined };
  const u = await prisma.user.update({ where: { id: req.user.id }, data, include: { business: true } });
  res.json(userOut(u));
}));

r.post('/change-password', requireAuth(), h(async (req, res) => {
  const d = check(z.object({ current: z.string().min(1, 'Escribe tu contraseña actual'), next: password }), req.body);
  if (!(await bcrypt.compare(d.current, req.user.passwordHash))) throw bad('La contraseña actual no es correcta');
  await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await bcrypt.hash(d.next, 10) } });
  res.json({ ok: true });
}));

export default r;
