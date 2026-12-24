import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BookingDrawer from '../components/BookingDrawer.jsx';
import { Avatar, Badge, Empty, Filters, Spinner, usePaged } from '../components/ui.jsx';
import PasswordForm from '../components/PasswordForm.jsx';
import { BB, BizAv, BX, GB, HERO_BG, Ico, P, mailAv, okUrl, socUrl } from '../components/public/kit.jsx';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { dShort, endTime, hm, initials, money, readImage } from '../lib/format.js';

const CS = [
  ['up', 'Mis citas', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['rate', 'Calificar', 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
  ['prof', 'Mi perfil', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'],
  ['cfg', 'Configuración', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4'],
];
const SUB = { up: 'Tus próximas reservas en Turnia.', rate: 'Cuéntanos cómo te fue y revisa tus calificaciones anteriores.', prof: 'Tus datos y los negocios que más visitas.', cfg: 'Seguridad de tu cuenta y sesión.' };
const done = (a) => a.status === 'pagada' || a.attendance === 'asistio';
const names = (b) => b.appointments.map((a) => a.serviceName).join(' + ');

export default function Account() {
  const { user, toast, confirm, logout } = useApp();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const tab = CS.some((c) => c[0] === sp.get('tab')) ? sp.get('tab') : 'up';
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const [sbo, setSbo] = useState(false);

  const load = () => api.get('/me/bookings').then(setList).catch((e) => { toast(e.message); setList([]); });
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!sbo) return undefined;
    const k = (e) => e.key === 'Escape' && setSbo(false);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [sbo]);

  const setTab = (k) => { setSp({ tab: k }); setSbo(false); window.scrollTo(0, 0); };
  const doLogout = async () => {
    if (await confirm('Cerrar sesión', '¿Quieres cerrar tu sesión en Turnia?', { ok: 'Sí, cerrar sesión', neutral: true })) { logout(); nav('/'); }
  };
  const cancel = async (b) => {
    if (!(await confirm('¿Cancelar esta cita?', `Vas a cancelar ${names(b)} en ${b.business.name}. La cancelación es gratuita hasta 24 horas antes de la cita.`, { ok: 'Sí, cancelar cita' }))) return;
    try { await api.post(`/me/bookings/${b.id}/cancel`); toast('Cita cancelada'); load(); } catch (e) { toast(e.message); }
  };

  const up = (list || []).filter((b) => b.upcoming);
  const past = (list || []).filter((b) => !b.upcoming);
  const toRate = (list || []).flatMap((b) => b.appointments.filter((a) => done(a) && !a.review)).length;
  const count = { up: up.length, rate: toRate };
  const title = CS.find((x) => x[0] === tab)[1];
  const empty0 = (t) => <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">{t} <Link to="/" className="font-medium text-bt underline">Explorar negocios</Link></div>;

  const box = (x) => (
    <div className="flex h-full min-h-[24rem] flex-col rounded-3xl p-3 text-white" style={HERO_BG}>
      <div className="flex items-center gap-3 px-3 py-4">
        <Avatar name={user.name} url={user.avatarUrl} size="h-10 w-10" />
        <div className="min-w-0 flex-1 leading-tight"><p className="truncate font-semibold">{user.name}</p><p className="text-xs text-white/60">Cuenta de cliente</p></div>
        {x}
      </div>
      <nav aria-label="Menú de tu cuenta" className="flex-1 space-y-1">
        {CS.map(([k, l, p]) => {
          const n = count[k] || 0;
          return (
            <button key={k} onClick={() => setTab(k)} aria-current={tab === k ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${tab === k ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
              <Ico className=""><path d={p} /></Ico><span className="flex-1">{l}</span>
              {n > 0 && <span className="grid min-w-[1.25rem] place-items-center rounded-full bg-white/20 px-1.5 text-xs font-semibold" aria-label={`${n} ${k === 'up' ? (n === 1 ? 'cita próxima' : 'citas próximas') : n === 1 ? 'cita por calificar' : 'citas por calificar'}`}>{n}</span>}
            </button>
          );
        })}
        <button onClick={() => nav('/')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"><Ico className="">{P.search}</Ico>Explorar negocios</button>
      </nav>
      <button onClick={doLogout} className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#FCA5A5] transition hover:bg-white/10"><Ico className="">{P.logout}</Ico>Cerrar sesión</button>
    </div>
  );

  let body;
  if (['up', 'rate'].includes(tab) && !list) body = <Spinner />;
  else if (tab === 'up') {
    body = (
      <>
        {up.length ? up.map((b) => (
          <article key={b.id} className={BX}>
            <BookingHead b={b} />
            <BookingDet b={b} />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{money(b.total, b.business.currency)}</p>
              <div className="flex gap-2">
                <button onClick={() => setEdit(b)} className={GB}>Reagendar</button>
                <button onClick={() => cancel(b)} className="rounded-full border border-bad/40 px-4 py-2 text-sm font-medium text-bad transition hover:bg-bad/10">Cancelar</button>
              </div>
            </div>
          </article>
        )) : empty0('No tienes citas próximas.')}
        {past.length > 0 && <History list={past} />}
      </>
    );
  } else if (tab === 'rate') body = <RateTab list={list} reload={load} empty0={empty0} />;
  else if (tab === 'prof') body = <Profile list={list || []} />;
  else {
    body = (
      <>
        <PasswordForm />
        <div className="h-fit max-w-md rounded-2xl border border-line bg-surface p-6 shadow-card">
          <h2 className="text-lg font-bold">Sesión</h2>
          <p className="mt-1 text-sm text-muted">Sesión iniciada como {user.name}.</p>
          <button onClick={doLogout} className="mt-4 w-full rounded-full border border-bad/40 py-3 font-semibold text-bad transition hover:bg-bad/10">Cerrar sesión</button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mx-auto flex max-w-7xl lg:gap-8 lg:px-4">
        <aside className="hidden w-64 shrink-0 lg:block"><div className="sticky top-20 py-6" style={{ height: 'calc(100vh - 5.5rem)' }}>{box()}</div></aside>
        <div className="min-w-0 flex-1 px-4 py-6 lg:px-0 lg:py-8">
          <div className="mb-5 flex items-center gap-3 lg:hidden">
            <button onClick={() => setSbo(true)} aria-label="Abrir el menú de tu cuenta" aria-expanded={sbo} className="grid h-10 w-10 place-items-center rounded-full border border-line">☰</button>
            <p className="font-semibold">{title}</p>
          </div>
          <div className="max-w-4xl">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-muted">{SUB[tab]}</p>
            <div className="mt-6 space-y-3">{body}</div>
          </div>
        </div>
      </div>
      {sbo && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú de tu cuenta">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setSbo(false)} />
          <div className="pop absolute inset-y-0 left-0 w-72 p-2">{box(<button onClick={() => setSbo(false)} aria-label="Cerrar menú" className="grid h-9 w-9 place-items-center rounded-full bg-white/10">✕</button>)}</div>
        </div>
      )}
      {edit && (
        <BookingDrawer slug={edit.business.slug} edit={{ bookingId: edit.id, paymentMethod: edit.paymentMethod, items: edit.appointments.map((a) => ({ serviceId: a.serviceId, staffId: a.staffId })) }} onClose={() => setEdit(null)} onDone={load} />
      )}
    </>
  );
}

function BookingHead({ b }) {
  const a = b.appointments[0];
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="font-semibold">{names(b)}</h3>
        <p className="text-sm text-muted"><Link to={`/n/${b.business.slug}`} className="hover:underline">{b.business.name}</Link>, {dShort(a.date)}, {hm(a.time)} con {a.staffName}</p>
      </div>
      <Badge status={b.status} />
    </div>
  );
}

// Detalle de la reserva: servicios con horario y profesional, extras, total, pago y lugar
function BookingDet({ b }) {
  const cur = b.business.currency;
  const ex = b.addOns.reduce((q, x) => q + x.price, 0);
  return (
    <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
      {b.appointments.map((a, k) => (
        <div key={a.id} className="flex justify-between gap-3">
          <span><b className="font-medium">{a.serviceName}</b><span className="block text-xs text-muted">{hm(a.time)} a {endTime(a.time, a.durationMin)}, {a.durationMin} min, con {a.staffName}</span></span>
          <span>{money(a.price - (k === 0 ? ex : 0), cur)}</span>
        </div>
      ))}
      {b.addOns.map((x) => <div key={x.id} className="flex justify-between text-muted"><span>Extra: {x.name}</span><span>{money(x.price, cur)}</span></div>)}
      <div className="flex justify-between border-t border-line pt-2 font-semibold"><span>Total</span><span>{money(b.total, cur)}</span></div>
      <p className="text-muted">Método de pago: {b.paymentMethod}</p>
      <p className="text-muted">{b.business.name}{b.business.address ? `, ${b.business.address}` : ''}</p>
    </div>
  );
}

function History({ list }) {
  const { slice, pager } = usePaged(list, 10);
  return (
    <>
      <h2 className="!mt-8 text-xl font-bold tracking-tight">Historial</h2>
      <p className="text-sm text-muted">Tus citas pasadas y canceladas.</p>
      <div className="space-y-3">
        {slice.map((b) => (
          <article key={b.id} className={BX}>
            <BookingHead b={b} />
            <BookingDet b={b} />
            <Link to={`/n/${b.business.slug}`} className={`${GB} mt-4 inline-block`}>Volver a reservar</Link>
          </article>
        ))}
      </div>
      {pager}
    </>
  );
}

// Calificar: citas completadas con filtros y paginación
const RF0 = { from: '', to: '', b: '', p: '', sv: '', s: '' };
function RateTab({ list, reload, empty0 }) {
  const { toast, confirm } = useApp();
  const [F, setF] = useState(RF0);
  const [rv, setRv] = useState({});
  const L = list.flatMap((b) => b.appointments.filter(done).map((a) => ({ a, b }))).sort((x, y) => (y.a.date + y.a.time).localeCompare(x.a.date + x.a.time));
  const uniq = (a) => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'es'));
  const R = L.filter(({ a, b }) => (!F.from || a.date >= F.from) && (!F.to || a.date <= F.to) && (!F.b || b.business.name === F.b) && (!F.p || a.staffName === F.p) && (!F.sv || a.serviceName === F.sv)
    && (!F.s || (F.s === 'none' ? !a.review : a.review && a.review.stars === +F.s)));
  const { slice, pager } = usePaged(R, 10);
  if (!L.length) return empty0('Aún no tienes citas completadas.');

  const publish = async (a) => {
    const r = rv[a.id] || {};
    if (!(await confirm('Publicar reseña', 'Tu reseña será visible en la página del negocio.', { ok: 'Sí, publicar', neutral: true }))) return;
    try { await api.post('/me/reviews', { appointmentId: a.id, stars: r.s, comment: (r.t || '').trim() }); toast('Reseña publicada'); reload(); } catch (e) { toast(e.message); }
  };
  const cnt = Object.keys(RF0).filter((k) => F[k] !== RF0[k]).length;
  const fld = (k, l, el) => <div><label htmlFor={`fmr${k}`} className="label">{l}</label>{el}</div>;
  const sel = (k, opts, all = 'Todos') => <select id={`fmr${k}`} value={F[k]} onChange={(e) => setF({ ...F, [k]: e.target.value })} className="field"><option value="">{all}</option>{opts.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>;

  return (
    <>
      <Filters count={cnt} onClear={() => setF(RF0)}>
        {fld('from', 'Desde', <input id="fmrfrom" type="date" value={F.from} onChange={(e) => setF({ ...F, from: e.target.value })} className="field" />)}
        {fld('to', 'Hasta', <input id="fmrto" type="date" value={F.to} onChange={(e) => setF({ ...F, to: e.target.value })} className="field" />)}
        {fld('b', 'Local', sel('b', uniq(L.map((x) => x.b.business.name))))}
        {fld('p', 'Profesional', sel('p', uniq(L.map((x) => x.a.staffName))))}
        {fld('sv', 'Servicio', sel('sv', uniq(L.map((x) => x.a.serviceName))))}
        {fld('s', 'Estrellas', sel('s', [['5', '5 estrellas'], ['4', '4 estrellas'], ['3', '3 estrellas'], ['2', '2 estrellas'], ['1', '1 estrella'], ['none', 'Sin calificar']], 'Todas'))}
      </Filters>
      {R.length ? (
        <>
          <div className="space-y-3">
            {slice.map(({ a, b }) => {
              const r = a.review ? { s: a.review.stars, t: a.review.comment } : rv[a.id] || { s: 0, t: '' };
              const ok = !!a.review;
              return (
                <article key={a.id} className={BX}>
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-navy">{initials(String(a.staffName || '').replace(/^(Dra?|Lic|Psic|Nut)\. /, ''))}</span>
                    <div className="min-w-0 flex-1 leading-tight"><p className="font-semibold">{a.staffName}</p><p className="text-sm text-muted">{a.serviceName}, {b.business.name}</p><p className="text-xs text-muted">{dShort(a.date)}</p></div>
                    {ok && <Badge status="pagada" label="Reseñada" />}
                  </div>
                  <div className="mt-4 flex gap-1" role="group" aria-label={`Calificación de ${a.serviceName}`}>
                    {[1, 2, 3, 4, 5].map((n) => <button key={n} disabled={ok} onClick={() => setRv({ ...rv, [a.id]: { ...r, s: n } })} aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`} aria-pressed={r.s >= n} className={`text-3xl leading-none transition hover:scale-110 ${r.s >= n ? 'text-warn' : 'text-line'}`}>★</button>)}
                  </div>
                  {ok ? <p className="mt-3 text-sm text-muted">{r.t || 'Gracias por calificar.'}</p> : (
                    <>
                      <textarea value={r.t} onChange={(e) => setRv({ ...rv, [a.id]: { ...r, t: e.target.value } })} rows={3} maxLength={1000} placeholder="Cuéntanos cómo fue tu experiencia" aria-label={`Reseña de ${a.serviceName}`} className="field mt-3 resize-none" />
                      <button disabled={!r.s} onClick={() => publish(a)} className="mt-3 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition active:scale-95 disabled:pointer-events-none disabled:opacity-40">Publicar reseña</button>
                    </>
                  )}
                </article>
              );
            })}
          </div>
          {pager}
        </>
      ) : <Empty>No hay calificaciones con esos filtros.</Empty>}
    </>
  );
}

// Mi perfil: foto, teléfono, redes, negocios más visitados y recomendados
const MSOC = [['ig', 'Instagram'], ['tt', 'TikTok'], ['x', 'X (Twitter)'], ['fb', 'Facebook']];
function Profile({ list }) {
  const { user, setUser, toast, confirm, offerUndo } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState(() => ({ t: user.phone || '', soc: { ...(user.socials || {}) }, otr: (user.socials?.otr || []).map((o) => ({ ...o })) }));
  const [all, setAll] = useState([]);
  useEffect(() => { api.get('/businesses?all=1').then(setAll).catch(() => setAll([])); }, []);

  const patch = (d) => api.patch('/auth/me', d).then(setUser);
  const photo = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try { await patch({ avatarUrl: await readImage(file, 400) }); toast('Foto de perfil actualizada'); } catch (ex) { toast(ex.message); }
  };
  const mailPh = async () => { try { await patch({ avatarUrl: mailAv(user.email, user.name) }); toast('Foto tomada de tu correo'); } catch (ex) { toast(ex.message); } };
  const delPh = async () => {
    if (!(await confirm('Quitar foto de perfil', 'Se quitará tu foto de perfil.', { ok: 'Sí, quitar' }))) return;
    const old = user.avatarUrl;
    try { await patch({ avatarUrl: null }); offerUndo('Foto de perfil quitada', () => patch({ avatarUrl: old })); } catch (ex) { toast(ex.message); }
  };
  const err = () => {
    const t = f.t.replace(/[\s()+-]/g, '');
    if (t && !/^\d{7,15}$/.test(t)) return 'El celular debe tener entre 7 y 15 dígitos';
    for (const [k, l] of MSOC) if (socUrl(k, f.soc[k]) === null) return `Revisa el dato de ${l}`;
    for (const o of f.otr) {
      const n = o.n.trim(), u = o.u.trim();
      if (!n && !u) continue;
      if (!n) return 'Escribe el nombre de la otra red';
      if (!okUrl(u)) return `El enlace de ${n} debe empezar con https://`;
    }
    return '';
  };
  const save = async () => {
    const e = err();
    if (e) return toast(e);
    if (!(await confirm('Guardar mi perfil', 'Se actualizarán tu celular y tus redes. Los negocios donde reservas verán tu celular.', { ok: 'Sí, guardar', neutral: true }))) return;
    const soc = {};
    MSOC.forEach(([k]) => { const v = (f.soc[k] || '').trim(); if (v) soc[k] = v; });
    soc.otr = f.otr.filter((o) => o.n.trim() && o.u.trim()).map((o) => ({ n: o.n.trim(), u: o.u.trim() }));
    try { await patch({ phone: f.t.replace(/[\s()+-]/g, ''), socials: soc }); toast('Perfil guardado'); } catch (ex) { toast(ex.message); }
  };

  // Negocios más visitados (reservas no canceladas)
  const live = list.filter((b) => !b.cancelled);
  const m = {};
  live.forEach((b) => {
    const v = m[b.business.id] || (m[b.business.id] = { b: b.business, n: 0, svs: {} });
    v.n++;
    b.appointments.forEach((a) => { v.svs[a.serviceName] = (v.svs[a.serviceName] || 0) + 1; });
  });
  const V = Object.values(m).map((v) => ({ ...v, top: Object.entries(v.svs).sort((a, c) => c[1] - a[1])[0][0] })).sort((x, y) => y.n - x.n);
  // Recomendados: por las categorías y zonas que más usa
  const W = {}, Z = {};
  live.forEach((b) => b.appointments.forEach((a) => { if (a.category) W[a.category] = (W[a.category] || 0) + 1; }));
  V.forEach((v) => { Z[v.b.zone] = (Z[v.b.zone] || 0) + v.n; });
  const vis = new Set(V.map((v) => v.b.id));
  const Lr = all.map((b) => { const hit = b.tags.filter((t) => W[t]); return { b, hit, vis: vis.has(b.id), score: hit.reduce((q, t) => q + W[t], 0) * 10 + (Z[b.zone] || 0) * 2 + b.rating }; }).filter((x) => x.hit.length);
  const nw = Lr.filter((x) => !x.vis).sort((a, c) => c.score - a.score);
  const R = (nw.length >= 3 ? nw : [...nw, ...Lr.filter((x) => x.vis).sort((a, c) => c.score - a.score)]).slice(0, 4);
  const pi = (id, l, v, on, ph) => <div><label htmlFor={id} className="label">{l}</label><input id={id} value={v} onChange={on} placeholder={ph} className="field" /></div>;

  return (
    <>
      <div className={BX}>
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={user.name} url={user.avatarUrl} size="h-24 w-24 text-lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold">Foto de perfil</h2>
            <p className="text-sm text-muted">Los negocios donde reservas la verán en tu ficha.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className={`${GB} cursor-pointer text-sm focus-within:ring-2 focus-within:ring-brand`}>Subir foto<input type="file" accept="image/*" className="sr-only" onChange={photo} /></label>
              <button onClick={mailPh} className={GB}>Usar la foto de mi correo</button>
              {user.avatarUrl && <button onClick={delPh} className={`${GB} text-bad`}>Quitar foto</button>}
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="mpn" className="label">Nombre</label><input id="mpn" value={user.name} disabled className="field opacity-70" /></div>
          <div><label htmlFor="mpe" className="label">Correo</label><input id="mpe" value={user.email} disabled className="field opacity-70" /></div>
          <div className="sm:col-span-2">
            <label htmlFor="mpt" className="label">Número de teléfono</label>
            <input id="mpt" type="tel" inputMode="tel" value={f.t} onChange={(e) => setF({ ...f, t: e.target.value })} placeholder="Ej. 3001234567" autoComplete="tel" className="field" />
            <p className="mt-1 text-xs text-muted">Lo usamos para enviarte recordatorios por SMS y WhatsApp.</p>
          </div>
        </div>
        <h3 className="mt-6 font-semibold">Mis redes sociales</h3>
        <p className="text-sm text-muted">Escribe tu usuario (@usuario) o el enlace completo.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {MSOC.map(([k, l]) => <div key={k}>{pi(`ms_${k}`, l, f.soc[k] || '', (e) => setF({ ...f, soc: { ...f.soc, [k]: e.target.value } }), '@usuario')}</div>)}
        </div>
        <div className="mt-3 space-y-2">
          {f.otr.map((o, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input value={o.n} onChange={(e) => setF({ ...f, otr: f.otr.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)) })} placeholder="Nombre de la red" aria-label="Nombre de la red" className="field sm:!w-48" />
              <input value={o.u} onChange={(e) => setF({ ...f, otr: f.otr.map((x, j) => (j === i ? { ...x, u: e.target.value } : x)) })} placeholder="https://..." aria-label="Enlace de la red" className="field min-w-0 flex-1" />
              <button onClick={() => setF({ ...f, otr: f.otr.filter((_, j) => j !== i) })} aria-label={`Quitar red ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full border border-line text-bad transition hover:bg-soft">✕</button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => (f.otr.length >= 4 ? toast('Máximo 4 redes adicionales') : setF({ ...f, otr: [...f.otr, { n: '', u: '' }] }))} className={GB}>+ Otra red</button>
          <button onClick={save} className={BB}>Guardar perfil</button>
        </div>
      </div>

      <h2 className="!mt-8 text-xl font-bold tracking-tight">Los negocios que más visitas</h2>
      {V.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {V.slice(0, 4).map((v, k) => (
            <article key={v.b.id} className={`${BX} flex items-center gap-4`}>
              <BizAv b={v.b} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate font-semibold">{v.b.name}{k === 0 && <span className="ml-1 rounded-full bg-soft px-2 py-0.5 text-xs font-medium text-bt">Tu favorito</span>}</p>
                <p className="text-sm text-muted">{v.n} {v.n === 1 ? 'visita' : 'visitas'}, sueles pedir {v.top}</p>
              </div>
              <button onClick={() => nav(`/n/${v.b.slug}`)} className={`${GB} shrink-0`}>Reservar</button>
            </article>
          ))}
        </div>
      ) : <Empty>Cuando reserves en un negocio aparecerá aquí.</Empty>}

      <section className="!mt-8 rounded-3xl border p-5 sm:p-6" style={{ background: 'rgba(156,171,249,.14)', borderColor: 'rgba(156,171,249,.5)' }} aria-labelledby="recT">
        <span className="inline-flex rounded-full bg-surface px-3 py-1 text-xs font-medium text-bt">Seleccionados para ti</span>
        <h2 id="recT" className="mt-2 text-xl font-bold tracking-tight">Recomendados para ti</h2>
        <p className="text-sm text-muted">Según los servicios y negocios que más usas.</p>
        {R.length ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {R.map((x) => (
              <article key={x.b.id} className={`${BX} flex flex-col`}>
                <div className="flex items-center gap-3">
                  <BizAv b={x.b} size="h-12 w-12" />
                  <div className="min-w-0 flex-1 leading-tight"><p className="truncate font-semibold">{x.b.name}</p><p className="text-sm text-muted">{x.b.tagline}</p></div>
                  <span className="text-sm font-medium"><span className="text-warn">★</span> {Number(x.b.rating).toFixed(1).replace('.', ',')}</span>
                </div>
                <p className="mt-3 text-sm">{x.vis ? 'Ya la conoces. ' : ''}Porque reservas {x.hit.join(' y ').toLowerCase()}. Zona {x.b.zone}{x.b.address ? `, ${x.b.address}` : ''}.</p>
                <button onClick={() => nav(`/n/${x.b.slug}`)} className={`mt-3 ${GB} self-start`}>Ver negocio</button>
              </article>
            ))}
          </div>
        ) : <div className="mt-3"><Empty>Reserva un servicio y te recomendaremos negocios parecidos.</Empty></div>}
      </section>
    </>
  );
}
