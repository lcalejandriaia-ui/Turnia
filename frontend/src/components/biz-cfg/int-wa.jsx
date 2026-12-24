// Integraciones: asistente "Vincular WhatsApp" y gestión del WhatsApp vinculado
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { BackTop, Switch } from '../ui.jsx';
import { BIc, Opt, QrSvg, Steps, WAI, waCode, waDigits, waNumErr } from './int-common.jsx';

const STEPS = ['Tipo', 'Método', 'Vincular', 'Personalizar'];

export function WaView({ I, setI, toast, confirm, onBack, onMessages }) {
  const w = I.wa;
  const [step, setStep] = useState(0);
  const [own, setOwn] = useState(true);
  const [m, setM] = useState(w.m || 'qr');
  const [num, setNum] = useState(w.num || '');
  const [qr, setQr] = useState(1);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const cur = w.st === 'on' ? 3 : step;

  const link = async (body, msg) => {
    setBusy(true);
    try { setI(await api.post('/biz/integrations/wa/link', body)); setErr(''); toast(msg); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const next = () => {
    if (step === 0 && !own) return link({ own: false }, 'Listo: los mensajes saldrán desde el número de Turnia');
    if (step < 2) setStep(step + 1);
    setErr('');
  };
  const prev = () => { if (step > 0) setStep(step - 1); setErr(''); };
  const gen = () => { const e = waNumErr(num); if (e) return setErr(e); setErr(''); setCode(waCode(qr, num)); };
  const linked = () => {
    const e = waNumErr(num);
    if (e) return setErr(e);
    link({ own: true, m, num }, `WhatsApp vinculado: ${prettyNum(num)}`);
  };
  const numField = (
    <div className="max-w-sm">
      <label className="label" htmlFor="wan">Tu número de WhatsApp, con código de país</label>
      <input id="wan" inputMode="tel" value={num ? `+${num}` : ''} onChange={(e) => setNum(waDigits(e.target.value))} placeholder="+58 412 1234567" className="field" />
    </div>
  );
  const errP = <p className="mt-2 min-h-5 text-sm text-bad" role="alert">{err}</p>;

  let body;
  if (w.st === 'on') body = <WaManage I={I} setI={setI} toast={toast} confirm={confirm} onMessages={onMessages} reset={() => { setStep(0); setCode(''); setOwn(true); }} />;
  else if (step === 0) {
    body = (
      <div className="card max-w-2xl">
        <h2 className="font-semibold">¿Desde qué número quieres enviar?</h2>
        <div className="mt-4 space-y-3">
          <Opt on={own} onClick={() => setOwn(true)} t="Integrar mi WhatsApp" d="Los mensajes salen desde tu número de negocio. Tus clientes lo reconocen y las respuestas llegan a tu WhatsApp." tag="Recomendado" />
          <Opt on={!own} onClick={() => setOwn(false)} t="Usar el número de Turnia" d="No necesitas configurar nada. El remitente será Turnia." />
        </div>
        {err && errP}
        <div className="mt-6 flex justify-end"><button onClick={next} disabled={busy} className="btn-primary">Continuar</button></div>
      </div>
    );
  } else if (step === 1) {
    body = (
      <div className="card max-w-2xl">
        <h2 className="font-semibold">Elige cómo vincular tu WhatsApp</h2>
        <div className="mt-4 space-y-3">
          <Opt on={m === 'phone'} onClick={() => setM('phone')} t="Con tu número de teléfono" d="Ideal si estás en el celular. Recibes un código para ingresarlo en WhatsApp." />
          <Opt on={m === 'qr'} onClick={() => setM('qr')} t="Escaneando un código QR" d="Ideal si estás en una computadora. Escaneas el código con tu celular." />
        </div>
        <div className="mt-6 flex justify-between gap-2"><button onClick={prev} className="btn-ghost">Atrás</button><button onClick={next} className="btn-primary">Continuar</button></div>
      </div>
    );
  } else if (m === 'qr') {
    body = (
      <div className="card grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="mx-auto text-center">
          <QrSvg seed={qr} />
          <p className="mt-2 text-xs text-muted">Código de ejemplo (demostración)</p>
          <button onClick={() => setQr(qr + 1)} className="btn-ghost mt-2 text-sm">Generar un código nuevo</button>
        </div>
        <div>
          <h2 className="font-semibold">Escanea el código con tu celular</h2>
          <div className="mt-3"><Steps items={['Abre WhatsApp en tu teléfono.', 'Toca Ajustes (o los tres puntos) y entra a Dispositivos vinculados.', 'Toca Vincular un dispositivo y escanea este código.']} /></div>
          <div className="mt-4">{numField}</div>
          {errP}
          <p className="rounded-xl bg-soft p-3 text-xs text-muted">Demostración: no hay conexión real con WhatsApp. Al pulsar el botón se simula que escaneaste el código.</p>
          <div className="mt-4 flex flex-wrap justify-between gap-2"><button onClick={prev} className="btn-ghost">Atrás</button><button onClick={linked} disabled={busy} className="btn-primary">Ya lo escaneé (simular)</button></div>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="card max-w-2xl">
        <h2 className="font-semibold">Vincula con tu número de teléfono</h2>
        <div className="mt-3">{numField}</div>
        <div className="mt-3"><button onClick={gen} className="btn-ghost">Generar código</button></div>
        {code && (
          <>
            <div className="pop mt-5 rounded-2xl border border-line bg-soft p-4 text-center"><p className="text-sm text-muted">Tu código de vinculación</p><p className="mt-1 text-3xl font-bold tracking-[.2em]" aria-live="polite">{code}</p></div>
            <div className="mt-4"><Steps items={['Abre WhatsApp en tu teléfono y entra a Dispositivos vinculados.', 'Toca Vincular un dispositivo y elige "Vincular con el número de teléfono".', 'Escribe el código que ves arriba.']} /></div>
          </>
        )}
        <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
        <p className="rounded-xl bg-soft p-3 text-xs text-muted">Demostración: el código es de ejemplo y no se conecta a WhatsApp.</p>
        <div className="mt-4 flex flex-wrap justify-between gap-2"><button onClick={prev} className="btn-ghost">Atrás</button><button onClick={linked} disabled={!code || busy} className="btn-primary disabled:opacity-40">Ya ingresé el código (simular)</button></div>
      </div>
    );
  }

  return (
    <>
      <BackTop label="Integraciones" onClick={onBack} />
      <h1 className="text-2xl font-bold tracking-tight">Vincular WhatsApp</h1>
      <p className="mb-5 mt-1 text-sm text-muted">Envía los recordatorios automáticos desde tu número. Toma menos de 3 minutos.</p>
      <ol className="mb-6 flex flex-wrap gap-2 text-sm" aria-label="Pasos">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === cur ? 'step' : undefined} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${i === cur ? 'border-brand bg-soft font-semibold' : i < cur ? 'border-line text-ok' : 'border-line text-muted'}`}>
            <span className={`grid h-5 w-5 place-items-center rounded-full text-xs font-bold ${i < cur ? 'bg-ok text-white' : i === cur ? 'bg-brand text-white' : 'bg-line'}`}>{i < cur ? '✓' : i + 1}</span>{s}
          </li>
        ))}
      </ol>
      {body}
    </>
  );
}

const CCS = ['1', '7', '34', '51', '52', '53', '54', '55', '56', '57', '58', '351', '352', '502', '503', '504', '505', '506', '507', '591', '592', '593', '595', '598'];
export const prettyNum = (d) => {
  if (!d) return '';
  const cc = [3, 2, 1].map((n) => d.slice(0, n)).find((c) => CCS.includes(c)) || d.slice(0, 2);
  const r = d.slice(cc.length);
  return `+${cc} ${r.length > 7 ? `${r.slice(0, 3)} ${r.slice(3)}` : r}`;
};

function WaManage({ I, setI, toast, confirm, onMessages, reset }) {
  const w = I.wa;
  const h = I.hrs;
  const patch = async (body, optimistic) => {
    const prev = I;
    setI(optimistic);
    try { setI(await api.patch('/biz/integrations/settings', body)); } catch (e) { setI(prev); toast(e.message); }
  };
  const ntTog = (k) => patch({ nt: { [k]: !I.nt[k] } }, { ...I, nt: { ...I.nt, [k]: !I.nt[k] } });
  const hrsSet = (k, v) => {
    const n = { ...h, [k]: +v };
    if (k === 'a' && n.a >= h.b) return toast('La hora de inicio debe ser anterior a la de cierre');
    if (k === 'b' && n.b <= h.a) return toast('La hora de cierre debe ser posterior a la de inicio');
    patch({ hrs: n }, { ...I, hrs: n });
  };
  const test = async () => {
    try { await api.post('/biz/integrations/wa/test'); toast('Mensaje de prueba enviado (simulado). Míralo en Mensajes'); } catch (e) { toast(e.message); }
  };
  const off = async () => {
    if (!(await confirm('Desvincular WhatsApp', 'Los recordatorios por WhatsApp dejarán de salir desde tu número y se usará el número de Turnia.', { ok: 'Sí, desvincular' }))) return;
    try { setI(await api.del('/biz/integrations/wa')); reset(); toast('WhatsApp desvinculado'); } catch (e) { toast(e.message); }
  };
  const hr = (k) => (
    <select value={h[k]} onChange={(e) => hrsSet(k, e.target.value)} aria-label={k === 'a' ? 'Desde' : 'Hasta'} className="field !w-auto">
      {[...Array(18)].map((_, i) => i + 5).map((x) => <option key={x} value={x}>{x}:00</option>)}
    </select>
  );
  const days = I.reminderDays || 1;
  const NT = [['agendada', 'Cita agendada', 'Al reservar'], ['rec1', 'Primer recordatorio', `${days} ${days === 1 ? 'día' : 'días'} antes`], ['rec2', 'Segundo recordatorio', '2 horas antes'], ['mod', 'Cita modificada', 'Al cambiar fecha, hora o profesional'], ['canc', 'Cita cancelada', 'Al cancelar'], ['dia', 'Un día después', 'Agradecimiento y calificación']];

  return (
    <>
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BIc c="#1FA855">{WAI}</BIc>
          <div><p className="font-semibold">{w.own ? 'WhatsApp vinculado' : 'Usando el número de Turnia'}</p><p className="text-sm text-muted">{w.own ? `${I.waPretty}, desde ${w.since}` : 'Los mensajes salen desde Turnia'}</p></div>
        </div>
        <div className="flex flex-wrap gap-2"><button onClick={test} className="btn-ghost">Enviar mensaje de prueba</button><button onClick={off} className="btn-ghost text-bad">Desvincular</button></div>
      </div>
      <h2 className="mt-6 text-lg font-bold">Personalizar</h2>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="font-semibold">Mensajes que se envían</h3>
          <p className="text-sm text-muted">Elige cuáles salen por WhatsApp.</p>
          {NT.map(([k, t, d]) => (
            <div key={k} className="mt-3 flex items-center justify-between gap-3">
              <span><span className="block text-sm">{t}</span><span className="block text-xs text-muted">{d}</span></span>
              <Switch on={I.nt[k]} onChange={() => ntTog(k)} label={`Enviar: ${t}`} />
            </div>
          ))}
          <p className="mt-4 text-xs text-muted">Los textos se editan en <button onClick={onMessages} className="font-medium text-bt underline">Mensajes</button>.</p>
        </div>
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold">Horario de envío</h3>
            <p className="text-sm text-muted">No se envía nada fuera de este rango. Te recomendamos un rango amplio.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>Desde</span>{hr('a')}<span>hasta</span>{hr('b')}</div>
          </div>
          <div className="card">
            <div className="flex items-center justify-between gap-3">
              <span><span className="block font-semibold">Enlace para confirmar o cancelar</span><span className="block text-sm text-muted">Incluye un enlace en el mensaje para que el cliente confirme o cancele con un clic.</span></span>
              <Switch on={I.nt.click} onChange={() => ntTog('click')} label="Incluir enlace para confirmar o cancelar" />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
              <span><span className="block font-semibold">Cancelar si no confirma</span><span className="block text-sm text-muted">Libera la agenda si el cliente no confirma a tiempo.</span></span>
              <Switch on={I.nt.auto} onChange={() => ntTog('auto')} label="Cancelar automáticamente si no confirma" />
            </div>
            {I.nt.auto && (
              <div className="pop mt-3">
                <label className="text-xs font-medium text-muted" htmlFor="aut">Horas antes de la cita</label>
                <select id="aut" value={I.autoH} onChange={(e) => patch({ autoH: +e.target.value }, { ...I, autoH: +e.target.value })} className="field mt-1 !w-auto">
                  {[1, 2, 3, 6, 12, 24].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'hora' : 'horas'}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="mt-4 rounded-xl bg-soft p-3 text-xs text-muted">Demostración: la vinculación es simulada y no envía mensajes reales por WhatsApp. Los ajustes sí se guardan en tu cuenta.</p>
    </>
  );
}
