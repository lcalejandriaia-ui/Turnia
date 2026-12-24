// Utilidades del día a día del panel (v5/v6): tres estados de la cita, rango horario de la agenda,
// fecha compartida entre Mi panel y Agenda, enlaces a clientes y profesionales.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { Modal } from '../ui.jsx';
import { fromMin, toMin, todayIso } from '../../lib/format.js';

export const ESTM = {
  confirmada: ['Confirmada', 'var(--bt)', 'rgba(66,51,206,.12)'],
  proceso: ['En proceso', 'var(--wt)', 'rgba(245,158,11,.14)'],
  cancelada: ['Cancelada', 'var(--badt)', 'rgba(239,68,68,.12)'],
};
export const ATT = {
  asistio: ['Asistió', 'var(--okt)', 'rgba(16,185,129,.14)'],
  noshow: ['No-show', 'var(--badt)', 'rgba(239,68,68,.12)'],
  noasistio: ['No asistió', 'var(--wt)', 'rgba(245,158,11,.14)'],
};
export const PYS = {
  pagada: ['Pagada', 'var(--okt)', 'rgba(16,185,129,.14)'],
  nopagada: ['No pagada', 'var(--wt)', 'rgba(245,158,11,.14)'],
};
export const MAPS = { state: ESTM, attendance: ATT, payState: PYS };
export const CH = { email: 'Correo', sms: 'SMS', wa: 'WhatsApp' };

export const BadgeM = ({ m, k }) =>
  k && m[k] ? (
    <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium" style={{ color: m[k][1], background: m[k][2] }}>{m[k][0]}</span>
  ) : (
    <span className="text-xs text-muted">Sin registrar</span>
  );

// Mismas reglas que el servidor (stErr), para avisar sin esperar la respuesta
export function stErr(a, f, v) {
  if (f !== 'state' && a.state === 'cancelada') return 'La cita está cancelada: no se puede registrar asistencia ni pago.';
  if (f === 'attendance' && v && a.date > todayIso()) return 'Aún no es el día de la cita: la asistencia se registra el mismo día o después.';
  if (f === 'attendance' && (v === 'noshow' || v === 'noasistio') && a.payState === 'pagada') return 'Esta cita está pagada. Cambia el pago a "No pagada" antes de marcar que el cliente no asistió.';
  if (f === 'payState' && v === 'pagada' && (a.attendance === 'noshow' || a.attendance === 'noasistio')) return 'No se puede marcar como pagada una cita a la que el cliente no asistió.';
  return '';
}

// Horas en número (9.5 = 9:30) y formato "9:30"
export const tH = (a) => toMin(a.time) / 60;
export const fmtH = (h) => fromMin(Math.round(h * 60));
export const endH = (a) => tH(a) + a.durationMin / 60;
// v6: rango horario real del día (9 a 18, ampliado si hay citas antes o después)
export const agRange = (L) => {
  let a = 9, b = 18;
  L.forEach((x) => { a = Math.min(a, Math.floor(tH(x))); b = Math.max(b, Math.ceil(endH(x))); });
  return [Math.max(a, 0), Math.min(b, 24)];
};
export const agH = (L) => { const [a, b] = agRange(L); return b - a; };
export const isDeadA = (a) => ['cancelada', 'noshow', 'noasistio'].includes(a.status);

// Indicadores del día con los tres estados
export function dayKpis(d) {
  const L = d.appointments;
  const live = L.filter((a) => !isDeadA(a));
  const paid = L.filter((a) => a.payState === 'pagada' && a.state !== 'cancelada');
  const att = L.filter((a) => a.attendance === 'asistio' && a.state !== 'cancelada');
  const occ = d.staff.length ? Math.round((live.reduce((s, a) => s + a.durationMin, 0) / 60 / (d.staff.length * agH(L))) * 100) : 0;
  return { L, live, paid, att, ns: L.filter((a) => a.attendance === 'noshow'), na: L.filter((a) => a.attendance === 'noasistio'), rev: paid.reduce((s, a) => s + a.price, 0), occ };
}

// Fecha del panel compartida entre Mi panel y Agenda (?d=YYYY-MM-DD)
const KEY = 'turnia-bd';
export function useBizDate() {
  const [sp, setSp] = useSearchParams();
  let saved = null;
  try { saved = sessionStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
  const date = sp.get('d') || sp.get('fecha') || saved || todayIso();
  const setDate = useCallback((d) => {
    try { sessionStorage.setItem(KEY, d); } catch { /* */ }
    setSp((p) => { const n = new URLSearchParams(p); n.set('d', d); n.delete('fecha'); return n; }, { replace: true });
  }, [setSp]);
  return [date, setDate, sp, setSp];
}
export const rememberDate = (d) => { try { sessionStorage.setItem(KEY, d); } catch { /* */ } };

export function useDay(date, toast) {
  const [d, setD] = useState(null);
  const load = useCallback(() => api.get(`/biz/agenda?date=${date}`).then(setD).catch((e) => toast?.(e.message)), [date]); // eslint-disable-line
  useEffect(() => { setD(null); load(); }, [load]);
  return [d, load];
}

// Enlaces: el profesional y el cliente recuerdan de dónde vienes (goPro/proBack, goCli/cliBack)
export function useGo() {
  const nav = useNavigate();
  return {
    pro: (id, back) => nav(`/negocio/profesionales/${id}`, { state: back ? { back } : undefined }),
    cli: (id, back = 'Volver') => nav(`/negocio/clientes/${id}`, { state: back ? { back } : undefined }),
  };
}
export function ProLink({ id, name, back, className = 'text-left hover:underline' }) {
  const go = useGo();
  if (!id) return name || '';
  return <button onClick={() => go.pro(id, back)} title={`Ver el historial de ${name}`} className={className}>{name}</button>;
}
export function CliLink({ id, name, back, className = 'text-left font-medium hover:underline', onBefore }) {
  const go = useGo();
  if (!id) return name || '';
  return <button onClick={() => { onBefore?.(); go.cli(id, back); }} title={`Ver los datos de ${name}`} className={className}>{name}</button>;
}

// Botones segmentados (pestañas redondas)
export function Seg({ items, value, onChange, label }) {
  return (
    <div className="flex gap-1 rounded-full border border-line bg-soft p-1" role="group" aria-label={label}>
      {items.map(([k, l]) => (
        <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${value === k ? 'bg-brand text-white' : 'text-muted hover:text-ink'}`}>{l}</button>
      ))}
    </div>
  );
}

// Campos de filtros (para el panel plegable Filters de ui.jsx)
export const FSel = ({ id, label, value, onChange, opts }) => (
  <div><label className="label" htmlFor={id}>{label}</label>
    <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  </div>
);
export const FIn = ({ id, label, value, onChange, type = 'text', placeholder, wide }) => (
  <div className={wide ? 'sm:col-span-2' : ''}><label className="label" htmlFor={id}>{label}</label>
    <input id={id} type={type} className="field" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  </div>
);
export const optsOf = (m) => [['', 'Todos'], ...Object.entries(m).map(([k, v]) => [k, v[0]])];

// Aviso simple (infoM)
export const InfoModal = ({ title, message, onClose }) => (
  <Modal onClose={onClose}>
    <h2 className="text-xl font-bold tracking-tight">{title}</h2>
    <p className="mt-2 text-sm text-muted">{message}</p>
    <button onClick={onClose} className="btn-primary mt-6 w-full">Entendido</button>
  </Modal>
);

export const ExtIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8M18 14v6H4V6h6" /></svg>
);
