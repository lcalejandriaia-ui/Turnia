// Negocio: agenda del día, citas, clientes y estadísticas
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { h, check, bad, notFound } from '../../lib/http.js';
import { apptOut, clientOut, staffOut } from '../../lib/serialize.js';
import { checkSlot, startOf, dayContext, isFree } from '../../services/availability.js';
import { notify } from '../../services/notify.js';
import { servicePrice } from '../../lib/money.js';
import { dayRange, isDead, today, toMin, isoDate, addDays, weekdayOf, hhmmOf } from '../../lib/time.js';

const r = Router();
const STATUSES = ['confirmada', 'proceso', 'pagada', 'cancelada', 'noshow', 'noasistio'];
const inc = { client: true, staff: true, photos: true, review: true };
const dateS = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida');
const timeS = z.string().regex(/^\d{2}:\d{2}$/, 'Hora no válida');

async function mine(req, id) {
  const a = await prisma.appointment.findFirst({ where: { id, businessId: req.biz.id }, include: inc });
  if (!a) throw notFound('No encontramos esa cita');
  return a;
}

function dayStats(appts, staffCount, hoursOpen) {
  const live = appts.filter((a) => !isDead(a));
  const paid = appts.filter((a) => a.status === 'pagada');
  const byPayment = {};
  paid.forEach((a) => { const k = a.paymentMethod || 'Pendiente'; byPayment[k] = (byPayment[k] || 0) + a.price; });
  const capacity = staffCount * hoursOpen * 60;
  return {
    revenue: paid.reduce((s, a) => s + a.price, 0),
    occupancy: capacity ? Math.round((live.reduce((s, a) => s + a.durationMin, 0) / capacity) * 100) : 0,
    completed: paid.length,
    total: appts.length,
    noShows: appts.filter((a) => a.status === 'noshow').length,
    lost: appts.filter((a) => a.status === 'noshow').reduce((s, a) => s + a.price, 0),
    byPayment,
  };
}

// GET /agenda?date=YYYY-MM-DD
r.get('/agenda', h(async (req, res) => {
  const date = String(req.query.date || today());
  const { start, end } = dayRange(date);
  const [appts, staff, hour] = await Promise.all([
    prisma.appointment.findMany({ where: { businessId: req.biz.id, startAt: { gte: start, lt: end } }, include: inc, orderBy: { startAt: 'asc' } }),
    prisma.staff.findMany({ where: { businessId: req.biz.id, deleted: false }, orderBy: { id: 'asc' } }),
    prisma.businessHour.findUnique({ where: { businessId_weekday: { businessId: req.biz.id, weekday: weekdayOf(date) } } }),
  ]);
  const hoursOpen = hour?.open ? (toMin(hour.closesAt) - toMin(hour.opensAt)) / 60 : 0;
  const byStaff = staff.map((s) => {
    const min = appts.filter((a) => a.staffId === s.id && !isDead(a)).reduce((q, a) => q + a.durationMin, 0);
    return { staffId: s.id, minutes: min, occupancy: hoursOpen ? Math.round((min / (hoursOpen * 60)) * 100) : 0 };
  });
  // v6: aviso "Mañana tienes N citas" (relativo a hoy)
  const tm = addDays(today(), 1);
  const tAppts = (await prisma.appointment.findMany({ where: { businessId: req.biz.id, startAt: { gte: dayRange(tm).start, lt: dayRange(tm).end } }, orderBy: { startAt: 'asc' } })).filter((a) => !isDead(a));
  res.json({
    date,
    tomorrow: { date: tm, count: tAppts.length, first: tAppts[0] ? hhmmOf(tAppts[0].startAt) : null },
    hours: hour ? { open: hour.open, opensAt: hour.opensAt, closesAt: hour.closesAt } : null,
    staff: staff.map(staffOut),
    appointments: appts.map(apptOut),
    stats: { ...dayStats(appts, staff.length, hoursOpen), byStaff },
  });
}));

// Días con citas en un mes (para el calendario)
r.get('/agenda/month', h(async (req, res) => {
  const y = Number(req.query.year), m = Number(req.query.month);
  const start = new Date(y, m, 1), end = new Date(y, m + 1, 1);
  const appts = await prisma.appointment.findMany({ where: { businessId: req.biz.id, startAt: { gte: start, lt: end } } });
  res.json([...new Set(appts.filter((a) => !isDead(a)).map((a) => isoDate(a.startAt)))]);
}));

// Horarios libres de un profesional en un día: GET /slots?date=&staffId=&durationMin=&ignore=
r.get('/slots', h(async (req, res) => {
  const date = String(req.query.date || today());
  const staffId = Number(req.query.staffId);
  const dur = Number(req.query.durationMin) || 30;
  const ignore = req.query.ignore ? [Number(req.query.ignore)] : [];
  const ctx = await dayContext(req.biz.id, date, ignore);
  const hour = ctx.hour;
  const out = [];
  if (hour?.open && date >= today()) {
    for (let t = toMin(hour.opensAt); t + dur <= toMin(hour.closesAt); t += 30) {
      const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      out.push({ time, free: isFree(ctx, staffId, t, dur) });
    }
  }
  res.json({ date, open: !!hour?.open && date >= today(), reason: date < today() ? 'Esa fecha ya pasó' : !hour?.open ? 'El negocio está cerrado ese día' : null, slots: out });
}));

/* Citas */
const clientSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del cliente'),
  docId: z.string().trim().regex(/^\d+$/, 'Escribe la cédula (solo números)'),
  email: z.string().trim().email('El correo no es válido').or(z.literal('')).default(''),
  phone: z.string().trim().regex(/^\d{7,15}$/, 'El celular debe tener entre 7 y 15 dígitos').or(z.literal('')).default(''),
});

async function createClient(businessId, d, selfId) {
  const dup = await prisma.client.findFirst({ where: { businessId, docId: d.docId, NOT: selfId ? { id: selfId } : undefined } });
  if (dup) throw bad(dup.deleted ? 'Esa cédula está en Clientes eliminados. Restaura al cliente.' : 'Ya existe un cliente con esa cédula');
  const user = d.email ? await prisma.user.findUnique({ where: { email: d.email.toLowerCase() } }) : null;
  return prisma.client.create({ data: { businessId, name: d.name, docId: d.docId, email: d.email || null, phone: d.phone || null, userId: user?.role === 'client' ? user.id : null } });
}

r.post('/appointments', h(async (req, res) => {
  const d = check(
    z.object({
      clientId: z.number().int().optional(),
      newClient: clientSchema.optional(),
      serviceId: z.number().int(),
      staffId: z.number().int(),
      date: dateS,
      time: timeS,
      paymentMethod: z.string().optional(),
      reminderDays: z.number().int().min(0).max(3).default(1),
    }),
    req.body,
  );
  if (!d.clientId && !d.newClient) throw bad('Elige un cliente o agrega uno nuevo');
  if (d.newClient && !d.newClient.email && !d.newClient.phone) throw bad('Agrega un correo o un celular para enviar los detalles de la cita y el recordatorio');
  const svc = await prisma.service.findFirst({ where: { id: d.serviceId, businessId: req.biz.id, deleted: false } });
  if (!svc) throw bad('Añade un servicio al catálogo primero');
  const err = await checkSlot(req.biz.id, d.date, d.time, d.staffId, svc.durationMin);
  if (err) throw bad(err);
  const client = d.clientId
    ? await prisma.client.findFirst({ where: { id: d.clientId, businessId: req.biz.id } })
    : await createClient(req.biz.id, d.newClient);
  if (!client) throw notFound('Cliente no encontrado');
  const a = await prisma.appointment.create({
    data: {
      businessId: req.biz.id,
      clientId: client.id,
      staffId: d.staffId,
      serviceId: svc.id,
      serviceName: svc.name,
      startAt: startOf(d.date, d.time),
      durationMin: svc.durationMin,
      price: servicePrice(svc),
      paymentMethod: d.paymentMethod || null,
      reminderDays: d.reminderDays,
    },
    include: inc,
  });
  const sent = await notify('conf', a.id);
  if (d.reminderDays) await notify('rec', a.id);
  res.status(201).json({ appointment: apptOut(a), sent });
}));

r.get('/appointments/:id', h(async (req, res) => res.json(apptOut(await mine(req, Number(req.params.id))))));

// Mover o cambiar la reserva (fecha, hora, profesional)
r.patch('/appointments/:id', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  if (a.startAt < dayRange(today()).start) throw bad('La fecha de esta cita ya pasó: no se puede cambiar');
  if (isDead(a)) throw bad('La cita está cancelada o el cliente no asistió');
  const d = check(z.object({ date: dateS, time: timeS, staffId: z.number().int() }), req.body);
  const err = await moveCheck(req.biz.id, d.date, d.time, d.staffId, a.durationMin, [a.id]);
  if (err) throw bad(err);
  const up = await prisma.appointment.update({ where: { id: a.id }, data: { startAt: startOf(d.date, d.time), staffId: d.staffId }, include: inc });
  res.json(apptOut(up));
}));

// Avisar al cliente del cambio por los canales elegidos
r.post('/appointments/:id/notify', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  const { channels, type } = check(z.object({ channels: z.array(z.enum(['email', 'sms', 'wa'])).min(1), type: z.enum(['res', 'conf', 'rec', 'gra']).default('res') }), req.body);
  res.json({ sent: await notify(type, a.id, { force: true, channels }) });
}));

/* Tres estados (v5): estado de la cita, asistencia y pago. status se mantiene sincronizado (stSync). */
const derive = (a) => ({
  state: a.status === 'cancelada' ? 'cancelada' : a.state || (a.status === 'proceso' ? 'proceso' : 'confirmada'),
  attendance: a.attendance ?? (a.status === 'pagada' ? 'asistio' : ['noshow', 'noasistio'].includes(a.status) ? a.status : null),
  payState: a.payState ?? (a.status === 'pagada' ? 'pagada' : null),
});
const syncStatus = (x) =>
  x.state === 'cancelada' ? 'cancelada' : x.attendance === 'noshow' ? 'noshow' : x.attendance === 'noasistio' ? 'noasistio' : x.payState === 'pagada' ? 'pagada' : x.state;
function stateErr(a, x, f, v) {
  if (f !== 'state' && x.state === 'cancelada') return 'La cita está cancelada: no se puede registrar asistencia ni pago.';
  if (f === 'attendance' && v && isoDate(a.startAt) > today()) return 'Aún no es el día de la cita: la asistencia se registra el mismo día o después.';
  if (f === 'attendance' && (v === 'noshow' || v === 'noasistio') && x.payState === 'pagada') return 'Esta cita está pagada. Cambia el pago a "No pagada" antes de marcar que el cliente no asistió.';
  if (f === 'payState' && v === 'pagada' && (x.attendance === 'noshow' || x.attendance === 'noasistio')) return 'No se puede marcar como pagada una cita a la que el cliente no asistió.';
  if (f === 'state' && v === 'cancelada' && x.payState === 'pagada') return 'La cita está pagada: cambia el pago antes de cancelarla.';
  return '';
}
const VALS = { state: ['confirmada', 'proceso', 'cancelada'], attendance: ['asistio', 'noshow', 'noasistio'], payState: ['pagada', 'nopagada'] };

async function setState(req, a, field, value) {
  const x = derive(a);
  if (value === '') value = null;
  if (value != null && !VALS[field].includes(value)) throw bad('Estado no válido');
  if (field === 'state' && !value) throw bad('Elige el estado de la cita');
  if (x[field] === value) throw bad('La cita ya tiene ese estado');
  const err = stateErr(a, x, field, value);
  if (err) throw bad(err);
  const was = a.status;
  x[field] = value;
  let pm = a.paymentMethod;
  let autoAttended = false;
  if (field === 'payState' && value === 'pagada') {
    if (!pm) pm = (await prisma.paymentMethod.findFirst({ where: { businessId: req.biz.id, enabled: true }, orderBy: { position: 'asc' } }))?.name || null;
    if (!x.attendance && isoDate(a.startAt) <= today()) { x.attendance = 'asistio'; autoAttended = true; }
  }
  const status = syncStatus(x);
  if (status === 'noshow' && !pm) pm = 'Sin pago';
  const up = await prisma.appointment.update({ where: { id: a.id }, data: { status, state: x.state, attendance: x.attendance, payState: x.payState, paymentMethod: pm }, include: inc });
  let sent = 0;
  if (status === 'cancelada' && was !== 'cancelada') sent = await notify('canc', a.id);
  if (status === 'pagada' && was !== 'pagada') sent = await notify('gra', a.id);
  return { appointment: apptOut(up), sent, autoAttended, previous: { status: was, state: a.state, attendance: a.attendance, payState: a.payState, paymentMethod: a.paymentMethod } };
}

// PATCH /appointments/:id/state { field: state|attendance|payState, value }
r.patch('/appointments/:id/state', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  const { field, value } = check(z.object({ field: z.enum(['state', 'attendance', 'payState']), value: z.string().nullable() }), req.body);
  res.json(await setState(req, a, field, value ?? ''));
}));

// Deshacer un cambio de estado: vuelve a los valores anteriores tal cual
r.post('/appointments/:id/state/restore', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  const d = check(z.object({ status: z.enum(STATUSES), state: z.string().nullable().optional(), attendance: z.string().nullable(), payState: z.string().nullable(), paymentMethod: z.string().nullable() }), req.body);
  const up = await prisma.appointment.update({ where: { id: a.id }, data: d, include: inc });
  res.json(apptOut(up));
}));

// Compatibilidad: lista de estados anterior
r.patch('/appointments/:id/status', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  const { status } = check(z.object({ status: z.enum(STATUSES), paymentMethod: z.string().optional() }), req.body);
  const m = { confirmada: ['state', 'confirmada'], proceso: ['state', 'proceso'], cancelada: ['state', 'cancelada'], pagada: ['payState', 'pagada'], noshow: ['attendance', 'noshow'], noasistio: ['attendance', 'noasistio'] }[status];
  res.json(await setState(req, a, m[0], m[1]));
}));


/* Fotos de la cita */
r.post('/appointments/:id/photos', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  const d = check(
    z.object({ photos: z.array(z.object({ stage: z.enum(['Antes', 'Durante', 'Después', 'Seguimiento']), url: z.string().max(3_000_000) })).min(1).max(20) }),
    req.body,
  );
  await prisma.appointmentPhoto.createMany({ data: d.photos.map((p) => ({ ...p, appointmentId: a.id })) });
  res.status(201).json(apptOut(await mine(req, a.id)));
}));

r.delete('/appointments/:id/photos/:pid', h(async (req, res) => {
  const a = await mine(req, Number(req.params.id));
  await prisma.appointmentPhoto.deleteMany({ where: { id: Number(req.params.pid), appointmentId: a.id } });
  res.json(apptOut(await mine(req, a.id)));
}));

/* Clientes */
r.get('/clients', h(async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const deleted = req.query.deleted === '1';
  const account = req.query.account; // '1' | '0' | undefined
  const list = await prisma.client.findMany({
    where: { businessId: req.biz.id, deleted },
    include: { appointments: true },
    orderBy: { name: 'asc' },
  });
  const counts = {
    active: await prisma.client.count({ where: { businessId: req.biz.id, deleted: false } }),
    deleted: await prisma.client.count({ where: { businessId: req.biz.id, deleted: true } }),
  };
  const out = list
    .filter((c) => !q || [c.name, c.docId, c.email, c.phone].some((v) => (v || '').toLowerCase().includes(q)))
    .filter((c) => account == null || account === '' || (account === '1') === !!c.userId)
    .map((c) => ({ ...clientOut(c), appointments: c.appointments.filter((a) => !isDead(a)).length, upcoming: c.appointments.filter((a) => a.startAt >= dayRange(today()).start && !isDead(a) && a.status !== 'pagada').length }));
  res.json({ clients: out, counts });
}));

r.post('/clients', h(async (req, res) => {
  const d = check(clientSchema, req.body);
  res.status(201).json(clientOut(await createClient(req.biz.id, d)));
}));

r.get('/clients/:id', h(async (req, res) => {
  const c = await prisma.client.findFirst({
    where: { id: Number(req.params.id), businessId: req.biz.id },
    include: { appointments: { include: inc, orderBy: { startAt: 'desc' } }, reviews: true },
  });
  if (!c) throw notFound('Cliente no encontrado');
  const A = c.appointments;
  const last = A.filter((a) => a.startAt <= new Date() && !isDead(a))[0];
  res.json({
    client: clientOut(c),
    stats: {
      appointments: A.filter((a) => !isDead(a)).length,
      paid: A.filter((a) => a.status === 'pagada').reduce((s, a) => s + a.price, 0),
      lastVisit: last ? isoDate(last.startAt) : null,
      noShows: A.filter((a) => a.status === 'noshow').length,
      noAttendNotified: A.filter((a) => a.status === 'noasistio').length,
      reviews: c.reviews.length,
    },
    appointments: A.map(apptOut),
  });
}));

r.patch('/clients/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  const c = await prisma.client.findFirst({ where: { id, businessId: req.biz.id } });
  if (!c) throw notFound();
  const d = check(clientSchema.partial().extend({ photoUrl: z.string().max(1_000_000).nullable().optional(), photoSource: z.enum(['subida', 'correo']).nullable().optional() }), req.body);
  if (d.docId && d.docId !== c.docId) {
    const dup = await prisma.client.findFirst({ where: { businessId: req.biz.id, docId: d.docId, NOT: { id } } });
    if (dup) throw bad('Ya existe un cliente con esa cédula');
  }
  const up = await prisma.client.update({ where: { id }, data: { ...d, email: d.email === '' ? null : d.email, phone: d.phone === '' ? null : d.phone } });
  res.json(clientOut(up));
}));

r.delete('/clients/:id', h(async (req, res) => {
  await prisma.client.updateMany({ where: { id: Number(req.params.id), businessId: req.biz.id }, data: { deleted: true } });
  res.json({ ok: true });
}));

r.post('/clients/:id/restore', h(async (req, res) => {
  await prisma.client.updateMany({ where: { id: Number(req.params.id), businessId: req.biz.id }, data: { deleted: false } });
  res.json({ ok: true });
}));

/* ---------- v6: operación diaria (calendario con disponibilidad, reasignar, profesionales) ---------- */

// Mover una cita desde el panel: sin límite del horario de atención (la agenda puede empezar a las 6:00)
async function moveCheck(businessId, date, time, staffId, durationMin, ignoreIds = []) {
  if (date < today()) return 'Esa fecha ya pasó';
  const ctx = await dayContext(businessId, date, ignoreIds);
  if (!ctx.hour?.open) return 'El negocio está cerrado ese día';
  const t = toMin(time);
  if (t < 0 || t + durationMin > 24 * 60) return 'Ese horario está fuera del día';
  if (!isFree(ctx, staffId, t, durationMin)) return 'Ese profesional ya tiene una cita en ese horario';
  return null;
}

// Disponibilidad por día para el calendario: GET /agenda/days?from=&to=&staffId=&durationMin=&ignore=
r.get('/agenda/days', h(async (req, res) => {
  const from = check(dateS, String(req.query.from || today()));
  let to = check(dateS, String(req.query.to || addDays(from, 41)));
  if (to > addDays(from, 200)) to = addDays(from, 200);
  const staffId = Number(req.query.staffId);
  const dur = Number(req.query.durationMin) || 30;
  const ignore = req.query.ignore ? Number(req.query.ignore) : null;
  const [hours, appts] = await Promise.all([
    prisma.businessHour.findMany({ where: { businessId: req.biz.id } }),
    prisma.appointment.findMany({ where: { businessId: req.biz.id, staffId, startAt: { gte: dayRange(from).start, lt: dayRange(to).end } } }),
  ]);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (d < today()) { out.push({ date: d, ok: false, why: 'Esa fecha ya pasó' }); continue; }
    const hr = hours.find((x) => x.weekday === weekdayOf(d));
    if (!hr?.open) { out.push({ date: d, ok: false, why: 'El negocio está cerrado ese día' }); continue; }
    const busy = appts.filter((a) => isoDate(a.startAt) === d && !isDead(a) && a.id !== ignore).map((a) => { const m = toMin(hhmmOf(a.startAt)); return [m, m + a.durationMin]; });
    let ok = false;
    for (let t = toMin(hr.opensAt); t + dur <= toMin(hr.closesAt); t += 30) {
      if (d === today() && t <= nowMin) continue;
      if (!busy.some(([a, b]) => t < b && a < t + dur)) { ok = true; break; }
    }
    out.push(ok ? { date: d, ok: true } : { date: d, ok: false, why: 'No quedan horarios libres' });
  }
  res.json(out);
}));

// Equipo completo con indicadores para la sección Profesionales
r.get('/pros', h(async (req, res) => {
  const [staff, appts, reviews] = await Promise.all([
    prisma.staff.findMany({ where: { businessId: req.biz.id }, orderBy: { id: 'asc' } }),
    prisma.appointment.findMany({ where: { businessId: req.biz.id } }),
    prisma.review.findMany({ where: { businessId: req.biz.id }, include: { appointment: true }, orderBy: { createdAt: 'desc' } }),
  ]);
  const now = new Date();
  const t0 = today();
  const teamR = reviews.filter((x) => staff.find((s) => s.id === x.staffId && !s.deleted));
  const team = teamR.length ? teamR.reduce((q, x) => q + x.stars, 0) / teamR.length : 0;
  const out = staff.map((s) => {
    const L = appts.filter((a) => a.staffId === s.id);
    const R = reviews.filter((x) => x.staffId === s.id);
    const att = L.filter((a) => isoDate(a.startAt) <= t0 && a.status !== 'cancelada' && (a.attendance ?? (a.status === 'pagada' ? 'asistio' : null)) === 'asistio').length;
    return {
      ...staffOut(s),
      stats: {
        appointments: L.filter((a) => !isDead(a)).length,
        revenue: L.filter((a) => a.status === 'pagada').reduce((q, a) => q + a.price, 0),
        rating: R.length ? R.reduce((q, x) => q + x.stars, 0) / R.length : 0,
        reviews: R.length,
        upcoming: L.filter((a) => a.startAt >= now && !isDead(a) && a.status !== 'pagada').length,
        attended: att,
      },
      reviews: s.deleted ? R.map((x) => ({ stars: x.stars, comment: x.comment, date: isoDate(x.appointment?.startAt || x.createdAt) })) : undefined,
    };
  });
  res.json({ staff: out, teamRating: team });
}));

/* Estadísticas por rango: GET /stats?from=&to= */
r.get('/stats', h(async (req, res) => {
  const to = String(req.query.to || today());
  const from = String(req.query.from || addDays(to, -29));
  const appts = await prisma.appointment.findMany({
    where: { businessId: req.biz.id, startAt: { gte: dayRange(from).start, lt: dayRange(to).end } },
    include: { staff: true },
  });
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const L = appts.filter((a) => isoDate(a.startAt) === d);
    days.push({ date: d, revenue: L.filter((a) => a.status === 'pagada').reduce((s, a) => s + a.price, 0), appointments: L.filter((a) => !isDead(a)).length });
  }
  const group = (key) => {
    const m = {};
    appts.filter((a) => a.status === 'pagada').forEach((a) => { const k = key(a); m[k] = m[k] || { name: k, revenue: 0, count: 0 }; m[k].revenue += a.price; m[k].count++; });
    return Object.values(m).sort((x, y) => y.revenue - x.revenue);
  };
  const paid = appts.filter((a) => a.status === 'pagada');
  res.json({
    from,
    to,
    totals: {
      revenue: paid.reduce((s, a) => s + a.price, 0),
      appointments: appts.filter((a) => !isDead(a)).length,
      completed: paid.length,
      cancelled: appts.filter((a) => a.status === 'cancelada').length,
      noShows: appts.filter((a) => a.status === 'noshow').length,
      avgTicket: paid.length ? paid.reduce((s, a) => s + a.price, 0) / paid.length : 0,
    },
    days,
    byService: group((a) => a.serviceName),
    byStaff: group((a) => a.staff?.name || '-'),
    byPayment: group((a) => a.paymentMethod || 'Pendiente'),
  });
}));

export default r;
