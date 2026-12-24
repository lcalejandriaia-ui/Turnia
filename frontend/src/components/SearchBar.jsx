import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Ico, P } from './public/kit.jsx';
import { ZONES, addDays, dShort, parseIso, todayIso } from '../lib/format.js';

// Sugerencias del buscador (incluye clínicas y consultorios)
const SUG = ['Cabello', 'Uñas', 'Facial', 'Barbería', 'Masajes', 'Odontología', 'Medicina general', 'Fisioterapia', 'Psicología', 'Nutrición', 'Limpieza dental', 'Corte y peinado', 'Manicura semipermanente', 'Limpieza profunda', 'Balayage', 'Pedicura spa'];
export const TM = { am: ['Mañana', 9, 12], pm: ['Tarde', 12, 16], late: ['Última hora', 16, 18] };
export const PERIODS = Object.fromEntries(Object.entries(TM).map(([k, v]) => [k, `${v[0]} (${v[1]}:00 a ${v[2]}:00)`]));
const itm = 'block w-full rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-soft';

// Buscador estilo Fresha: servicio, zona, fecha (calendario de 8 días) y franja horaria, con desplegables
export default function SearchBar({ light }) {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [q, setQ] = useState(sp.get('q') || '');
  const [zone, setZone] = useState(sp.get('zone') || '');
  const [date, setDate] = useState(sp.get('date') || '');
  const [tm, setTm] = useState(sp.get('period') || '');
  const [open, setOpen] = useState(null);
  const ref = useRef();
  const inp = useRef();

  useEffect(() => {
    const f = (e) => ref.current && !ref.current.contains(e.target) && setOpen(null);
    const k = (e) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('click', f);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', k); };
  }, []);

  const go = () => {
    setOpen(null);
    const p = new URLSearchParams(Object.entries({ q: q.trim(), zone, date, period: tm }).filter(([, v]) => v));
    nav(`/buscar?${p}`);
  };
  const days = Array.from({ length: 8 }, (_, i) => addDays(todayIso(), i));
  const di = days.indexOf(date);
  const vl = {
    l: zone ? `Zona ${zone}` : 'Ubicación actual',
    d: !date ? 'Cualquier fecha' : di === 0 ? 'Hoy' : di === 1 ? 'Mañana' : dShort(date),
    t: tm && TM[tm] ? TM[tm][0] : 'Cualquier hora',
  };
  const pick = (set, v) => { set(v); setOpen(null); };
  const ql = q.trim().toLowerCase();
  const sug = SUG.filter((x) => !ql || x.toLowerCase().includes(ql));

  const DROP = {
    s: (
      <>
        <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted">Tratamientos y servicios</p>
        <button type="button" role="option" aria-selected={!q} onClick={() => pick(setQ, '')} className={itm}>Todos los tratamientos y servicios</button>
        {sug.length ? sug.map((x) => <button type="button" role="option" aria-selected={q === x} key={x} onClick={() => pick(setQ, x)} className={itm}>{x}</button>)
          : <p className="px-3 py-3 text-sm text-muted">Sin sugerencias. Pulsa Buscar para probar con tu texto.</p>}
      </>
    ),
    l: (
      <>
        <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted">Ubicación</p>
        <button type="button" role="option" aria-selected={!zone} onClick={() => pick(setZone, '')} className={itm}>Ubicación actual</button>
        {ZONES.map((z) => <button type="button" role="option" aria-selected={zone === z} key={z} onClick={() => pick(setZone, z)} className={itm}>Zona {z}</button>)}
      </>
    ),
    d: (
      <>
        <button type="button" onClick={() => pick(setDate, '')} className={itm}>Cualquier fecha</button>
        <div className="grid grid-cols-4 gap-1 p-1">
          {days.map((d, i) => (
            <button type="button" key={d} onClick={() => pick(setDate, d)} aria-pressed={date === d} className={`rounded-xl py-2 text-center text-xs transition ${date === d ? 'bg-brand text-white' : 'hover:bg-soft'}`}>
              <span className="block">{i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : parseIso(d).toLocaleDateString('es', { weekday: 'short' })}</span>
              <span className="block text-base font-semibold">{parseIso(d).getDate()}</span>
            </button>
          ))}
        </div>
      </>
    ),
    t: (
      <>
        <button type="button" onClick={() => pick(setTm, '')} className={itm}>Cualquier hora</button>
        {Object.keys(TM).map((k) => <button type="button" key={k} onClick={() => pick(setTm, k)} className={itm}>{PERIODS[k]}</button>)}
      </>
    ),
  };
  const ICS = { l: P.pin, d: P.cal, t: P.clock };
  const seg = (k, w) => (
    <div className={`relative ${w}`}>
      {k === 's' ? (
        <div className={`flex items-center gap-2 rounded-full px-4 py-3 transition hover:bg-soft ${open === 's' ? 'bg-soft' : ''}`}>
          <Ico>{P.search}</Ico>
          <input ref={inp} value={q} onFocus={() => setOpen('s')} onChange={(e) => { setQ(e.target.value); setOpen('s'); }} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="Todos los tratamientos y servicios" aria-label="Tratamiento o servicio" autoComplete="off" className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-ink" />
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(open === k ? null : k)} aria-haspopup="listbox" aria-expanded={open === k} className={`flex w-full items-center gap-2 rounded-full px-4 py-3 text-left text-sm transition hover:bg-soft ${open === k ? 'bg-soft' : ''}`}>
          <Ico>{ICS[k]}</Ico><span className="truncate">{vl[k]}</span>
        </button>
      )}
      {open === k && (
        <div role="listbox" className="pop absolute left-0 top-full z-40 mt-2 max-h-72 w-full min-w-[16rem] overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-xl sm:w-80">{DROP[k]}</div>
      )}
    </div>
  );
  const dv = <span className="hidden h-6 w-px bg-line sm:block" />;
  return (
    <div ref={ref} role="search" className={`${light ? 'border border-line' : 'mt-8'} flex flex-col gap-1 rounded-3xl bg-surface p-2 text-left text-ink shadow-card sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:pl-2`}>
      {seg('s', 'sm:flex-[1.6]')}{dv}{seg('l', 'sm:flex-1')}{dv}{seg('d', 'sm:flex-1')}{dv}{seg('t', 'sm:flex-1')}
      <button type="button" onClick={go} className="rounded-full bg-brand px-8 py-3 font-semibold text-white transition active:scale-95 sm:ml-1">Buscar</button>
    </div>
  );
}
