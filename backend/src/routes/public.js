// Rutas públicas: búsqueda de negocios, ficha, disponibilidad y reservas
import { Router } from 'express';
import { z } from 'zod';
import { prisma, parse, str } from '../lib/db.js';
import { h, check, bad, notFound } from '../lib/http.js';
import { optionalAuth } from '../middleware/auth.js';
import { availability, firstSlot, startOf } from '../services/availability.js';
import { publicBusiness } from '../services/business.js';
import { notify } from '../services/notify.js';
import { serviceOut, staffOut, reviewOut, apptOut } from '../lib/serialize.js';
import { servicePrice } from '../lib/money.js';
import { today, addDays } from '../lib/time.js';

const r = Router();
const PERIODS = { am: ['09:00', '12:00'], pm: ['12:00', '16:00'], late: ['16:00', '18:00'] };

// Métodos de pago que ve el cliente: si un método tiene opciones activas (Zinli, Stripe…) se muestran
// solo las opciones, con su nombre; si no, el nombre del método.
export const payOptions = (pms) =>
  pms.filter((p) => p.enabled).flatMap((p) => {
    const sub = parse(p.options, []).filter((o) => o && o.on && o.n);
    return sub.length ? sub.map((o) => o.n) : [p.name];
  });

const svcInclude = { category: true, staff: true };

async function bySlug(slug) {
  const b = await prisma.business.findUnique({ where: { slug } });
  if (!b) throw notFound('Ese negocio no existe');
  return b;
}

// GET /api/businesses?q=&zone=&category=&date=&period=
r.get('/', h(async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const zone = String(req.query.zone || '');
  const category = String(req.query.category || '');
  const date = String(req.query.date || '') || null;
  const period = PERIODS[req.query.period] || ['09:00', '18:00'];
  const all = req.query.all === '1'; // listado completo (inicio), sin calcular horarios

  const list = await prisma.business.findMany({
    include: { services: { where: { deleted: false, online: true }, include: svcInclude } },
    orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
  });
  const out = [];
  for (const b of list) {
    const tags = parse(b.tags, []);
    const svcs = b.services.map(serviceOut);
    if (category && category !== 'Todos' && !tags.includes(category)) continue;
    if (zone && b.zone !== zone) continue;
    if (q && !(b.name.toLowerCase().includes(q) || tags.some((t) => t.toLowerCase().includes(q)) || svcs.some((s) => `${s.name} ${s.category}`.toLowerCase().includes(q)))) continue;
    if (all) { out.push({ ...publicBusiness(b), firstSlot: null, firstSlotDate: null, services: svcs.slice(0, 3) }); continue; }
    // Primer horario libre: en la fecha pedida o, sin fecha, en los próximos 7 días
    let slot = null;
    let slotDate = null;
    const days = date ? [date] : Array.from({ length: 7 }, (_, i) => addDays(today(), i));
    for (const d of days) {
      slot = await firstSlot(b, d, period[0], period[1]);
      if (slot) { slotDate = d; break; }
    }
    if (!slot) continue;
    const matched = q ? svcs.filter((s) => `${s.name} ${s.category}`.toLowerCase().includes(q)) : [];
    out.push({ ...publicBusiness(b), firstSlot: slot, firstSlotDate: slotDate, services: (matched.length ? matched : svcs).slice(0, 3) });
  }
  res.json(out);
}));

// GET /api/businesses/:slug
r.get('/:slug', h(async (req, res) => {
  const b = await bySlug(req.params.slug);
  const [services, staff, addOns, hours, pms, reviews] = await Promise.all([
    prisma.service.findMany({ where: { businessId: b.id, deleted: false, online: true }, include: svcInclude, orderBy: { id: 'asc' } }),
    prisma.staff.findMany({ where: { businessId: b.id, deleted: false }, orderBy: { id: 'asc' } }),
    prisma.addOn.findMany({ where: { businessId: b.id } }),
    prisma.businessHour.findMany({ where: { businessId: b.id }, orderBy: { weekday: 'asc' } }),
    prisma.paymentMethod.findMany({ where: { businessId: b.id, enabled: true }, orderBy: { position: 'asc' } }),
    b.showRatings
      ? prisma.review.findMany({ where: { businessId: b.id }, include: { client: true, staff: true, appointment: true }, orderBy: { createdAt: 'desc' }, take: 6 })
      : [],
  ]);
  res.json({
    business: publicBusiness(b),
    services: services.map(serviceOut),
    staff: staff.map(staffOut),
    addOns: addOns.map((a) => ({ id: a.id, name: a.name, price: a.price })),
    hours: hours.map((x) => ({ weekday: x.weekday, open: x.open, opensAt: x.opensAt, closesAt: x.closesAt })),
    paymentMethods: payOptions(pms),
    showRatings: b.showRatings,
    reviews: reviews.map((x) => reviewOut(x, { publicName: true, hideComment: !b.showComments })),
  });
}));

const itemsSchema = z.array(z.object({ serviceId: z.number().int(), staffId: z.number().int().nullable().optional() })).min(1, 'Elige al menos un servicio');
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida');

// POST /api/businesses/:slug/availability  { date, items, ignoreBookingId? }
r.post('/:slug/availability', optionalAuth, h(async (req, res) => {
  const b = await bySlug(req.params.slug);
  const d = check(z.object({ date: dateSchema, items: itemsSchema, ignoreBookingId: z.number().int().optional() }), req.body);
  const ignore = d.ignoreBookingId ? (await prisma.appointment.findMany({ where: { bookingId: d.ignoreBookingId } })).map((a) => a.id) : [];
  res.json(await availability(b, d.date, d.items, ignore));
}));

// POST /api/businesses/:slug/availability/days  { from?, days?, items } → disponibilidad por día
r.post('/:slug/availability/days', optionalAuth, h(async (req, res) => {
  const b = await bySlug(req.params.slug);
  const d = check(z.object({ from: dateSchema.optional(), days: z.number().int().min(1).max(60).default(14), items: itemsSchema, ignoreBookingId: z.number().int().optional() }), req.body);
  const ignore = d.ignoreBookingId ? (await prisma.appointment.findMany({ where: { bookingId: d.ignoreBookingId } })).map((a) => a.id) : [];
  const from = d.from || today();
  const out = [];
  for (let i = 0; i < d.days; i++) {
    const date = addDays(from, i);
    const a = await availability(b, date, d.items, ignore);
    out.push({ date, available: a.available, reason: a.reason });
  }
  res.json(out);
}));

// POST /api/businesses/:slug/bookings
r.post('/:slug/bookings', optionalAuth, h(async (req, res) => {
  const b = await bySlug(req.params.slug);
  if (!b.isOpen) throw bad('Este negocio no acepta reservas en este momento');
  const d = check(
    z.object({
      date: dateSchema,
      time: z.string().regex(/^\d{2}:\d{2}$/),
      items: itemsSchema,
      addOnIds: z.array(z.number().int()).default([]),
      paymentMethod: z.string().min(1, 'Elige un método de pago'),
      guest: z.object({ name: z.string().trim().default(''), email: z.string().trim().default(''), phone: z.string().trim().default('') }).default({}),
    }),
    req.body,
  );
  const pms = await prisma.paymentMethod.findMany({ where: { businessId: b.id, enabled: true } });
  if (!payOptions(pms).includes(d.paymentMethod)) throw bad('Ese método de pago no está disponible');

  const user = req.user;
  const phone = d.guest.phone.replace(/[\s()+-]/g, '');
  if (phone && !/^\d{7,15}$/.test(phone)) throw bad('El celular debe tener entre 7 y 15 dígitos');
  if (!user) {
    if (!d.guest.name) throw bad('Escribe tu nombre completo');
    if (!/^\S+@\S+\.\S+$/.test(d.guest.email)) throw bad('Escribe un correo válido para recibir la confirmación');
  }
  const name = user ? user.name : d.guest.name;
  const email = (user ? user.email : d.guest.email).toLowerCase();

  const av = await availability(b, d.date, d.items);
  const slot = av.slots.find((s) => s.time === d.time);
  if (!slot) throw bad('Ese horario ya no está disponible. Elige otro.');

  let client = await prisma.client.findFirst({ where: { businessId: b.id, OR: [user ? { userId: user.id } : undefined, { email }].filter(Boolean) } });
  if (!client) client = await prisma.client.create({ data: { businessId: b.id, name, email, phone: phone || user?.phone || null, userId: user?.id || null } });
  else client = await prisma.client.update({ where: { id: client.id }, data: { phone: phone || client.phone, userId: user?.id || client.userId, deleted: false } });

  const services = await prisma.service.findMany({ where: { id: { in: d.items.map((i) => i.serviceId) } } });
  const addOns = await prisma.addOn.findMany({ where: { businessId: b.id, id: { in: d.addOnIds } } });
  const extras = addOns.reduce((s, a) => s + a.price, 0);
  const total = slot.assignments.reduce((s, x) => s + servicePrice(services.find((v) => v.id === x.serviceId)), 0) + extras;

  const booking = await prisma.booking.create({
    data: {
      businessId: b.id,
      clientId: client.id,
      total,
      paymentMethod: d.paymentMethod,
      addOns: str(addOns.map((a) => ({ id: a.id, name: a.name, price: a.price }))),
      appointments: {
        create: slot.assignments.map((x, k) => {
          const s = services.find((v) => v.id === x.serviceId);
          return {
            businessId: b.id,
            clientId: client.id,
            staffId: x.staffId,
            serviceId: s.id,
            serviceName: s.name,
            startAt: startOf(d.date, x.time),
            durationMin: s.durationMin,
            price: servicePrice(s) + (k === 0 ? extras : 0),
            paymentMethod: d.paymentMethod,
            reminderDays: b.reminderDays,
          };
        }),
      },
    },
    include: { appointments: { include: { staff: true, client: true } } },
  });
  const first = booking.appointments.sort((a, c) => a.startAt - c.startAt)[0];
  await notify('conf', first.id);
  await notify('rec', first.id);
  res.status(201).json({ id: booking.id, total, appointments: booking.appointments.map(apptOut) });
}));

export default r;
