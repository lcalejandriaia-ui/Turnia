// Estadísticas v6: clientes más recurrentes (recurV/recurData del prototipo)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { Avatar, Empty, Spinner, Table } from '../ui.jsx';
import { dShort } from '../../lib/format.js';
import { Concl, moneyG as money } from './stats-charts.jsx';

const Sel = ({ id, label, value, opts, onChange }) => (
  <label className="text-xs font-medium text-muted" htmlFor={id}>
    {label}
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field ml-2 mt-1 !w-auto !py-2">
      {opts.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
    </select>
  </label>
);

const pill = (txt, color, bg) => <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium" style={{ color, background: bg }}>{txt}</span>;

export default function Recurrent({ cur }) {
  const [all, setAll] = useState(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ n: 10, o: 'mas', d: 60 });
  useEffect(() => { api.get('/biz/stats/recurrent').then(setAll).catch((e) => setErr(e.message)); }, []);

  const head = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id="st5" className="font-semibold">Clientes más recurrentes</h2>
        <p className="text-sm text-muted">Servicios atendidos por cliente, cuáles tomó y cuándo vino por última vez.</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Sel id="rcn" label="Mostrar" value={f.n} onChange={(v) => setF({ ...f, n: +v })} opts={[[5, '5 clientes'], [10, '10 clientes'], [20, '20 clientes'], [50, '50 clientes'], [0, 'Todos']]} />
        <Sel id="rco" label="Ordenar" value={f.o} onChange={(v) => setF({ ...f, o: v })} opts={[['mas', 'Más servicios primero'], ['menos', 'Menos servicios primero'], ['nov', 'Solo los que no volvieron']]} />
        <Sel id="rcd" label="No volvió si pasaron más de" value={f.d} onChange={(v) => setF({ ...f, d: +v })} opts={[[30, '30 días'], [60, '60 días'], [90, '90 días']]} />
      </div>
    </div>
  );
  if (!all) return <section className="card mt-5" aria-labelledby="st5">{head}{err ? <p className="mt-4 text-sm text-bad">{err}</p> : <Spinner />}</section>;

  const gone = (o) => o.ago > f.d && !o.up;
  let L = all.slice();
  if (f.o === 'mas') L.sort((a, b) => b.n - a.n || b.rev - a.rev);
  else if (f.o === 'menos') L.sort((a, b) => a.n - b.n || b.ago - a.ago);
  else L = L.filter(gone).sort((a, b) => b.ago - a.ago);
  const S = f.n ? L.slice(0, f.n) : L;
  const G = all.filter(gone);
  const top = all.slice().sort((a, b) => b.n - a.n || b.rev - a.rev).slice(0, 3);
  const gRev = G.length ? G.reduce((q, o) => q + o.rev, 0) / G.length : 0;

  const rows = S.map((o, i) => {
    const sv = Object.entries(o.sv).sort((a, b) => b[1] - a[1]);
    const st = gone(o) ? pill('No ha vuelto', 'var(--badt)', 'rgba(239,68,68,.12)') : o.up ? pill('Cita próxima', 'var(--okt)', 'rgba(16,185,129,.14)') : <span className="whitespace-nowrap rounded-full bg-soft px-2.5 py-1 text-xs font-medium text-muted">Activo</span>;
    return [
      <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${i < 3 && f.o === 'mas' ? 'bg-brand text-white' : 'bg-soft text-muted'}`}>{i + 1}</span>,
      <span className="flex items-center gap-2"><Avatar name={o.name} url={o.photoUrl} /><Link to={`/negocio/clientes/${o.id}`} title={`Ver los datos de ${o.name}`} className="text-left font-medium hover:underline">{o.name}</Link></span>,
      <b className="text-base">{o.n}</b>,
      <span className="flex max-w-md flex-wrap gap-1">{sv.map(([n, k]) => <span key={n} className="rounded-full bg-soft px-2 py-0.5 text-xs">{n} <b>×{k}</b></span>)}</span>,
      money(o.rev, cur),
      <>{dShort(o.lastDate)}<span className="block text-xs text-muted">{o.ago === 0 ? 'hoy' : `hace ${o.ago}${o.ago === 1 ? ' día' : ' días'}`}</span></>,
      st,
    ];
  });

  return (
    <section className="card mt-5" aria-labelledby="st5">
      {head}
      <p className="mt-3 text-xs text-muted">{all.length} clientes con servicios atendidos. {G.length} no han vuelto en más de {f.d} días.</p>
      <div className="mt-3">
        {S.length ? <Table head={['#', 'Cliente', 'Servicios', 'Cuáles', 'Total gastado', 'Última visita', 'Estado']} rows={rows} min="min-w-[900px]" /> : <Empty>{f.o === 'nov' ? `Ningún cliente lleva más de ${f.d} días sin volver.` : 'Sin datos.'}</Empty>}
      </div>
      <Concl>
        {!all.length ? 'Aún no hay clientes con servicios atendidos.' : (
          <>
            Tus clientes más fieles son <b>{top.map((o) => o.name).join(', ')}</b>, con {top.map((o) => o.n).join(', ')} servicios respectivamente.{' '}
            {G.length ? (
              <><b>{G.length} {G.length === 1 ? 'cliente no ha' : 'clientes no han'} vuelto</b> en más de {f.d} días y no tienen cita próxima ({G.slice(0, 3).map((o) => o.name).join(', ')}{G.length > 3 ? ' y otros' : ''}); en promedio gastaron {money(gRev, cur)} cada uno. Envíales un mensaje con una promoción para recuperarlos.</>
            ) : `Ningún cliente lleva más de ${f.d} días sin volver.`}
          </>
        )}
      </Concl>
    </section>
  );
}
