// Profesionales (v5/v6): activos y eliminados, mosaico o lista, filtros, historial con tres estados,
// eliminar con motivo (y reasignación de citas próximas) y conclusión de calidad de los eliminados.
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Avatar, BackTop, Empty, Field, Filters, Modal, Spinner, Table, usePaged } from '../../components/ui.jsx';
import { dMid, endTime, hm, money, parseIso } from '../../lib/format.js';
import { useBiz } from './BizLayout.jsx';
import { AppointmentModal } from './ApptModals.jsx';
import StaffDelete from '../../components/biz-cfg/cat-StaffDelete.jsx';
import { ATT, BadgeM, CliLink, ESTM, FIn, FSel, InfoModal, PYS, Seg, optsOf } from '../../components/biz-ops/shared.jsx';

const nt = (v) => (v ? v.toFixed(1).replace('.', ',') : '-');
const av = (n) => n.replace(/^(Dra?|Lic|Psic|Nut)\. /, '');

export default function Professionals() {
  const { id } = useParams();
  return id ? <Detail id={+id} /> : <List />;
}

// Eliminar / restaurar compartidos por la lista y el detalle
function useProActions(reload) {
  const { confirm, toast } = useApp();
  const [del, setDel] = useState(null);
  const [info, setInfo] = useState(null);
  const ask = async (s) => {
    const r = await api.get('/biz/catalog').catch(() => null);
    if (r && r.staff.length <= 1) return setInfo({ title: 'No se puede eliminar', message: 'Debe quedar al menos un profesional en el equipo.' });
    setDel(s);
  };
  const restore = async (s) => {
    if (!(await confirm('Restaurar profesional', `${s.name} volverá al equipo y a la agenda.`, { ok: 'Sí, restaurar', neutral: true }))) return;
    try { await api.post(`/biz/staff/${s.id}/restore`); toast('Profesional restaurado'); reload(); } catch (e) { toast(e.message); }
  };
  const ui = (
    <>
      {del && <StaffDelete staff={del} onClose={() => setDel(null)} onDone={() => reload()} />}
      {info && <InfoModal {...info} onClose={() => setInfo(null)} />}
    </>
  );
  return { ask, restore, ui };
}

function List() {
  const { cur } = useBiz();
  const { toast } = useApp();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState(() => sessionStorage.getItem('turnia-prt') || 'act');
  const [view, setView] = useState(() => sessionStorage.getItem('turnia-prm') || 'grid');
  const empty = { q: '', u: '', r: '' };
  const [F, setF] = useState(empty);
  const [add, setAdd] = useState(false);
  const load = () => api.get('/biz/pros').then(setD).catch((e) => toast(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line
  useEffect(() => { try { sessionStorage.setItem('turnia-prt', tab); sessionStorage.setItem('turnia-prm', view); } catch { /* */ } }, [tab, view]);
  const { ask, restore, ui } = useProActions(load);
  const all = d?.staff || [];
  const act = all.filter((s) => !s.deleted), del = all.filter((s) => s.deleted);
  const q = F.q.trim().toLowerCase();
  const R = (tab === 'act' ? act : del).filter((s) => (!q || [s.name, s.role].some((v) => (v || '').toLowerCase().includes(q))) && (!F.u || (F.u === '1') === s.stats.upcoming > 0) && (!F.r || s.stats.rating >= +F.r));
  const { slice, pager } = usePaged(R);
  if (!d) return <Spinner />;
  const goPro = (s) => nav(`/negocio/profesionales/${s.id}`);
  const acts = (s) => (
    <span className="flex gap-3">
      <button onClick={() => goPro(s)} className="font-medium text-bt hover:underline">Ver historial</button>
      {tab === 'act' ? <button onClick={() => ask(s)} className="font-medium text-bad hover:underline">Eliminar</button> : <button onClick={() => restore(s)} className="font-medium text-bt hover:underline">Restaurar</button>}
    </span>
  );
  const set = (k) => (v) => setF({ ...F, [k]: v });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">Profesionales</h1><p className="text-sm text-muted">{act.length} activos, {del.length} eliminados. Toca un profesional para ver su historial.</p></div>
        <button onClick={() => setAdd(true)} className="btn-primary">+ Añadir profesional</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Seg items={[['act', `Profesionales (${act.length})`], ['del', `Eliminados (${del.length})`]]} value={tab} onChange={setTab} label="Profesionales activos o eliminados" />
        <Seg items={[['grid', 'Mosaico'], ['list', 'Lista']]} value={view} onChange={setView} label="Tipo de vista" />
      </div>
      <div className="mt-4">
        <Filters count={Object.keys(F).filter((k) => F[k]).length} onClear={() => setF(empty)}>
          <FIn id="prq" label="Buscar" value={F.q} onChange={set('q')} placeholder="Nombre o especialidad" wide />
          <FSel id="pru" label="Citas próximas" value={F.u} onChange={set('u')} opts={[['', 'Todos'], ['1', 'Con citas próximas'], ['0', 'Sin citas próximas']]} />
          <FSel id="prr" label="Nota mínima" value={F.r} onChange={set('r')} opts={[['', 'Todas'], ['4', '4 o más'], ['4.5', '4,5 o más']]} />
        </Filters>
        {R.length ? (
          <>
            {view === 'list' ? (
              <Table min="min-w-[820px]" head={['Profesional', 'Especialidad', 'Citas', 'Ingresos', 'Nota', 'Próximas', '']} rows={slice.map((s) => [
                <button key="n" onClick={() => goPro(s)} className="flex items-center gap-2 text-left font-medium hover:underline"><Avatar name={av(s.name)} />{s.name}</button>,
                s.role, s.stats.appointments, money(s.stats.revenue, cur), <span key="r"><span className="text-warn">★</span> {nt(s.stats.rating)}</span>, s.stats.upcoming, acts(s),
              ])} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {slice.map((s) => (
                  <article key={s.id} className="card">
                    <button onClick={() => goPro(s)} className="block w-full text-left transition hover:opacity-90">
                      <span className="flex items-center gap-3"><Avatar name={av(s.name)} size="h-12 w-12" /><span className="leading-tight"><span className="block font-semibold">{s.name}</span><span className="text-sm text-muted">{s.role}</span></span></span>
                      <span className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                        <span className="rounded-xl bg-soft p-2"><b className="block text-base">{s.stats.appointments}</b>Citas</span>
                        <span className="rounded-xl bg-soft p-2"><b className="block text-base">{money(s.stats.revenue, cur)}</b>Ingresos</span>
                        <span className="rounded-xl bg-soft p-2"><b className="block text-base"><span className="text-warn">★</span> {nt(s.stats.rating)}</b>Nota</span>
                      </span>
                    </button>
                    <div className="mt-3 border-t border-line pt-3 text-sm">{acts(s)}</div>
                  </article>
                ))}
              </div>
            )}
            {pager}
          </>
        ) : <Empty>{tab === 'act' ? 'No hay profesionales con esos filtros.' : 'No hay profesionales eliminados.'}</Empty>}
      </div>
      {tab === 'del' && del.length > 0 && <DelConcl list={del} team={d.teamRating} />}
      {ui}
      {add && <StaffForm onClose={() => setAdd(false)} onSaved={load} />}
    </>
  );
}

function StaffForm({ onClose, onSaved }) {
  const { toast } = useApp();
  const [f, setF] = useState({ name: '', role: '', email: '' });
  const [err, setErr] = useState('');
  const save = async () => {
    if (!f.name.trim()) return setErr('Escribe el nombre del profesional');
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr('El correo no es válido');
    try { const s = await api.post('/biz/staff', { name: f.name.trim(), role: f.role.trim() || 'Profesional', email: f.email.trim() }); toast(`Profesional añadido: ${s.name}`); onSaved(); onClose(); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">Nuevo profesional</h2>
      <p className="text-sm text-muted">Se añadirá a la agenda como una nueva columna.</p>
      <div className="mt-4 space-y-3">
        <Field label="Nombre completo" id="sn"><input id="sn" className="field" placeholder="Ej. Laura Méndez" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Especialidad" id="sr"><input id="sr" className="field" placeholder="Ej. Estilista, esteticista" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
        <Field label="Correo (opcional)" id="se"><input id="se" type="email" className="field" placeholder="nombre@correo.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      </div>
      <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-2 flex gap-2"><button onClick={onClose} className="btn-ghost flex-1">Cancelar</button><button onClick={save} className="btn-primary flex-1">Guardar profesional</button></div>
    </Modal>
  );
}

// proQual: conclusión de calidad a partir de las reseñas
const qt = (t) => String(t).replace(/[.!]+$/, '');
function proQual(s, team) {
  const R = s.reviews || [], n = R.length, avg = s.stats.rating || 0, att = s.stats.attended;
  const dist = [5, 4, 3, 2, 1].map((k) => R.filter((r) => r.stars === k).length);
  const pos = n ? Math.round((R.filter((r) => r.stars >= 4).length / n) * 100) : 0, neg = R.filter((r) => r.stars <= 2).length;
  const lv = !n ? ['Sin calificaciones', 'var(--muted)', 'rgba(120,126,170,.14)'] : avg >= 4.5 ? ['Excelente', 'var(--okt)', 'rgba(16,185,129,.14)'] : avg >= 4 ? ['Buena', 'var(--okt)', 'rgba(16,185,129,.14)'] : avg >= 3 ? ['Regular', 'var(--wt)', 'rgba(245,158,11,.14)'] : ['Baja', 'var(--badt)', 'rgba(239,68,68,.12)'];
  const best = R.slice().sort((a, b) => b.stars - a.stars || b.date.localeCompare(a.date))[0];
  const worst = R.slice().sort((a, b) => a.stars - b.stars || b.date.localeCompare(a.date))[0];
  const f1 = (x) => x.toFixed(1).replace('.', ',');
  const c = (x) => (x === 1 ? 'cita' : 'citas');
  const txt = !n ? (
    <>{s.name} atendió {att} {c(att)}, pero no recibió calificaciones de los clientes, así que no hay datos suficientes para valorar su calidad.</>
  ) : (
    <>
      {s.name} atendió <b>{att} {c(att)}</b> y recibió <b>{n} {n === 1 ? 'calificación' : 'calificaciones'}</b>, con una nota promedio de <b>{f1(avg)} sobre 5</b>; el {pos} % fueron positivas (4 o 5 estrellas){team ? ` y el equipo actual tiene ${f1(team)} de promedio` : ''}.{' '}
      {avg >= 4.5 ? <>Su calidad fue <b>excelente</b>: los clientes valoraron muy bien su trabajo. Si la salida no fue por desempeño, es un perfil recomendable para volver a contratar.</>
        : avg >= 4 ? <>Su calidad fue <b>buena</b>: la mayoría de las opiniones son positivas, con algunos detalles por mejorar.{neg ? ` Tuvo ${neg} ${neg === 1 ? 'calificación baja' : 'calificaciones bajas'}.` : ''}</>
          : avg >= 3 ? <>Su calidad fue <b>regular</b>: las opiniones están divididas y hubo quejas repetidas. Antes de recontratar, conviene revisar los comentarios.</>
            : <>Su calidad fue <b>baja</b>: las calificaciones confirman problemas en la atención. No se recomienda volver a contratar.</>}
      {best && best.stars >= 4 && best.comment ? ` Lo mejor valorado: “${qt(best.comment)}”.` : ''}
      {worst && worst.stars <= 3 && worst.comment ? ` Lo peor valorado: “${qt(worst.comment)}”.` : ''}
    </>
  );
  return { n, avg, att, dist, pos, lv, txt };
}

function DelConcl({ list, team }) {
  const nav = useNavigate();
  return (
    <section className="mt-10" aria-labelledby="dcT">
      <h2 id="dcT" className="text-lg font-bold tracking-tight">Conclusión de calidad de los profesionales eliminados</h2>
      <p className="text-sm text-muted">Basada en las calificaciones y reseñas que dejaron los clientes.</p>
      <div className="mt-4 space-y-4">
        {list.map((s) => {
          const Q = proQual(s, team), mx = Math.max(...Q.dist, 1);
          return (
            <article key={s.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3"><Avatar name={av(s.name)} size="h-12 w-12" /><div className="leading-tight"><button onClick={() => nav(`/negocio/profesionales/${s.id}`)} className="font-semibold hover:underline">{s.name}</button><p className="text-sm text-muted">{s.role}</p></div></div>
                <div className="text-right">
                  <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ color: Q.lv[1], background: Q.lv[2] }}>Calidad {Q.lv[0].toLowerCase()}</span>
                  {Q.n > 0 && <p className="mt-2 text-2xl font-bold tracking-tight"><span className="text-warn">★</span> {nt(Q.avg)}</p>}
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-soft p-3 text-sm"><span className="font-semibold">Motivo de la eliminación:</span> {s.deletedReason || <span className="text-muted">No se registró un motivo.</span>}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.4fr]">
                <div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <span className="rounded-xl bg-soft p-2"><b className="block text-base">{Q.att}</b>Citas atendidas</span>
                    <span className="rounded-xl bg-soft p-2"><b className="block text-base">{Q.n}</b>Reseñas</span>
                    <span className="rounded-xl bg-soft p-2"><b className="block text-base">{Q.pos} %</b>Positivas</span>
                  </div>
                  <ul className="mt-3 space-y-1" aria-label="Reparto de calificaciones">
                    {Q.dist.map((v, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-6 shrink-0 text-muted">{5 - i}★</span>
                        <span className="h-2 flex-1 rounded-full bg-line"><span className={`block h-2 rounded-full ${5 - i >= 4 ? 'bg-ok' : 5 - i === 3 ? 'bg-warn' : 'bg-bad'}`} style={{ width: `${(v / mx) * 100}%` }} /></span>
                        <span className="w-5 shrink-0 text-right">{v}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="rounded-xl border border-line p-3 text-sm leading-relaxed"><b>Conclusión.</b> {Q.txt}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Detail({ id }) {
  const { cur } = useBiz();
  const { toast } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const empty = { est: '', at: '', pg: '', sv: '', cl: '', from: '', to: '' };
  const [F, setF] = useState(empty);
  const load = () => api.get(`/biz/staff/${id}/history`).then(setD).catch((e) => toast(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  const { ask, restore, ui } = useProActions(load);
  const L = (d?.appointments || []).filter((a) => (!F.est || a.state === F.est) && (!F.at || (F.at === 'none' ? !a.attendance : a.attendance === F.at)) && (!F.pg || a.payState === F.pg) && (!F.sv || a.serviceName === F.sv) && (!F.cl || a.clientName.toLowerCase().includes(F.cl.toLowerCase())) && (!F.from || a.date >= F.from) && (!F.to || a.date <= F.to));
  const { slice, pager } = usePaged(L);
  if (!d) return <Spinner />;
  const s = d.staff;
  const back = loc.state?.back;
  const card = (l, v) => <div className="card"><p className="text-sm text-muted">{l}</p><p className="text-2xl font-bold tracking-tight">{v}</p></div>;
  const set = (k) => (v) => setF({ ...F, [k]: v });
  return (
    <>
      <BackTop label={back || 'Profesionales'} onClick={() => (back ? nav(-1) : nav('/negocio/profesionales'))} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Avatar name={av(s.name)} size="h-14 w-14" /><div><h1 className="text-2xl font-bold tracking-tight">{s.name}</h1><p className="text-sm text-muted">{s.role}{s.deleted ? ', eliminado del equipo' : ''}</p></div></div>
        {s.deleted ? <button onClick={() => restore(s)} className="btn-primary">Restaurar profesional</button> : <button onClick={() => ask(s)} className="btn-ghost text-bad">Eliminar profesional</button>}
      </div>
      {s.deleted && s.deletedReason && <p className="mt-4 rounded-xl bg-soft p-3 text-sm"><span className="font-semibold">Motivo de la eliminación:</span> {s.deletedReason}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {card('Citas', d.stats.appointments)}{card('Ingresos', money(d.stats.revenue, cur))}{card('Clientes atendidos', d.stats.clients)}{card('Días con citas', d.stats.days)}{card('Calificación', d.stats.rating ? `★ ${String(d.stats.rating.toFixed ? d.stats.rating.toFixed(1) : d.stats.rating).replace('.', ',')}` : '-')}
      </div>
      <h2 className="mt-8 text-lg font-bold">Historial</h2>
      <div className="mt-3">
        <Filters count={Object.keys(F).filter((k) => F[k]).length} onClear={() => setF(empty)}>
          <FSel id="pest" label="Cita" value={F.est} onChange={set('est')} opts={optsOf(ESTM)} />
          <FSel id="pat" label="Asistencia" value={F.at} onChange={set('at')} opts={[...optsOf(ATT), ['none', 'Sin registrar']]} />
          <FSel id="ppg" label="Pago" value={F.pg} onChange={set('pg')} opts={optsOf(PYS)} />
          <FSel id="psv" label="Servicio" value={F.sv} onChange={set('sv')} opts={[['', 'Todos'], ...[...new Set(d.appointments.map((a) => a.serviceName))].map((x) => [x, x])]} />
          <FIn id="pcl" label="Cliente" value={F.cl} onChange={set('cl')} placeholder="Nombre" />
          <FIn id="pfr" label="Desde" type="date" value={F.from} onChange={set('from')} />
          <FIn id="pto" label="Hasta" type="date" value={F.to} onChange={set('to')} />
        </Filters>
        {L.length ? (
          <>
            <Table min="min-w-[1100px]" head={['Fecha', 'Día', 'Hora', 'Cliente', 'Servicio', 'Cita', 'Asistencia', 'Pago', 'Método de pago', 'Importe']} rows={slice.map((a) => [
              dMid(a.date),
              parseIso(a.date).toLocaleDateString('es', { weekday: 'long' }),
              `${hm(a.time)} a ${endTime(a.time, a.durationMin)}`,
              <CliLink key="c" id={a.clientId} name={a.clientName} />,
              <button key="s" onClick={() => setOpen(a.id)} className="text-left hover:underline">{a.serviceName}</button>,
              <BadgeM key="e" m={ESTM} k={a.state} />, <BadgeM key="t" m={ATT} k={a.attendance} />, <BadgeM key="g" m={PYS} k={a.payState} />,
              a.paymentMethod,
              money(a.price, cur),
            ])} />
            {pager}
          </>
        ) : <Empty>No hay citas con esos filtros.</Empty>}
      </div>
      {open && <AppointmentModal id={open} onClose={() => setOpen(null)} onChanged={load} />}
      {ui}
    </>
  );
}
