// Piezas del sitio público (v6): iconos de color, precios con descuento, canales, portadas y bandas
import { Link } from 'react-router-dom';
import Navbar from '../Navbar.jsx';
import { StarsBar } from '../ui.jsx';
import { initials, money } from '../../lib/format.js';

export const HERO_BG = { background: 'radial-gradient(ellipse at 50% 0%,#2B2575 0%,#1D194C 45%,#0E0B2E 100%)' };
export const BX = 'rounded-2xl border border-line bg-surface p-5 shadow-card';
export const GB = 'rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:bg-soft';
export const BB = 'rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition active:scale-95';

// Icono blanco sobre un cuadrado de color
export const BIc = ({ c, children }) => (
  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: c }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  </span>
);
// Icono de trazo (18 px) con cualquier contenido SVG
export const Ico = ({ children, className = 'text-muted', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>{children}</svg>
);

export const P = {
  cal: <><rect x="4" y="5" width="16" height="16" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></>,
  wa: <><path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.2A8 8 0 1 1 21 12z" /><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2-1.8-1-.8.7a3.5 3.5 0 0 1-1.6-1.6l.7-.8-1-1.8z" /></>,
  sms: <><rect x="3" y="4" width="18" height="12" rx="3" /><path d="M8 20l3-4M8 9h8M8 12h5" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m3 7 9 6 9-6" /></>,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 21a2 2 0 0 0 4 0" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M21 19a4.5 4.5 0 0 0-5-4" /></>,
  card: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 11h18" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  bars: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  link: <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />,
  bank: <path d="M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" />,
  phone: <><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></>,
  repeat: <path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" />,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  shop: <><path d="M4 9l1-5h14l1 5M5 9v11h14V9" /><path d="M9 20v-6h6v6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  noPin: <path d="M3 3l18 18M10.6 6.2A7 7 0 0 1 19 12c0 2-1 4.2-2.6 6M7.2 7.2A7 7 0 0 0 5 12c0 4.5 7 10 7 10s1.4-1.1 2.9-2.8" />,
  logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  bio: <path d="M12 11a3 3 0 0 1 3 3c0 3-1 5-2 7M9 14c0 3-1 5-2 6M12 7a7 7 0 0 1 7 7c0 2 0 3-1 5M5 14a7 7 0 0 1 2-5" />,
};

// Canales de recordatorio (inicio y Funciones)
export const CHN = [
  ['WhatsApp', '#1FA855', P.wa, 'Desde tu propio número', 'Confirmaciones y recordatorios con los datos de la cita, la ubicación y un enlace para confirmar o cancelar con un clic.',
    <div key="w" className="rounded-2xl rounded-tl-sm p-3 text-sm" style={{ background: '#DCF8C6', color: '#111' }}>Hola Lucía 👋 tu cita en <b>Atelier Lumen</b> es mañana a las 10:30 con Valeria. ¿Confirmas?</div>],
  ['SMS', '#4233CE', P.sms, 'Llega aunque no haya internet', 'Un mensaje corto y claro para quienes no usan WhatsApp. Ideal como segundo recordatorio.',
    <div key="s" className="rounded-2xl rounded-tl-sm p-3 text-sm" style={{ background: '#E6E8F4', color: '#1D194C' }}>Atelier Lumen: recordatorio de tu cita de Corte y peinado mañana a las 10:30.</div>],
  ['Correo', '#E8742C', P.mail, 'Con los colores de tu negocio', 'Un correo con tu logo, el detalle de la cita y un diseño que tú eliges y personalizas.',
    <div key="c" className="overflow-hidden rounded-2xl text-sm" style={{ background: '#fff', color: '#1D194C', border: '1px solid #E6E8F4' }}><div style={{ background: '#4233CE', color: '#fff', padding: '8px 12px', fontWeight: 700 }}>Atelier Lumen</div><div style={{ padding: '10px 12px' }}>Tu cita está confirmada: martes, 10:30.</div></div>],
];

export const NOTIF = [
  ['Cita agendada', 'Mensaje inicial cuando se reserva, con servicio, profesional, fecha y lugar.'],
  ['Primer recordatorio', '1 a 3 días antes, para que el cliente no lo olvide.'],
  ['Segundo recordatorio', 'Unas horas antes, con la hora y el enlace para confirmar.'],
  ['Cita modificada', 'Avisa si cambia la fecha, la hora o el profesional.'],
  ['Cita cancelada', 'Informa que el horario quedó libre.'],
  ['Un día después', 'Agradecimiento y pedido de calificación.'],
  ['Confirmar con un clic', 'Enlace en el mensaje para confirmar o cancelar.'],
  ['Cancelación automática', 'Libera la agenda si el cliente no confirma a tiempo.'],
];

// Portada oscura de las páginas informativas
export function PageHero({ badge, a, b, sub, children }) {
  return (
    <section className="relative overflow-hidden text-white" style={HERO_BG}>
      <Navbar dark />
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-12 text-center sm:pt-16">
        <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">{badge}</span>
        <h1 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl sm:leading-[1.08]">{a}<br /><span className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">{b}</span></h1>
        <p className="mx-auto mt-5 max-w-xl text-white/70">{sub}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </section>
  );
}
export const heroBtn = 'rounded-full bg-white px-7 py-3 font-semibold text-navy transition active:scale-95';
export const heroBtn2 = 'rounded-full border border-white/30 px-7 py-3 font-semibold text-white transition hover:bg-white/10';

export function CtaBand() {
  return (
    <section className="mx-auto max-w-4xl px-4 pb-16 text-center">
      <h2 className="text-2xl font-bold tracking-tight">Empieza hoy</h2>
      <p className="mt-2 text-muted">Crea tu cuenta gratis y prueba Turnia con tu negocio.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/acceso?tab=reg&role=business&skip=1" className={`${BB} px-7 py-3 text-base`}>Registrar mi negocio</Link>
        <Link to="/acceso?tab=reg&role=client&skip=1" className={`${GB} px-7 py-3 text-base`}>Crear cuenta de cliente</Link>
      </div>
    </section>
  );
}

// Nombres que flotan en la portada del inicio
const FLOAT = [
  ['Valeria', 'Estilista', '4,9', '#35C7D6', 'left-[5%] top-[30%]', '-3deg', '6s', '0s', ''],
  ['Camila', 'Colorista', '4,8', '#FF7A8A', 'right-[5%] top-[40%]', '3deg', '7s', '.8s', ''],
  ['Dra. Paula', 'Odontóloga', '5,0', '#7C8CF8', 'left-[9%] top-[50%]', '2deg', '6.5s', '1.6s', 'xl:flex'],
  ['Tomás', 'Fisioterapeuta', '4,9', '#F2A65A', 'right-[9%] top-[22%]', '-2deg', '7.5s', '.4s', 'xl:flex'],
];
export function HeroFloat() {
  return FLOAT.map(([n, r, v, c, pos, rot, dur, dl, xl]) => (
    <span key={n} className={`flt absolute ${pos} hidden ${xl || 'lg:flex'} items-center gap-2 rounded-2xl bg-white/10 py-1.5 pl-1.5 pr-3 text-left shadow-xl backdrop-blur`} style={{ '--fr': rot, '--fd': dur, '--fdl': dl }} aria-hidden="true">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-xs font-bold text-navy" style={{ background: c }}>{initials(n.replace(/^Dra?\. /, ''))}</span>
      <span className="leading-tight">
        <span className="block text-xs font-semibold text-white">{n} <span className="font-normal text-white/60">{r}</span></span>
        <span className="mt-0.5 flex items-center gap-1"><StarsBar value={v} off="text-white/30" /><span className="text-[11px] font-semibold text-white">{v}</span></span>
      </span>
    </span>
  ));
}

// Precios: "Gratis", descuentos con precio tachado y borde naranja
export const pT = (p, cur) => (p > 0 ? money(p, cur) : 'Gratis');
export const hasDc = (s) => s.finalPrice < s.price;
export const dcTag = (s, cur) => (!hasDc(s) ? '' : s.discountType === 'amt' ? `−${money(s.price - s.finalPrice, cur)}` : `−${Math.round(s.discountPct)} %`);
export const DCL = 'border-l-4 !border-l-[#E8742C]';
export function PriceH({ s, cur }) {
  if (!hasDc(s)) return <>{pT(s.price, cur)}</>;
  return (
    <span className="inline-flex flex-col items-end leading-tight">
      <s className="text-[11px] font-normal text-muted" aria-label={`Precio normal ${pT(s.price, cur)}`}>{pT(s.price, cur)}</s>
      <span className="font-semibold">{pT(s.finalPrice, cur)}</span>
    </span>
  );
}

// Redes sociales
export const SOCN = [['ig', 'Instagram', 'instagram.com/'], ['fb', 'Facebook', 'facebook.com/'], ['tt', 'TikTok', 'tiktok.com/@'], ['x', 'X (Twitter)', 'x.com/'], ['yt', 'YouTube', 'youtube.com/@'], ['wa', 'WhatsApp (número)', 'wa.me/'], ['li', 'LinkedIn', 'linkedin.com/company/']];
export const okUrl = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
// '' si está vacío, null si no es válido
export function socUrl(k, v) {
  v = String(v || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return okUrl(v) ? v : null;
  const s = SOCN.find((x) => x[0] === k);
  const h = v.replace(/^@/, '');
  if (k === 'wa') return /^\d{7,15}$/.test(h.replace(/[\s()+-]/g, '')) ? `https://wa.me/${h.replace(/[\s()+-]/g, '')}` : null;
  return /^[\w.-]{1,60}$/.test(h) && s ? `https://${s[2]}${h}` : null;
}

// Foto tomada del correo: avatar con las iniciales y un color derivado del correo
export function mailAv(e, n) {
  let h = 0;
  for (const ch of e) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const t = initials(n || e).replace(/[<>&"]/g, '');
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="hsl(${h},55%,40%)"/><text x="48" y="61" font-size="38" font-family="sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${t}</text></svg>`);
}

// Avatar del negocio con su degradado
export const BizAv = ({ b, size = 'h-14 w-14 text-lg' }) => (
  <span className={`grid ${size} shrink-0 place-items-center rounded-full font-bold text-white`} style={{ background: `linear-gradient(135deg,${b.colors[0]},${b.colors[1]})` }}>{initials(b.name)}</span>
);
