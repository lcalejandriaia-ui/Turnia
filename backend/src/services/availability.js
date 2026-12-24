import { prisma } from '../lib/db.js';
import { atDate, today, toMin, fromMin, weekdayOf, dayRange, isDead } from '../lib/time.js';

const STEP = 30; // minutos entre horarios ofrecidos

export async function dayContext(businessId, date, ignoreIds = []) {
  const { start, end } = dayRange(date);
  const [hour, appts, staff] = await Promise.all([
    prisma.businessHour.findUnique({ where: { businessId_weekday: { businessId, weekday: weekdayOf(date) } } }),
    prisma.appointment.findMany({ where: { businessId, startAt: { gte: start, lt: end } } }),
    prisma.staff.findMany({ where: { businessId, deleted: false }, orderBy: { id: 'asc' } }),
  ]);
  const busy = appts
    .filter((a) => !isDead(a) && !ignoreIds.includes(a.id))
    .map((a) => {
      const s = new Date(a.startAt);
      const m = s.getHours() * 60 + s.getMinutes();
      return { staffId: a.staffId, from: m, to: m + a.durationMin };
    });
  return { hour, busy, staff };
}

export const isFree = (ctx, staffId, from, dur) =>
  !ctx.busy.some((b) => b.staffId === staffId && from < b.to && b.from < from + dur);

export const eligibleStaff = (ctx, service) => {
  const ids = (service.staff || []).map((s) => s.staffId);
  return ctx.staff.filter((s) => !ids.length || ids.includes(s.id));
};

function dayClosedReason(ctx, date) {
  if (date < today()) return 'Esa fecha ya pasó';
  if (!ctx.hour || !ctx.hour.open) return 'El negocio está cerrado ese día';
  return null;
}

/**
 * Calcula los horarios en que caben, uno tras otro, todos los servicios pedidos.
 * items: [{ serviceId, staffId|null }]
 */
export async function availability(business, date, items, ignoreIds = []) {
  const ctx = await dayContext(business.id, date, ignoreIds);
  const reason = dayClosedReason(ctx, date);
  if (reason) return { date, available: false, reason, slots: [], times: [] };

  const services = await prisma.service.findMany({
    where: { id: { in: items.map((i) => i.serviceId) }, businessId: business.id, deleted: false },
    include: { staff: true },
  });
  const list = items.map((i) => ({ ...i, service: services.find((s) => s.id === i.serviceId) }));
  if (list.some((i) => !i.service)) return { date, available: false, reason: 'Servicio no disponible', slots: [], times: [] };

  const open = toMin(ctx.hour.opensAt);
  const close = toMin(ctx.hour.closesAt);
  const now = new Date();
  const nowMin = date === today() ? now.getHours() * 60 + now.getMinutes() : -1;
  const slots = [];
  const times = []; // todos los horarios del día (los no disponibles se muestran deshabilitados)

  for (let t = open; t < close; t += STEP) {
    times.push(fromMin(t));
    if (t <= nowMin) continue;
    let cur = t;
    const assignments = [];
    let ok = true;
    for (const it of list) {
      const dur = it.service.durationMin;
      if (cur + dur > close) { ok = false; break; }
      const cand = it.staffId ? ctx.staff.filter((s) => s.id === it.staffId) : eligibleStaff(ctx, it.service);
      const pick = cand.find((s) => isFree(ctx, s.id, cur, dur));
      if (!pick) { ok = false; break; }
      assignments.push({ serviceId: it.serviceId, staffId: pick.id, time: fromMin(cur), durationMin: dur });
      cur += dur;
    }
    if (ok) slots.push({ time: fromMin(t), assignments });
  }
  return {
    date,
    available: slots.length > 0,
    reason: slots.length ? null : 'No quedan horarios libres',
    slots,
    times,
  };
}

// Primer horario libre de cualquier profesional en un rango (para resultados de búsqueda)
export async function firstSlot(business, date, fromHHMM = '00:00', toHHMM = '23:59') {
  const ctx = await dayContext(business.id, date);
  if (dayClosedReason(ctx, date)) return null;
  const open = Math.max(toMin(ctx.hour.opensAt), toMin(fromHHMM));
  const close = Math.min(toMin(ctx.hour.closesAt), toMin(toHHMM));
  const now = new Date();
  const nowMin = date === today() ? now.getHours() * 60 + now.getMinutes() : -1;
  for (let t = open; t + STEP <= close; t += STEP) {
    if (t <= nowMin) continue;
    if (ctx.staff.some((s) => isFree(ctx, s.id, t, STEP))) return fromMin(t);
  }
  return null;
}

// Comprueba un hueco concreto para una cita (crear o mover)
export async function checkSlot(businessId, date, time, staffId, durationMin, ignoreIds = []) {
  const ctx = await dayContext(businessId, date, ignoreIds);
  const reason = dayClosedReason(ctx, date);
  if (reason) return reason;
  const t = toMin(time);
  if (t < toMin(ctx.hour.opensAt) || t + durationMin > toMin(ctx.hour.closesAt)) return 'Ese horario está fuera del horario de atención';
  if (!isFree(ctx, staffId, t, durationMin)) return 'Ese profesional ya tiene una cita en ese horario';
  return null;
}

export const startOf = (date, time) => atDate(date, time);
