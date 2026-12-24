import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { OkCheck, Spinner } from './ui.jsx';
import { DCL, PriceH, dcTag, hasDc, pT } from './public/kit.jsx';
import { dShort, firstName, hm, initials, money, parseIso } from '../lib/format.js';

/**
 * Reserva en 3 pasos (servicios y profesional, fecha y hora, revisar y confirmar).
 * Para reagendar se pasa `edit` = { bookingId, items:[{serviceId, staffId}], paymentMethod } y empieza en el paso 2 (2 pasos).
 */
export default function BookingDrawer({ slug, serviceId, edit, onClose, onDone }) {
  const { user, toast, confirm } = useApp();
  const nav = useNavigate();
  const [shop, setShop] = useState(null);
  const [step, setStep] = useState(edit ? 2 : 1);
  const [svcs, setSvcs] = useState(edit ? edit.items.map((i) => i.serviceId) : serviceId ? [serviceId] : []);
  const [pros, setPros] = useState(edit ? Object.fromEntries(edit.items.map((i) => [i.serviceId, i.staffId])) : {});
  const [ads, setAds] = useState([]);
  const [days, setDays] = useState(null);
  const [date, setDate] = useState(null);
  const [av, setAv] = useState(null);
  const [time, setTime] = useState(null);
  const [pay, setPay] = useState('');
  const [guest, setGuest] = useState({ name: '', email: '', phone: user?.phone || '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef();

  useEffect(() => {
    api.get(`/businesses/${slug}`).then((d) => { setShop(d); setPay(d.paymentMethods[0] || ''); }).catch((e) => { toast(e.message); onClose(); });
    requestAnimationFrame(() => setOpen(true));
    const k = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (shop) setTimeout(() => panel.current?.querySelector('button')?.focus(), 60); }, [shop]);

  const items = useMemo(() => svcs.map((id) => ({ serviceId: id, staffId: pros[id] || null })), [svcs, pros]);
  const cur = shop?.business.currency;

  // Paso 2: días disponibles (14) y horarios del día elegido
  useEffect(() => {
    if (step !== 2 || !items.length) return;
    setDays(null);
    api.post(`/businesses/${slug}/availability/days`, { items, days: 14, ignoreBookingId: edit?.bookingId }).then((d) => {
      setDays(d);
      setDate((c) => (d.find((x) => x.date === c && x.available) ? c : d.find((x) => x.available)?.date || null));
    }).catch((e) => toast(e.message));
  }, [step, items, slug, edit?.bookingId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (step !== 2 || !date) return setAv(null);
    setAv(null);
    setTime((t) => t);
    api.post(`/businesses/${slug}/availability`, { date, items, ignoreBookingId: edit?.bookingId }).then((a) => {
      setAv(a);
      setTime((t) => (a.slots.some((s) => s.time === t) ? t : null));
    }).catch((e) => toast(e.message));
  }, [date, step, items, slug, edit?.bookingId]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() { setOpen(false); setTimeout(onClose, 250); }
  if (!shop) return <Shell open={open} onClose={close}><Spinner /></Shell>;

  const S = shop.services;
  const chosen = svcs.map((id) => S.find((s) => s.id === id)).filter(Boolean);
  const extras = ads.map((id) => shop.addOns.find((a) => a.id === id)).filter(Boolean);
  const total = chosen.reduce((q, s) => q + s.finalPrice, 0) + extras.reduce((q, a) => q + a.price, 0);
  const dur = chosen.reduce((q, s) => q + s.durationMin, 0);
  const candidates = (s) => shop.staff.filter((p) => !s.staffIds.length || s.staffIds.includes(p.id));
  const staffName = (id) => shop.staff.find((p) => p.id === id)?.name;
  const tog = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const names = chosen.map((s) => s.name).join(' + ');

  const guestErr = () => {
    if (edit) return '';
    const t = guest.phone.replace(/[\s()+-]/g, '');
    if (!user && !guest.name.trim()) return 'Escribe tu nombre';
    if (!user && !/^\S+@\S+\.\S+$/.test(guest.email.trim())) return 'Escribe un correo válido para enviarte la confirmación';
    if (t && !/^\d{7,15}$/.test(t)) return 'El celular debe tener entre 7 y 15 dígitos';
    return '';
  };
  const ask = async () => {
    const e = guestErr();
    setErr(e);
    if (e) return;
    const ok = await confirm(
      edit ? 'Confirmar el cambio de tu cita' : 'Confirmar tu reserva',
      <><span className="block font-semibold text-ink">{names}.</span><span className="mt-2 block">{shop.business.name}, {dShort(date)} a las {hm(time)}.</span></>,
      { ok: 'Sí, confirmar', neutral: true },
    );
    if (ok) save();
  };
  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      if (edit) {
        await api.post(`/me/bookings/${edit.bookingId}/reschedule`, { date, time, staffIds: svcs.map((id) => pros[id] || null) });
        toast('Cita reagendada');
      } else {
        await api.post(`/businesses/${slug}/bookings`, { date, time, items, addOnIds: ads, paymentMethod: pay, guest: { name: guest.name.trim(), email: guest.email.trim(), phone: guest.phone.trim() } });
      }
      setStep(4);
      onDone?.();
    } catch (e) {
      setErr(e.message);
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };

  const card = (on, onClick, t, s, p, ac) => (
    <button onClick={onClick} role="checkbox" aria-checked={on} className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition active:scale-[.99] ${on ? 'border-brand bg-soft' : 'border-line hover:border-accent'}${ac ? ` ${DCL}` : ''}`}>
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-brand bg-brand' : 'border-line'}`}>{on && <span className="h-2 w-2 rounded-full bg-surface" />}</span>
      <span className="flex-1"><span className="block font-medium">{t}</span><span className="block text-sm text-muted">{s}</span></span>
      <span className="font-semibold">{p}</span>
    </button>
  );

  if (step === 4) {
    return (
      <Shell open={open} onClose={close}>
        <div className="grid flex-1 place-items-center p-8 text-center">
          <div>
            <OkCheck />
            <h2 className="mt-5 text-2xl font-bold tracking-tight">{edit ? '¡Cita reagendada con éxito!' : '¡Cita agendada con éxito!'}</h2>
            <p className="mt-2 text-muted">{dShort(date)}, {hm(time)}. Te enviamos la confirmación por correo.</p>
            {user ? (
              <button onClick={() => { close(); nav('/cuenta?tab=up'); }} className="mt-6 rounded-full bg-brand px-6 py-3 font-semibold text-white transition active:scale-95">Ver mis citas</button>
            ) : (
              <button onClick={() => { close(); nav('/acceso?tab=reg&role=client&skip=1'); }} className="mt-6 rounded-full bg-brand px-6 py-3 font-semibold text-white transition active:scale-95">Crear cuenta para gestionar tus citas</button>
            )}
          </div>
        </div>
      </Shell>
    );
  }

  const T = ['Elige servicios y profesional', edit ? 'Elige nueva fecha y hora' : 'Elige fecha y hora', 'Revisa y confirma'];
  const first = edit ? 2 : 1, m = edit ? 2 : 3, n = step - first + 1;
  const ok = step === 1 ? svcs.length > 0 : step === 2 ? !!time : true;
  const free = new Set((av?.slots || []).map((s) => s.time));

  return (
    <Shell open={open} onClose={close} panel={panel}>
      <div className="px-6 pb-3 pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted">Paso {n} de {m}</p>
            <h2 className="text-xl font-bold tracking-tight">{T[step - 1]}</h2>
          </div>
          <button onClick={close} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-full border border-line transition hover:bg-soft">✕</button>
        </div>
        <div className="mt-4 flex gap-1.5">{Array.from({ length: m }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < n ? 'bg-brand' : 'bg-line'}`} />)}</div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-3">
        {step === 1 && (
          <>
            <div className="space-y-2">
              {S.map((s) => {
                const on = svcs.includes(s.id);
                const sp = pros[s.id] || 0;
                return (
                  <div key={s.id}>
                    {card(on, () => tog(svcs, setSvcs, s.id), s.name, `${s.durationMin} min${hasDc(s) ? `, ${dcTag(s, cur)}${s.discountNote ? `: ${s.discountNote}` : ''}` : ''}`, <PriceH s={s} cur={cur} />, hasDc(s))}
                    {on && (
                      <div className="pop mb-3 mt-2 rounded-2xl bg-soft p-3">
                        <p className="mb-2 text-xs font-medium text-muted">¿Quién te atiende?</p>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {[{ id: 0, n: 'Cualquiera', i: '★', r: 'Disponible' }, ...candidates(s).map((p) => ({ id: p.id, n: firstName(p.name), i: p.initials || initials(p.name), r: p.role }))].map((p) => (
                            <button key={p.id} onClick={() => setPros({ ...pros, [s.id]: p.id || null })} aria-pressed={sp === p.id} className={`flex shrink-0 items-center gap-2 rounded-full border bg-surface py-1 pl-1 pr-3 text-left transition ${sp === p.id ? 'border-brand' : 'border-line hover:border-accent'}`}>
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-navy">{p.i}</span>
                              <span className="text-sm font-medium leading-tight">{p.n}<span className="block text-[11px] font-normal text-muted">{p.r}</span></span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {shop.addOns.length > 0 && (
              <>
                <h3 className="mb-2 mt-6 text-sm font-semibold">Añade extras</h3>
                <div className="space-y-2">{shop.addOns.map((a) => <div key={a.id}>{card(ads.includes(a.id), () => tog(ads, setAds, a.id), a.name, 'Extra', `+${money(a.price, cur)}`)}</div>)}</div>
              </>
            )}
          </>
        )}

        {step === 2 && (!days ? <Spinner label="Buscando horarios…" /> : (
          <>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Fechas">
              {days.map((d) => {
                const x = parseIso(d.date);
                return (
                  <button key={d.date} disabled={!d.available} title={d.reason || ''} onClick={() => { setDate(d.date); setTime(null); }} aria-pressed={date === d.date} aria-label={`${dShort(d.date)}${d.available ? '' : ', no disponible'}`} className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border py-3 transition ${date === d.date ? 'border-brand bg-brand text-white' : d.available ? 'border-line hover:border-accent' : 'dis'}`}>
                    <span className="text-xs">{x.toLocaleDateString('es', { weekday: 'short' })}</span>
                    <span className="text-lg font-semibold">{x.getDate()}</span>
                    <span className="text-[10px]">{x.toLocaleDateString('es', { month: 'short' })}</span>
                  </button>
                );
              })}
            </div>
            <p className="mb-2 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded border border-line" />Disponible</span>
              <span className="flex items-center gap-1.5"><span className="dis inline-block h-3 w-3 rounded border" />No disponible: negocio cerrado o sin horarios</span>
            </p>
            {!days.some((d) => d.available) && <p role="alert" className="rounded-xl bg-bad/10 p-3 text-sm text-bad">No hay fechas disponibles en los próximos 14 días.</p>}
            <h3 className="mb-3 mt-3 text-sm font-semibold">Horarios disponibles</h3>
            {date && !av ? <Spinner label="" /> : (
              <div className="grid grid-cols-3 gap-2">
                {(av?.times || []).map((t) => {
                  const a = free.has(t);
                  return <button key={t} disabled={!a} onClick={() => setTime(t)} aria-pressed={time === t} className={`rounded-xl border py-2.5 text-sm font-medium transition ${time === t ? 'border-brand bg-brand text-white' : a ? 'border-line hover:border-accent hover:bg-soft' : 'dis'}`}>{hm(t)}</button>;
                })}
              </div>
            )}
          </>
        ))}

        {step === 3 && (
          <>
            <div className="rounded-2xl border border-line bg-soft p-5">
              <p className="font-semibold">{dShort(date)}, desde las {hm(time)}</p>
              <p className="text-sm text-muted">{dur} min en total</p>
              <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                {chosen.map((s) => (
                  <div key={s.id} className="flex justify-between"><span>{s.name}<span className="block text-xs text-muted">{pros[s.id] ? staffName(pros[s.id]) : 'Primer profesional libre'}</span></span><span><PriceH s={s} cur={cur} /></span></div>
                ))}
                {extras.map((a) => <div key={a.id} className="flex justify-between text-muted"><span>{a.name}</span><span>{money(a.price, cur)}</span></div>)}
                <div className="flex justify-between border-t border-line pt-3 text-base font-bold"><span>Total</span><span>{pT(total, cur)}</span></div>
              </div>
            </div>
            {edit ? (
              edit.paymentMethod && <p className="mt-5 text-sm text-muted">Método de pago: {edit.paymentMethod}</p>
            ) : (
              <>
                <h3 className="mb-2 mt-5 text-sm font-semibold">Pago</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {shop.paymentMethods.map((p) => <button key={p} onClick={() => setPay(p)} aria-pressed={pay === p} className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${pay === p ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`}>{p}</button>)}
                </div>
                <h3 className="mb-2 mt-5 text-sm font-semibold">{user ? 'Contacto' : 'Tus datos'}</h3>
                <div className="space-y-2">
                  {!user && (
                    <>
                      <input value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} className="field" placeholder="Nombre completo" aria-label="Nombre completo" autoComplete="name" />
                      <input type="email" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} className="field" placeholder="Correo electrónico" aria-label="Correo electrónico" autoComplete="email" />
                    </>
                  )}
                  <input type="tel" inputMode="tel" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} className="field" placeholder="Celular (opcional)" aria-label="Celular" autoComplete="tel" />
                  <p className="text-xs leading-relaxed text-muted">Agrega tu número celular para recibir recordatorios de tu cita por SMS y WhatsApp, de 1 a 2 días antes, con los detalles y la ubicación.</p>
                  {!user && <p className="text-sm text-muted">¿Ya tienes cuenta? <button onClick={() => { close(); nav(`/acceso?tab=login&role=client&next=${encodeURIComponent(`/n/${slug}`)}`); }} className="font-medium text-bt underline">Inicia sesión</button></p>}
                </div>
              </>
            )}
            <p className="mt-2 min-h-4 text-sm text-bad" role="alert">{err}</p>
            <p className="mt-3 rounded-xl bg-soft p-4 text-sm leading-relaxed text-muted">Cancelación gratuita hasta 24 horas antes. Después se cobra el 50 % del servicio. Si no te presentas, se cobra el total.</p>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 border-t border-line p-4">
        <div className="flex-1"><p className="text-xs text-muted">Total, {dur} min</p><p className="text-xl font-bold">{pT(total, cur)}</p></div>
        {step > first && <button onClick={() => { setErr(''); setStep(step - 1); }} className="rounded-full border border-line px-5 py-3 font-medium transition hover:bg-soft">Atrás</button>}
        <button disabled={!ok || busy} onClick={() => (step === 3 ? ask() : setStep(step + 1))} className="rounded-full bg-brand px-6 py-3 font-semibold text-white transition active:scale-95 disabled:pointer-events-none disabled:opacity-40">
          {busy ? 'Guardando…' : step === 3 ? (edit ? 'Confirmar cambio' : 'Confirmar reserva') : 'Continuar'}
        </button>
      </div>
    </Shell>
  );
}

function Shell({ open, onClose, children, panel }) {
  return (
    <div className="fixed inset-0 z-40">
      <div className={`absolute inset-0 bg-navy/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <aside ref={panel} role="dialog" aria-modal="true" aria-label="Reservar cita" className={`absolute bottom-0 right-0 flex max-h-[92%] w-full flex-col rounded-t-3xl bg-surface shadow-2xl transition-transform duration-300 sm:top-0 sm:max-h-none sm:w-[440px] sm:rounded-none sm:rounded-l-3xl ${open ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-full sm:translate-y-0'}`}>
        {children}
      </aside>
    </div>
  );
}
