// Negocio: mensajes (canales, plantillas, historial) y calificaciones
import { Router } from 'express';
import { z } from 'zod';
import { prisma, parse, str } from '../../lib/db.js';
import { h, check, bad } from '../../lib/http.js';
import { reviewOut } from '../../lib/serialize.js';
import { defaultTemplates, renderEmail, renderText, fill, TYPES, CHANNELS, WA_DESIGNS, EMAIL_DESIGNS, EMAIL_DESIGN_NAMES, cleanHtml } from '../../services/templates.js';
import { integrationsOf, waFrom } from '../../services/providers.js';
import { addressOf } from '../../services/notify.js';
import { money } from '../../lib/money.js';
import { fmtLong } from '../../lib/time.js';

const r = Router();

// Estilo del correo con la foto de perfil del negocio (para el logo)
const styleOf = (b, over) => ({ color: '', logo: true, logoUrl: '', imgs: [], custom: { name: '', html: '' }, ...parse(b.emailStyle, {}), ...(over || {}), profileImg: parse(b.images, {}).p || '' });

const sampleVars = (b) => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return { cliente: 'Lucía Fernández', servicio: 'Corte y peinado', profesional: 'Valeria Ortiz', fecha: fmtLong(d), hora: '10:30', negocio: b.name, direccion: addressOf(b), total: money(35, b.currency) };
};

r.get('/messages', h(async (req, res) => {
  const b = req.biz;
  const tpls = await prisma.messageTemplate.findMany({ where: { businessId: b.id } });
  res.json({
    channels: { email: b.emailOn, sms: b.smsOn, wa: b.waOn },
    reminderDays: b.reminderDays,
    emailStyle: (({ profileImg, ...x }) => ({ ...x, hasProfileImg: !!profileImg }))(styleOf(b)),
    waFrom: waFrom(integrationsOf(b.integrations)),
    businessName: b.name,
    types: TYPES,
    channelNames: CHANNELS,
    waDesigns: WA_DESIGNS,
    emailDesigns: EMAIL_DESIGNS,
    emailDesignNames: EMAIL_DESIGN_NAMES,
    templates: tpls.map((t) => ({ type: t.type, channel: t.channel, subject: t.subject, body: t.body, design: t.design })),
  });
}));

const hex = z.string().regex(/^(#[0-9a-fA-F]{6})?$/, 'Escribe un color hex válido, por ejemplo #4233CE.');
const emailStyleIn = z.object({
  color: hex.optional(),
  logo: z.boolean().optional(),
  // Los enlaces no válidos se guardan tal cual (el usuario puede estar escribiendo) pero no se usan al enviar
  logoUrl: z.string().trim().max(480, 'El enlace del logo es demasiado largo').optional(),
  imgs: z.array(z.object({ n: z.string().max(40).default(''), u: z.string().trim().max(480, 'El enlace de la imagen es demasiado largo').default('') })).max(5, 'Máximo 5 imágenes').optional(),
  custom: z.object({ name: z.string().max(120).default(''), html: z.string().max(200000, 'El código pesa más de 200 KB.').default('') }).optional(),
});

r.patch('/messages/settings', h(async (req, res) => {
  const d = check(
    z.object({
      email: z.boolean().optional(),
      sms: z.boolean().optional(),
      wa: z.boolean().optional(),
      reminderDays: z.number().int().min(1).max(3).optional(),
      emailStyle: emailStyleIn.optional(),
    }),
    req.body,
  );
  let emailStyle;
  if (d.emailStyle) {
    const prev = parse(req.biz.emailStyle, {});
    const next = { ...prev, ...d.emailStyle };
    if (d.emailStyle.custom) next.custom = { name: d.emailStyle.custom.name, html: cleanHtml(d.emailStyle.custom.html) };
    emailStyle = str(next);
    // Sin diseño propio, las plantillas que lo usaban vuelven al Clásico
    if (d.emailStyle.custom && !next.custom.html) {
      await prisma.messageTemplate.updateMany({ where: { businessId: req.biz.id, channel: 'email', design: 'custom' }, data: { design: 'clasico' } });
    }
  }
  await prisma.business.update({
    where: { id: req.biz.id },
    data: { emailOn: d.email, smsOn: d.sms, waOn: d.wa, reminderDays: d.reminderDays, emailStyle },
  });
  res.json({ ok: true });
}));

const tplKey = z.object({ type: z.enum(Object.keys(TYPES)), channel: z.enum(Object.keys(CHANNELS)) });

r.put('/messages/templates/:type/:channel', h(async (req, res) => {
  const k = check(tplKey, req.params);
  const d = check(z.object({ subject: z.string().max(200).default(''), body: z.string().min(1, 'El mensaje no puede estar vacío').max(4000), design: z.string().default('') }), req.body);
  const t = await prisma.messageTemplate.upsert({
    where: { businessId_type_channel: { businessId: req.biz.id, ...k } },
    update: d,
    create: { businessId: req.biz.id, ...k, ...d },
  });
  res.json(t);
}));

r.post('/messages/templates/:type/:channel/reset', h(async (req, res) => {
  const k = check(tplKey, req.params);
  const def = defaultTemplates().find((t) => t.type === k.type && t.channel === k.channel);
  const t = await prisma.messageTemplate.update({ where: { businessId_type_channel: { businessId: req.biz.id, ...k } }, data: { subject: def.subject, body: def.body, design: def.design } });
  res.json(t);
}));

// Vista previa con datos de ejemplo (sin guardar)
r.post('/messages/preview', h(async (req, res) => {
  const d = check(tplKey.extend({ subject: z.string().default(''), body: z.string(), design: z.string().default(''), style: emailStyleIn.optional() }), req.body);
  const vars = sampleVars(req.biz);
  if (d.channel === 'email') {
    const subject = fill(d.subject, vars);
    const style = styleOf(req.biz, d.style);
    if (d.design === 'custom' && !style.custom?.html) return res.json({ subject, html: '', custom: true });
    return res.json({ subject, html: renderEmail(d.design, subject, d.body, vars, style), custom: d.design === 'custom' });
  }
  const text = renderText(d, d.channel, vars, false);
  res.json({ text, length: text.length });
}));

// Prueba: registra un envío de prueba en el historial
r.post('/messages/test', h(async (req, res) => {
  const k = check(tplKey, req.body);
  const t = await prisma.messageTemplate.findUnique({ where: { businessId_type_channel: { businessId: req.biz.id, ...k } } });
  if (!t) throw bad('Plantilla no encontrada');
  const vars = sampleVars(req.biz);
  const log = await prisma.messageLog.create({
    data: {
      businessId: req.biz.id,
      channel: k.channel,
      to: k.channel === 'email' ? req.user.email : req.user.phone || 'tu contacto (prueba)',
      type: `${TYPES[k.type]} (prueba)`,
      subject: k.channel === 'email' ? fill(t.subject, vars) : '',
      body: k.channel === 'email' ? fill(t.body, vars).replace(/\{imagen[1-5]\}/g, '') : renderText(t, k.channel, vars, false),
      design: t.design,
      clientName: 'Prueba',
      status: 'simulado',
      sentAt: new Date(),
    },
  });
  res.status(201).json(log);
}));

r.get('/messages/log', h(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(500, Number(req.query.size) || 20);
  const where = { businessId: req.biz.id };
  const [items, total] = await Promise.all([
    prisma.messageLog.findMany({ where, orderBy: { id: 'desc' }, skip: (page - 1) * size, take: size }),
    prisma.messageLog.count({ where }),
  ]);
  // Enlace a la ficha del cliente cuando el mensaje pertenece a una cita
  const ids = [...new Set(items.map((l) => l.appointmentId).filter(Boolean))];
  const appts = ids.length ? await prisma.appointment.findMany({ where: { id: { in: ids } }, select: { id: true, clientId: true } }) : [];
  const cli = Object.fromEntries(appts.map((a) => [a.id, a.clientId]));
  const via = waFrom(integrationsOf(req.biz.integrations));
  res.json({
    items: items.map((l) => ({ ...l, clientId: cli[l.appointmentId] || null, designName: l.channel === 'sms' ? '' : l.channel === 'wa' ? WA_DESIGNS[l.design]?.n || 'Simple' : EMAIL_DESIGN_NAMES[l.design] || 'Clásico', via: l.channel === 'wa' ? via : '' })),
    total,
    page,
    size,
  });
}));

/* Calificaciones */
r.get('/reviews', h(async (req, res) => {
  const stars = String(req.query.stars || '');
  const list = await prisma.review.findMany({
    where: { businessId: req.biz.id, ...(stars === 'low' ? { stars: { lte: 3 } } : stars ? { stars: Number(stars) } : {}) },
    include: { client: true, staff: true, appointment: true },
    orderBy: { createdAt: 'desc' },
  });
  const all = await prisma.review.findMany({ where: { businessId: req.biz.id }, select: { stars: true } });
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: all.filter((x) => x.stars === s).length }));
  res.json({
    settings: { showRatings: req.biz.showRatings, showComments: req.biz.showComments },
    average: all.length ? all.reduce((s, x) => s + x.stars, 0) / all.length : 0,
    count: all.length,
    low: all.filter((x) => x.stars <= 3).length,
    distribution: dist,
    reviews: list.map((x) => reviewOut(x)),
  });
}));

r.patch('/reviews/settings', h(async (req, res) => {
  const d = check(z.object({ showRatings: z.boolean().optional(), showComments: z.boolean().optional() }), req.body);
  await prisma.business.update({ where: { id: req.biz.id }, data: d });
  res.json({ ok: true });
}));

export default r;
