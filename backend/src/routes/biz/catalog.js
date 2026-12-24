// Negocio: categorías, servicios, extras y equipo
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { h, check, bad, notFound, conflict } from '../../lib/http.js';
import { serviceOut, staffOut, apptOut } from '../../lib/serialize.js';
import { isDead, isoDate, hhmmOf, toMin } from '../../lib/time.js';
import { dayContext, isFree } from '../../services/availability.js';
import { notify } from '../../services/notify.js';

const r = Router();

r.get('/catalog', h(async (req, res) => {
  const id = req.biz.id;
  const [cats, services, staff, addOns] = await Promise.all([
    prisma.category.findMany({ where: { businessId: id }, orderBy: { id: 'asc' } }),
    prisma.service.findMany({ where: { businessId: id, deleted: false }, include: { category: true, staff: true }, orderBy: { id: 'asc' } }),
    prisma.staff.findMany({ where: { businessId: id }, orderBy: { id: 'asc' } }),
    prisma.addOn.findMany({ where: { businessId: id } }),
  ]);
  const deletedStaff = staff.filter((s) => s.deleted);
  res.json({
    categories: cats.map((c) => ({ id: c.id, name: c.name, count: services.filter((s) => s.categoryId === c.id).length })),
    services: services.map(serviceOut),
    staff: staff.filter((s) => !s.deleted).map(staffOut),
    deletedStaff: deletedStaff.map(staffOut), // v6: profesionales eliminados, con motivo
    addOns,
  });
}));

/* Categorías */
r.post('/categories', h(async (req, res) => {
  const { name } = check(z.object({ name: z.string().trim().min(1, 'Escribe el nombre de la categoría').max(40) }), req.body);
  const ex = await prisma.category.findMany({ where: { businessId: req.biz.id } });
  if (ex.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw conflict('Esa categoría ya existe');
  res.status(201).json(await prisma.category.create({ data: { businessId: req.biz.id, name } }));
}));

r.delete('/categories/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  const c = await prisma.category.findFirst({ where: { id, businessId: req.biz.id } });
  if (!c) throw notFound();
  // Los servicios de la categoría se retiran del catálogo; el historial se conserva
  await prisma.service.updateMany({ where: { categoryId: id }, data: { deleted: true } });
  await prisma.category.delete({ where: { id } });
  res.json({ ok: true });
}));

/* Servicios */
const svcBase = z.object({
  name: z.string({ required_error: 'Escribe el nombre del servicio' }).trim().min(1, 'Escribe el nombre del servicio').max(80, 'El nombre es demasiado largo'),
  category: z.string().trim().max(40, 'La categoría admite hasta 40 caracteres').default('General'),
  description: z.string().trim().max(300, 'La descripción admite hasta 300 caracteres').default(''),
  durationMin: z.number({ invalid_type_error: 'La duración debe ser de al menos 5 minutos' }).int().min(5, 'La duración debe ser de al menos 5 minutos'),
  bufferMin: z.number().int().min(0, 'El descanso no puede ser negativo').default(0),
  price: z.number({ invalid_type_error: 'Escribe un precio válido (con 0 se muestra "Gratis")' }).min(0, 'Escribe un precio válido (con 0 se muestra "Gratis")'),
  // Descuento: en porcentaje (discountPct) o en monto fijo en USD (discountAmt). Solo uno.
  discountPct: z.number().gt(0, 'El descuento debe ser mayor que 0').max(100, 'El porcentaje no puede superar 100').nullable().optional(),
  discountAmt: z.number().gt(0, 'El descuento debe ser mayor que 0').nullable().optional(),
  discountNote: z.string().trim().max(60, 'La descripción del descuento admite hasta 60 caracteres').default(''),
  online: z.boolean().default(true),
  staffIds: z.array(z.number().int()).min(1, 'Elige al menos un profesional'),
});
const svcSchema = svcBase;

// Reglas del descuento sobre el servicio ya combinado (precio y descuento finales)
function checkDiscount(x) {
  if (x.discountPct && x.discountAmt) throw bad('Elige un solo tipo de descuento: porcentaje o monto fijo');
  const has = (x.discountPct || 0) > 0 || (x.discountAmt || 0) > 0;
  if (has && x.price === 0) throw bad('Un servicio gratis no puede tener descuento');
  if ((x.discountAmt || 0) > x.price) throw bad('El descuento no puede ser mayor que el precio');
  if (!has && x.discountNote) throw bad('Escribe el valor del descuento o borra su descripción');
}

async function checkStaff(businessId, ids) {
  if (!ids) return;
  const n = await prisma.staff.count({ where: { businessId, id: { in: ids }, deleted: false } });
  if (n !== new Set(ids).size) throw bad('Alguno de los profesionales elegidos no está en tu equipo');
}

async function categoryId(businessId, name) {
  const n = name || 'General';
  const c = await prisma.category.findFirst({ where: { businessId, name: n } });
  return (c || (await prisma.category.create({ data: { businessId, name: n } }))).id;
}

r.post('/services', h(async (req, res) => {
  const d = check(svcSchema, req.body);
  checkDiscount(d);
  await checkStaff(req.biz.id, d.staffIds);
  const s = await prisma.service.create({
    data: {
      businessId: req.biz.id,
      categoryId: await categoryId(req.biz.id, d.category),
      name: d.name,
      description: d.description,
      durationMin: d.durationMin,
      bufferMin: d.bufferMin,
      price: d.price,
      discountPct: d.discountPct || null,
      discountAmt: d.discountAmt || null,
      discountNote: d.discountNote,
      online: d.online,
      staff: { create: d.staffIds.map((staffId) => ({ staffId })) },
    },
    include: { category: true, staff: true },
  });
  res.status(201).json(serviceOut(s));
}));

r.patch('/services/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  const s = await prisma.service.findFirst({ where: { id, businessId: req.biz.id, deleted: false } });
  if (!s) throw notFound();
  const d = check(svcSchema.partial(), req.body);
  // Si llega un tipo de descuento, el otro se borra (solo puede haber uno)
  if (d.discountPct !== undefined && d.discountAmt === undefined && d.discountPct) d.discountAmt = null;
  if (d.discountAmt !== undefined && d.discountPct === undefined && d.discountAmt) d.discountPct = null;
  checkDiscount({ price: d.price ?? s.price, discountPct: d.discountPct !== undefined ? d.discountPct : s.discountPct, discountAmt: d.discountAmt !== undefined ? d.discountAmt : s.discountAmt, discountNote: d.discountNote !== undefined ? d.discountNote : s.discountNote });
  await checkStaff(req.biz.id, d.staffIds);
  const { category, staffIds, ...rest } = d;
  if (category) rest.categoryId = await categoryId(req.biz.id, category);
  if (staffIds) {
    await prisma.serviceStaff.deleteMany({ where: { serviceId: id } });
    await prisma.serviceStaff.createMany({ data: staffIds.map((staffId) => ({ serviceId: id, staffId })) });
  }
  const up = await prisma.service.update({ where: { id }, data: rest, include: { category: true, staff: true } });
  res.json(serviceOut(up));
}));

r.delete('/services/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  const s = await prisma.service.findFirst({ where: { id, businessId: req.biz.id } });
  if (!s) throw notFound();
  await prisma.service.update({ where: { id }, data: { deleted: true } });
  res.json({ ok: true });
}));

r.post('/services/:id/restore', h(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.service.updateMany({ where: { id, businessId: req.biz.id }, data: { deleted: false } });
  res.json({ ok: true });
}));

/* Extras */
r.post('/addons', h(async (req, res) => {
  const d = check(z.object({ name: z.string().trim().min(1, 'Escribe el nombre del extra').max(60), price: z.number({ invalid_type_error: 'Escribe un precio válido' }).min(0, 'Escribe un precio válido') }), req.body);
  res.status(201).json(await prisma.addOn.create({ data: { ...d, businessId: req.biz.id } }));
}));
r.delete('/addons/:id', h(async (req, res) => {
  await prisma.addOn.deleteMany({ where: { id: Number(req.params.id), businessId: req.biz.id } });
  res.json({ ok: true });
}));

/* Equipo */
r.post('/staff', h(async (req, res) => {
  const d = check(
    z.object({
      name: z.string({ required_error: 'Escribe el nombre del profesional' }).trim().min(1, 'Escribe el nombre del profesional').max(60, 'El nombre es demasiado largo'),
      role: z.string().trim().max(60).default('Profesional'),
      email: z.string().trim().email('El correo no es válido').or(z.literal('')).optional(),
    }),
    req.body,
  );
  const s = await prisma.staff.create({ data: { businessId: req.biz.id, name: d.name, role: d.role || 'Profesional', email: d.email || null } });
  res.status(201).json(staffOut(s));
}));

r.patch('/staff/:id', h(async (req, res) => {
  const d = check(z.object({ name: z.string().trim().min(1).optional(), role: z.string().trim().optional(), email: z.string().email().or(z.literal('')).optional() }), req.body);
  const id = Number(req.params.id);
  const s = await prisma.staff.findFirst({ where: { id, businessId: req.biz.id } });
  if (!s) throw notFound();
  res.json(staffOut(await prisma.staff.update({ where: { id }, data: d })));
}));

r.delete('/staff/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  const s = await prisma.staff.findFirst({ where: { id, businessId: req.biz.id, deleted: false } });
  if (!s) throw notFound();
  const active = await prisma.staff.count({ where: { businessId: req.biz.id, deleted: false } });
  if (active <= 1) throw bad('Debe quedar al menos un profesional en el equipo');
  const upcoming = (await prisma.appointment.findMany({ where: { staffId: id, startAt: { gte: new Date() } } })).filter((a) => !isDead(a) && a.status !== 'pagada');
  if (upcoming.length) throw bad(`${s.name} tiene ${upcoming.length} cita(s) próxima(s). Reasígnalas o cancélalas y vuelve a intentarlo.`);
  // v6: motivo de la eliminación (obligatorio). Se envía como ?reason=... o en el cuerpo.
  const reason = String(req.body?.reason ?? req.query.reason ?? '').trim();
  if (reason.length < 3) throw bad('Escribe el motivo de la eliminación');
  await prisma.staff.update({ where: { id }, data: { deleted: true, deletedReason: reason.slice(0, 300), deletedAt: new Date() } });
  res.json({ ok: true });
}));

// Igual que DELETE /staff/:id, pero con el motivo en el cuerpo: { reason }
r.post('/staff/:id/delete', (req, res, next) => {
  req.method = 'DELETE';
  req.url = `/staff/${req.params.id}`;
  r.handle(req, res, next);
});

r.post('/staff/:id/restore', h(async (req, res) => {
  await prisma.staff.updateMany({ where: { id: Number(req.params.id), businessId: req.biz.id }, data: { deleted: false } });
  res.json({ ok: true });
}));

// Historial de un profesional
r.get('/staff/:id/history', h(async (req, res) => {
  const id = Number(req.params.id);
  const s = await prisma.staff.findFirst({ where: { id, businessId: req.biz.id } });
  if (!s) throw notFound();
  const [appts, reviews] = await Promise.all([
    prisma.appointment.findMany({ where: { staffId: id }, include: { client: true, staff: true }, orderBy: { startAt: 'desc' } }),
    prisma.review.findMany({ where: { staffId: id }, include: { client: true, appointment: true }, orderBy: { createdAt: 'desc' } }),
  ]);
  const live = appts.filter((a) => !isDead(a));
  res.json({
    staff: staffOut(s),
    stats: {
      appointments: live.length,
      revenue: appts.filter((a) => a.status === 'pagada').reduce((q, a) => q + a.price, 0),
      clients: new Set(live.map((a) => a.clientId)).size,
      days: new Set(live.map((a) => a.startAt.toDateString())).size,
      rating: reviews.length ? Math.round((reviews.reduce((q, x) => q + x.stars, 0) / reviews.length) * 10) / 10 : null,
    },
    appointments: appts.map(apptOut),
    reviews: reviews.map((x) => ({ id: x.id, stars: x.stars, comment: x.comment, serviceName: x.serviceName, clientName: x.client?.name, createdAt: x.createdAt })),
  });
}));

/* v6: eliminar profesional con citas próximas (reasignar o cancelar antes) */
async function upcomingOf(businessId, staffId) {
  const L = await prisma.appointment.findMany({
    where: { businessId, staffId, startAt: { gte: new Date() } },
    include: { client: true, service: { include: { staff: true } } },
    orderBy: { startAt: 'asc' },
  });
  return L.filter((a) => !isDead(a) && a.status !== 'pagada');
}

// GET /staff/:id/upcoming: citas próximas del profesional y quién puede atender cada una
r.get('/staff/:id/upcoming', h(async (req, res) => {
  const id = Number(req.params.id);
  const s = await prisma.staff.findFirst({ where: { id, businessId: req.biz.id } });
  if (!s) throw notFound('No encontramos a ese profesional');
  const L = await upcomingOf(req.biz.id, id);
  const ctxs = {};
  const out = [];
  for (const a of L) {
    const date = isoDate(a.startAt);
    ctxs[date] = ctxs[date] || (await dayContext(req.biz.id, date));
    const ctx = ctxs[date];
    const from = toMin(hhmmOf(a.startAt));
    const ok = (a.service?.staff || []).map((x) => x.staffId);
    const candidates = ctx.staff
      .filter((x) => x.id !== id && (!ok.length || ok.includes(x.id)) && isFree(ctx, x.id, from, a.durationMin))
      .map((x) => ({ id: x.id, name: x.name }));
    out.push({ id: a.id, date, time: hhmmOf(a.startAt), clientId: a.clientId, clientName: a.client?.name, serviceName: a.serviceName, durationMin: a.durationMin, candidates });
  }
  res.json({ staff: staffOut(s), appointments: out });
}));

// POST /staff/:id/reassign { appointmentId, staffId, notify }: pasa la cita a otro profesional
r.post('/staff/:id/reassign', h(async (req, res) => {
  const from = Number(req.params.id);
  const d = check(z.object({ appointmentId: z.number().int(), staffId: z.number().int(), notify: z.boolean().default(true) }), req.body);
  const a = await prisma.appointment.findFirst({ where: { id: d.appointmentId, businessId: req.biz.id, staffId: from }, include: { service: { include: { staff: true } } } });
  if (!a || isDead(a)) throw notFound('No encontramos esa cita');
  const to = await prisma.staff.findFirst({ where: { id: d.staffId, businessId: req.biz.id, deleted: false } });
  if (!to || to.id === from) throw bad('Elige otro profesional del equipo');
  const ok = (a.service?.staff || []).map((x) => x.staffId);
  if (ok.length && !ok.includes(to.id)) throw bad(`${to.name} no realiza ese servicio`);
  const ctx = await dayContext(req.biz.id, isoDate(a.startAt), [a.id]);
  if (!isFree(ctx, to.id, toMin(hhmmOf(a.startAt)), a.durationMin)) throw bad('Ese profesional ya no está libre en ese horario');
  await prisma.appointment.update({ where: { id: a.id }, data: { staffId: to.id } });
  const sent = d.notify ? await notify('res', a.id) : 0;
  res.json({ ok: true, staffName: to.name, sent });
}));

export default r;
