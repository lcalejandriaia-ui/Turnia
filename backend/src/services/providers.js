// Envío real de correo (SMTP) y SMS/WhatsApp (Twilio). Sin credenciales, se simula.
import nodemailer from 'nodemailer';

let transport = null;
function mailer() {
  if (!process.env.SMTP_HOST) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transport;
}

export async function sendEmail({ to, subject, html, text }) {
  const t = mailer();
  if (!t) {
    console.log(`[correo simulado] Para: ${to} | ${subject}`);
    return { simulated: true };
  }
  await t.sendMail({ from: process.env.MAIL_FROM || 'Turnia <no-reply@turnia.app>', to, subject, html, text });
  return { simulated: false };
}

async function twilio(to, from, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: to, From: from, Body: body }),
  });
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${await res.text()}`);
}

const e164 = (p) => (String(p).startsWith('+') ? p : `+${p}`);

export async function sendSms(to, body) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_SMS_FROM) {
    console.log(`[SMS simulado] Para: ${to} | ${body.slice(0, 60)}…`);
    return { simulated: true };
  }
  await twilio(e164(to), process.env.TWILIO_SMS_FROM, body);
  return { simulated: false };
}

export async function sendWhatsApp(to, body) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_WHATSAPP_FROM) {
    console.log(`[WhatsApp simulado] Para: ${to} | ${body.slice(0, 60)}…`);
    return { simulated: true };
  }
  await twilio(`whatsapp:${e164(to)}`, process.env.TWILIO_WHATSAPP_FROM, body);
  return { simulated: false };
}

/* Integraciones de WhatsApp guardadas en Business.integrations (JSON) */
export const INT_DEFAULT = {
  wa: { st: 'off', own: true, m: 'qr', num: '', since: '' },
  api: { st: 'off', prov: 'meta', pid: '', waba: '', tok: '', url: '', key: '', inst: '', vt: '', tm: { conf: 0, rec: 0, res: 0, canc: 0, gra: 0 } },
  hrs: { a: 7, b: 21 },
  nt: { agendada: true, rec1: true, rec2: false, mod: true, canc: true, dia: false, click: true, auto: false },
  autoH: 2,
};

// Mezcla lo guardado con los valores por defecto (tolera JSON incompleto)
export function integrationsOf(raw) {
  let v = {};
  try { v = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw || {}; } catch { v = {}; }
  const D = INT_DEFAULT;
  return {
    wa: { ...D.wa, ...(v.wa || {}) },
    api: { ...D.api, ...(v.api || {}), tm: { ...D.api.tm, ...(v.api?.tm || {}) } },
    hrs: { ...D.hrs, ...(v.hrs || {}) },
    nt: { ...D.nt, ...(v.nt || {}) },
    autoH: v.autoH ?? D.autoH,
  };
}

const CCS = ['1', '7', '34', '51', '52', '53', '54', '55', '56', '57', '58', '351', '352', '502', '503', '504', '505', '506', '507', '591', '592', '593', '595', '598'];
export const waPretty = (d) => {
  if (!d) return '';
  const cc = [3, 2, 1].map((n) => d.slice(0, n)).find((c) => CCS.includes(c)) || d.slice(0, 2);
  const r = d.slice(cc.length);
  return `+${cc} ${r.length > 7 ? `${r.slice(0, 3)} ${r.slice(3)}` : r}`;
};

// Desde dónde salen hoy los WhatsApp del negocio
export function waFrom(I) {
  if (I.wa.st === 'on') return I.wa.own ? `tu WhatsApp ${waPretty(I.wa.num)}` : 'el número de Turnia';
  if (I.api.st === 'on') return 'la API de WhatsApp Business';
  return 'el número de Turnia';
}
