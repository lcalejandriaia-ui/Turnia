// Estadísticas (v5 + v6): ventas y no-shows por periodo, mejores meses, servicios y clientes recurrentes
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Spinner } from '../../components/ui.jsx';
import { useBiz } from './BizLayout.jsx';
import { BarSvg, Concl, DataTbl, RankRow, axisM, moneyG } from '../../components/biz-cfg/stats-charts.jsx';
import Recurrent from '../../components/biz-cfg/stats-recurrent.jsx';

const SPD_T = { d: ['Diario', 'los últimos 14 días'], w: ['Semanal', 'las últimas 8 semanas'], m: ['Mensual', 'los últimos 12 meses'], y: ['Anual', 'los últimos 3 años'] };
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DSEM = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const UNIT = { d: 'por día', w: 'por semana', m: 'por mes', y: 'por año' };
const pctS = (a, b) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);
const n1 = (v) => v.toLocaleString('es', { maximumFractionDigits: 1 });
const cap = (x) => x[0].toUpperCase() + x.slice(1);
const noFecha = (t) => t.replace(' (a la fecha)', '');

const Dlt = ({ p, inv }) => p == null ? null : (
  <>
    <span className={`text-xs font-medium ${(p >= 0) !== !!inv ? 'text-ok' : 'text-bad'}`}>{p >= 0 ? '▲' : '▼'} {Math.abs(p)} %</span>{' '}
    <span className="text-xs text-muted">vs periodo anterior</span>
  </>
);
const Kpi = ({ l, v, d }) => (
  <div className="card"><p className="text-sm text-muted">{l}</p><p className="mt-1 text-2xl font-bold tracking-tight">{v}</p><p className="mt-1 min-h-4">{d}</p></div>
);

export default function Stats() {
  const { cur: code } = useBiz();
  const [spd, setSpd] = useState('d');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    setErr('');
    api.get(`/biz/stats/overview?period=${spd}`).then(setD).catch((e) => setErr(e.message));
  }, [spd]);
  const m$ = (v) => moneyG(v, code);
  const per = SPD_T[spd][1];

  const header = (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">Estadísticas</h1><p className="mt-1 text-sm text-muted">Ventas y no-shows de tu negocio, con gráficas y conclusiones.</p></div>
        <div className="flex gap-1 rounded-full border border-line bg-soft p-1" role="group" aria-label="Periodo">
          {Object.entries(SPD_T).map(([k, [t]]) => (
            <button key={k} onClick={() => setSpd(k)} aria-pressed={spd === k} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${spd === k ? 'bg-brand text-white' : 'text-muted hover:text-ink'}`}>{t}</button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">Mostrando {per}. Los datos anteriores a los últimos {d?.realDays || 40} días son de ejemplo para esta demostración.</p>
    </>
  );
  if (err) return <>{header}<p className="mt-6 text-sm text-bad">{err}</p></>;
  if (!d || d.period !== spd) return <>{header}<Spinner /></>;

  const { cur, prev, buckets: bk, months, monthAvg, services: sv } = d;
  const tk = cur.att ? cur.rev / cur.att : 0, tkP = prev && prev.att ? prev.rev / prev.att : 0;
  const nsRate = cur.n ? (cur.ns / cur.n) * 100 : 0, nsRateP = prev && prev.n ? (prev.ns / prev.n) * 100 : 0;
  const salesItems = bk.map((b) => ({ l: b.l, t: b.t, v: b.rev, part: b.part }));
  const nsItems = bk.map((b) => ({ l: b.l, t: b.t, v: b.ns, part: b.part }));

  // Conclusión de ventas
  const best = salesItems.reduce((m, i) => (i.v > m.v ? i : m), salesItems[0]);
  const full = salesItems.filter((i) => !i.part);
  const low = full.length ? full.reduce((m, i) => (i.v < m.v ? i : m), full[0]) : salesItems[0];
  const half = Math.floor(bk.length / 2);
  const trend = pctS(bk.slice(-half).reduce((q, b) => q + b.rev, 0), bk.slice(0, half).reduce((q, b) => q + b.rev, 0));
  const wd = cur.wd, wdTot = wd.reduce((a, b) => a + b, 0), bwd = wd.indexOf(Math.max(...wd));
  const weekend = wdTot ? Math.round(((wd[4] + wd[5]) / wdTot) * 100) : 0;
  const pr = prev && prev.rev ? pctS(cur.rev, prev.rev) : null;
  const salesCon = (
    <>
      {cur.rev > 0 ? <>En {per} vendiste <b>{m$(cur.rev)}</b> con {cur.att} {cur.att === 1 ? 'cita atendida' : 'citas atendidas'}{pr != null && ` (${pr >= 0 ? '+' : ''}${pr} % frente al periodo anterior)`}. </> : 'Todavía no hay ventas en este periodo. '}
      {best.v > 0 && <>El mejor {spd === 'd' ? 'día' : spd === 'w' ? 'periodo' : spd === 'm' ? 'mes' : 'año'} fue <b>{best.t}</b> con {m$(best.v)}{low && low !== best && low.v >= 0 && ` y el más flojo ${low.t} con ${m$(low.v)}`}. </>}
      {trend != null && bk.length > 2 && `Comparando la primera mitad con la segunda, las ventas ${trend >= 0 ? 'suben' : 'bajan'} un ${Math.abs(trend)} %. `}
      {wdTot > 0 && `Viernes y sábado concentran el ${weekend} % de los ingresos; ${DSEM[bwd]} es tu día más fuerte.`}
    </>
  );
  // Conclusión de no-shows
  const worstW = cur.nsw.indexOf(Math.max(...cur.nsw));
  const nsCon = cur.ns ? (
    <>En {per} hubo <b>{cur.ns}</b> no-shows ({n1(nsRate)} % de las citas), que dejaron de generar <b>{m$(cur.nsRev)}</b>{prev && prev.n ? `; antes era ${n1(nsRateP)} %` : ''}. Los {DSEM[worstW]} concentran más ausencias. {nsRate > 8 ? 'Es una tasa alta: activa el segundo recordatorio por WhatsApp y la confirmación con un clic en Integraciones.' : 'Es una tasa controlada: mantén los recordatorios activos.'}</>
  ) : `En ${per} no hubo no-shows registrados.`;
  // Mejores meses
  const rk = months.slice().sort((a, b) => b.rev - a.rev), mx = rk[0] ? rk[0].rev : 1;
  const top2 = monthAvg.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => MESL[x[1]]);
  const lastM = rk[rk.length - 1];
  // Servicios
  const svT = sv.reduce((q, s) => q + s.n, 0), svTop = sv.slice(0, 6), byRev = sv.slice().sort((a, b) => b.rev - a.rev)[0];
  const fm = Math.max(...svTop.map((s) => s.n), 1);

  return (
    <>
      {header}
      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi l="Ventas" v={m$(cur.rev)} d={<Dlt p={prev ? pctS(cur.rev, prev.rev) : null} />} />
        <Kpi l="Citas atendidas" v={cur.att} d={<Dlt p={prev ? pctS(cur.att, prev.att) : null} />} />
        <Kpi l="No-shows" v={<>{cur.ns} <span className="text-base font-medium text-muted">({n1(nsRate)} %)</span></>} d={prev && prev.n ? <Dlt p={pctS(cur.ns, prev.ns)} inv /> : null} />
        <Kpi l="Ticket promedio" v={m$(tk)} d={<Dlt p={prev && tkP ? pctS(tk, tkP) : null} />} />
      </div>

      <section className="card mt-5" aria-labelledby="st1">
        <h2 id="st1" className="font-semibold">Ventas {UNIT[spd]}</h2>
        <div className="mt-3"><BarSvg items={salesItems} color="var(--bt)" fmt={axisM(code)} alt={`Gráfica de barras de ventas ${per}`} /></div>
        <Concl>{salesCon}</Concl>
        <DataTbl head={['Periodo', 'Ventas', 'Citas', 'No-shows']} rows={bk.map((b) => [b.t, m$(b.rev), b.att, b.ns])} />
      </section>

      <section className="card mt-5" aria-labelledby="st2">
        <h2 id="st2" className="font-semibold">No-shows {UNIT[spd]}</h2>
        <div className="mt-3"><BarSvg items={nsItems} color="var(--badt)" fmt={(v) => Math.round(v)} alt={`Gráfica de barras de no-shows ${per}`} /></div>
        <Concl>{nsCon}</Concl>
        <DataTbl head={['Periodo', 'No-shows', 'Tasa']} rows={bk.map((b) => [b.t, b.ns, `${b.n ? ((b.ns / b.n) * 100).toFixed(1).replace('.', ',') : '0'} %`])} />
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <section className="card" aria-labelledby="st3">
          <h2 id="st3" className="font-semibold">Mejores meses</h2>
          <p className="text-sm text-muted">Ventas de los últimos 12 meses, de mayor a menor.</p>
          <ol className="mt-4 space-y-2">
            {rk.map((m, i) => (
              <RankRow key={m.t} i={i} label={`${cap(noFecha(m.t))}${m.part ? ' *' : ''}`} pct={mx ? Math.max((m.rev / mx) * 100, 2) : 0} value={<span className="w-20 shrink-0 text-right font-medium">{m$(m.rev)}</span>} />
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted">* Mes en curso, hasta hoy.</p>
          <Concl>
            Tus mejores meses fueron <b>{rk.slice(0, 3).map((m) => noFecha(m.t)).join(', ')}</b>; el más bajo fue {noFecha(lastM.t)} ({m$(lastM.rev)}). Mirando varios años, <b>{top2[0]}</b> y <b>{top2[1]}</b> suelen ser tus meses más fuertes: conviene preparar promociones y más horarios con tiempo.
          </Concl>
        </section>

        <section className="card" aria-labelledby="st4">
          <h2 id="st4" className="font-semibold">Servicios más solicitados</h2>
          <p className="text-sm text-muted">Citas por servicio en {per}.</p>
          <ol className="mt-4 space-y-2">
            {svTop.length ? svTop.map((s, i) => (
              <RankRow key={s.nm} i={i} label={s.nm} title={s.nm} pct={Math.max((s.n / fm) * 100, 3)} value={<span className="w-24 shrink-0 text-right"><b>{s.n}</b> <span className="text-xs text-muted">{m$(s.rev)}</span></span>} />
            )) : <li className="text-sm text-muted">Sin datos.</li>}
          </ol>
          <Concl>
            {sv.length ? (
              <>En {per} el servicio más solicitado fue <b>{sv[0].nm}</b> ({sv[0].n === 1 ? '1 cita' : `${sv[0].n} citas`}, {svT ? Math.round((sv[0].n / svT) * 100) : 0} % del total).{byRev && byRev.n !== sv[0].n && <> El que más ingresos generó fue <b>{byRev.nm}</b> con {m$(byRev.rev)}.</>} {sv.length > 1 && `Le siguen ${sv.slice(1, 3).map((s) => s.nm).join(' y ')}.`}</>
            ) : 'Aún no hay servicios reservados en este periodo.'}
          </Concl>
        </section>
      </div>

      <Recurrent cur={code} />
    </>
  );
}
