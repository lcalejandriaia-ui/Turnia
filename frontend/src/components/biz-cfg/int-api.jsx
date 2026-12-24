// Integraciones: WhatsApp por API (Cloud API de Meta u otro proveedor)
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { BackTop } from '../ui.jsx';
import { IntBadge, Steps, copyTxt } from './int-common.jsx';

const TM = [['conf', 'Confirmación de cita'], ['rec', 'Recordatorio de cita'], ['res', 'Cita modificada'], ['canc', 'Cita cancelada'], ['gra', 'Agradecimiento']];
const STT = ['Pendiente', 'En revisión'];

export function ApiView({ I, setI, toast, confirm, onBack }) {
  const a = I.api;
  const [f, setF] = useState({ prov: a.prov || 'meta', pid: a.pid, waba: a.waba, tok: '', url: a.url, key: '', inst: a.inst });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const m = f.prov === 'meta';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const test = async () => {
    // Misma validación que el servidor, para responder al instante
    const tok = f.tok.trim() || (m && a.tokSet ? 'x'.repeat(30) : '');
    const key = f.key.trim() || (!m && a.keySet ? 'x'.repeat(8) : '');
    let e = '';
    if (m) {
      if (!/^\d{8,20}$/.test(f.pid.trim())) e = 'El ID del número de teléfono debe tener entre 8 y 20 dígitos.';
      else if (!/^\d{8,20}$/.test(f.waba.trim())) e = 'El ID de la cuenta de WhatsApp Business debe tener entre 8 y 20 dígitos.';
      else if (tok.length < 30 || /\s/.test(tok)) e = 'El token de acceso parece incompleto. Cópialo completo, sin espacios.';
      else if (!a.vt) e = 'Genera el token de verificación del webhook.';
    } else if (!/^https:\/\/[^\s]+\.[^\s]+$/i.test(f.url.trim())) e = 'Escribe la URL base de tu proveedor, empezando por https://.';
    else if (key.length < 8) e = 'La clave de API parece demasiado corta.';
    setErr(e);
    if (e) return;
    setBusy(true);
    try {
      setI(await api.post('/biz/integrations/api/connect', f));
      setF((x) => ({ ...x, tok: '', key: '' }));
      toast('Conexión verificada');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const vt = async () => { try { setI(await api.post('/biz/integrations/api/verify-token')); } catch (e) { toast(e.message); } };
  const off = async () => {
    if (!(await confirm('Desconectar la API', 'Los mensajes por WhatsApp dejarán de enviarse por la API.', { ok: 'Sí, desconectar' }))) return;
    try {
      setI(await api.del('/biz/integrations/api'));
      setF({ prov: f.prov, pid: '', waba: '', tok: '', url: '', key: '', inst: '' });
      setErr('');
      toast('API desconectada');
    } catch (e) { toast(e.message); }
  };
  const sendTpl = async (k) => { try { setI(await api.post(`/biz/integrations/api/templates/${k}`)); toast('Plantilla enviada a revisión'); } catch (e) { toast(e.message); } };

  const inp = (id, l, k, p, t = 'text', hint = '') => (
    <div>
      <label className="label" htmlFor={id}>{l}</label>
      <input id={id} type={t} value={f[k]} onChange={set(k)} placeholder={p} autoComplete="off" className="field" />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  const ro = (id, l, v) => (
    <div>
      <label className="label" htmlFor={id}>{l}</label>
      <div className="flex gap-2"><input id={id} readOnly value={v} className="field min-w-0" /><button onClick={() => copyTxt(v, toast)} className="btn-ghost shrink-0">Copiar</button></div>
    </div>
  );
  const saved = (on, hint) => (on ? `Guardado (termina en ${hint}). Déjalo vacío para conservarlo.` : '');

  return (
    <>
      <BackTop label="Integraciones" onClick={onBack} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">WhatsApp por API</h1><p className="mt-1 text-sm text-muted">Conecta la API oficial de WhatsApp Business o un proveedor compatible.</p></div>
        <IntBadge on={a.st === 'on'} />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Proveedor">
        {[['meta', 'WhatsApp Cloud API (Meta)', 'Vía oficial. Plantillas aprobadas y cobro por mensaje de Meta.'], ['other', 'Otro proveedor de API', 'Evolution API, Whapi, Wassenger u otro. Necesitas su URL y clave.']].map(([k, t, d]) => (
          <button key={k} role="radio" aria-checked={f.prov === k} onClick={() => { setF({ ...f, prov: k }); setErr(''); }} className={`rounded-2xl border p-4 text-left transition ${f.prov === k ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`}>
            <span className="block font-semibold">{t}</span><span className="block text-sm text-muted">{d}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="card min-w-0 space-y-4">
          <h2 className="font-semibold">Credenciales</h2>
          {m ? (
            <>
              {inp('apid', 'ID del número de teléfono (Phone number ID)', 'pid', '123456789012345', 'text', 'Lo encuentras en Meta for Developers, WhatsApp, Configuración de la API.')}
              {inp('apwb', 'ID de la cuenta de WhatsApp Business (WABA ID)', 'waba', '109876543210987')}
              {inp('aptk', 'Token de acceso permanente', 'tok', a.tokSet ? '••••••••' + a.tokHint : 'EAAG…', 'password', saved(a.tokSet, a.tokHint) || 'Créalo con un usuario del sistema. No lo compartas.')}
              <div>
                <label className="label" htmlFor="apvt">Token de verificación del webhook</label>
                <div className="flex gap-2">
                  <input id="apvt" readOnly value={a.vt} placeholder="Genera uno" className="field min-w-0" />
                  <button onClick={vt} className="btn-ghost shrink-0">{a.vt ? 'Nuevo' : 'Generar'}</button>
                  {a.vt && <button onClick={() => copyTxt(a.vt, toast)} className="btn-ghost shrink-0">Copiar</button>}
                </div>
              </div>
              {ro('apwh', 'URL del webhook (pégala en Meta)', I.webhookUrl)}
            </>
          ) : (
            <>
              {inp('apur', 'URL base de la API', 'url', 'https://api.tu-proveedor.com', 'url')}
              {inp('apky', 'Clave o token de API', 'key', a.keySet ? '••••••••' + a.keyHint : '••••••••', 'password', saved(a.keySet, a.keyHint))}
              {inp('apin', 'Nombre de la instancia (opcional)', 'inst', 'turnia-atelier')}
              {ro('apwh', 'URL del webhook (pégala en tu proveedor)', I.webhookUrl)}
            </>
          )}
          <p className="min-h-5 text-sm text-bad" role="alert">{err}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={test} disabled={busy} className="btn-primary">Probar conexión</button>
            {a.st === 'on' && <button onClick={off} className="btn-ghost text-bad">Desconectar</button>}
          </div>
          <p className="rounded-xl bg-soft p-3 text-xs text-muted">Las credenciales se guardan en tu cuenta y nunca se muestran completas. En esta versión solo se valida el formato: no se envían mensajes reales por la API.</p>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="card">
            <h2 className="font-semibold">{m ? 'Pasos en Meta' : 'Pasos con tu proveedor'}</h2>
            <div className="mt-3">
              <Steps items={m
                ? ['Crea una app en Meta for Developers y agrega el producto WhatsApp.', 'Verifica tu negocio y registra un número dedicado.', 'Crea un usuario del sistema y genera un token permanente.', 'Copia el ID del número y el ID de la cuenta, y pégalos aquí.', 'En Configuración del webhook, pega la URL y el token de verificación.', 'Envía tus plantillas a aprobación.']
                : ['Crea una instancia en tu proveedor y vincula tu número.', 'Copia la URL base y tu clave de API.', 'Pégalas aquí y prueba la conexión.', 'Configura el webhook con la URL de Turnia.']} />
            </div>
          </div>
          {m && (
            <div className="card">
              <h2 className="font-semibold">Plantillas</h2>
              <p className="text-sm text-muted">Para escribir primero a un cliente, Meta exige plantillas aprobadas.</p>
              <div className="mt-3 space-y-2">
                {TM.map(([k, t]) => (
                  <div key={k} className="flex items-center justify-between gap-3 text-sm">
                    <span>{t}</span>
                    <span className="flex items-center gap-2">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${a.tm[k] ? 'bg-warn/15 text-[var(--wt)]' : 'bg-soft text-muted'}`}>{STT[a.tm[k]] || STT[0]}</span>
                      {!a.tm[k] && <button onClick={() => sendTpl(k)} className="btn-ghost !py-1 text-xs">Enviar a revisión</button>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
