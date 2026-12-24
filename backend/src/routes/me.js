// Cuenta del cliente: sus citas, cancelar, reagendar y calificar
import { Router } from 'express';
import { z } from 'zod';
import { prisma, parse } from '../lib/db.js';
import { h, check, bad, notFound } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { availability, startOf } from '../services/availability.js';
import { notify } from '../services/notify.js';
import { refreshRating } from '../services/business.js';
import { apptOut } from '../lib/serialize.js';
import { isDead } from '../lib/time.js';

const r = Router();
r.use(requireAuth('client'));

async function myBooking(req, id) {
  const bk = await prisma.booking.findUnique({
    where: { id },
    include: { client: true, business: true, appointments: { include: { staff: true, client: true, business: true, review: true, service: { include: { category: true } } }, orderBy: { startAt: 'asc' } } },
  });
  if (!bk || bk.client.userId !== req.user.id) throw notFound('No encontramos esa reserva');
  return bk;
}

const bookingOut = (bk) => {
  const first = bk.appointments[0];
  const now = new Date();
  const upcoming = first && new Date(first.startAt) >= now && ['confirmada', 'proceso'].includes(first.status);
  return {
    id: bk.id,
    business: {
      id: bk.business.id,
      slug: bk.business.slug,
      name: bk.business.name,
      address: bk.business.showLocation ? bk.business.address : '',
      currency: bk.business.currency,
      zone: bk.business.zone,
      colors: [bk.business.colorFrom, bk.business.colorTo],
    },
    total: bk.total,
    paymentMethod: bk.paymentMethod,
    addOns: parse(bk.addOns, []),
    status: first?.status,
    upcoming,
    cancelled: bk.appointments.every((a) => a.status === 'cancelada'),
    appointments: bk.appointments.map((a) => ({
      ...apptOut(a),
      category: a.service?.category?.name || null,
      review: a.review ? { stars: a.review.stars, comment: a.review.comment } : null,
    })),
  };
};

r.get('/bookings', h(async (req, res) => {
  const list = await prisma.booking.findMany({
    where: { client: { userId: req.user.id } },
    include: { business: true, appointments: { include: { staff: true, client: true, business: true, review: true, service: { include: { category: true } } }, orderBy: { startAt: 'asc' } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list.filter((b) => b.appointments.length).map(bookingOut));
}));

r.post('/bookings/:id/cancel', h(async (req, res) => {
  const bk = await myBooking(req, Number(req.params.id));
  if (!bookingOut(bk).upcoming) throw bad('Solo puedes cancelar citas próximas');
  await prisma.appointment.updateMany({ where: { bookingId: bk.id }, data: { status: 'cancelada' } });
  await notify('canc', bk.appointments[0].id);
  res.json({ ok: true });
}));

r.post('/bookings/:id/reschedule', h(async (req, res) => {
  const bk = await myBooking(req, Number(req.params.id));
  if (!bookingOut(bk).upcoming) throw bad('Solo puedes reagendar citas próximas');
  const d = check(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida'),
      time: z.string().regex(/^\d{2}:\d{2}$/, 'Hora no válida'),
      keepStaff: z.boolean().default(true),
      // Profesional elegido por servicio (null = cualquiera), en el mismo orden que las citas
      staffIds: z.array(z.number().int().nullable()).optional(),
    }),
    req.body,
  );
  const items = bk.appointments.map((a, k) => ({
    serviceId: a.serviceId,
    staffId: d.staffIds ? d.staffIds[k] ?? null : d.keepStaff ? a.staffId : null,
  }));
  if (items.some((i) => !i.serviceId)) throw bad('Uno de los servicios ya no existe. Cancela y reserva de nuevo.');
  const av = await availability(bk.business, d.date, items, bk.appointments.map((a) => a.id));
  const slot = av.slots.find((s) => s.time === d.time);
  if (!slot) throw bad('Ese horario ya no está disponible');
  for (let k = 0; k < bk.appointments.length; k++) {
    await prisma.appointment.update({
      where: { id: bk.appointments[k].id },
      data: { startAt: startOf(d.date, slot.assignments[k].time), staffId: slot.assignments[k].staffId },
    });
  }
  await notify('res', bk.appointments[0].id);
  res.json(bookingOut(await myBooking(req, bk.id)));
}));

r.post('/reviews', h(async (req, res) => {
  const d = check(z.object({ appointmentId: z.number().int(), stars: z.number().int().min(1).max(5), comment: z.string().max(1000).default('') }), req.body);
  const a = await prisma.appointment.findUnique({ where: { id: d.appointmentId }, include: { client: true, review: true } });
  if (!a || a.client.userId !== req.user.id) throw notFound('No encontramos esa cita');
  if (!(a.status === 'pagada' || a.attendance === 'asistio')) throw bad('Solo puedes calificar citas completadas');
  if (a.review || isDead(a)) throw bad('Esta cita ya tiene una calificación');
  const rv = await prisma.review.create({
    data: { businessId: a.businessId, appointmentId: a.id, clientId: a.clientId, staffId: a.staffId, serviceName: a.serviceName, stars: d.stars, comment: d.comment.trim() },
  });
  await refreshRating(a.businessId);
  res.status(201).json({ id: rv.id });
}));

export default r;
