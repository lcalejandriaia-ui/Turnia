// Catálogo: formulario Nuevo / Editar servicio (v6) con categoría desplegable y descuento
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Avatar, Modal } from '../ui.jsx';
import { CURRENCIES, money, toBase } from '../../lib/format.js';

// Utilidades de precio con descuento (montos en USD)
export const dcOf = (s) => {
  const p = s.price || 0;
  if (s.discountAmt > 0) return Math.round(Math.min(s.discountAmt, p) * 100) / 100;
  if (s.discountPct > 0) return Math.round(((p * Math.min(s.discountPct, 100)) / 100) * 100) / 100;
  return 0;
};
export const hasDc = (s) => dcOf(s) > 0;
export const pT = (p, cur) => (p > 0 ? money(p, cur) : 'Gratis');
export const dcTag = (s, cur) => (!hasDc(s) ? '' : s.discountAmt > 0 ? `−${money(dcOf(s), cur)}` : `−${Math.round(s.discountPct)} %`);
export const PriceH = ({ s, cur }) => {
  const f = Math.max(0, Math.round((s.price - dcOf(s)) * 100) / 100);
  return hasDc(s) ? (
    <span className="inline-flex flex-col items-end leading-tight">
      <s className="text-[11px] font-normal text-muted" aria-label={`Precio normal ${pT(s.price, cur)}`}>{pT(s.price, cur)}</s>
      <span className="font-semibold">{pT(f, cur)}</span>
    </span>
  ) : pT(s.price, cur);
};

const NEW = '__new';

// Desplegable real de categorías con "+ Nueva categoría"
function CatSelect({ cats, value, onChange }) {
  const L = cats.slice();
  const [mode, setMode] = useState(value && !L.includes(value) ? NEW : value);
  const inp = useRef(null);
  if (value && !L.includes(value) && mode !== NEW) L.push(value);
  return (
    <>
      <select id="ncs" className="field" value={mode} onChange={(e) => {
        const v = e.target.value;
        setMode(v);
        if (v === NEW) { onChange(''); setTimeout(() => inp.current?.focus(), 30); } else onChange(v);
      }}>
        <option value="">Elige una categoría</option>
        {L.map((c) => <option key={c} value={c}>{c}</option>)}
        <option value={NEW}>+ Nueva categoría</option>
      </select>
      {mode === NEW && <input ref={inp} maxLength={40} value={value} onChange={(e) => onChange(e.target.value)} className="field mt-2" placeholder="Nombre de la nueva categoría" aria-label="Nombre de la nueva categoría" />}
    </>
  );
}

export default function ServiceForm({ cat, svc, cur, onClose, onSaved }) {
  const { toast, confirm } = useApp();
  const [sym, rate, dec] = CURRENCIES[cur] || CURRENCIES.USD;
  const cv = (x) => +(x * rate).toFixed(dec);
  const team = cat.staff; // solo profesionales activos
  const initStaff = svc?.staffIds?.length ? svc.staffIds.filter((id) => team.some((p) => p.id === id)) : team.map((p) => p.id);
  const [f, setF] = useState(() => (svc
    ? {
      name: svc.name, category: svc.category, durationMin: svc.durationMin, bufferMin: svc.bufferMin ?? 0, price: cv(svc.price), description: svc.description || '',
      dt: svc.discountAmt > 0 ? 'amt' : 'pct', dv: svc.discountAmt > 0 ? cv(svc.discountAmt) : svc.discountPct > 0 ? svc.discountPct : '', dd: svc.discountNote || '',
      online: svc.online !== false, staffIds: initStaff,
    }
    : { name: '', category: '', durationMin: 45, bufferMin: 10, price: '', description: '', dt: 'pct', dv: '', dd: '', online: true, staffIds: initStaff }));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(''); };
  const first = useRef(null);
  useEffect(() => { first.current?.focus(); }, []);

  // Vista previa del precio final
  let prev = '';
  if (f.price !== '' && +f.price >= 0) {
    const p = toBase(+f.price, cur);
    const v = +(f.dv || 0);
    const x = f.dt === 'amt' ? Math.min(toBase(v, cur), p) : (p * Math.min(v, 100)) / 100;
    const fin = Math.max(0, p - x);
    prev = p === 0 ? 'Con precio 0 se mostrará como "Gratis".' : v > 0 ? `Precio final: ${pT(Math.round(fin * 100) / 100, cur)} (antes ${money(p, cur)}).` : `Se mostrará como ${money(p, cur)}.`;
  }

  const read = () => {
    const n = f.name.trim();
    if (!n) return setErr('Escribe el nombre del servicio');
    if (!(+f.durationMin >= 5)) return setErr('La duración debe ser de al menos 5 minutos');
    if (f.price === '' || !(+f.price >= 0)) return setErr('Escribe un precio válido (con 0 se muestra "Gratis")');
    const p = Math.round(toBase(+f.price, cur) * 100) / 100;
    let discountPct = null;
    let discountAmt = null;
    if (String(f.dv) !== '') {
      const x = +f.dv;
      if (!(x > 0)) return setErr('El descuento debe ser mayor que 0');
      if (f.dt === 'pct' && x > 100) return setErr('El porcentaje no puede superar 100');
      const xb = f.dt === 'amt' ? Math.round(toBase(x, cur) * 100) / 100 : x;
      if (p === 0) return setErr('Un servicio gratis no puede tener descuento');
      if (f.dt === 'amt' && xb > p) return setErr('El descuento no puede ser mayor que el precio');
      if (f.dt === 'amt') discountAmt = xb; else discountPct = xb;
    } else if (f.dd.trim()) return setErr('Escribe el valor del descuento o borra su descripción');
    if (!f.staffIds.length) return setErr('Elige al menos un profesional');
    return {
      name: n, category: f.category.trim() || 'General', durationMin: Math.round(+f.durationMin), bufferMin: Math.round(+f.bufferMin) || 0, price: p,
      discountPct, discountAmt, discountNote: discountPct || discountAmt ? f.dd.trim().slice(0, 60) : '', description: f.description.trim(), online: f.online, staffIds: f.staffIds,
    };
  };

  const save = async () => {
    const body = read();
    if (!body) return;
    if (svc && !(await confirm('Guardar cambios del servicio', `Se actualizará "${body.name}" en tu catálogo y en las reservas en línea.`, { ok: 'Sí, guardar', neutral: true }))) return;
    setBusy(true);
    try {
      if (svc) await api.patch(`/biz/services/${svc.id}`, body);
      else await api.post('/biz/services', body);
      toast(svc ? `Servicio actualizado: ${body.name}` : `Servicio añadido: ${body.name}`);
      onSaved();
      onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">{svc ? 'Editar servicio' : 'Nuevo servicio'}</h2>
      <p className="text-sm text-muted">{svc ? 'Los cambios se aplican en tu página y en las reservas.' : 'Aparecerá en tu página y en el flujo de reserva.'}</p>
      <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        <div><label className="label" htmlFor="ns">Nombre del servicio</label><input ref={first} id="ns" className="field" placeholder="Ej. Tratamiento capilar" value={f.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="ncs">Categoría</label><CatSelect cats={cat.categories.map((k) => k.name)} value={f.category} onChange={(v) => { setF({ ...f, category: v }); setErr(''); }} /></div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="label" htmlFor="nd">Duración (min)</label><input id="nd" type="number" min="5" step="5" className="field" value={f.durationMin} onChange={set('durationMin')} /></div>
          <div><label className="label" htmlFor="nb">Descanso (min)</label><input id="nb" type="number" min="0" step="5" className="field" value={f.bufferMin} onChange={set('bufferMin')} /></div>
          <div><label className="label" htmlFor="np">Precio ({sym})</label><input id="np" type="number" min="0" step="any" className="field" placeholder="0" value={f.price} onChange={set('price')} /></div>
        </div>
        <p className="-mt-1 min-h-4 text-xs text-muted" aria-live="polite">{prev}</p>
        <div className="rounded-2xl border-2 p-4" style={{ background: 'rgba(232,116,44,.12)', borderColor: 'rgba(232,116,44,.55)' }}>
          <p className="flex items-center gap-2 text-sm font-semibold"><span className="grid h-6 w-6 place-items-center rounded-full text-xs font-bold text-white" style={{ background: '#C2410C' }} aria-hidden="true">%</span>Descuento (opcional)</p>
          <p className="text-xs text-muted">Se muestra el precio normal tachado y el precio con descuento, con una línea lateral en el servicio.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="dct">Tipo</label><select id="dct" className="field" value={f.dt} onChange={set('dt')}><option value="pct">Porcentaje (%)</option><option value="amt">Monto fijo ({sym})</option></select></div>
            <div><label className="label" htmlFor="dcv">Valor</label><input id="dcv" type="number" min="0" step="any" className="field" placeholder="Ej. 15" value={f.dv} onChange={set('dv')} /></div>
          </div>
          <div className="mt-2"><label className="label" htmlFor="dcd">Descripción del descuento</label><input id="dcd" maxLength={60} className="field" placeholder="Ej. Promo de temporada" value={f.dd} onChange={set('dd')} /></div>
        </div>
        <div><label className="label" htmlFor="nx">Descripción (opcional)</label><textarea id="nx" rows={2} maxLength={300} className="field resize-none" placeholder="Qué incluye el servicio" value={f.description} onChange={set('description')} /></div>
        <div>
          <span className="label">Profesionales que lo realizan</span>
          <div className="flex flex-wrap gap-2">
            {team.map((p) => {
              const on = f.staffIds.includes(p.id);
              return <button key={p.id} type="button" aria-pressed={on} onClick={() => { setF({ ...f, staffIds: on ? f.staffIds.filter((x) => x !== p.id) : [...f.staffIds, p.id] }); setErr(''); }} className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition ${on ? 'border-brand bg-soft' : 'border-line'}`}><Avatar name={p.initials || p.name} size="h-7 w-7" />{p.name.split(' ')[0]}</button>;
            })}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.online} onChange={(e) => setF({ ...f, online: e.target.checked })} className="h-4 w-4 accent-[#4233CE]" />Visible en las reservas en línea</label>
      </div>
      <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-2 flex gap-2">
        <button onClick={onClose} className="flex-1 rounded-full border border-line py-2.5 font-medium transition hover:bg-soft">Cancelar</button>
        <button onClick={save} disabled={busy} className="flex-1 rounded-full bg-brand py-2.5 font-semibold text-white transition active:scale-95 disabled:opacity-60">{svc ? 'Guardar cambios' : 'Guardar servicio'}</button>
      </div>
    </Modal>
  );
}
