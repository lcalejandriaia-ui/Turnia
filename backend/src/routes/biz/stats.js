// Estadísticas del negocio (ventas, no-shows, clientes recurrentes)
// Nota: GET /stats (rango libre) vive en agenda.js. Aquí: /stats/overview y /stats/recurrent (v5/v6).
// Los últimos 40 días usan citas reales; antes se rellena con historia sintética determinista
// (misma fórmula que el prototipo: synthDay con rng por día) para que las vistas mensual y anual se vean llenas.
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { h, check } from '../../lib/http.js';
import { servicePrice } from '../../lib/money.js';
import { isoDate } from '../../lib/time.js';

const r = Router();

const HN = 1250; // días de historia sintética
const REAL = 40; // días de datos reales
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const day0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const dd = (k) => { const d = day0(); d.setDate(d.getDate() + k); return d; };
const offOf = (y, m, d) => Math.round((new Date(y, m, d) - day0()) / 864e5);
const kOf = (date) => { const x = new Date(date); return Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - day0()) / 864e5); };
const wdOf = (k) => (dd(k).getDay() + 6) % 7;
const dlong = (k) => dd(k).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const emptyDay = () => ({ n: 0, att: 0, rev: 0, ns: 0, na: 0, canc: 0, nsRev: 0, sv: {} });

// Estado derivado como en serialize.apptOut
const attOf = (a) => a.attendance ?? (a.status === 'pagada' ? 'asistio' : ['noshow', 'noasistio'].includes(a.status) ? a.status : null);
const payOf = (a) => a.payState ?? (a.status === 'pagada' ? 'pagada' : null);

async function context(bizId) {
  const services = await prisma.service.findMany({ where: { businessId: bizId, deleted: false }, orderBy: { id: 'asc' } });
  // Igual que el prototipo: la historia sintética usa el precio de lista del servicio
  const pool = services.filter((s) => servicePrice(s) > 0).map((s) => ({ n: s.name, p: s.price }));
  const since = dd(-REAL);
  const appts = await prisma.appointment.findMany({ where: { businessId: bizId, startAt: { gte: since, lt: dd(1) } } });
  const RD = {};
  for (const a of appts) {
    const k = kOf(a.startAt);
    if (k > 0 || k < -REAL) continue;
    const o = RD[k] || (RD[k] = emptyDay());
    if (a.status === 'cancelada') { o.canc++; continue; }
    o.n++;
    const s = o.sv[a.serviceName] || (o.sv[a.serviceName] = { n: 0, rev: 0 });
    s.n++;
    const at = attOf(a);
    if (at === 'asistio') o.att++;
    if (at === 'noshow') { o.ns++; o.nsRev += a.price; }
    if (at === 'noasistio') o.na++;
    if (payOf(a) === 'pagada') { o.rev += a.price; s.rev += a.price; }
  }
  const HC = {};
  const W7 = [0.75, 0.85, 0.95, 1, 1.3, 1.5, 0];
  const M12 = [0.88, 0.92, 0.97, 1, 1.18, 1, 0.92, 0.88, 1, 1.06, 1.1, 1.38];
  const wt = [5, 3, 1.5, 4, 2.5, 2, 1.5];
  const tw = pool.reduce((q, s, i) => q + wt[i % 7], 0);
  const synthDay = (k) => {
    if (HC[k]) return HC[k];
    const rr = rng(7919 * (k + 5000)), o = emptyDay(), w = wdOf(k), m = dd(k).getMonth();
    const G = 1 + (0.012 * (HN + k)) / 30;
    const n = w === 6 || !pool.length ? 0 : Math.max(0, Math.round(2.6 * W7[w] * M12[m] * G + (rr() - 0.5) * 1.8));
    for (let i = 0; i < n; i++) {
      let x = rr() * tw, s = pool[0];
      for (let j = 0; j < pool.length; j++) { x -= wt[j % 7]; if (x <= 0) { s = pool[j]; break; } }
      const u = rr(), nsP = w === 0 ? 0.11 : w === 4 ? 0.05 : 0.07;
      if (u < 0.05) { o.canc++; continue; }
      o.n++;
      o.sv[s.n] = o.sv[s.n] || { n: 0, rev: 0 };
      o.sv[s.n].n++;
      if (u < 0.05 + nsP) { o.ns++; o.nsRev += s.p; } else { o.att++; o.rev += s.p; o.sv[s.n].rev += s.p; }
    }
    return (HC[k] = o);
  };
  const dayAgg = (k) => (k > 0 ? emptyDay() : RD[k] || (k >= -REAL ? emptyDay() : synthDay(k)));
  const agg = (a, b) => {
    const o = { n: 0, att: 0, rev: 0, ns: 0, na: 0, canc: 0, nsRev: 0, sv: {}, wd: [0, 0, 0, 0, 0, 0, 0], nsw: [0, 0, 0, 0, 0, 0, 0], best: null, worst: null };
    for (let k = a; k <= b; k++) {
      const d = dayAgg(k);
      ['n', 'att', 'rev', 'ns', 'na', 'canc', 'nsRev'].forEach((f) => (o[f] += d[f]));
      Object.entries(d.sv).forEach(([n, v]) => { const s = o.sv[n] || (o.sv[n] = { n: 0, rev: 0 }); s.n += v.n; s.rev += v.rev; });
      const w = wdOf(k);
      o.wd[w] += d.rev;
      o.nsw[w] += d.ns;
      if (d.n && (!o.best || d.rev > o.best.rev)) o.best = { k, rev: d.rev };
      if (d.n && (!o.worst || d.rev < o.worst.rev)) o.worst = { k, rev: d.rev };
    }
    return o;
  };
  return { agg };
}

function buckets(p) {
  const t = day0(), out = [];
  if (p === 'd') for (let k = -13; k <= 0; k++) out.push({ from: k, to: k, l: `${dd(k).toLocaleDateString('es', { weekday: 'short' }).replace('.', '').slice(0, 2)} ${dd(k).getDate()}`, t: dlong(k) });
  if (p === 'w') for (let i = 7; i >= 0; i--) {
    const to = -7 * i, from = to - 6;
    out.push({ from, to, l: `${dd(from).getDate()}/${dd(from).getMonth() + 1}`, t: `Semana del ${dd(from).getDate()} de ${MESL[dd(from).getMonth()]} al ${dd(to).getDate()} de ${MESL[dd(to).getMonth()]}` });
  }
  if (p === 'm') for (let j = 11; j >= 0; j--) {
    const y = t.getFullYear(), m = t.getMonth() - j, Y = y + Math.floor(m / 12), M = ((m % 12) + 12) % 12;
    const from = offOf(Y, M, 1), to = Math.min(0, offOf(Y, M + 1, 0));
    out.push({ from, to, l: MESC[M] + (M === 0 || j === 11 ? ` ${String(Y).slice(2)}` : ''), t: `${MESL[M]} de ${Y}${to === 0 ? ' (a la fecha)' : ''}`, part: to === 0, M, Y });
  }
  if (p === 'y') for (let j = 2; j >= 0; j--) {
    const Y = t.getFullYear() - j, from = offOf(Y, 0, 1), to = Math.min(0, offOf(Y, 11, 31));
    out.push({ from, to, l: String(Y), t: `${Y}${to === 0 ? ' (a la fecha)' : ''}`, part: to === 0 });
  }
  return out;
}

const pub = (o) => o && ({ ...o, sv: undefined, best: o.best && { ...o.best, t: dlong(o.best.k) }, worst: o.worst && { ...o.worst, t: dlong(o.worst.k) } });

/* GET /stats/overview?period=d|w|m|y */
r.get('/stats/overview', h(async (req, res) => {
  const { period } = check(z.object({ period: z.enum(['d', 'w', 'm', 'y'], { message: 'Periodo no válido' }).default('d') }), req.query);
  const { agg } = await context(req.biz.id);
  const B = buckets(period), from = B[0].from, len = 1 - from;
  const cur = agg(from, 0);
  const prev = period === 'y' ? null : agg(from - len, from - 1);
  const bk = B.map((b) => { const a = agg(b.from, b.to); return { l: b.l, t: b.t, part: !!b.part, rev: a.rev, att: a.att, ns: a.ns, n: a.n }; });
  // Mejores meses: últimos 12 meses
  const months = buckets('m').map((b) => ({ t: b.t, part: !!b.part, rev: agg(b.from, b.to).rev }));
  // Promedio por mes del año en los últimos años (meses completos)
  const byM = Array(12).fill(0), cM = Array(12).fill(0);
  for (let y = -3; y <= 0; y++) for (let m = 0; m < 12; m++) {
    const Y = day0().getFullYear() + y, f = offOf(Y, m, 1), to = offOf(Y, m + 1, 0);
    if (f < -HN || to >= 0) continue;
    byM[m] += agg(f, to).rev;
    cM[m]++;
  }
  const monthAvg = byM.map((v, i) => (cM[i] ? v / cM[i] : 0));
  const services = Object.entries(cur.sv).map(([nm, v]) => ({ nm, n: v.n, rev: v.rev })).sort((a, b) => b.n - a.n);
  res.json({ period, realDays: REAL, cur: pub(cur), prev: pub(prev), buckets: bk, months, monthAvg, services });
}));

/* GET /stats/recurrent: clientes con servicios atendidos (hasta hoy) */
r.get('/stats/recurrent', h(async (req, res) => {
  const appts = await prisma.appointment.findMany({
    where: { businessId: req.biz.id, client: { deleted: false } },
    include: { client: true },
    orderBy: { startAt: 'asc' },
  });
  const m = {}, up = new Set();
  for (const a of appts) {
    const k = kOf(a.startAt);
    if (k > 0) { if (!['cancelada', 'noshow', 'noasistio'].includes(a.status)) up.add(a.clientId); continue; }
    if (a.status === 'cancelada' || !(attOf(a) === 'asistio' || payOf(a) === 'pagada')) continue;
    const o = m[a.clientId] || (m[a.clientId] = { id: a.clientId, name: a.client.name, photoUrl: a.client.photoUrl, n: 0, rev: 0, sv: {}, last: -1e9 });
    o.n++;
    o.rev += a.price;
    o.sv[a.serviceName] = (o.sv[a.serviceName] || 0) + 1;
    if (k >= o.last) { o.last = k; o.lastDate = isoDate(a.startAt); }
  }
  res.json(Object.values(m).map((o) => ({ ...o, ago: -o.last, up: up.has(o.id) })));
}));

export default r;
