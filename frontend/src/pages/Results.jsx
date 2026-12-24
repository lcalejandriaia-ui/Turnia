import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar.jsx';
import { Art, bgStyle, Spinner } from '../components/ui.jsx';
import { PriceH } from '../components/public/kit.jsx';
import { api, qs } from '../lib/api.js';
import { dShort, hm, todayIso } from '../lib/format.js';

export default function Results() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const q = sp.get('q') || '', zone = sp.get('zone') || '', date = sp.get('date') || '', period = sp.get('period') || '';

  useEffect(() => {
    setList(null);
    api.get('/businesses' + qs({ q, zone, date, period })).then(setList).catch(() => setList([]));
  }, [q, zone, date, period]);

  const pin = (b, j) => (
    <g key={b.id} transform={`translate(${60 + ((b.id * 113) % 300)} ${70 + ((b.id * 171) % 380)})`}>
      <circle r="15" fill="#4233CE" /><text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{j + 1}</text>
    </g>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <SearchBar light key={sp.toString()} />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div>
          {!list ? <Spinner /> : (
            <>
              <h1 className="text-2xl font-bold tracking-tight">{list.length} {list.length === 1 ? 'negocio disponible' : 'negocios disponibles'}</h1>
              <p className="mt-1 text-sm text-muted">{q ? `${q}, ` : ''}{zone ? `Zona ${zone}` : 'Ubicación actual'}, {date ? dShort(date) : 'cualquier fecha'}</p>
              <div className="mt-5 space-y-3">
                {list.length ? list.map((b, j) => (
                  <Link key={b.id} to={`/n/${b.slug}`} className="flex w-full gap-4 rounded-2xl border border-line bg-surface p-3 text-left transition hover:border-accent hover:shadow-card">
                    <div className="relative h-28 w-28 shrink-0 rounded-xl p-3 sm:h-36 sm:w-44" style={bgStyle(b.images?.c, b.colors, 135)}>
                      {!b.images?.c && <Art k={b.artKind} />}
                      <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-bold text-navy">{j + 1}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{b.name}</p>
                      <p className="text-sm"><span className="text-warn">★</span> {Number(b.rating).toFixed(1).replace('.', ',')} <span className="text-muted">({b.reviewCount} reseñas){b.address ? `, ${b.address}` : ''}</span></p>
                      <div className="mt-2 space-y-1 text-sm">
                        {b.services.map((s) => (
                          <div key={s.id} className="flex justify-between gap-2"><span className="truncate">{s.name} <span className="text-muted">{s.durationMin} min</span></span><span className="font-medium"><PriceH s={s} cur={b.currency} /></span></div>
                        ))}
                      </div>
                      {b.firstSlot && <span className="mt-2 inline-block rounded-full bg-soft px-2.5 py-0.5 text-xs font-medium text-bt">Primer horario {b.firstSlotDate === todayIso() ? 'hoy' : dShort(b.firstSlotDate)}, {hm(b.firstSlot)}</span>}
                    </div>
                  </Link>
                )) : (
                  <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">No hay negocios con esos filtros. <button onClick={() => nav('/buscar')} className="font-medium text-bt underline">Limpiar filtros</button></div>
                )}
              </div>
            </>
          )}
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-line">
            <svg viewBox="0 0 420 520" className="h-[32rem] w-full" role="img" aria-label="Mapa de referencia con los resultados">
              <rect width="420" height="520" fill="#EEF0FE" />
              <path d="M0 330 420 150" stroke="#D6DCFB" strokeWidth="12" />
              <g stroke="#fff" strokeWidth="14"><path d="M0 120h420M0 260h420M0 400h420M90 0v520M230 0v520M360 0v520" /></g>
              <rect x="110" y="140" width="100" height="90" rx="10" fill="#D9F2E3" />
              {(list || []).map(pin)}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
