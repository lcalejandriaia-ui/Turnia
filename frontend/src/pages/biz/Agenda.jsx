// Agenda completa (v6): resumen, vista por profesional (normal o grande) o lista por hora,
// búsqueda, filtro por profesional y encabezado fijo al desplazarse
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { Avatar, BackTop, Badge, Empty, Spinner } from '../../components/ui.jsx';
import { STATUS, firstName, money } from '../../lib/format.js';
import { AppointmentModal } from './ApptModals.jsx';
import { AgendaGrid, BizHeader } from '../../components/biz-ops/AgendaParts.jsx';
import { CliLink, ProLink, Seg, endH, fmtH, isDeadA, tH, useBizDate, useDay } from '../../components/biz-ops/shared.jsx';
import { useBiz } from './BizLayout.jsx';

const AGV0 = { v: 'grid', z: 'n', pr: [], q: '' };
let AGV = AGV0; // se conserva al ir y volver de la sección, como en el prototipo

export default function Agenda() {
  const { toast } = useApp();
  const { cur } = useBiz();
  const nav = useNavigate();
  const [date, setDate] = useBizDate();
  const [d, load] = useDay(date, toast);
  const [V, setV0] = useState(AGV);
  const setV = (x) => { AGV = { ...V, ...x }; setV0(AGV); };
  const [open, setOpen] = useState(null);

  const header = (
    <>
      <BackTop label="Mi panel" onClick={() => { nav(`/negocio?d=${date}`); window.scrollTo(0, 0); }} />
      <BizHeader date={date} setDate={setDate} onSaved={load} />
    </>
  );
  if (!d) return <>{header}<Spinner /></>;

  const pr = V.pr.filter((id) => d.staff.some((s) => s.id === id));
  const P = d.staff.filter((s) => !pr.length || pr.includes(s.id));
  const L = d.appointments.filter((a) => P.some((p) => p.id === a.staffId));
  const live = L.filter((a) => !isDeadA(a));
  const sum = [
    ['Citas', L.length], ['Activas', live.length], ['Canceladas o no-show', L.length - live.length],
    ['Horario', L.length ? `${fmtH(Math.min(...L.map(tH)))} a ${fmtH(Math.max(...L.map(endH)))}` : 'Sin citas'],
    ['Ingresos previstos', money(live.reduce((q, a) => q + a.price, 0), cur)],
  ];
  const agPro = (id) => {
    if (!id) return setV({ pr: [] });
    let n = pr.includes(id) ? pr.filter((x) => x !== id) : [...pr, id];
    if (n.length === d.staff.length) n = [];
    setV({ pr: n });
  };

  let body;
  if (!d.appointments.length) body = <Empty>No hay citas este día. Usa + Nueva reserva para agendar una.</Empty>;
  else if (V.v === 'grid') body = <AgendaGrid appts={d.appointments} staff={P} date={date} px={V.z === 'g' ? 120 : 80} cw={V.z === 'g' ? 240 : 180} q={V.q} maxH="calc(100vh - 7rem)" onOpen={setOpen} onMoved={load} back="Agenda" />;
  else {
    const q = V.q.trim().toLowerCase();
    const LL = L.filter((a) => !q || `${a.clientName} ${a.serviceName}`.toLowerCase().includes(q)).sort((x, y) => x.time.localeCompare(y.time) || x.staffId - y.staffId);
    if (!LL.length) body = <Empty>Ninguna cita coincide con la búsqueda.</Empty>;
    else {
      const g = {};
      LL.forEach((a) => { const h = Math.floor(tH(a)); (g[h] ||= []).push(a); });
      body = Object.keys(g).sort((a, b) => a - b).map((h) => (
        <section key={h} className="mb-5" aria-label={`Citas de las ${h}:00`}>
          <h3 className="sticky top-16 z-[1] mb-2 flex items-center gap-2 bg-canvas py-1.5 text-sm font-semibold"><span className="rounded-full bg-brand px-3 py-0.5 text-xs text-white">{h}:00</span><span className="font-normal text-muted">{g[h].length} {g[h].length === 1 ? 'cita' : 'citas'}</span></h3>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            {g[h].map((a) => {
              const dead = isDeadA(a);
              return (
                <div key={a.id} className={`flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-0 ${dead ? 'opacity-60' : ''}`} style={{ borderLeft: `3px solid ${(STATUS[a.status] || STATUS.confirmada)[1]}` }}>
                  <span className="w-28 shrink-0 text-sm font-semibold tabular-nums">{fmtH(tH(a))} a {fmtH(endH(a))}</span>
                  <span className="min-w-0 flex-1 basis-40"><span className={`block truncate text-sm ${dead ? 'line-through' : ''}`}><CliLink id={a.clientId} name={a.clientName} /></span><span className="block truncate text-xs text-muted">{a.serviceName}</span></span>
                  <span className="flex items-center gap-2 text-sm sm:w-44"><Avatar name={a.staffName.replace(/^(Dra?|Lic|Psic|Nut)\. /, '')} size="h-6 w-6" /><ProLink id={a.staffId} name={a.staffName} back="Agenda" /></span>
                  <Badge status={a.status} />
                  <button onClick={() => setOpen(a.id)} className="text-sm font-medium text-bt hover:underline">Ver</button>
                </div>
              );
            })}
          </div>
        </section>
      ));
    }
  }

  return (
    <>
      {header}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {sum.map(([l, v]) => <div key={l} className="card !p-4"><p className="text-xs text-muted">{l}</p><p className="mt-0.5 text-lg font-bold tracking-tight">{v}</p></div>)}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Seg items={[['grid', 'Por profesional'], ['list', 'Lista por hora']]} value={V.v} onChange={(v) => setV({ v })} label="Tipo de vista" />
        {V.v === 'grid' && <Seg items={[['n', 'Normal'], ['g', 'Grande']]} value={V.z} onChange={(z) => setV({ z })} label="Tamaño de la agenda" />}
        <label className="min-w-[12rem] flex-1 sm:max-w-xs"><span className="sr-only">Buscar cliente o servicio</span><input type="search" value={V.q} onChange={(e) => setV({ q: e.target.value })} placeholder="Buscar cliente o servicio" className="field" /></label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar por profesional">
        {[{ id: 0, name: 'Todos' }, ...d.staff].map((p) => {
          const on = p.id ? pr.includes(p.id) : !pr.length;
          return (
            <button key={p.id} onClick={() => agPro(p.id)} aria-pressed={on} className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition ${on ? 'border-brand bg-soft font-semibold' : 'border-line hover:border-accent'}`}>
              {p.id ? <Avatar name={p.name.replace(/^(Dra?|Lic|Psic|Nut)\. /, '')} size="h-7 w-7" /> : <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-navy">★</span>}
              {p.id ? <>{firstName(p.name)} <span className="text-xs font-normal text-muted">{d.appointments.filter((a) => a.staffId === p.id && !isDeadA(a)).length}</span></> : 'Todos'}
            </button>
          );
        })}
      </div>
      <div className="mt-4">{body}</div>
      {open && <AppointmentModal id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </>
  );
}
