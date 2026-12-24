// Modales de citas del negocio: detalle con tres estados, cambio de reserva, aviso al cliente, nueva reserva y fotos
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api, qs } from '../../lib/api.js';
import { Avatar, Modal, Spinner, Field } from '../../components/ui.jsx';
import { dShort, endTime, hm, money, readImage, todayIso, isDead, priceLabel } from '../../lib/format.js';
import { useBiz } from './BizLayout.jsx';
import { ATT, BadgeM, CH, ESTM, MAPS, PYS, stErr, useGo } from '../../components/biz-ops/shared.jsx';
import { AvailDate } from '../../components/biz-ops/Calendars.jsx';

const LBL = { state: 'el estado de la cita', attendance: 'la asistencia', payState: 'el pago' };

// Acciones con confirmación: cambiar uno de los tres estados y cancelar (con aviso y deshacer)
export function useApptActions() {
  const { confirm, toast, offerUndo } = useApp();
  const restore = async (a, prev, after) => { await api.post(`/biz/appointments/${a.id}/state/restore`, prev); after?.(); };
  const cancelAsk = async (a, after) => {
    if (a.payState === 'pagada') return toast('La cita está pagada: cambia el pago antes de cancelarla.');
    if (!(await confirm('¿Cancelar esta cita?', `Se cancelará la cita de ${a.clientName} (${a.serviceName}, ${dShort(a.date)}, ${hm(a.time)}) y se avisará al cliente por los canales activos.`, { ok: 'Sí, cancelar cita' }))) return false;
    try {
      const r = await api.patch(`/biz/appointments/${a.id}/state`, { field: 'state', value: 'cancelada' });
      after?.(r.appointment);
      offerUndo(`Cita cancelada${r.sent ? '. Se notificó al cliente' : ''}`, () => restore(a, r.previous, after));
      return true;
    } catch (e) { toast(e.message); return false; }
  };
  const stAsk = async (a, f, v, after) => {
    if (f === 'state' && v === 'cancelada') return cancelAsk(a, after);
    if (f === 'state' && a.state === v) return toast('La cita ya tiene ese estado');
    const nv = f !== 'state' && a[f] === v ? '' : v;
    const err = stErr(a, f, nv);
    if (err) return toast(err);
    const M = MAPS[f];
    const from = a[f] ? M[a[f]][0] : 'Sin registrar', to = nv ? M[nv][0] : 'Sin registrar';
    if (!(await confirm('Cambiar estado', `¿Cambiar ${LBL[f]} de la cita de ${a.clientName} de "${from}" a "${to}"?`, { ok: 'Sí, cambiar', neutral: true }))) return false;
    try {
      const r = await api.patch(`/biz/appointments/${a.id}/state`, { field: f, value: nv || null });
      after?.(r.appointment);
      toast(`Estado actualizado: ${to}.${r.autoAttended ? ' También se marcó como "Asistió".' : ''}`);
      return true;
    } catch (e) { toast(e.message); return false; }
  };
  return { stAsk, cancelAsk };
}

export function AppointmentModal({ id, onClose, onChanged, initialMode = 'view' }) {
  const { toast } = useApp();
  const { cur } = useBiz();
  const go = useGo();
  const { stAsk, cancelAsk } = useApptActions();
  const [a, setA] = useState(null);
  const [mode, setMode] = useState(initialMode);
  useEffect(() => { api.get(`/biz/appointments/${id}`).then(setA).catch((e) => { toast(e.message); onClose(); }); }, [id]); // eslint-disable-line

  if (!a) return <Modal onClose={onClose}><Spinner /></Modal>;
  const changed = () => onChanged?.();
  const doCancel = async () => { if (await cancelAsk(a, changed)) onClose(); };
  if (mode === 'edit') return <EditAppointment appt={a} onClose={onClose} onBack={() => setMode('view')} onCancel={doCancel} onSaved={(up) => { setA(up); changed(); setMode('notify'); }} />;
  if (mode === 'notify') return <NotifyModal appt={a} onClose={onClose} />;

  const past = a.date < todayIso(), fut = a.date > todayIso(), canc = a.state === 'cancelada';
  const canEdit = !past && !isDead(a);
  const canCancel = canEdit && a.payState !== 'pagada';
  const ask = async (f, k) => { if (await stAsk(a, f, k, changed)) onClose(); };
  const grp = (t, f, M, curV, off, note) => (
    <>
      <h3 className="mb-2 mt-5 text-sm font-semibold">{t}</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t}>
        {Object.keys(M).map((k) => (
          <button key={k} disabled={off} onClick={() => ask(f, k)} aria-pressed={curV === k} className={`rounded-full border px-3 py-1.5 text-sm transition hover:bg-soft disabled:pointer-events-none disabled:opacity-40 ${curV === k ? 'border-brand bg-soft font-semibold' : 'border-line'}`}>{M[k][0]}</button>
        ))}
      </div>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  );
  const toPro = () => { onClose(); go.pro(a.staffId, 'Volver'); };

  return (
    <Modal onClose={onClose} wide="max-w-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <button onClick={() => { onClose(); go.cli(a.clientId); }} title={`Ver los datos de ${a.clientName}`} className="text-left text-xl font-bold tracking-tight hover:underline">{a.clientName}</button>
          <p className="text-sm text-muted">{a.serviceName}</p>
        </div>
        <div className="flex flex-col items-end gap-1"><BadgeM m={ESTM} k={a.state} />{a.attendance && <BadgeM m={ATT} k={a.attendance} />}{a.payState && <BadgeM m={PYS} k={a.payState} />}</div>
      </div>
      <dl className="mt-5 space-y-2 text-sm">
        {[['Fecha', dShort(a.date)], ['Profesional', <button key="p" onClick={toPro} title={`Ver el historial de ${a.staffName}`} className="text-right hover:underline">{a.staffName}</button>], ['Horario', `${hm(a.time)} a ${endTime(a.time, a.durationMin)}`], ['Importe', money(a.price, cur)], ['Método de pago', a.paymentMethod], ['Celular', a.client?.phone || '-'], ['Correo', a.client?.email || '-']].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
        ))}
      </dl>
      {grp('Estado de la cita', 'state', ESTM, a.state, false)}
      {grp('¿El cliente asistió?', 'attendance', ATT, a.attendance, canc || fut, canc ? 'La cita está cancelada.' : fut ? 'Se registra el mismo día de la cita o después.' : 'Vuelve a tocar la opción elegida para quitarla.')}
      {grp('Pago', 'payState', PYS, a.payState, canc, canc ? 'La cita está cancelada.' : '')}
      {!canEdit && <p className="mt-4 rounded-xl bg-soft p-3 text-sm text-muted">{past ? 'Esta cita ya pasó: no se puede cambiar la reserva.' : 'Esta cita está cancelada o el cliente no asistió: no se puede cambiar la reserva.'}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {canEdit && <button onClick={() => setMode('edit')} className="btn-primary flex-1">Cambiar reserva</button>}
        {canCancel && <button onClick={doCancel} className="btn-ghost flex-1 text-bad">Cancelar cita</button>}
        <button onClick={onClose} className="btn-ghost flex-1">Cerrar</button>
      </div>
    </Modal>
  );
}

// Horarios libres de un profesional en un día
export function useSlots(date, staffId, durationMin, ignore) {
  const [s, setS] = useState(null);
  useEffect(() => {
    if (!date || !staffId) return;
    setS(null);
    api.get('/biz/slots' + qs({ date, staffId, durationMin, ignore })).then(setS).catch(() => setS({ slots: [], open: false }));
  }, [date, staffId, durationMin, ignore]);
  return s;
}

function TimeSelect({ id, slots, value, onChange, keep }) {
  if (!slots) return <p className="field text-muted">Cargando horarios…</p>;
  if (!slots.open) return <p className="field text-bad">{slots.reason || 'No disponible'}</p>;
  const L = keep && !slots.slots.some((s) => s.time === keep) ? [{ time: keep, free: true }, ...slots.slots] : slots.slots;
  return (
    <select id={id} value={value || ''} onChange={(e) => onChange(e.target.value)} className="field">
      <option value="" disabled>Elige una hora</option>
      {L.map((s) => <option key={s.time} value={s.time} disabled={!s.free}>{hm(s.time)}{s.free ? '' : ' (no disponible)'}</option>)}
    </select>
  );
}

function EditAppointment({ appt, onClose, onBack, onSaved, onCancel }) {
  const { confirm, toast } = useApp();
  const go = useGo();
  const [staff, setStaff] = useState([]);
  const [f, setF] = useState({ staffId: appt.staffId, date: appt.date, time: appt.time });
  const [err, setErr] = useState('');
  const slots = useSlots(f.date, f.staffId, appt.durationMin, appt.id);
  const keep = f.date === appt.date && f.staffId === appt.staffId ? appt.time : null;
  useEffect(() => { api.get('/biz/catalog').then((c) => setStaff(c.staff)); }, []);
  useEffect(() => {
    if (slots?.slots && f.time !== keep && !slots.slots.find((s) => s.time === f.time && s.free)) setF((x) => ({ ...x, time: keep || slots.slots.find((s) => s.free)?.time || '' }));
  }, [slots]); // eslint-disable-line

  const save = async () => {
    setErr('');
    if (f.date === appt.date && f.time === appt.time && f.staffId === appt.staffId) { onClose(); return toast('No hubo cambios'); }
    if (!f.time) return setErr('Ese profesional ya tiene una cita en ese horario');
    const to = staff.find((s) => s.id === f.staffId)?.name;
    if (!(await confirm('Guardar cambios de la reserva', `La cita de ${appt.clientName} pasará de ${dShort(appt.date)}, ${hm(appt.time)} con ${appt.staffName} a ${dShort(f.date)}, ${hm(f.time)} con ${to}.`, { ok: 'Sí, guardar cambios', neutral: true }))) return;
    try { onSaved(await api.patch(`/biz/appointments/${appt.id}`, f)); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">Cambiar reserva</h2>
      <p className="text-sm text-muted"><button onClick={() => { onClose(); go.cli(appt.clientId); }} className="text-left font-medium hover:underline">{appt.clientName}</button>, {appt.serviceName}</p>
      <div className="mt-4 space-y-3">
        <Field label="Profesional" id="ep"><select id="ep" className="field" value={f.staffId} onChange={(e) => setF({ ...f, staffId: +e.target.value })}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <AvailDate value={f.date} onChange={(date) => setF((x) => ({ ...x, date }))} staffId={f.staffId} durationMin={appt.durationMin} ignore={appt.id} />
        <Field label="Hora" id="et"><TimeSelect id="et" slots={slots} value={f.time} keep={keep} onChange={(time) => setF({ ...f, time })} /></Field>
      </div>
      <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-2 flex gap-2"><button onClick={onBack} className="btn-ghost flex-1">Volver</button><button onClick={save} className="btn-primary flex-1">Guardar cambios</button></div>
      <button onClick={onCancel} className="mt-3 w-full rounded-full border border-bad/40 py-2.5 text-sm font-semibold text-bad transition hover:bg-bad/10">Cancelar esta cita</button>
    </Modal>
  );
}

// askNotify: después de cambiar o mover una reserva
export function NotifyModal({ appt, onClose }) {
  const { toast } = useApp();
  const c = appt.client || {};
  const opts = [['email', 'Correo', c.email], ['sms', 'SMS', c.phone], ['wa', 'WhatsApp', c.phone]];
  const [sel, setSel] = useState(null);
  useEffect(() => {
    api.get('/biz/messages').then((m) => setSel(opts.filter(([k, , to]) => to && (k === 'email' || m.channels?.[k])).map(([k]) => k)))
      .catch(() => setSel(opts.filter(([k, , to]) => to && k === 'email').map(([k]) => k)));
  }, []); // eslint-disable-line
  const send = async () => {
    onClose();
    if (!sel?.length) return toast('Reserva actualizada sin notificar');
    try { const r = await api.post(`/biz/appointments/${appt.id}/notify`, { channels: sel }); toast(r.sent ? `Notificación enviada por ${sel.map((k) => CH[k]).join(', ')}` : 'Reserva actualizada'); } catch (e) { toast(e.message); }
  };
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">Reserva actualizada</h2>
      <p className="mt-1 text-sm text-muted">{appt.clientName}: {dShort(appt.date)}, {hm(appt.time)} con {appt.staffName}. ¿Quieres avisarle al cliente del cambio?</p>
      <div className="mt-4 space-y-2">
        {opts.map(([k, l, to]) => (
          <label key={k} className={`flex items-center gap-3 rounded-xl border border-line p-3 text-sm ${to ? '' : 'opacity-50'}`}>
            <input type="checkbox" disabled={!to} checked={!!sel?.includes(k)} onChange={(e) => setSel(e.target.checked ? [...(sel || []), k] : (sel || []).filter((x) => x !== k))} className="h-4 w-4 accent-[#4233CE]" />
            <span className="flex-1">{l}<span className="block text-xs text-muted">{to || 'Sin dato de contacto'}</span></span>
          </label>
        ))}
      </div>
      <div className="mt-6 flex gap-2"><button onClick={() => { onClose(); toast('Reserva actualizada sin notificar'); }} className="btn-ghost flex-1">No notificar</button><button onClick={send} className="btn-primary flex-1">Enviar notificación</button></div>
    </Modal>
  );
}

const NC0 = { name: '', docId: '', phone: '', email: '' };
export function NewReservation({ date: d0, clientId, onClose, onSaved }) {
  const { toast } = useApp();
  const { cur, payOn } = useBiz();
  const [cat, setCat] = useState(null);
  const [clients, setClients] = useState([]);
  const [q, setQ] = useState('');
  const [drop, setDrop] = useState(false);
  const [client, setClient] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [nc, setNc] = useState(NC0);
  const [f, setF] = useState({ serviceId: 0, staffId: 0, date: d0 && d0 >= todayIso() ? d0 : todayIso(), time: '', paymentMethod: '', reminderDays: 1 });
  const [err, setErr] = useState('');
  const svcs = useMemo(() => (cat?.services || []).filter((s) => s.online !== false), [cat]);
  const svc = svcs.find((s) => s.id === f.serviceId);
  const slots = useSlots(f.date, f.staffId, svc?.durationMin || 30);

  useEffect(() => {
    api.get('/biz/catalog').then((c) => { setCat(c); const L = c.services.filter((s) => s.online !== false); setF((x) => ({ ...x, serviceId: L[0]?.id || 0, staffId: c.staff[0]?.id || 0 })); });
    api.get('/biz/clients').then((r) => { setClients(r.clients); if (clientId) setClient(r.clients.find((c) => c.id === clientId) || null); });
    api.get('/biz/messages').then((m) => setF((x) => ({ ...x, reminderDays: m.reminderDays ?? 1 }))).catch(() => {});
  }, [clientId]);
  useEffect(() => {
    if (slots?.slots && !slots.slots.find((s) => s.time === f.time && s.free)) setF((x) => ({ ...x, time: slots.slots.find((s) => s.free)?.time || '' }));
  }, [slots]); // eslint-disable-line

  const ql = q.trim().toLowerCase();
  const matches = clients.filter((c) => !ql || [c.name, c.docId, c.email].some((v) => (v || '').toLowerCase().includes(ql))).slice(0, 5);

  const save = async () => {
    setErr('');
    if (!client && !isNew) return setErr('Elige un cliente o agrega uno nuevo');
    if (!svc) return setErr('Añade un servicio al catálogo primero');
    if (!f.time) return setErr(slots && !slots.open ? `Esa fecha no está disponible: ${(slots.reason || '').toLowerCase()}.` : 'Ese profesional ya tiene una cita en ese horario');
    try {
      const r = await api.post('/biz/appointments', { ...f, clientId: client?.id, newClient: isNew ? nc : undefined, paymentMethod: f.paymentMethod || undefined });
      const c = r.appointment.client || {};
      toast(`Reserva guardada. Mensajes enviados a ${[c.email, c.phone].filter(Boolean).join(' y ')}`);
      onSaved?.(f.date);
      onClose();
    } catch (e) { setErr(e.message); }
  };
  const itm = 'block w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-soft';

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">Nueva reserva</h2>
      <p className="text-sm text-muted">Para clientes que llegan sin cita o reservan por teléfono.</p>
      {!cat ? <Spinner /> : (
        <div className="mt-4 max-h-[62vh] space-y-3 overflow-y-auto pr-1">
          <div className="relative">
            <span className="label">Cliente</span>
            {client ? (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-soft p-2"><Avatar name={client.name} url={client.photoUrl} /><div className="flex-1 text-sm leading-tight"><b>{client.name}</b><br /><span className="text-muted">{client.docId || '-'}, {client.email || 'sin correo'}</span></div><button onClick={() => setClient(null)} className="px-2 text-sm font-medium text-bt">Cambiar</button></div>
            ) : isNew ? (
              <div className="flex items-center justify-between rounded-xl border border-line bg-soft p-2 text-sm"><span className="px-2 font-medium">Cliente nuevo</span><button onClick={() => setIsNew(false)} className="px-2 font-medium text-bt">Buscar existente</button></div>
            ) : (
              <>
                <input className="field" placeholder="Buscar por nombre, cédula o correo" aria-label="Buscar cliente" autoComplete="off" value={q} onFocus={() => setDrop(true)} onChange={(e) => { setQ(e.target.value); setDrop(true); }} />
                {drop && (
                  <div role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 rounded-xl border border-line bg-surface p-1 shadow-xl">
                    {matches.map((c) => <button key={c.id} role="option" aria-selected="false" onClick={() => { setClient(c); setDrop(false); }} className={itm}><b>{c.name}</b> <span className="text-muted">{c.docId}{c.email ? `, ${c.email}` : ''}</span></button>)}
                    <button onClick={() => { setIsNew(true); setDrop(false); setNc({ ...NC0, name: q.trim() }); }} className={`${itm} font-medium text-bt`}>+ Agregar cliente nuevo{q.trim() ? `: ${q.trim()}` : ''}</button>
                  </div>
                )}
              </>
            )}
          </div>
          {isNew && (
            <div className="space-y-2 rounded-2xl border border-line bg-soft p-3">
              <input className="field" placeholder="Nombre completo" aria-label="Nombre completo" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="field" inputMode="numeric" placeholder="Cédula" aria-label="Cédula" value={nc.docId} onChange={(e) => setNc({ ...nc, docId: e.target.value.replace(/\D/g, '') })} />
                <input className="field" type="tel" placeholder="Celular" aria-label="Celular" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value.replace(/[^\d]/g, '') })} />
              </div>
              <input className="field" type="email" placeholder="Correo electrónico" aria-label="Correo electrónico" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} />
            </div>
          )}
          <Field label="Servicio" id="ws"><select id="ws" className="field" value={f.serviceId} onChange={(e) => setF({ ...f, serviceId: +e.target.value })}>{svcs.map((s) => <option key={s.id} value={s.id}>{s.name}, {priceLabel(s.finalPrice, cur)}{s.discountType ? ' (oferta)' : ''}, {s.durationMin} min</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Profesional" id="wp"><select id="wp" className="field" value={f.staffId} onChange={(e) => setF({ ...f, staffId: +e.target.value })}>{cat.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Método de pago" id="wm"><select id="wm" className="field" value={f.paymentMethod} onChange={(e) => setF({ ...f, paymentMethod: e.target.value })}><option value="">Pendiente</option>{payOn.map((p) => <option key={p}>{p}</option>)}</select></Field>
          </div>
          <AvailDate value={f.date} onChange={(date) => setF((x) => ({ ...x, date }))} staffId={f.staffId} durationMin={svc?.durationMin || 30} />
          <Field label="Hora" id="wt"><TimeSelect id="wt" slots={slots} value={f.time} onChange={(time) => setF({ ...f, time })} /></Field>
          <div>
            <Field label="Recordatorio por SMS, WhatsApp y correo" id="wr">
              <select id="wr" className="field" value={f.reminderDays} onChange={(e) => setF({ ...f, reminderDays: +e.target.value })}>
                <option value={0}>No enviar recordatorio</option>
                {[1, 2, 3].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'día' : 'días'} antes de la cita</option>)}
              </select>
            </Field>
            <p className="mt-1 text-xs text-muted">Se envía por los canales activos en Mensajes y según los datos del cliente. La confirmación se envía siempre por correo.</p>
          </div>
        </div>
      )}
      <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-2 flex gap-2"><button onClick={onClose} className="btn-ghost flex-1">Cancelar</button><button onClick={save} className="btn-primary flex-1">Guardar reserva</button></div>
    </Modal>
  );
}

export const STAGES = [['Antes', '◔', 'Antes del tratamiento'], ['Durante', '◑', 'Durante el servicio'], ['Después', '●', 'Resultado final'], ['Seguimiento', '↻', 'Visita de control']];
// Fotos en el orden de las etapas
export const photosByStage = (P) => STAGES.flatMap(([k]) => P.filter((p) => p.stage === k));

// photoBig: foto ampliada con anterior / siguiente
export function PhotoViewer({ appt, photoId, onClose, onMove, closeLabel = 'Cerrar' }) {
  const P = photosByStage(appt.photos);
  const i = Math.max(0, P.findIndex((p) => p.id === photoId));
  const p = P[i];
  if (!p) return null;
  const go = (k) => onMove(P[(i + k + P.length) % P.length].id);
  return (
    <Modal onClose={onClose} wide="max-w-2xl">
      <img src={p.url} alt={`${p.stage}, ${appt.serviceName}`} className="max-h-[65vh] w-full rounded-2xl object-contain" />
      <p className="mt-3 text-center text-sm"><b>{p.stage}</b>, {dShort(appt.date)}, foto {i + 1} de {P.length}</p>
      <div className="mt-4 flex gap-2"><button onClick={() => go(-1)} disabled={P.length < 2} className="btn-ghost flex-1">‹ Anterior</button><button onClick={onClose} className="btn-ghost flex-1">{closeLabel}</button><button onClick={() => go(1)} disabled={P.length < 2} className="btn-ghost flex-1">Siguiente ›</button></div>
    </Modal>
  );
}

const Step = ({ n }) => <span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-brand text-xs text-white">{n}</span>;

// picsM / picsBody. v6: al guardar, el historial se actualiza aunque se cierre sin pulsar "Listo".
export function PhotosModal({ appt, onClose, onChanged }) {
  const { toast, confirm, offerUndo } = useApp();
  const [a, setA] = useState(appt);
  const [stage, setStage] = useState('Antes');
  const [staged, setStaged] = useState([]);
  const [big, setBig] = useState(null);
  const [saving, setSaving] = useState(false);

  const add = async (files) => {
    const tag = stage;
    for (const f of files) {
      try { const url = await readImage(f, 900); setStaged((s) => [...s, { url, stage: tag }]); } catch (e) { toast(e.message); }
    }
  };
  const save = async () => {
    if (!staged.length || saving) return;
    setSaving(true);
    try {
      const up = await api.post(`/biz/appointments/${a.id}/photos`, { photos: staged });
      setA(up);
      toast(`${staged.length} ${staged.length === 1 ? 'foto guardada' : 'fotos guardadas'}`);
      setStaged([]);
      onChanged?.(up);
    } catch (e) { toast(e.message); }
    setSaving(false);
  };
  const del = async (p) => {
    if (!(await confirm('Quitar foto', `Se quitará la foto "${p.stage}" de la cita de ${a.clientName}.`, { ok: 'Sí, quitar' }))) return;
    try {
      const up = await api.del(`/biz/appointments/${a.id}/photos/${p.id}`);
      setA(up);
      onChanged?.(up);
      offerUndo('Foto quitada', async () => { const r = await api.post(`/biz/appointments/${a.id}/photos`, { photos: [{ stage: p.stage, url: p.url }] }); setA(r); onChanged?.(r); });
    } catch (e) { toast(e.message); }
  };

  if (big) return <PhotoViewer appt={a} photoId={big} onMove={setBig} onClose={() => setBig(null)} closeLabel="Volver" />;

  return (
    <Modal onClose={onClose} wide="max-w-lg">
      <h2 className="text-xl font-bold tracking-tight">Fotos de la cita</h2>
      <p className="text-sm text-muted">{a.clientName}, {a.serviceName}, {dShort(a.date)}</p>
      <section className="mt-5" aria-labelledby="pst1">
        <h3 id="pst1" className="text-sm font-semibold"><Step n={1} />¿De qué etapa son las fotos?</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STAGES.map(([k, i, d]) => (
            <button key={k} onClick={() => setStage(k)} aria-pressed={stage === k} className={`rounded-2xl border p-3 text-left transition ${stage === k ? 'border-brand bg-soft ring-2 ring-accent' : 'border-line hover:border-accent'}`}>
              <span className="block text-lg leading-none text-bt" aria-hidden="true">{i}</span><span className="mt-1 block text-sm font-semibold">{k}</span><span className="block text-xs leading-tight text-muted">{d}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="mt-5" aria-labelledby="pst2">
        <h3 id="pst2" className="text-sm font-semibold"><Step n={2} />Elige o toma las fotos</h3>
        <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add([...e.dataTransfer.files]); }} className="mt-2 flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-line px-4 py-6 text-center transition hover:border-accent hover:bg-soft focus-within:ring-2 focus-within:ring-brand">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-soft text-bt"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg></span>
          <span className="text-sm font-semibold">Toca para elegir fotos</span><span className="text-xs text-muted">o arrástralas aquí. Etapa elegida: <b>{stage}</b></span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} />
        </label>
        <label className="btn-ghost mt-2 inline-flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-brand">Tomar una foto con la cámara<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} /></label>
      </section>
      {staged.length > 0 && (
        <section className="mt-5" aria-labelledby="pst3">
          <h3 id="pst3" className="text-sm font-semibold"><Step n={3} />Revisa y guarda ({staged.length})</h3>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {staged.map((p, i) => (
              <figure key={i} className="relative"><img src={p.url} alt={`Foto lista para guardar, ${p.stage}`} className="aspect-square w-full rounded-xl object-cover" /><figcaption className="mt-0.5 text-center text-[11px] text-muted">{p.stage}</figcaption><button onClick={() => setStaged(staged.filter((_, k) => k !== i))} aria-label={`Quitar foto ${i + 1} de la lista`} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-xs text-white">✕</button></figure>
            ))}
          </div>
          <button onClick={save} disabled={saving} className="btn-primary mt-3 w-full !py-3">Guardar {staged.length} {staged.length === 1 ? 'foto' : 'fotos'}</button>
        </section>
      )}
      <section className="mt-6 border-t border-line pt-4">
        <h3 className="text-sm font-semibold">Fotos guardadas ({a.photos.length})</h3>
        {a.photos.length ? STAGES.map(([k]) => [k, a.photos.filter((p) => p.stage === k)]).filter(([, L]) => L.length).map(([k, L]) => (
          <div key={k}>
            <p className="mt-3 text-xs font-medium text-muted">{k}</p>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {L.map((p, i) => (
                <figure key={p.id} className="relative"><button onClick={() => setBig(p.id)} aria-label={`Ampliar foto ${k} ${i + 1}`} className="block w-full"><img src={p.url} alt={`${k}, ${a.serviceName}`} className="aspect-square w-full rounded-xl object-cover" /></button><button onClick={() => del(p)} aria-label={`Quitar foto ${k} ${i + 1}`} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-xs text-white">✕</button></figure>
              ))}
            </div>
          </div>
        )) : <p className="mt-2 text-sm text-muted">Aún no hay fotos guardadas en esta cita.</p>}
      </section>
      <button onClick={onClose} className="btn-ghost mt-5 w-full">{staged.length ? 'Cerrar sin guardar' : 'Listo'}</button>
    </Modal>
  );
}
