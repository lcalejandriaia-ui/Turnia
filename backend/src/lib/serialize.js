import { parse } from './db.js';
import { servicePrice } from './money.js';
import { isoDate, hhmmOf } from './time.js';
import { initials } from './http.js';

export const serviceOut = (s) => ({
  id: s.id,
  name: s.name,
  categoryId: s.categoryId,
  category: s.category?.name || 'General',
  description: s.description,
  durationMin: s.durationMin,
  bufferMin: s.bufferMin,
  price: s.price,
  finalPrice: servicePrice(s),
  discountPct: s.discountPct,
  discountAmt: s.discountAmt,
  discountType: s.discountAmt > 0 ? 'amt' : s.discountPct > 0 ? 'pct' : null,
  discountNote: s.discountNote,
  online: s.online,
  staffIds: (s.staff || []).map((x) => x.staffId),
});

export const staffOut = (s) => ({ id: s.id, name: s.name, role: s.role, email: s.email, initials: initials(s.name.replace(/^(Dra?|Lic|Psic|Nut)\. /, '')), deleted: s.deleted, deletedReason: s.deletedReason || '', deletedAt: s.deletedAt || null });

export const clientOut = (c) => ({
  id: c.id,
  name: c.name,
  docId: c.docId,
  email: c.email,
  phone: c.phone,
  photoUrl: c.photoUrl,
  photoSource: c.photoSource,
  hasAccount: !!c.userId,
  deleted: c.deleted,
  createdAt: c.createdAt,
});

export const apptOut = (a) => ({
  id: a.id,
  bookingId: a.bookingId,
  clientId: a.clientId,
  clientName: a.client?.name,
  client: a.client ? clientOut(a.client) : undefined,
  staffId: a.staffId,
  staffName: a.staff?.name,
  serviceId: a.serviceId,
  serviceName: a.serviceName,
  date: isoDate(a.startAt),
  time: hhmmOf(a.startAt),
  startAt: a.startAt,
  durationMin: a.durationMin,
  price: a.price,
  status: a.status,
  // Tres estados (v5): estado de la cita, asistencia y pago. Si no se registraron, se derivan de status.
  state: a.status === 'cancelada' ? 'cancelada' : a.state || (a.status === 'proceso' ? 'proceso' : 'confirmada'),
  attendance: a.attendance ?? (a.status === 'pagada' ? 'asistio' : ['noshow', 'noasistio'].includes(a.status) ? a.status : null),
  payState: a.payState ?? (a.status === 'pagada' ? 'pagada' : null),
  paymentMethod: a.paymentMethod || 'Pendiente',
  reminderDays: a.reminderDays,
  photos: (a.photos || []).map((p) => ({ id: p.id, stage: p.stage, url: p.url })),
  reviewed: !!a.review,
  business: a.business ? { id: a.business.id, slug: a.business.slug, name: a.business.name, address: a.business.showLocation ? a.business.address : '', currency: a.business.currency } : undefined,
});

export const reviewOut = (r, opts = {}) => ({
  id: r.id,
  clientId: r.clientId,
  clientName: opts.publicName ? publicName(r.client?.name || '') : r.client?.name,
  staffId: r.staffId,
  staffName: r.staff?.name,
  serviceName: r.serviceName,
  stars: r.stars,
  comment: opts.hideComment ? '' : r.comment,
  createdAt: r.createdAt,
  date: r.appointment ? isoDate(r.appointment.startAt) : isoDate(r.createdAt),
  time: r.appointment ? hhmmOf(r.appointment.startAt) : null,
  paymentMethod: r.appointment?.paymentMethod || null,
});

export const publicName = (n) => {
  const w = String(n).split(' ');
  return w[0] + (w[1] ? ` ${w[1][0]}.` : '');
};

export const paymentOut = (p) => ({ id: p.id, name: p.name, enabled: p.enabled, options: parse(p.options, []) });
