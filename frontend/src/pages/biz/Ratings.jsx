import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api, qs } from '../../lib/api.js';
import { Avatar, Empty, Filters, Spinner, Stars, Switch, usePaged } from '../../components/ui.jsx';
import { dMid, hm, parseIso } from '../../lib/format.js';
import ClientModal from '../../components/biz-cfg/rat-ClientModal.jsx';

export default function Ratings() {
  const { toast } = useApp();
  const empty = { stars: '', from: '', to: '' };
  const [F, setF] = useState(empty);
  const [d, setD] = useState(null);
  const [cm, setCm] = useState(null); // ficha del cliente
  const [photos, setPhotos] = useState({});
  useEffect(() => {
    // Fotos de los clientes para los avatares (activos y eliminados)
    Promise.all([api.get('/biz/clients'), api.get('/biz/clients?deleted=1')])
      .then((L) => setPhotos(Object.fromEntries(L.flatMap((x) => x.clients).map((c) => [c.id, c.photoUrl]))))
      .catch(() => {});
  }, []);
  const load = () => api.get('/biz/reviews' + qs({ stars: F.stars })).then(setD);
  useEffect(() => { load(); }, [F.stars]); // eslint-disable-line
  const R = (d?.reviews || []).filter((r) => (!F.from || r.date >= F.from) && (!F.to || r.date <= F.to));
  const { slice, pager } = usePaged(R);
  if (!d) return <Spinner />;

  const setS = async (k, v) => {
    await api.patch('/biz/reviews/settings', { [k]: v });
    setD({ ...d, settings: { ...d.settings, [k]: v } });
    toast(k === 'showRatings' ? (v ? 'Calificaciones visibles en tu página' : 'Calificaciones ocultas') : v ? 'Comentarios visibles' : 'Comentarios ocultos al público');
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Calificaciones</h1>
      {d.low > 0 && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/5 p-4 text-sm">
          <p><b className="text-bad">{d.low} calificaciones de 3 estrellas o menos</b> necesitan tu atención.</p>
          <button onClick={() => setF({ ...F, stars: 'low' })} className="btn-ghost">Ver solo esas</button>
        </div>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <p className="text-sm text-muted">Promedio</p>
          <p className="mt-1 text-4xl font-bold tracking-tight">{d.count ? d.average.toFixed(1).replace('.', ',') : '-'} <span className="text-2xl text-warn">★</span></p>
          <p className="text-sm text-muted">{d.count} calificaciones</p>
          <div className="mt-4 space-y-1.5">
            {d.distribution.map((x) => (
              <div key={x.stars} className="flex items-center gap-2 text-xs"><span className="w-3">{x.stars}</span><div className="h-1.5 flex-1 rounded-full bg-line"><div className="h-1.5 rounded-full bg-warn" style={{ width: `${d.count ? (x.count / d.count) * 100 : 0}%` }} /></div><span className="w-6 text-right text-muted">{x.count}</span></div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="card flex items-start justify-between gap-4"><div><h2 className="font-semibold">Mostrar calificaciones en mi página</h2><p className="mt-1 text-sm text-muted">Si lo desactivas, los clientes no verán las reseñas de tu negocio.</p><p className={`mt-2 text-xs ${d.settings.showRatings ? 'text-ok' : 'text-muted'}`}>{d.settings.showRatings ? 'Visibles al público' : 'Ocultas'}</p></div><Switch on={d.settings.showRatings} onChange={(v) => setS('showRatings', v)} label="Mostrar calificaciones en la página del negocio" /></div>
          <div className="card flex items-start justify-between gap-4"><div><h2 className="font-semibold">Mostrar los comentarios</h2><p className="mt-1 text-sm text-muted">Si lo desactivas, el público verá solo las estrellas, sin el texto.</p><p className={`mt-2 text-xs ${d.settings.showComments ? 'text-ok' : 'text-muted'}`}>{d.settings.showComments ? 'Comentarios visibles' : 'Comentarios ocultos'}</p></div><Switch on={d.settings.showComments} onChange={(v) => setS('showComments', v)} label="Mostrar los comentarios de las calificaciones" /></div>
        </div>
      </div>
      {cm && <ClientModal clientId={cm.clientId} name={cm.clientName} onClose={() => setCm(null)} />}
      <div className="mt-6">
        <Filters count={Object.keys(F).filter((k) => F[k]).length} onClear={() => setF(empty)}>
          <div><label className="label" htmlFor="rs">Estrellas</label><select id="rs" className="field" value={F.stars} onChange={(e) => setF({ ...F, stars: e.target.value })}><option value="">Todas</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'estrella' : 'estrellas'}</option>)}<option value="low">3 o menos</option></select></div>
          <div><label className="label" htmlFor="rf">Desde</label><input id="rf" type="date" className="field" value={F.from} onChange={(e) => setF({ ...F, from: e.target.value })} /></div>
          <div><label className="label" htmlFor="rt">Hasta</label><input id="rt" type="date" className="field" value={F.to} onChange={(e) => setF({ ...F, to: e.target.value })} /></div>
        </Filters>
        {R.length ? (
          <>
            <div className="space-y-3">
              {slice.map((r) => {
                const bad = r.stars <= 3;
                return (
                  <article key={r.id} className={`card ${bad ? '!border-[#DC2626]/50 !bg-[#DC2626]/5' : ''}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3"><button onClick={() => setCm(r)} aria-label={`Ver datos de ${r.clientName}`} className="rounded-full transition hover:ring-2 hover:ring-accent"><Avatar name={r.clientName} url={photos[r.clientId]} size="h-10 w-10" /></button><div className="leading-tight"><Link to={`/negocio/clientes/${r.clientId}`} title={`Ver los datos de ${r.clientName}`} className="text-left font-semibold hover:underline">{r.clientName}</Link><p className="text-sm text-muted">{r.serviceName}{r.staffName ? <> con {r.staffId ? <Link to={`/negocio/profesionales/${r.staffId}`} title={`Ver el historial de ${r.staffName}`} className="text-left hover:underline">{r.staffName}</Link> : r.staffName}</> : ''}</p></div></div>
                      <div className="text-right"><Stars n={r.stars} />{bad && <p className="mt-1 text-xs font-semibold text-bad">Requiere atención</p>}</div>
                    </div>
                    {r.comment && <p className="mt-3 text-sm">{r.comment}</p>}
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      {[['Fecha', dMid(r.date)], ['Día', parseIso(r.date).toLocaleDateString('es', { weekday: 'long' })], ['Hora', r.time ? hm(r.time) : '-'], ['Método de pago', r.paymentMethod || '-']].map(([k, v]) => <div key={k} className="rounded-xl bg-soft p-2"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
                    </dl>
                  </article>
                );
              })}
            </div>
            {pager}
          </>
        ) : <Empty>No hay calificaciones con esos filtros.</Empty>}
      </div>
    </>
  );
}
