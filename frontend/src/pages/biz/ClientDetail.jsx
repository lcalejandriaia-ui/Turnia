// Ficha del cliente (cliDetail v5/v6): datos, foto de perfil, historial con tres estados y fotos por cita;
// cita con fotos (apptView) con fotos paginadas.
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Avatar, BackTop, Badge, Empty, Filters, Modal, Spinner, Table, usePaged } from '../../components/ui.jsx';
import { dLong, dShort, endTime, hm, isDead, money, readImage, todayIso } from '../../lib/format.js';
import { useBiz } from './BizLayout.jsx';
import { AppointmentModal, NewReservation, PhotoViewer, PhotosModal, STAGES, photosByStage, useApptActions } from './ApptModals.jsx';
import { ClientFields } from './Clients.jsx';
import { ATT, BadgeM, ESTM, FSel, FIn, PYS, ProLink, optsOf } from '../../components/biz-ops/shared.jsx';

// Avatar generado a partir del correo (color estable + iniciales)
const mailAvatar = (email, name) => {
  let h = 0;
  for (const ch of email) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const t = (name || email).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase().replace(/[<>&"]/g, '');
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="hsl(${h},55%,40%)"/><text x="48" y="61" font-size="38" font-family="sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${t}</text></svg>`);
};

export default function ClientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const [sp, setSp] = useSearchParams();
  const { toast, confirm, offerUndo } = useApp();
  const { cur } = useBiz();
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [pics, setPics] = useState(null);
  const [edit, setEdit] = useState(null);
  const [newRes, setNewRes] = useState(false);
  const [err, setErr] = useState('');
  const empty = { est: '', at: '', pg: '', sv: '', from: '', to: '' };
  const [F, setF] = useState(empty);
  const cav = Number(sp.get('cita')) || null;

  const load = () => api.get(`/biz/clients/${id}`).then(setD).catch((e) => toast(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  const L = (d?.appointments || []).filter((a) => (!F.est || a.state === F.est) && (!F.at || (F.at === 'none' ? !a.attendance : a.attendance === F.at)) && (!F.pg || a.payState === F.pg) && (!F.sv || a.serviceName === F.sv) && (!F.from || a.date >= F.from) && (!F.to || a.date <= F.to));
  const { slice, pager } = usePaged(L);
  if (!d) return <Spinner />;
  const c = d.client;
  const view = cav && d.appointments.find((a) => a.id === cav);
  const setCav = (v) => { setSp((p) => { const n = new URLSearchParams(p); if (v) n.set('cita', v); else n.delete('cita'); return n; }, { replace: !v }); window.scrollTo(0, 0); };
  const modals = (
    <>
      {open && <AppointmentModal id={open.id} initialMode={open.mode} onClose={() => setOpen(null)} onChanged={load} />}
      {pics && <PhotosModal appt={pics} onClose={() => setPics(null)} onChanged={load} />}
    </>
  );
  if (view) return <><ApptView a={view} c={c} cur={cur} onBack={() => setCav(null)} onEdit={() => setOpen({ id: view.id, mode: 'edit' })} onPics={() => setPics(view)} onChanged={load} />{modals}</>;

  const back = loc.state?.back;
  const patch = async (body, msg) => { try { await api.patch(`/biz/clients/${c.id}`, body); toast(msg); load(); } catch (e) { toast(e.message); } };
  const upPhoto = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { patch({ photoUrl: await readImage(f, 400), photoSource: 'subida' }, 'Foto de perfil actualizada'); } catch (ex) { toast(ex.message); } };
  const delPhoto = async () => {
    if (!(await confirm('Quitar foto de perfil', `Se quitará la foto de perfil de ${c.name}.`, { ok: 'Sí, quitar' }))) return;
    const old = { photoUrl: c.photoUrl, photoSource: c.photoSource };
    await patch({ photoUrl: null, photoSource: null }, 'Foto quitada');
    offerUndo('Foto de perfil quitada', () => patch(old, 'Foto restaurada'));
  };
  const saveEdit = async () => {
    setErr('');
    if (!edit.name.trim()) return setErr('Escribe el nombre del cliente');
    if (!edit.docId) return setErr('Escribe la cédula (solo números)');
    if (!(await confirm('Guardar cambios del cliente', `Se actualizarán los datos de ${c.name}${edit.name.trim() !== c.name ? ` (nuevo nombre: ${edit.name.trim()})` : ''}.`, { ok: 'Sí, guardar', neutral: true }))) return;
    try {
      const body = { ...edit, name: edit.name.trim() };
      if (c.photoSource === 'correo') Object.assign(body, edit.email ? { photoUrl: mailAvatar(edit.email, body.name) } : { photoUrl: null, photoSource: null });
      await api.patch(`/biz/clients/${c.id}`, body);
      toast(`Datos de ${body.name} actualizados`); setEdit(null); load();
    } catch (e) { setErr(e.message); }
  };
  const upcoming = d.appointments.filter((a) => a.date >= todayIso() && !isDead(a) && a.status !== 'pagada').length;
  const del = async () => {
    if (!(await confirm('Eliminar cliente', `${c.name} pasará a Clientes eliminados y podrás seguir viendo su historial${upcoming ? `. Tiene ${upcoming} cita(s) próxima(s) que se mantendrán en la agenda` : ''}.`))) return;
    await api.del(`/biz/clients/${c.id}`);
    load();
    offerUndo(`Cliente movido a Eliminados: ${c.name}`, async () => { await api.post(`/biz/clients/${c.id}/restore`); load(); });
  };
  const restore = async () => {
    if (!(await confirm('Restaurar cliente', `${c.name} volverá a la lista de clientes activos.`, { ok: 'Sí, restaurar', neutral: true }))) return;
    await api.post(`/biz/clients/${c.id}/restore`); toast('Cliente restaurado'); load();
  };
  const card = (l, v) => <div className="card"><p className="text-sm text-muted">{l}</p><p className="text-2xl font-bold tracking-tight">{v}</p></div>;
  const set = (k) => (v) => setF({ ...F, [k]: v });
  const detail = (a) => (a.photos.length ? setCav(a.id) : setOpen({ id: a.id }));

  return (
    <>
      <BackTop label={back || 'Clientes'} onClick={() => (back ? nav(-1) : nav('/negocio/clientes'))} />
      <div className="card flex flex-wrap items-center gap-5">
        <Avatar name={c.name} url={c.photoUrl} size="h-24 w-24" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
          <p className="text-sm text-muted">Cédula {c.docId || '-'}, {c.email || 'sin correo'}, {c.phone || 'sin celular'}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${c.hasAccount ? 'bg-ok/10 text-ok' : 'bg-soft text-muted'}`}>{c.hasAccount ? 'Con cuenta en Turnia' : 'Sin cuenta'}</span>
            {c.deleted && <span className="rounded-full bg-bad/10 px-2.5 py-1 text-xs font-medium text-bad">Eliminado</span>}
            {c.photoUrl && c.photoSource && <span className="rounded-full bg-soft px-2.5 py-1 text-xs text-muted">Foto: {c.photoSource === 'correo' ? 'tomada del correo' : 'subida'}</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => { setEdit({ name: c.name, docId: c.docId || '', phone: c.phone || '', email: c.email || '' }); setErr(''); }} className="btn-primary">Editar datos</button>
            <label className="btn-ghost cursor-pointer focus-within:ring-2 focus-within:ring-brand">Subir foto de perfil<input type="file" accept="image/*" className="sr-only" onChange={upPhoto} /></label>
            {c.email && <button onClick={() => patch({ photoUrl: mailAvatar(c.email, c.name), photoSource: 'correo' }, 'Foto tomada del correo')} className="btn-ghost">Usar foto del correo</button>}
            {c.photoUrl && <button onClick={delPhoto} className="btn-ghost">Quitar foto</button>}
            {c.deleted ? <button onClick={restore} className="btn-primary">Restaurar cliente</button> : (
              <><button onClick={() => setNewRes(true)} className="btn-ghost">Nueva reserva</button><button onClick={del} className="btn-ghost text-bad">Eliminar</button></>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {card('Citas', d.stats.appointments)}{card('Total pagado', money(d.stats.paid, cur))}{card('Última visita', d.stats.lastVisit ? dShort(d.stats.lastVisit) : '-')}{card('No-shows', d.stats.noShows)}{card('No asistió (avisó)', d.stats.noAttendNotified)}
      </div>
      <h2 className="mt-8 text-lg font-bold">Historial de citas</h2>
      <div className="mt-3">
        <Filters count={Object.keys(F).filter((k) => F[k]).length} onClear={() => setF(empty)}>
          <FSel id="hest" label="Cita" value={F.est} onChange={set('est')} opts={[['', 'Todas'], ...optsOf(ESTM).slice(1)]} />
          <FSel id="hat" label="Asistencia" value={F.at} onChange={set('at')} opts={[['', 'Todas'], ...optsOf(ATT).slice(1), ['none', 'Sin registrar']]} />
          <FSel id="hpg" label="Pago" value={F.pg} onChange={set('pg')} opts={optsOf(PYS)} />
          <FSel id="hsv" label="Servicio" value={F.sv} onChange={set('sv')} opts={[['', 'Todos'], ...[...new Set(d.appointments.map((a) => a.serviceName))].map((x) => [x, x])]} />
          <FIn id="hfr" label="Desde" type="date" value={F.from} onChange={set('from')} />
          <FIn id="hto" label="Hasta" type="date" value={F.to} onChange={set('to')} />
        </Filters>
        {L.length ? (
          <>
            <Table min="min-w-[1100px]" head={['Fecha', 'Hora', 'Servicio', 'Profesional', 'Cita', 'Asistencia', 'Pago', 'Método de pago', 'Importe', 'Fotos', '']} rows={slice.map((a) => [
              dShort(a.date), hm(a.time), a.serviceName, <ProLink key="p" id={a.staffId} name={a.staffName} back="Clientes" />,
              <BadgeM key="e" m={ESTM} k={a.state} />, <BadgeM key="t" m={ATT} k={a.attendance} />, <BadgeM key="g" m={PYS} k={a.payState} />,
              a.paymentMethod, money(a.price, cur),
              <button key="f" onClick={() => setPics(a)} aria-label={a.photos.length ? 'Ver las fotos de la cita' : 'Añadir fotos a la cita'} className="flex items-center gap-2 font-medium text-bt hover:underline">{a.photos.length ? <><img src={photosByStage(a.photos)[0].url} alt="" className="h-9 w-9 rounded-lg object-cover" /><span>{a.photos.length} {a.photos.length === 1 ? 'foto' : 'fotos'}</span></> : 'Añadir'}</button>,
              <button key="d" onClick={() => detail(a)} className="font-medium text-bt hover:underline">Detalle</button>,
            ])} />
            {pager}
          </>
        ) : <Empty>No hay citas con esos filtros.</Empty>}
      </div>
      {modals}
      {newRes && <NewReservation clientId={c.id} onClose={() => setNewRes(false)} onSaved={load} />}
      {edit && (
        <Modal onClose={() => setEdit(null)}>
          <h2 className="text-xl font-bold tracking-tight">Editar datos del cliente</h2>
          <p className="mb-4 text-sm text-muted">Los cambios se reflejan en su historial y en las citas.</p>
          <ClientFields v={edit} set={setEdit} />
          <p className="mt-2 min-h-5 text-sm text-bad" role="alert">{err}</p>
          <div className="mt-2 flex gap-2"><button onClick={() => setEdit(null)} className="btn-ghost flex-1">Cancelar</button><button onClick={saveEdit} className="btn-primary flex-1">Guardar cambios</button></div>
        </Modal>
      )}
    </>
  );
}

// apptView: la cita con sus fotos (paginadas, agrupadas por etapa)
function ApptView({ a, c, cur, onBack, onEdit, onPics, onChanged }) {
  const { cancelAsk } = useApptActions();
  const [big, setBig] = useState(null);
  const flat = photosByStage(a.photos);
  const { slice, pager } = usePaged(flat);
  const past = a.date < todayIso();
  const canEdit = !past && !isDead(a), canCancel = canEdit && a.payState !== 'pagada';
  return (
    <>
      <BackTop label={`Historial de ${c.name}`} onClick={onBack} />
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-bold tracking-tight">{a.serviceName}</h1><p className="text-sm text-muted">{dLong(a.date)}, {hm(a.time)} a {endTime(a.time, a.durationMin)}</p></div>
          <div className="flex flex-wrap gap-1"><BadgeM m={ESTM} k={a.state} />{a.attendance && <BadgeM m={ATT} k={a.attendance} />}{a.payState && <BadgeM m={PYS} k={a.payState} />}</div>
        </div>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[['Profesional', <ProLink key="p" id={a.staffId} name={a.staffName} back="Clientes" className="text-left font-medium hover:underline" />], ['Método de pago', a.paymentMethod], ['Importe', money(a.price, cur)], ['Contacto', c.phone || c.email || '-']].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-soft p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        {!canEdit && <p className="mt-4 rounded-xl bg-soft p-3 text-sm text-muted">{past ? 'Esta cita ya pasó: no se puede cambiar la reserva.' : 'Esta cita está cancelada o el cliente no asistió: no se puede cambiar la reserva.'}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {canEdit && <button onClick={onEdit} className="btn-ghost">Cambiar reserva</button>}
          {canCancel && <button onClick={() => cancelAsk(a, onChanged)} className="btn-ghost text-bad">Cancelar cita</button>}
          <button onClick={onPics} className="btn-primary">Añadir fotos</button>
        </div>
      </div>
      <h2 className="mt-8 text-lg font-bold">Fotos del tratamiento ({a.photos.length})</h2>
      {a.photos.length ? (
        <div>
          {STAGES.map(([k]) => [k, slice.filter((p) => p.stage === k)]).filter(([, L]) => L.length).map(([k, L]) => (
            <div key={k}>
              <h3 className="mt-4 text-sm font-semibold">{k} <span className="font-normal text-muted">({a.photos.filter((p) => p.stage === k).length})</span></h3>
              <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {L.map((p, i) => <button key={p.id} onClick={() => setBig(p.id)} aria-label={`Ampliar foto ${k} ${i + 1}`} className="overflow-hidden rounded-xl transition hover:ring-2 hover:ring-accent"><img src={p.url} alt={`${k}, ${a.serviceName}`} className="aspect-square w-full object-cover" /></button>)}
              </div>
            </div>
          ))}
          {pager}
        </div>
      ) : <div className="mt-3"><Empty>Esta cita aún no tiene fotos.</Empty></div>}
      {big && <PhotoViewer appt={a} photoId={big} onMove={setBig} onClose={() => setBig(null)} />}
    </>
  );
}
