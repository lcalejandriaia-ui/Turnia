// Calendarios del panel: el desplegable de la cabecera (calendar) y el de fechas con disponibilidad (dfCal)
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { api, qs } from '../../lib/api.js';
import { addDays, dLong, dShort, iso, parseIso, todayIso } from '../../lib/format.js';

const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const cellsOf = (y, m) => {
  const f = (new Date(y, m, 1).getDay() + 6) % 7;
  const n = new Date(y, m + 1, 0).getDate();
  return [...Array(f).fill(0), ...Array.from({ length: n }, (_, i) => i + 1)];
};
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' });
const CalIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-bt"><path d="M4 5h16v16H4zM8 3v4M16 3v4M4 10h16" /></svg>
);

// Desplegable de la cabecera: días con citas marcados con un punto
export function DayPicker({ date, onPick, onClose }) {
  const d0 = parseIso(date);
  const [ym, setYm] = useState([d0.getFullYear(), d0.getMonth()]);
  const [days, setDays] = useState([]);
  const ref = useRef();
  useEffect(() => { api.get(`/biz/agenda/month?year=${ym[0]}&month=${ym[1]}`).then(setDays).catch(() => setDays([])); }, [ym]);
  useEffect(() => {
    const out = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest('[data-calbtn]')) onClose(); };
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', out);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', k); };
  }, [onClose]);
  const move = (k) => setYm(([y, m]) => { const n = new Date(y, m + k, 1); return [n.getFullYear(), n.getMonth()]; });
  const t = todayIso();
  return (
    <div ref={ref} className="pop absolute left-0 top-full z-40 mt-2 w-72 rounded-2xl border border-line bg-surface p-3 shadow-xl" role="dialog" aria-label="Elegir fecha">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => move(-1)} aria-label="Mes anterior" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft">‹</button>
        <p className="text-sm font-semibold">{monthName(...ym)}</p>
        <button onClick={() => move(1)} aria-label="Mes siguiente" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft">›</button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted">{WD.map((d) => <span key={d} className="py-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cellsOf(...ym).map((d, i) => {
          if (!d) return <span key={i} />;
          const v = iso(new Date(ym[0], ym[1], d));
          const has = days.includes(v);
          return (
            <button key={i} onClick={() => onPick(v)} aria-label={dShort(v)} aria-pressed={v === date} className={`relative rounded-xl py-2 text-sm transition ${v === date ? 'bg-brand text-white' : v === t ? 'border border-accent hover:bg-soft' : 'hover:bg-soft'}`}>
              {d}{has && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
            </button>
          );
        })}
      </div>
      <button onClick={() => onPick(t)} className="mt-2 w-full rounded-xl py-2 text-sm font-medium text-bt hover:bg-soft">Ir a hoy</button>
    </div>
  );
}

// Disponibilidad de un rango de días para un profesional y una duración
export const fetchDays = (from, to, staffId, durationMin, ignore) =>
  api.get('/biz/agenda/days' + qs({ from, to, staffId, durationMin, ignore }));

// Campo "Fecha" con calendario de disponibilidad (fechas no disponibles en rojo)
export function AvailDate({ value, onChange, staffId, durationMin, ignore }) {
  const { toast } = useApp();
  const [open, setOpen] = useState(false);
  const [ym, setYm] = useState(() => { const d = parseIso(value); return [d.getFullYear(), d.getMonth()]; });
  const [days, setDays] = useState({});
  const [msg, setMsg] = useState('');
  const [cur, setCur] = useState(null);
  const first = useRef(null);
  const btn = useRef();

  // estado del día elegido
  useEffect(() => {
    if (!staffId) return;
    fetchDays(value, value, staffId, durationMin, ignore).then((r) => setCur(r[0] || null)).catch(() => setCur(null));
  }, [value, staffId, durationMin, ignore]);

  // dfChange: si el día elegido deja de estar disponible, salta a la próxima fecha libre
  useEffect(() => {
    if (!staffId) return;
    const key = `${staffId}-${durationMin}`;
    const initial = first.current === null || first.current === key;
    first.current = key;
    const from = value < todayIso() ? todayIso() : value;
    fetchDays(from, addDays(from, 180), staffId, durationMin, ignore).then((r) => {
      if (r[0]?.date === value && r[0].ok) return;
      const o = r.find((x) => x.ok);
      if (o && o.date !== value) { onChange(o.date); if (!initial) toast('Elegimos la próxima fecha disponible'); }
    }).catch(() => {});
  }, [staffId, durationMin]); // eslint-disable-line

  useEffect(() => {
    if (!open || !staffId) return;
    const from = iso(new Date(ym[0], ym[1], 1)), to = iso(new Date(ym[0], ym[1] + 1, 0));
    fetchDays(from, to, staffId, durationMin, ignore).then((r) => setDays(Object.fromEntries(r.map((x) => [x.date, x])))).catch(() => setDays({}));
  }, [open, ym, staffId, durationMin, ignore]);

  const tog = () => { setMsg(''); if (!open) { const d = parseIso(value); setYm([d.getFullYear(), d.getMonth()]); } setOpen(!open); };
  const t0 = new Date();
  const canPrev = ym[0] > t0.getFullYear() || (ym[0] === t0.getFullYear() && ym[1] > t0.getMonth());
  const move = (k) => { setMsg(''); setYm(([y, m]) => { const n = new Date(y, m + k, 1); return [n.getFullYear(), n.getMonth()]; }); };
  const pick = (v) => {
    const s = days[v];
    if (!s || !s.ok) return setMsg(`Las fechas en rojo no están disponibles. ${dShort(v)}: ${(s?.why || 'No disponible').toLowerCase()}.`);
    onChange(v); setOpen(false); setMsg(''); btn.current?.focus();
  };
  return (
    <div>
      <span className="label">Fecha</span>
      <button ref={btn} type="button" onClick={tog} aria-haspopup="dialog" aria-expanded={open} className="field flex items-center justify-between gap-2 text-left">
        <span>{dLong(value)}{cur && !cur.ok && <span className="ml-2 text-xs font-semibold text-bad">No disponible</span>}</span><CalIcon />
      </button>
      {open && (
        <div className="pop mt-2 rounded-2xl border border-line bg-surface p-3" role="dialog" aria-label="Elegir fecha">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => move(-1)} disabled={!canPrev} aria-label="Mes anterior" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft disabled:opacity-30">‹</button>
            <p className="text-sm font-semibold capitalize">{monthName(...ym)}</p>
            <button type="button" onClick={() => move(1)} aria-label="Mes siguiente" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft">›</button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted">{WD.map((d) => <span key={d} className="py-1">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cellsOf(...ym).map((d, i) => {
              if (!d) return <span key={i} />;
              const v = iso(new Date(ym[0], ym[1], d));
              const s = days[v];
              const ok = s?.ok;
              const sel = v === value;
              return (
                <button key={i} type="button" onClick={() => pick(v)} aria-label={`${dShort(v)}${ok ? '' : ', no disponible'}`} aria-pressed={sel} className={`rounded-xl py-2 text-sm transition ${sel ? 'bg-brand text-white' : !s ? 'text-muted' : ok ? 'hover:bg-soft' : 'bg-bad/10 font-medium text-bad hover:bg-bad/20'}${s && !ok && v < todayIso() ? ' opacity-50' : ''}`}>{d}</button>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded border border-line" />Disponible</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-bad/30" />No disponible (en rojo)</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-brand" />Elegida</span>
          </p>
          {msg && <p role="alert" className="mt-2 rounded-xl bg-bad/10 p-2 text-xs font-medium text-bad">{msg}</p>}
        </div>
      )}
    </div>
  );
}
