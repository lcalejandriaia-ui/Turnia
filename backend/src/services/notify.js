import { prisma, parse } from '../lib/db.js';
import { money } from '../lib/money.js';
import { fmtLong, hhmmOf } from '../lib/time.js';
import { TYPES, renderEmail, renderText, fill } from './templates.js';
import { sendEmail, sendSms, sendWhatsApp } from './providers.js';

export const addressOf = (b) => (b.showLocation ? [b.address, b.city].filter(Boolean).join(', ') : 'Consulta la dirección con el negocio');

export function varsOf(appt, business) {
  return {
    cliente: appt.client?.name || '',
    servicio: appt.serviceName,
    profesional: appt.staff?.name || '',
    fecha: fmtLong(appt.startAt),
    hora: hhmmOf(appt.startAt),
    negocio: business.name,
    direccion: addressOf(business),
    total: money(appt.price, business.currency),
  };
}

async function deliver(log) {
  try {
    let r;
    if (log.channel === 'email') r = await sendEmail({ to: log.to, subject: log.subject, html: log.html, text: log.body });
    else if (log.channel === 'sms') r = await sendSms(log.to, log.body);
    else r = await sendWhatsApp(log.to, log.body);
    return { status: r.simulated ? 'simulado' : 'enviado', sentAt: new Date() };
  } catch (e) {
    console.error('[notify]', e.message);
    return { status: 'error', error: e.message };
  }
}

/**
 * Envía (o programa) un mensaje de un tipo para una cita por los canales activos.
 * type: conf | canc | rec | res | gra
 * opts.force: ignora los interruptores de canal; opts.channels: limita los canales
 */
export async function notify(type, appointmentId, opts = {}) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { client: true, staff: true, business: { include: { templates: true } } },
  });
  if (!appt) return 0;
  const b = appt.business;
  const c = appt.client;
  const vars = varsOf(appt, b);
  const invite = !c.userId && ['conf', 'rec', 'res'].includes(type);
  const style = parse(b.emailStyle, {});
  const on = { email: b.emailOn, sms: b.smsOn, wa: b.waOn };
  let n = 0;

  for (const ch of ['email', 'sms', 'wa']) {
    if (opts.channels && !opts.channels.includes(ch)) continue;
    const to = ch === 'email' ? c.email : c.phone;
    if (!to) continue;
    // La confirmación por correo siempre sale; el resto depende de los interruptores
    if ((type === 'rec' || ch !== 'email') && !on[ch] && !opts.force) continue;
    const tpl = b.templates.find((t) => t.type === type && t.channel === ch);
    if (!tpl) continue;

    const subject = ch === 'email' ? fill(tpl.subject, vars) : '';
    const body = ch === 'email' ? fill(tpl.body, vars) : renderText(tpl, ch, vars, invite);
    const html = ch === 'email' ? renderEmail(tpl.design, subject, tpl.body, vars, style, invite) : null;

    let scheduledFor = null;
    if (type === 'rec') {
      const when = new Date(appt.startAt);
      when.setDate(when.getDate() - (appt.reminderDays || b.reminderDays));
      if (when > new Date()) scheduledFor = when;
    }

    const log = await prisma.messageLog.create({
      data: {
        businessId: b.id,
        appointmentId: appt.id,
        channel: ch,
        to,
        type: TYPES[type],
        subject,
        body,
        design: tpl.design || '',
        clientName: c.name,
        invite,
        status: scheduledFor ? 'programado' : 'enviando',
        scheduledFor,
      },
    });
    if (!scheduledFor) {
      const r = await deliver({ ...log, html }, b);
      await prisma.messageLog.update({ where: { id: log.id }, data: r });
    }
    n++;
  }
  return n;
}

// Envía los recordatorios programados que ya vencieron
export async function runDueReminders() {
  const due = await prisma.messageLog.findMany({
    where: { status: 'programado', scheduledFor: { lte: new Date() } },
    include: { business: { include: { templates: true } } },
    take: 100,
  });
  for (const log of due) {
    let html = null;
    if (log.channel === 'email' && log.appointmentId) {
      const appt = await prisma.appointment.findUnique({ where: { id: log.appointmentId }, include: { client: true, staff: true } });
      if (!appt || ['cancelada', 'noshow', 'noasistio'].includes(appt.status)) {
        await prisma.messageLog.update({ where: { id: log.id }, data: { status: 'cancelado' } });
        continue;
      }
      const tpl = log.business.templates.find((t) => t.type === 'rec' && t.channel === 'email');
      html = renderEmail(tpl?.design, log.subject, tpl?.body || log.body, varsOf(appt, log.business), parse(log.business.emailStyle, {}), log.invite);
    }
    const r = await deliver({ ...log, html }, log.business);
    await prisma.messageLog.update({ where: { id: log.id }, data: r });
  }
  return due.length;
}

export function startScheduler() {
  const tick = () => runDueReminders().catch((e) => console.error('[recordatorios]', e.message));
  setInterval(tick, 5 * 60 * 1000);
  setTimeout(tick, 5000);
}
