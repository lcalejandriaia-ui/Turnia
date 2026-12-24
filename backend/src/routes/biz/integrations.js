// Integraciones del negocio: WhatsApp (QR o API), avisos y horario de envío
import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma, str } from '../../lib/db.js';
import { h, check, bad } from '../../lib/http.js';
import { integrationsOf, waFrom, waPretty, sendWhatsApp } from '../../services/providers.js';

const r = Router();

const WH_BASE = process.env.PUBLIC_API_URL || 'https://api.turnia.app';
const webhookOf = (b) => `${WH_BASE}/webhooks/whatsapp/${b.slug}`;
const today = () => new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

// Nunca se devuelven los secretos completos: solo si están guardados y sus últimos 4 caracteres
function out(b, I = integrationsOf(b.integrations)) {
  const { tok, key, ...api } = I.api;
  return {
    ...I,
    api: { ...api, tok: '', key: '', tokSet: !!tok, keySet: !!key, tokHint: tok ? tok.slice(-4) : '', keyHint: key ? key.slice(-4) : '' },
    webhookUrl: webhookOf(b),
    waFrom: waFrom(I),
    waPretty: waPretty(I.wa.num),
    channels: { email: b.emailOn, sms: b.smsOn, wa: b.waOn },
    reminderDays: b.reminderDays,
  };
}

async function save(req, I) {
  const b = await prisma.business.update({ where: { id: req.biz.id }, data: { integrations: str(I) } });
  req.biz = b;
  return out(b, I);
}

const cur = (req) => integrationsOf(req.biz.integrations);

r.get('/integrations', h(async (req, res) => res.json(out(req.biz))));

// Avisos, horario de envío y cancelación automática
const NT_KEYS = ['agendada', 'rec1', 'rec2', 'mod', 'canc', 'dia', 'click', 'auto'];
r.patch('/integrations/settings', h(async (req, res) => {
  const d = check(
    z.object({
      nt: z.object(Object.fromEntries(NT_KEYS.map((k) => [k, z.boolean().optional()]))).optional(),
      hrs: z.object({ a: z.number().int().min(5).max(22), b: z.number().int().min(5).max(22) }).optional(),
      autoH: z.number().int().refine((n) => [1, 2, 3, 6, 12, 24].includes(n), 'Elige un número de horas válido').optional(),
    }),
    req.body,
  );
  const I = cur(req);
  if (d.hrs) {
    if (d.hrs.a >= d.hrs.b) throw bad('La hora de inicio debe ser anterior a la de cierre');
    I.hrs = d.hrs;
  }
  if (d.nt) Object.entries(d.nt).forEach(([k, v]) => { if (v !== undefined) I.nt[k] = v; });
  if (d.autoH) I.autoH = d.autoH;
  res.json(await save(req, I));
}));

/* WhatsApp con tu número (QR o código) o con el número de Turnia */
const waNum = z
  .string()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => v.length > 0, 'Escribe tu número de WhatsApp.')
  .refine((v) => v.length >= 8 && v.length <= 15, 'El número debe tener entre 8 y 15 dígitos, con el código de país.');

r.post('/integrations/wa/link', h(async (req, res) => {
  const d = check(
    z.discriminatedUnion('own', [
      z.object({ own: z.literal(false) }),
      z.object({ own: z.literal(true), m: z.enum(['qr', 'phone']), num: waNum }),
    ]),
    req.body,
  );
  const I = cur(req);
  I.wa = { ...I.wa, st: 'on', own: d.own, m: d.own ? d.m : I.wa.m, num: d.own ? d.num : '', since: today() };
  res.json(await save(req, I));
}));

r.delete('/integrations/wa', h(async (req, res) => {
  const I = cur(req);
  I.wa = { ...I.wa, st: 'off', own: true, since: '' };
  res.json(await save(req, I));
}));

// Mensaje de prueba: se registra en el historial de Mensajes
r.post('/integrations/wa/test', h(async (req, res) => {
  const I = cur(req);
  const to = I.wa.own && I.wa.num ? `+${I.wa.num}` : req.user.phone || 'tu número';
  const body = 'Mensaje de prueba de Turnia ✅ Tus recordatorios saldrán desde aquí.';
  let status = 'simulado';
  let error = null;
  if (/^\+\d{8,15}$/.test(to)) {
    try { status = (await sendWhatsApp(to, body)).simulated ? 'simulado' : 'enviado'; } catch (e) { status = 'error'; error = e.message; }
  }
  const log = await prisma.messageLog.create({
    data: { businessId: req.biz.id, channel: 'wa', to, type: 'Prueba', body, design: 'simple', clientName: '', status, error, sentAt: new Date() },
  });
  res.status(201).json({ ...log, via: waFrom(I) });
}));

/* WhatsApp por API (Cloud API de Meta u otro proveedor) */
r.post('/integrations/api/verify-token', h(async (req, res) => {
  const I = cur(req);
  I.api.vt = `turnia_${crypto.randomBytes(6).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8).padEnd(8, '0')}`;
  res.json(await save(req, I));
}));

// Valida el formato y guarda las credenciales. Los campos secretos vacíos conservan el valor guardado.
r.post('/integrations/api/connect', h(async (req, res) => {
  const I = cur(req);
  const d = check(
    z.object({
      prov: z.enum(['meta', 'other']),
      pid: z.string().trim().default(''),
      waba: z.string().trim().default(''),
      tok: z.string().trim().default(''),
      url: z.string().trim().default(''),
      key: z.string().trim().default(''),
      inst: z.string().trim().max(60, 'El nombre de la instancia es demasiado largo').default(''),
    }),
    req.body,
  );
  const tok = d.tok || (d.prov === 'meta' ? I.api.tok : '');
  const key = d.key || (d.prov === 'other' ? I.api.key : '');
  if (d.prov === 'meta') {
    if (!/^\d{8,20}$/.test(d.pid)) throw bad('El ID del número de teléfono debe tener entre 8 y 20 dígitos.');
    if (!/^\d{8,20}$/.test(d.waba)) throw bad('El ID de la cuenta de WhatsApp Business debe tener entre 8 y 20 dígitos.');
    if (tok.length < 30 || /\s/.test(tok)) throw bad('El token de acceso parece incompleto. Cópialo completo, sin espacios.');
    if (!I.api.vt) throw bad('Genera el token de verificación del webhook.');
    I.api = { ...I.api, st: 'on', prov: 'meta', pid: d.pid, waba: d.waba, tok, url: '', key: '', inst: '' };
  } else {
    if (!/^https:\/\/[^\s]+\.[^\s]+$/i.test(d.url)) throw bad('Escribe la URL base de tu proveedor, empezando por https://.');
    if (key.length < 8) throw bad('La clave de API parece demasiado corta.');
    I.api = { ...I.api, st: 'on', prov: 'other', url: d.url, key, inst: d.inst, pid: '', waba: '', tok: '' };
  }
  res.json(await save(req, I));
}));

r.delete('/integrations/api', h(async (req, res) => {
  const I = cur(req);
  I.api = { ...I.api, st: 'off', pid: '', waba: '', tok: '', url: '', key: '', inst: '', vt: '' };
  res.json(await save(req, I));
}));

// Envía una plantilla a revisión de Meta (0 = pendiente, 1 = en revisión)
r.post('/integrations/api/templates/:k', h(async (req, res) => {
  const { k } = check(z.object({ k: z.enum(['conf', 'rec', 'res', 'canc', 'gra']) }), req.params);
  const I = cur(req);
  I.api.tm[k] = 1;
  res.json(await save(req, I));
}));

export default r;
