// Plantillas por defecto y diseños de los mensajes

export const TYPES = { conf: 'Confirmación', canc: 'Cancelación', rec: 'Recordatorio', res: 'Reagendación', gra: 'Agradecimiento' };
export const CHANNELS = { email: 'Correo', sms: 'SMS', wa: 'WhatsApp' };

const BASE = {
  conf: 'tu cita en {negocio} está confirmada: {servicio} con {profesional} el {fecha} a las {hora}. Dirección: {direccion}. Total: {total}.',
  canc: 'tu cita de {servicio} del {fecha} a las {hora} en {negocio} fue cancelada. Si quieres reagendar, entra a Turnia.',
  rec: 'te recordamos tu cita en {negocio}: {servicio} con {profesional} el {fecha} a las {hora}. Ubicación: {direccion}.',
  res: 'tu cita en {negocio} cambió al {fecha} a las {hora} con {profesional}. Dirección: {direccion}.',
  gra: 'gracias por visitar {negocio}. Cuéntanos cómo te fue calificando tu cita de {servicio} en Turnia.',
};
const SUBJ = {
  conf: 'Tu cita en {negocio} está confirmada',
  canc: 'Tu cita fue cancelada',
  rec: 'Recordatorio: tu cita es el {fecha}',
  res: 'Tu cita cambió de horario',
  gra: 'Gracias por tu visita',
};

export function defaultTemplates() {
  const out = [];
  for (const type of Object.keys(BASE)) {
    out.push({ type, channel: 'email', subject: SUBJ[type], body: `Hola {cliente}, ${BASE[type]}\n\nGracias por elegir {negocio}.`, design: 'clasico' });
    out.push({ type, channel: 'sms', subject: '', body: `{negocio}: ${BASE[type]}`, design: '' });
    out.push({ type, channel: 'wa', subject: '', body: `Hola {cliente}, ${BASE[type]}`, design: 'simple' });
  }
  return out;
}

export const WA_DESIGNS = {
  simple: { n: 'Simple', t: '{mensaje}' },
  enc: { n: 'Con encabezado', t: '*{negocio}* ✨\n\n{mensaje}\n\n_Enviado con Turnia_' },
  card: { n: 'Tarjeta de cita', t: '━━━━━━━━━━\n📅 *Tu cita*\n━━━━━━━━━━\n{mensaje}\n━━━━━━━━━━\n📍 {direccion}' },
  det: { n: 'Lista de detalles', t: '{mensaje}\n\n*Detalles*\n• Servicio: {servicio}\n• Profesional: {profesional}\n• Fecha: {fecha}\n• Hora: {hora}\n• Lugar: {direccion}' },
  calido: { n: 'Cálido con emojis', t: '👋 {mensaje}\n\n💜 ¡Te esperamos!\n— Equipo de {negocio}' },
};

export const EMAIL_DESIGNS = ['clasico', 'minimal', 'tarjeta', 'oscuro', 'festivo'];
export const EMAIL_DESIGN_NAMES = { clasico: 'Clásico', minimal: 'Minimalista', tarjeta: 'Tarjeta con detalles', oscuro: 'Oscuro', festivo: 'Festivo', custom: 'Mi diseño' };

export const INVITE_URL = 'https://turnia.app/registro';
const INVITE_TXT = `Aún no tienes cuenta en Turnia. Crea tu cuenta gratis para ver y gestionar tus citas: ${INVITE_URL}`;
const INVITE_SMS = 'Crea tu cuenta en Turnia: turnia.app/registro';

export const fill = (t, x) => String(t).replace(/\{(\w+)\}/g, (m, k) => (x[k] != null ? x[k] : m));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmtHtml = (t) =>
  esc(t)
    .replace(/```([\s\S]+?)```/g, '<code>$1</code>')
    .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
    .replace(/_([^_\n]+)_/g, '<i>$1</i>')
    .replace(/~([^~\n]+)~/g, '<s>$1</s>')
    .replace(/\n/g, '<br>');
export const stripFmt = (t) =>
  String(t).replace(/```([\s\S]+?)```/g, '$1').replace(/\*([^*\n]+)\*/g, '$1').replace(/_([^_\n]+)_/g, '$1').replace(/~([^~\n]+)~/g, '$1');
const noImgTok = (t) => String(t).replace(/\{imagen[1-5]\}/g, '');

// Texto final de SMS y WhatsApp
export function renderText(tpl, ch, vars, invite) {
  let b = fill(tpl.body, vars);
  if (ch === 'wa') {
    const w = WA_DESIGNS[tpl.design] || WA_DESIGNS.simple;
    b = fill(w.t.replace('{mensaje}', () => b), vars);
  }
  if (invite) b += ch === 'sms' ? `\n${INVITE_SMS}` : `\n\n${INVITE_TXT}`;
  b = noImgTok(b);
  return ch === 'sms' ? stripFmt(b) : b;
}

export const hexOk = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
export const okImgUrl = (u) => /^https:\/\/[^\s"'<>]{4,480}$/i.test(u || '');
const lum = (h) => {
  const f = (i) => {
    const c = parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(0) + 0.7152 * f(1) + 0.0722 * f(2);
};
const onC = (h) => (lum(h) > 0.4 ? '#1D194C' : '#FFFFFF');
const mixC = (h, k) => {
  const n = (i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const m = (i) => Math.round(n(i) * (1 - k) + 255 * k).toString(16).padStart(2, '0');
  return '#' + m(0) + m(1) + m(2);
};
const ini = (s) => {
  const w = String(s).trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[1][0] : String(s).trim().slice(0, 2)).toUpperCase();
};

// Limpia el HTML propio del negocio: sin scripts, formularios ni atributos on*
export const cleanHtml = (h) =>
  String(h)
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<\/?(?:script|iframe|object|embed|link|meta|base|form|input|button)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1=$2#$2');

// Imágenes enlazadas {imagen1}..{imagen5}
const imgTok = (h, imgs = []) =>
  String(h).replace(/\{imagen([1-5])\}/g, (m, n) => {
    const i = imgs[n - 1];
    return i && okImgUrl(i.u) ? `<img src="${esc(i.u)}" alt="${esc(i.n || 'Imagen')}" style="display:block;max-width:100%;height:auto;margin:12px auto;border-radius:12px">` : '';
  });

// Logo: enlace propio, foto de perfil o iniciales
function logoSrc(style, name) {
  if (okImgUrl(style.logoUrl)) return style.logoUrl;
  if (style.profileImg) return style.profileImg;
  const c = hexOk(style.color) ? style.color : '#4233CE';
  const t = ini(name).replace(/[<>&"]/g, '');
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="48" fill="${c}"/><text x="48" y="62" font-size="40" font-family="sans-serif" font-weight="700" fill="${onC(c)}" text-anchor="middle">${t}</text></svg>`);
}

// HTML del correo según el diseño elegido.
// style: { color, logo, logoUrl, imgs:[{n,u}], custom:{name,html}, profileImg }
export function renderEmail(design, subject, bodyText, vars, style = {}, invite = false) {
  const F = 'font-family:Arial,Helvetica,sans-serif';
  const nm = esc(vars.negocio);
  const C = hexOk(style.color) ? style.color : '';
  const P = (d) => C || d;
  const imgs = Array.isArray(style.imgs) ? style.imgs : [];
  const logoImg = (sz, extra = '') =>
    style.logo === false ? '' : `<img src="${esc(logoSrc(style, vars.negocio || ''))}" alt="Logo de ${nm}" width="${sz}" height="${sz}" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover;vertical-align:middle;${extra}">`;
  let body = imgTok(fmtHtml(fill(bodyText, vars)), imgs);
  if (invite) body += `<p style="margin-top:16px;font-size:13px">${esc(INVITE_TXT)}</p>`;
  const btn = (bg) => `<a style="display:inline-block;margin-top:16px;padding:10px 22px;border-radius:999px;background:${bg};color:${onC(bg)};font-size:14px;font-weight:bold;text-decoration:none">Ver mi cita</a>`;
  const foot = `<p style="margin:20px 0 0;font-size:12px;color:#6B7280">Enviado por ${nm} con Turnia</p>`;
  const box = `<div style="margin-top:16px;padding:14px;border-radius:12px;background:#F8F9FE;color:#1D194C;font-size:13px;line-height:1.6"><b>${esc(vars.servicio)}</b><br>${esc(vars.fecha)}, ${esc(vars.hora)}<br>${esc(vars.profesional)}<br>${esc(vars.direccion)}</div>`;
  const W = (bg, inner) => `<div style="${F};background:${bg};padding:18px"><div style="max-width:520px;margin:auto">${inner}</div></div>`;
  switch (design) {
    case 'custom': {
      if (!style.custom?.html) break;
      let h = cleanHtml(style.custom.html);
      h = h.includes('{mensaje}') ? h.replace('{mensaje}', () => body) : h + body;
      return imgTok(fill(h, { ...vars, color: C || '#4233CE', logo: logoImg(48) }), imgs);
    }
    case 'minimal': {
      const c = P('#1D194C');
      return W('#fff', `<div style="border-top:3px solid ${c};padding:20px 4px;color:#1D194C;font-size:15px;line-height:1.7"><p style="margin:0 0 14px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#4B5563">${logoImg(28, 'margin-right:10px')}${nm}</p>${body}${foot}</div>`);
    }
    case 'tarjeta': {
      const c1 = P('#4233CE');
      const c2 = C ? mixC(C, 0.55) : '#9CABF9';
      return W('#EEF0FE', `<div style="background:#fff;border-radius:18px;overflow:hidden"><div style="background:linear-gradient(135deg,${c1},${c2});color:${onC(c1)};padding:28px 24px"><div style="font-size:12px;opacity:.9">${logoImg(30, 'margin-right:10px')}${nm}</div><div style="margin-top:8px;font-size:22px;font-weight:bold">${esc(subject)}</div></div><div style="padding:24px;color:#1D194C;font-size:15px;line-height:1.6">${body}${box}${btn(c1)}${foot}</div></div>`);
    }
    case 'oscuro': {
      const c = C ? mixC(C, 0.6) : '#9CABF9';
      return W('#0E0B2E', `<div style="background:#1D194C;border-radius:14px;padding:26px 24px;color:#F3F4FF;font-size:15px;line-height:1.6"><div style="font-size:18px;font-weight:bold;color:${c};margin-bottom:12px">${logoImg(34, 'margin-right:10px')}${nm}</div>${body}<p style="margin:20px 0 0;font-size:12px;color:#AEB4DE">Enviado por ${nm} con Turnia</p></div>`);
    }
    case 'festivo': {
      const c = P('#FF8A9B');
      const b = P('#E0455F');
      return W('#FFF1F3', `<div style="background:#fff;border-radius:18px;overflow:hidden;border:2px solid ${c}"><div style="background:${c};color:${onC(c)};padding:20px 24px;text-align:center;font-size:20px;font-weight:bold">${logoImg(36, 'margin-right:10px')}🎉 ${nm} 🎉</div><div style="padding:24px;color:#1D194C;font-size:15px;line-height:1.6">${body}${btn(b)}${foot}</div></div>`);
    }
    default:
  }
  const c = P('#4233CE');
  return W('#F4F4F8', `<div style="background:#fff;border-radius:14px;overflow:hidden"><div style="background:${c};color:${onC(c)};padding:18px 24px;font-size:18px;font-weight:bold">${logoImg(36, 'margin-right:12px')}${nm}</div><div style="padding:24px;color:#1D194C;font-size:15px;line-height:1.6">${body}${foot}</div></div>`);
}
