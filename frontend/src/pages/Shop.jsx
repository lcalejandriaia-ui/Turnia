import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BookingDrawer from '../components/BookingDrawer.jsx';
import { Art, Avatar, bgStyle, Empty, Spinner } from '../components/ui.jsx';
import { BX, DCL, GB, Ico, P, PriceH, SOCN, dcTag, hasDc, okUrl, socUrl } from '../components/public/kit.jsx';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { DAYS, dShort, initials, toMin } from '../lib/format.js';

const LOCSH = 'Ubicación no visible';
const LOCMSG = 'Este local prefiere no mostrar su ubicación en el mapa. Comunícate con el local si deseas más información, como la dirección exacta y cómo llegar.';

export default function Shop() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { toast } = useApp();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [book, setBook] = useState(null);

  const load = () => api.get(`/businesses/${slug}`).then(setD).catch((e) => setErr(e.message));
  useEffect(() => { setD(null); load(); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="mx-auto max-w-3xl px-4 py-16"><Empty>{err}</Empty></div>;
  if (!d) return <Spinner />;
  const b = d.business;
  const cur = b.currency;
  const cats = [...new Set(d.services.map((s) => s.category))];
  const img = b.images || {};
  // Clínicas y consultorios (ilustraciones 4 a 8): la galería usa su propia ilustración, no la de belleza
  const med = b.artKind >= 4;
  const gal = [[img.g0, b.colors, 'col-span-2 row-span-2', b.artKind], [img.g1, ['#6D5BF5', '#2C1F9B'], '', med ? b.artKind : 0], [img.g2, ['#FF8A9B', '#E0455F'], '', med ? b.artKind : 1], [img.g3, ['#7BE495', '#2FA55B'], 'col-span-2', med ? b.artKind : 3]];
  const open = (id) => (b.isOpen ? setBook({ serviceId: id }) : toast('Este negocio no acepta reservas en este momento'));
  const loc = b.showLocation && !!b.address;

  // Abierto ahora según el horario del día
  const now = new Date();
  const wd = (now.getDay() + 6) % 7;
  const h = d.hours.find((x) => x.weekday === wd);
  const m = now.getHours() * 60 + now.getMinutes();
  const openNow = h?.open && m >= toMin(h.opensAt) && m < toMin(h.closesAt);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-6">
      <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} className="mb-4 rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:bg-soft">← Volver</button>
      <div className="grid h-56 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl sm:h-72">
        {gal.map(([u, c, cls, k], j) => <div key={j} className={`${cls} p-5 transition hover:brightness-110`} style={bgStyle(u, c, 135)}>{!u && <Art k={k} />}</div>)}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              {img.p ? <span className="h-16 w-16 shrink-0 rounded-full border border-line" style={{ background: `url('${img.p}') center/cover` }} role="img" aria-label={`Foto de perfil de ${b.name}`} /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-xl font-bold text-white" style={bgStyle(null, b.colors, 135)}>{initials(b.name)}</span>}
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{b.name}</h1>
                <p className="mt-1 text-muted">{b.tagline}{loc ? `, ${b.address}` : ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {loc && <button onClick={() => document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-full border border-line px-4 py-1.5 text-sm font-medium transition hover:bg-soft">Ver ubicación</button>}
              <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium"><span className="text-warn" aria-hidden="true">★</span>{Number(b.rating).toFixed(1).replace('.', ',')} ({b.reviewCount} reseñas)</div>
            </div>
          </div>
          {(b.description || b.amenities.length > 0) && (
            <div className="mt-6">
              {b.description && <p className="max-w-2xl leading-relaxed text-muted">{b.description}</p>}
              {b.amenities.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{b.amenities.map((a) => <span key={a} className="rounded-full bg-soft px-3 py-1 text-xs font-medium">{a}</span>)}</div>}
            </div>
          )}

          <div className="mt-6 space-y-3">
            {cats.map((c) => {
              const g = d.services.filter((s) => s.category === c);
              return (
                <details key={c} open className="rounded-2xl border border-line bg-surface shadow-card">
                  <summary className="flex cursor-pointer items-center justify-between px-5 py-4 font-semibold">{c}<span className="text-sm font-normal text-muted">{g.length} {g.length === 1 ? 'servicio' : 'servicios'}</span></summary>
                  {g.map((s) => (
                    <div key={s.id} className={`flex items-center gap-4 border-t border-line px-5 py-4 transition hover:bg-soft ${hasDc(s) ? DCL : ''}`}>
                      <div className="flex-1">
                        <p className="font-medium">{s.name}</p>
                        <p className="text-sm text-muted">{s.durationMin} min{s.description ? `, ${s.description}` : ''}</p>
                        {hasDc(s) && <p className="mt-0.5 text-xs font-medium text-[var(--wt)]">Oferta {dcTag(s, cur)}{s.discountNote ? `: ${s.discountNote}` : ''}</p>}
                      </div>
                      <p className="font-semibold"><PriceH s={s} cur={cur} /></p>
                      <button onClick={() => open(s.id)} className="rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:border-brand hover:bg-brand hover:text-white">Reservar</button>
                    </div>
                  ))}
                </details>
              );
            })}
            {!cats.length && <Empty>Este negocio aún no tiene servicios en línea.</Empty>}
          </div>

          {d.showRatings ? (
            <div className="mt-10">
              <h2 className="text-xl font-bold tracking-tight">Calificaciones</h2>
              <p className="text-sm text-muted"><span className="text-warn">★</span> {Number(b.rating).toFixed(1).replace('.', ',')} de 5, {b.reviewCount} reseñas</p>
              {d.reviews.length ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {d.reviews.map((r) => (
                    <article key={r.id} className={BX}>
                      <div className="flex items-center gap-3">
                        <Avatar name={r.clientName} />
                        <div className="flex-1 leading-tight"><p className="font-medium">{r.clientName}</p><p className="text-xs text-muted">{r.serviceName}, {dShort(r.date)}</p></div>
                        <span className="text-warn" role="img" aria-label={`${r.stars} de 5 estrellas`}>{'★'.repeat(r.stars)}</span>
                      </div>
                      {r.comment && <p className="mt-3 text-sm text-muted">{r.comment}</p>}
                    </article>
                  ))}
                </div>
              ) : <div className="mt-3"><Empty>Aún no hay reseñas.</Empty></div>}
            </div>
          ) : <div className="mt-10"><Empty>Este negocio no muestra sus calificaciones.</Empty></div>}

          <LocSec b={b} loc={loc} />
        </div>

        <aside className="h-fit rounded-2xl border border-line bg-surface p-6 shadow-card lg:sticky lg:top-24">
          <p className="flex items-center gap-2 text-sm font-medium"><span className={`h-2 w-2 rounded-full ${b.isOpen && openNow ? 'bg-ok' : 'bg-bad'}`} />{!b.isOpen ? 'Sin reservas en línea por ahora' : openNow ? 'Abierto ahora' : 'Cerrado ahora'}</p>
          <HoursDl b={b} hours={d.hours} />
          <button onClick={() => open()} className="mt-6 w-full rounded-full bg-brand py-3 font-semibold text-white transition active:scale-95">Reservar cita</button>
          <p className="mt-3 text-center text-xs text-muted">Cancelación gratuita hasta 24 horas antes</p>
        </aside>
      </div>
      {book && <BookingDrawer slug={slug} serviceId={book.serviceId} onClose={() => setBook(null)} onDone={load} />}
    </section>
  );
}

// Horario con el país, teléfono, sitio web y redes
function HoursDl({ b, hours }) {
  const links = [
    ...SOCN.map(([k, l]) => [l.replace(/ \(.*\)/, ''), socUrl(k, b.socials?.[k])]),
    ...(Array.isArray(b.socials?.otr) ? b.socials.otr.map((o) => [o.n, okUrl(o.u) ? o.u : null]) : []),
  ].filter((x) => x[1]);
  const web = b.website ? (okUrl(b.website) ? b.website : `https://${b.website.replace(/^https?:\/\//, '')}`) : '';
  return (
    <>
      <p className="mt-4 text-xs font-medium text-muted">Horario, hora de {b.country || 'España'}</p>
      <dl className="mt-2 space-y-2 text-sm">
        {hours.map((h) => <div key={h.weekday} className="flex justify-between"><dt className="text-muted">{DAYS[h.weekday]}</dt><dd>{h.open ? `${h.opensAt} a ${h.closesAt}` : 'Cerrado'}</dd></div>)}
        {b.phone && <div className="flex justify-between"><dt className="text-muted">Teléfono</dt><dd>{b.phone}</dd></div>}
      </dl>
      {(links.length > 0 || web) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {web && <a href={web} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3 py-1 text-xs font-medium transition hover:bg-soft">Sitio web</a>}
          {links.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3 py-1 text-xs font-medium transition hover:bg-soft">{n}</a>)}
        </div>
      )}
    </>
  );
}

// Ubicación: mapa con "Cómo llegar" o aviso cuando el local la oculta
function LocSec({ b, loc }) {
  if (!loc) {
    const wa = socUrl('wa', b.socials?.wa);
    return (
      <div id="mapa" className="mt-10">
        <h2 className="text-xl font-bold tracking-tight">Ubicación</h2>
        <div className={`${BX} mt-3 flex items-start gap-4`}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-soft text-bt"><Ico className="">{P.noPin}</Ico></span>
          <div className="min-w-0">
            <p className="font-semibold">{LOCSH}</p>
            <p className="mt-1 text-sm text-muted">{LOCMSG}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {b.phone && <a href={`tel:${String(b.phone).replace(/[^\d+]/g, '')}`} className={`${GB} text-sm`}>Llamar al {b.phone}</a>}
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${GB} text-sm`}>Escribir por WhatsApp</a>}
            </div>
          </div>
        </div>
      </div>
    );
  }
  const px = 190 + (b.id % 4) * 70;
  const maps = b.mapsUrl && okUrl(b.mapsUrl) ? b.mapsUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.address} ${b.city || ''}`.trim())}`;
  return (
    <div id="mapa" className="mt-10 scroll-mt-24">
      <h2 className="text-xl font-bold tracking-tight">Ubicación</h2>
      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
        <svg viewBox="0 0 600 200" className="h-48 w-full" role="img" aria-label={`Mapa de referencia de ${b.name}`}>
          <rect width="600" height="200" fill="#EEF0FE" />
          <path d="M0 100 600 40" stroke="#D6DCFB" strokeWidth="10" />
          <g stroke="#fff" strokeWidth="14"><path d="M0 60h600M0 140h600M120 0v200M330 0v200M480 0v200" /></g>
          <rect x="140" y="76" width="70" height="46" rx="8" fill="#D9F2E3" />
          <g transform={`translate(${px - 330} 0)`}>
            <circle cx="330" cy="84" r="18" fill="#4233CE" fillOpacity=".18" />
            <path d="M330 110s-13-14-13-26a13 13 0 0 1 26 0c0 12-13 26-13 26z" fill="#4233CE" />
            <circle cx="330" cy="84" r="5" fill="#fff" />
          </g>
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div><p className="font-semibold">{b.address}</p><p className="text-sm text-muted">{[b.zone && `Zona ${b.zone}`, b.city].filter(Boolean).join(', ')}</p></div>
          <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:bg-soft">Cómo llegar en Google Maps</a>
        </div>
      </div>
    </div>
  );
}
