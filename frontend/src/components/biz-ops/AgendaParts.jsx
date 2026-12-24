// Cabecera del panel (bizHdr), agenda por profesional (agenda v6) y encabezado "Agenda del día" (agHead)
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Avatar, Switch } from '../ui.jsx';
import { STATUS, dLong, fromMin, todayIso } from '../../lib/format.js';
import { useBiz } from '../../pages/biz/BizLayout.jsx';
import { NewReservation, NotifyModal } from '../../pages/biz/ApptModals.jsx';
import { DayPicker } from './Calendars.jsx';
import { ExtIcon, agRange, endH, fmtH, isDeadA, rememberDate, tH, useGo } from './shared.jsx';

export function BizHeader({ date, setDate, onSaved }) {
  const { confirm, toast } = useApp();
  const { profile, setProfile } = useBiz();
  const [cal, setCal] = useState(false);
  const [res, setRes] = useState(false);
  const shift = (k) => { const d = new Date(`${date}T00:00:00`); d.setDate(d.getDate() + k); setDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); };
  const toggleOpen = async () => {
    const on = profile.isOpen;
    if (!(await confirm(on ? 'Cerrar las reservas en línea' : 'Abrir las reservas en línea', on ? 'Tus clientes dejarán de poder reservar en línea hasta que lo vuelvas a activar.' : 'Tus clientes podrán volver a reservar en línea.', { ok: on ? 'Sí, cerrar' : 'Sí, abrir', neutral: true }))) return;
    try {
      await api.patch('/biz/open', { isOpen: !on });
      setProfile({ ...profile, isOpen: !on });
      toast(!on ? 'Reservas en línea activadas' : 'Negocio cerrado: sin reservas en línea');
    } catch (e) { toast(e.message); }
  };
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="relative">
        <h1 className="text-2xl font-bold tracking-tight">{profile.name}</h1>
        <div className="mt-1 flex items-center gap-1">
          <button onClick={() => shift(-1)} aria-label="Día anterior" className="grid h-8 w-8 place-items-center rounded-full border border-line transition hover:bg-soft">‹</button>
          <button data-calbtn onClick={() => setCal(!cal)} aria-haspopup="dialog" aria-expanded={cal} className="flex items-center gap-2 rounded-full border border-line px-4 py-1.5 text-sm font-medium transition hover:bg-soft">{date === todayIso() ? 'Hoy, ' : ''}{dLong(date)}<span aria-hidden="true">▾</span></button>
          <button onClick={() => shift(1)} aria-label="Día siguiente" className="grid h-8 w-8 place-items-center rounded-full border border-line transition hover:bg-soft">›</button>
        </div>
        {cal && <DayPicker date={date} onPick={(v) => { setDate(v); setCal(false); }} onClose={() => setCal(false)} />}
      </div>
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-2 text-sm font-medium"><Switch on={profile.isOpen} onChange={toggleOpen} label="Recibir reservas en línea" />{profile.isOpen ? 'Abierto' : 'Cerrado'}</span>
        <button onClick={() => setRes(true)} className="btn-primary">+ Nueva reserva</button>
      </div>
      {res && <NewReservation date={date} onClose={() => setRes(false)} onSaved={(d) => { if (d !== date) setDate(d); else onSaved?.(); }} />}
    </div>
  );
}

// Agenda por profesional: rango dinámico, citas cortas en una línea, arrastrar y soltar para mover
export function AgendaGrid({ appts, staff, date, px = 60, cw = 150, q = '', maxH, onOpen, onMoved, back = 'Mi panel' }) {
  const { confirm, toast } = useApp();
  const go = useGo();
  const drag = useRef(null);
  const [notify, setNotify] = useState(null);
  const [h0, h1] = agRange(appts);
  const ql = q.trim().toLowerCase();
  const gc = { gridTemplateColumns: `52px repeat(${staff.length},minmax(${cw}px,1fr))` };

  const onDrop = async (e, s) => {
    e.preventDefault();
    const a = appts.find((x) => x.id === drag.current);
    drag.current = null;
    if (!a) return;
    const r = e.currentTarget.getBoundingClientRect();
    const d = a.durationMin / 60;
    let t = h0 + Math.round((e.clientY - r.top) / (px / 2)) / 2;
    t = Math.max(h0, Math.min(h1 - d, t));
    if (a.date < todayIso()) return toast('No se puede mover una cita de un día que ya pasó');
    if (isDeadA(a)) return toast('No se puede mover una cita cancelada');
    if (appts.some((x) => x.id !== a.id && x.staffId === s.id && !isDeadA(x) && t < endH(x) && tH(x) < t + d)) return toast('Ese horario ya está ocupado');
    if (a.staffId === s.id && tH(a) === t) return;
    if (!(await confirm('Mover cita', `¿Mover la cita de ${a.clientName} (${a.serviceName}) a las ${fmtH(t)} con ${s.name}?`, { ok: 'Sí, mover', neutral: true }))) return;
    try {
      const up = await api.patch(`/biz/appointments/${a.id}`, { date: a.date, time: fromMin(Math.round(t * 60)).padStart(5, '0'), staffId: s.id });
      await onMoved?.();
      setNotify(up);
    } catch (err) { toast(err.message); }
  };

  return (
    <>
      <div className="overflow-auto rounded-2xl border border-line bg-surface shadow-card" style={maxH ? { maxHeight: maxH } : undefined}>
        <div style={{ minWidth: 52 + staff.length * cw }}>
          <div className={`grid border-b border-line ${maxH ? 'sticky top-0 z-10 bg-surface' : ''}`} style={gc}>
            <div />
            {staff.map((s) => (
              <div key={s.id} className="flex items-center gap-2 border-l border-line p-3">
                <button onClick={() => go.pro(s.id, back)} title={`Ver el historial de ${s.name}`} className="flex items-center gap-2 text-left transition hover:opacity-75">
                  <Avatar name={s.name.replace(/^(Dra?|Lic|Psic|Nut)\. /, '')} />
                  <span className="leading-tight"><span className="block text-sm font-semibold">{s.name}</span><span className="block text-xs text-muted">{s.role} · {appts.filter((a) => a.staffId === s.id && !isDeadA(a)).length} citas</span></span>
                </button>
              </div>
            ))}
          </div>
          <div className="grid" style={gc}>
            <div>{Array.from({ length: h1 - h0 }, (_, i) => <div key={i} className="pr-2 pt-1 text-right text-xs text-muted" style={{ height: px }}>{h0 + i}:00</div>)}</div>
            {staff.map((s) => (
              <div key={s.id} className="relative border-l border-line" style={{ height: (h1 - h0) * px, backgroundImage: `repeating-linear-gradient(to bottom,transparent 0 ${px - 1}px,var(--line) ${px - 1}px ${px}px)` }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, s)}>
                {appts.filter((a) => a.staffId === s.id).map((a) => {
                  const hit = !ql || `${a.clientName} ${a.serviceName}`.toLowerCase().includes(ql);
                  const d = a.durationMin / 60, sm = d * px < 44, dead = isDeadA(a), st = STATUS[a.status] || STATUS.confirmada;
                  return (
                    <button key={a.id} draggable onDragStart={() => { drag.current = a.id; }} onClick={() => onOpen(a.id)} title={`${a.clientName}, ${fmtH(tH(a))} a ${fmtH(endH(a))}, ${a.serviceName}`} className={`absolute inset-x-1 overflow-hidden rounded-xl px-2.5 ${sm ? 'py-0.5' : 'py-1.5'} text-left text-xs transition hover:-translate-y-px hover:shadow-card ${dead ? 'opacity-60' : ''} ${hit ? '' : '!opacity-20'}`} style={{ top: (tH(a) - h0) * px + 1, height: d * px - 3, background: st[2], borderLeft: `3px solid ${st[1]}` }}>
                      {sm ? (
                        <p className="truncate"><b className={`font-semibold ${dead ? 'line-through' : ''}`}>{fmtH(tH(a))} {a.clientName}</b> <span className="text-muted">{a.serviceName}</span></p>
                      ) : (
                        <><p className={`truncate font-semibold ${dead ? 'line-through' : ''}`}>{a.clientName}</p><p className="truncate text-muted">{fmtH(tH(a))} a {fmtH(endH(a))}, {a.serviceName}</p></>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {Object.keys(STATUS).map((k) => <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[k][1] }} />{STATUS[k][0]}</span>)}
        <span>Arrastra una cita para moverla</span>
      </div>
      {notify && <NotifyModal appt={notify} onClose={() => setNotify(null)} />}
    </>
  );
}

// "Agenda del día": abrir agenda completa, aviso con 15 citas o más, aviso de mañana
export function AgHead({ d, date }) {
  const nav = useNavigate();
  const L = d.appointments;
  const n = L.filter((a) => !isDeadA(a)).length;
  const [h0, h1] = agRange(L);
  const T = d.tomorrow;
  const open = (day) => { if (day) rememberDate(day); nav(`/negocio/agenda?d=${day || date}`); window.scrollTo(0, 0); };
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold tracking-tight">Agenda del día</h2><p className="text-sm text-muted">{n} {n === 1 ? 'cita activa' : 'citas activas'}{L.length ? `, de ${h0}:00 a ${h1}:00` : ''}</p></div>
        <button onClick={() => open()} className="btn-ghost inline-flex items-center gap-2"><ExtIcon />Abrir agenda completa</button>
      </div>
      {n >= 15 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm" style={{ background: 'rgba(156,171,249,.14)', borderColor: 'rgba(156,171,249,.5)' }} role="note">
          <p><b>Este día tiene {n} citas.</b> Ábrelo en la agenda completa para verlo más cómodo: vista grande, lista por hora, búsqueda y filtro por profesional.</p>
          <button onClick={() => open()} className="btn-primary shrink-0">Abrir agenda completa</button>
        </div>
      )}
      {T && date !== T.date && T.count >= 20 && (
        <p className="mb-3 rounded-xl bg-soft p-3 text-sm">Mañana tienes <b>{T.count} citas</b>, la primera a las {fmtH(parseInt(T.first, 10) + (+T.first.slice(3)) / 60)}. <button onClick={() => open(T.date)} className="font-medium text-bt underline">Ver la agenda de mañana</button></p>
      )}
    </>
  );
}
