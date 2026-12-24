// Mi panel (v5/v6): cabecera con día y calendario, 4 indicadores con su detalle y la agenda del día
import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { BackTop, Empty, Filters, Spinner, Table, usePaged, Avatar } from '../../components/ui.jsx';
import { dLong, hm, endTime, money, toBase } from '../../lib/format.js';
import { useBiz } from './BizLayout.jsx';
import { AppointmentModal } from './ApptModals.jsx';
import { AgHead, AgendaGrid, BizHeader } from '../../components/biz-ops/AgendaParts.jsx';
import { ATT, BadgeM, CliLink, ESTM, FIn, FSel, PYS, ProLink, agH, dayKpis, useBizDate, useDay, useGo } from '../../components/biz-ops/shared.jsx';

export default function Panel() {
  const { toast } = useApp();
  const { cur } = useBiz();
  const [date, setDate, sp, setSp] = useBizDate();
  const [d, load] = useDay(date, toast);
  const [open, setOpen] = useState(null);
  const kpi = sp.get('kpi');
  const setKpi = (k) => {
    setSp((p) => { const n = new URLSearchParams(p); n.set('d', date); if (k) n.set('kpi', k); else n.delete('kpi'); return n; });
    window.scrollTo(0, 0);
  };
  const header = <BizHeader date={date} setDate={setDate} onSaved={load} />;
  const modal = open && <AppointmentModal id={open} onClose={() => setOpen(null)} onChanged={load} />;

  if (kpi) {
    return (
      <>
        <BackTop label="Mi panel" onClick={() => setKpi(null)} />
        {header}
        <div className="mt-6">{d ? <KpiDetail key={kpi + date} kind={kpi} d={d} date={date} cur={cur} onOpen={setOpen} /> : <Spinner />}</div>
        {modal}
      </>
    );
  }
  if (!d) return <>{header}<Spinner /></>;
  const S = dayKpis(d);
  const kpiBtn = (k, l, v, x) => (
    <button onClick={() => setKpi(k)} className="card text-left transition hover:border-accent hover:shadow-md">
      <span className="flex items-center justify-between text-sm text-muted">{l}<span aria-hidden="true">›</span></span>
      <span className="mt-1 block text-2xl font-bold tracking-tight">{v}</span>
      <span className="mt-1 block text-xs text-muted">{x}</span>
    </button>
  );
  return (
    <>
      {header}
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpiBtn('rev', 'Ingresos del día', money(S.rev, cur), 'Ver detalle de cobros')}
        {kpiBtn('occ', 'Ocupación', `${S.occ} %`, 'Ver por profesional')}
        {kpiBtn('done', 'Citas completadas', `${S.att.length} de ${S.L.length}`, 'Ver citas completadas')}
        {kpiBtn('ns', 'No-shows', S.ns.length, S.ns.length ? 'Ver clientes que no asistieron' : 'Ninguno este día')}
      </div>
      <div className="mt-8">
        <AgHead d={d} date={date} />
        <AgendaGrid appts={d.appointments} staff={d.staff} date={date} maxH="680px" onOpen={setOpen} onMoved={load} />
      </div>
      {modal}
    </>
  );
}

// Valores por defecto de los filtros de cada indicador
const DEFD = { rev: { pg: 'pagada' }, done: { at: 'asistio' }, ns: { at: 'noshow' }, occ: { est: 'act' } };
const BASE = { est: '', at: '', pg: '', pm: '', sv: '', pr: '', cl: '', min: '', max: '' };

function KpiDetail({ kind, d, date, cur, onOpen }) {
  const { payOn } = useBiz();
  const go = useGo();
  const def = { ...BASE, ...(DEFD[kind] || {}) };
  const [F, setF] = useState(def);
  const S = dayKpis(d);
  const set = (k) => (v) => setF({ ...F, [k]: v });
  const R = d.appointments.filter((a) =>
    (F.est === 'act' ? a.state !== 'cancelada' : !F.est || a.state === F.est) &&
    (!F.at || (F.at === 'pend' ? !a.attendance : a.attendance === F.at)) &&
    (!F.pg || (F.pg === 'pend' ? !a.payState : a.payState === F.pg)) &&
    (!F.pm || a.paymentMethod === F.pm) && (!F.sv || a.serviceName === F.sv) && (!F.pr || a.staffId === +F.pr) &&
    (!F.cl || a.clientName.toLowerCase().includes(F.cl.toLowerCase())) &&
    (F.min === '' || a.price >= toBase(+F.min, cur)) && (F.max === '' || a.price <= toBase(+F.max, cur)),
  ).sort((x, y) => x.time.localeCompare(y.time));
  const { slice, pager } = usePaged(R);
  const count = Object.keys(F).filter((k) => F[k] !== def[k]).length;
  const T = { rev: 'Ingresos del día', done: 'Citas completadas', ns: 'No-shows', occ: 'Ocupación por profesional' }[kind];
  const by = {};
  S.paid.forEach((a) => { by[a.paymentMethod] = (by[a.paymentMethod] || 0) + a.price; });
  const pend = S.att.filter((a) => a.payState !== 'pagada').reduce((q, a) => q + a.price, 0);
  const H = agH(d.appointments);
  const pms = [...new Set([...payOn, ...d.appointments.map((a) => a.paymentMethod), 'Pendiente', 'Sin pago'])];
  const opts = (m) => Object.keys(m).map((k) => [k, m[k][0]]);
  const box = (l, v, big) => <div className="card"><p className="text-sm text-muted">{l}</p><p className={`${big ? 'text-2xl' : 'text-xl'} font-bold`}>{v}</p></div>;

  return (
    <>
      <h2 className="text-xl font-bold tracking-tight">{T}</h2>
      <p className="text-sm text-muted">{dLong(date)}</p>
      {kind === 'rev' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {box('Total cobrado', money(S.rev, cur), true)}
          {Object.entries(by).map(([k, v]) => <div key={k}>{box(k, money(v, cur))}</div>)}
          {pend > 0 && box('Por cobrar (asistieron y no han pagado)', money(pend, cur))}
        </div>
      )}
      {kind === 'ns' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {box('Ingresos no percibidos', money(S.ns.reduce((s, a) => s + a.price, 0), cur), true)}
          {box('Tasa de no-show', `${S.L.length ? Math.round((S.ns.length / S.L.length) * 100) : 0} %`, true)}
          {box('No asistieron (avisaron)', S.na.length, true)}
        </div>
      )}
      {kind === 'occ' && (
        <>
          <p className="mt-3 text-sm text-muted">Toca el nombre de un profesional para ver su historial, o la barra para filtrar la tabla.</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {d.staff.map((s) => {
              const h = S.live.filter((a) => a.staffId === s.id).reduce((q, a) => q + a.durationMin, 0) / 60;
              const p = Math.round((h / H) * 100), on = +F.pr === s.id;
              return (
                <div key={s.id} className={`card transition hover:border-accent ${on ? '!border-brand ring-2 ring-accent' : ''}`}>
                  <button onClick={() => go.pro(s.id, 'Mi panel')} title={`Ver el historial de ${s.name}`} className="flex items-center gap-2 text-left hover:underline"><Avatar name={s.name} /><span className="font-medium">{s.name}</span></button>
                  <button onClick={() => setF({ ...F, pr: on ? '' : String(s.id) })} aria-pressed={on} aria-label={`Filtrar la tabla por ${s.name}`} className="mt-3 block w-full text-left">
                    <span className="block text-2xl font-bold">{p} %</span>
                    <span className="block text-xs text-muted">{String(+h.toFixed(2)).replace('.', ',')} de {H} h reservadas</span>
                    <span className="mt-2 block h-1.5 rounded-full bg-line"><span className="block h-1.5 rounded-full bg-brand" style={{ width: `${Math.min(p, 100)}%` }} /></span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      <div className="mt-4">
        <Filters count={count} onClear={() => setF(def)}>
          <FSel id="fest" label="Estado de la cita" value={F.est} onChange={set('est')} opts={[['act', 'Todas (Sin citas canceladas)'], ['', 'Todas'], ...opts(ESTM)]} />
          <FSel id="fat" label="Asistencia" value={F.at} onChange={set('at')} opts={[['', 'Todas'], ...opts(ATT), ['pend', 'Sin registrar']]} />
          <FSel id="fpg" label="Pago" value={F.pg} onChange={set('pg')} opts={[['', 'Todos'], ...opts(PYS), ['pend', 'Sin registrar']]} />
          <FSel id="fpm" label="Método de pago" value={F.pm} onChange={set('pm')} opts={[['', 'Todos'], ...pms.map((x) => [x, x])]} />
          <FSel id="fsv" label="Servicio" value={F.sv} onChange={set('sv')} opts={[['', 'Todos'], ...[...new Set(d.appointments.map((a) => a.serviceName))].map((x) => [x, x])]} />
          <FSel id="fpr" label="Profesional" value={F.pr} onChange={set('pr')} opts={[['', 'Todos'], ...d.staff.map((s) => [String(s.id), s.name])]} />
          <FIn id="fcl" label="Cliente" value={F.cl} onChange={set('cl')} placeholder="Nombre" />
          <FIn id="fmin" label="Importe mín." type="number" value={F.min} onChange={set('min')} />
          <FIn id="fmax" label="Importe máx." type="number" value={F.max} onChange={set('max')} />
        </Filters>
        {R.length ? (
          <>
            <Table min="min-w-[1040px]" head={['Cliente', kind === 'ns' ? 'Servicio que quería' : 'Servicio', 'Profesional', 'Horario', 'Método de pago', 'Importe', 'Cita', 'Asistencia', 'Pago', '']} rows={slice.map((a) => [
              <span key="c"><CliLink id={a.clientId} name={a.clientName} /><span className="block text-xs text-muted">{a.client?.phone || a.client?.email || 'Sin contacto'}</span></span>,
              a.serviceName,
              <ProLink key="p" id={a.staffId} name={a.staffName} back="Mi panel" />,
              `${hm(a.time)} a ${endTime(a.time, a.durationMin)}`,
              a.paymentMethod,
              money(a.price, cur),
              <BadgeM key="e" m={ESTM} k={a.state} />,
              <BadgeM key="t" m={ATT} k={a.attendance} />,
              <BadgeM key="g" m={PYS} k={a.payState} />,
              <button key="o" onClick={() => onOpen(a.id)} className="font-medium text-bt hover:underline">Ver</button>,
            ])} />
            {pager}
          </>
        ) : <Empty>No hay registros con esos filtros.</Empty>}
      </div>
    </>
  );
}
