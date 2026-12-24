// Catálogo y equipo: eliminar profesional (v6). Si tiene citas próximas, primero se reasignan o cancelan;
// después se pide el motivo (obligatorio) y se ofrece deshacer.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Modal, Spinner } from '../ui.jsx';
import { addDays, dShort, hm, todayIso } from '../../lib/format.js';

const PDRS = ['Renunció', 'Terminó su contrato', 'Bajo desempeño', 'Se mudó de ciudad', 'Reducción de personal'];
const dl = (d) => (d === todayIso() ? 'Hoy' : d === addDays(todayIso(), 1) ? 'Mañana' : dShort(d));

export default function StaffDelete({ staff, onClose, onDone }) {
  const { toast, confirm, offerUndo } = useApp();
  const nav = useNavigate();
  const [up, setUp] = useState(null); // citas próximas
  const [step, setStep] = useState('load'); // load | up | reason
  const [notify, setNotify] = useState(true);
  const [pick, setPick] = useState({});
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const ta = useRef(null);

  const load = () => api.get(`/biz/staff/${staff.id}/upcoming`).then((d) => {
    setUp(d.appointments);
    setPick((p) => Object.fromEntries(d.appointments.map((a) => [a.id, p[a.id] && a.candidates.some((c) => c.id === p[a.id]) ? p[a.id] : a.candidates[0]?.id])));
    setStep((s) => (s === 'load' ? (d.appointments.length ? 'up' : 'reason') : s));
    return d.appointments;
  }).catch((e) => { toast(e.message); onClose(); });
  useEffect(() => { load(); }, []); // eslint-disable-line
  useEffect(() => { if (step === 'reason') setTimeout(() => ta.current?.focus(), 60); }, [step]);

  const reas = async (a, sid, quiet) => {
    await api.post(`/biz/staff/${staff.id}/reassign`, { appointmentId: a.id, staffId: sid, notify });
    if (!quiet) toast(`Cita reasignada a ${a.candidates.find((c) => c.id === sid)?.name || ''}`);
  };
  const reasOne = async (a) => {
    try { await reas(a, +pick[a.id]); } catch (e) { toast(e.message); }
    load(); onDone(false);
  };
  const reasAll = async () => {
    let ok = 0;
    let no = 0;
    for (const a of up) {
      if (!a.candidates.length) { no++; continue; }
      try { await reas(a, a.candidates[0].id, true); ok++; } catch { no++; }
    }
    toast(ok ? `${ok} ${ok === 1 ? 'cita reasignada' : 'citas reasignadas'}${no ? `; ${no} sin profesional libre` : ''}` : 'Ninguna cita se pudo reasignar: no hay profesionales libres');
    load(); onDone(false);
  };
  const cancel = async (a) => {
    if (!(await confirm('¿Cancelar esta cita?', `Se cancelará la cita de ${a.clientName} (${a.serviceName}, ${dl(a.date)}, ${hm(a.time)}) y se avisará al cliente por los canales activos.`, { ok: 'Sí, cancelar cita' }))) return;
    try { await api.patch(`/biz/appointments/${a.id}/status`, { status: 'cancelada' }); toast('Cita cancelada'); } catch (e) { toast(e.message); }
    load(); onDone(false);
  };
  const go = async () => {
    const v = reason.trim();
    if (v.length < 3) { setErr('Escribe el motivo de la eliminación'); ta.current?.focus(); return; }
    try {
      await api.post(`/biz/staff/${staff.id}/delete`, { reason: v });
      onClose();
      onDone(true);
      offerUndo(`Profesional eliminado: ${staff.name}`, async () => { await api.post(`/biz/staff/${staff.id}/restore`); onDone(true); });
    } catch (e) { setErr(e.message); }
  };
  const pickR = (r) => {
    const v = reason.trim();
    setReason(r + (v && !PDRS.some((x) => v.startsWith(x)) ? `. ${v}` : ''));
    setErr('');
    ta.current?.focus();
  };

  if (step === 'load') return <Modal onClose={onClose}><Spinner /></Modal>;

  if (step === 'up') {
    return (
      <Modal onClose={onClose} wide="max-w-lg">
        <h2 className="text-xl font-bold tracking-tight">Eliminar a {staff.name}</h2>
        {up.length ? (
          <>
            <p className="mt-2 text-sm text-muted">{staff.name} tiene <b>{up.length}</b> {up.length === 1 ? 'cita próxima' : 'citas próximas'}. Reasígnalas, cámbialas desde la agenda o cancélalas antes de eliminar al profesional.</p>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-[#4233CE]" />Avisar a los clientes de los cambios</label>
            <ul className="mt-3 max-h-[42vh] space-y-2 overflow-y-auto pr-1">
              {up.map((a) => (
                <li key={a.id} className="rounded-xl border border-line p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-medium">{dl(a.date)}, {hm(a.time)}</p><p className="text-muted"><Link to={`/negocio/clientes/${a.clientId}`} className="hover:underline">{a.clientName}</Link>, {a.serviceName}</p></div>
                    <button onClick={() => nav(`/negocio/agenda?fecha=${a.date}`)} className="btn-ghost !px-3 !py-1.5 text-xs">Ver en agenda</button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {a.candidates.length ? (
                      <>
                        <select value={pick[a.id] || ''} onChange={(e) => setPick({ ...pick, [a.id]: +e.target.value })} aria-label={`Reasignar la cita de ${a.clientName}`} className="field !w-auto !py-1.5">
                          {a.candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <button onClick={() => reasOne(a)} className="btn-primary !px-4 !py-1.5">Reasignar</button>
                      </>
                    ) : <span className="text-xs text-muted">Ningún otro profesional está libre en ese horario.</span>}
                    <button onClick={() => cancel(a)} className="btn-ghost !px-3 !py-1.5 text-xs text-bad">Cancelar cita</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2"><button onClick={reasAll} className="btn-ghost flex-1">Reasignar todas</button><button onClick={onClose} className="btn-ghost flex-1">Cerrar</button></div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Ya no tiene citas próximas. Se eliminará del equipo y su historial se conserva en Profesionales.</p>
            <div className="mt-6 flex gap-2"><button onClick={onClose} className="btn-ghost flex-1">No, volver</button><button onClick={() => setStep('reason')} className="flex-1 rounded-full bg-[#DC2626] py-2.5 font-semibold text-white transition active:scale-95">Sí, eliminar</button></div>
          </>
        )}
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">Eliminar a {staff.name}</h2>
      <p className="mt-2 text-sm text-muted">Su historial de citas y calificaciones se conserva en Profesionales, pestaña Eliminados.</p>
      <label htmlFor="pdr" className="mt-5 block text-sm font-semibold">¿Por qué se elimina a este profesional?</label>
      <p className="text-xs text-muted">Solo lo ve tu equipo. Toca un motivo o escríbelo.</p>
      <div className="mt-2 flex flex-wrap gap-2">{PDRS.map((r) => <button key={r} type="button" onClick={() => pickR(r)} className="btn-ghost !px-3 !py-1.5 text-xs">{r}</button>)}</div>
      <textarea ref={ta} id="pdr" rows={3} maxLength={300} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} className="field mt-2 resize-none" placeholder="Ej. Renunció para abrir su propio local" />
      <p className="mt-1 min-h-4 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-4 flex gap-2"><button onClick={onClose} className="btn-ghost flex-1">No, volver</button><button onClick={go} className="flex-1 rounded-full bg-[#DC2626] py-2.5 font-semibold text-white transition active:scale-95">Sí, eliminar</button></div>
    </Modal>
  );
}
