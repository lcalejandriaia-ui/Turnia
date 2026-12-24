import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { BackTop, Empty, Spinner, Switch, Table, Tabs, usePaged } from '../../components/ui.jsx';
import { DesignPicker, EmailStyle, EMOJIS, HtmlPasteModal, VARS, fmtH } from '../../components/biz-cfg/msg-email.jsx';

const key = (t, c) => `${t}.${c}`;
const ST = { enviado: 'Enviado', simulado: 'Enviado (simulado)', enviando: 'Enviando', error: 'Error al enviar', cancelado: 'Cancelado' };
const dShortT = (d) => new Date(d).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
// Desde dónde se llegó a Mensajes (Integraciones o la gestión de WhatsApp)
const BACK = { integraciones: ['Integraciones', '/negocio/integraciones'], whatsapp: ['WhatsApp', '/negocio/integraciones?vista=wa'], api: ['WhatsApp por API', '/negocio/integraciones?vista=api'] };

export default function Messages() {
  const { toast, confirm } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const back = BACK[sp.get('desde')];
  const [d, setD] = useState(null);
  const [type, setType] = useState('conf');
  const [ch, setCh] = useState(['email', 'sms', 'wa'].includes(sp.get('canal')) ? sp.get('canal') : 'email');
  const [tpls, setTpls] = useState(null);
  const [style, setStyle] = useState(null);
  const [prev, setPrev] = useState(null);
  const [emo, setEmo] = useState(false);
  const [info, setInfo] = useState(false);
  const [paste, setPaste] = useState(false);
  const [log, setLog] = useState(null);
  const ta = useRef();
  const saved = useRef({});
  const savedStyle = useRef('');
  const tSave = useRef();
  const tStyle = useRef();
  const tPrev = useRef();

  const loadLog = () => api.get('/biz/messages/log?size=500').then((r) => setLog(r.items)).catch((e) => toast(e.message));
  useEffect(() => {
    api.get('/biz/messages').then((r) => {
      const m = {};
      r.templates.forEach((t) => { m[key(t.type, t.channel)] = t; saved.current[key(t.type, t.channel)] = JSON.stringify(t); });
      setTpls(m);
      setStyle(r.emailStyle);
      savedStyle.current = JSON.stringify(r.emailStyle);
      setD(r);
    }).catch((e) => toast(e.message));
    loadLog();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = sp.get('canal'); if (['email', 'sms', 'wa'].includes(c)) setCh(c); }, [sp]);

  const k = key(type, ch);
  const tpl = tpls?.[k];

  // Guardado automático de la plantilla (como en el prototipo, sin botón de guardar)
  useEffect(() => {
    if (!tpl || JSON.stringify(tpl) === saved.current[k] || !tpl.body.trim()) return;
    clearTimeout(tSave.current);
    const t = tpl;
    tSave.current = setTimeout(() => {
      api.put(`/biz/messages/templates/${t.type}/${t.channel}`, { subject: t.subject, body: t.body, design: t.design })
        .then(() => { saved.current[key(t.type, t.channel)] = JSON.stringify(t); })
        .catch((e) => toast(e.message));
    }, 600);
  }, [tpl, k]); // eslint-disable-line react-hooks/exhaustive-deps

  // Guardado automático del estilo del correo
  useEffect(() => {
    if (!style) return;
    const { hasProfileImg, ...body } = style;
    const s = JSON.stringify(style);
    if (s === savedStyle.current) return;
    clearTimeout(tStyle.current);
    tStyle.current = setTimeout(() => {
      api.patch('/biz/messages/settings', { emailStyle: body }).then(() => { savedStyle.current = s; }).catch((e) => toast(e.message));
    }, 500);
  }, [style]); // eslint-disable-line react-hooks/exhaustive-deps

  // Vista previa con los datos de ejemplo
  useEffect(() => {
    if (!tpl) return;
    clearTimeout(tPrev.current);
    const { hasProfileImg, ...st } = style || {};
    tPrev.current = setTimeout(() => {
      api.post('/biz/messages/preview', { type, channel: ch, subject: tpl.subject, body: tpl.body, design: tpl.design, style: st }).then(setPrev).catch(() => {});
    }, 200);
  }, [tpl, style, type, ch]);

  if (!d || !tpls || !style || !tpl) return <Spinner />;

  const setT = (patch) => setTpls((m) => ({ ...m, [k]: { ...m[k], ...patch } }));
  const setS = (patch) => setStyle((s) => ({ ...s, ...patch }));
  const setCfg = async (body, msg) => {
    try {
      await api.patch('/biz/messages/settings', body);
      setD((x) => ({ ...x, ...(body.reminderDays ? { reminderDays: body.reminderDays } : { channels: { ...x.channels, ...body } }) }));
      toast(msg);
    } catch (e) { toast(e.message); }
  };
  const selT = (v) => { setType(v); setEmo(false); };
  const selC = (v) => { setCh(v); setEmo(false); setInfo(false); };

  const ins = (txt) => {
    const e = ta.current, s = e.selectionStart, f = e.selectionEnd;
    setT({ body: tpl.body.slice(0, s) + txt + tpl.body.slice(f) });
    requestAnimationFrame(() => { e.focus(); e.selectionStart = e.selectionEnd = s + txt.length; });
  };
  const wrap = (m) => {
    const e = ta.current, s = e.selectionStart, f = e.selectionEnd, sel = tpl.body.slice(s, f) || 'texto';
    setT({ body: tpl.body.slice(0, s) + m + sel + m + tpl.body.slice(f) });
    requestAnimationFrame(() => { e.focus(); e.selectionStart = s + m.length; e.selectionEnd = s + m.length + sel.length; });
  };
  const reset = async () => {
    if (!(await confirm('Restaurar plantilla', 'Se perderán los cambios de esta plantilla.', { ok: 'Sí, restaurar' }))) return;
    try {
      clearTimeout(tSave.current);
      const t = await api.post(`/biz/messages/templates/${type}/${ch}/reset`);
      const v = { type: t.type, channel: t.channel, subject: t.subject, body: t.body, design: t.design };
      saved.current[k] = JSON.stringify(v);
      setTpls((m) => ({ ...m, [k]: v }));
      toast('Plantilla restaurada');
    } catch (e) { toast(e.message); }
  };
  const test = async () => {
    try {
      clearTimeout(tSave.current);
      await api.put(`/biz/messages/templates/${type}/${ch}`, { subject: tpl.subject, body: tpl.body, design: tpl.design });
      saved.current[k] = JSON.stringify(tpl);
      await api.post('/biz/messages/test', { type, channel: ch });
      await loadLog();
      toast('Mensaje de prueba registrado en el historial');
    } catch (e) { toast(e.message); }
  };
  const applyCustom = (name, html, msg) => { setS({ custom: { name, html } }); setT({ design: 'custom' }); toast(msg); };
  const upload = (f) => {
    if (!f) return;
    if (!/\.html?$/i.test(f.name)) return toast('Sube un archivo .html');
    if (f.size > 2e5) return toast('El archivo pesa más de 200 KB');
    const r = new FileReader();
    r.onload = () => applyCustom(f.name, String(r.result), `Diseño cargado: ${f.name}`);
    r.readAsText(f);
  };
  const removeCustom = async () => {
    if (!(await confirm('Quitar mi diseño de correo', 'Las plantillas que lo usan volverán al diseño Clásico.', { ok: 'Sí, quitar' }))) return;
    clearTimeout(tStyle.current);
    const next = { ...style, custom: { name: '', html: '' } };
    try {
      const { hasProfileImg, ...body } = next;
      await api.patch('/biz/messages/settings', { emailStyle: body });
      savedStyle.current = JSON.stringify(next);
      setStyle(next);
      setTpls((m) => {
        const o = { ...m };
        Object.keys(o).forEach((x) => {
          if (o[x].channel === 'email' && o[x].design === 'custom') { o[x] = { ...o[x], design: 'clasico' }; saved.current[x] = JSON.stringify(o[x]); }
        });
        return o;
      });
      toast('Diseño propio eliminado');
    } catch (e) { toast(e.message); }
  };

  const isS = ch === 'sms';
  const tabs = (items, cur, fn) => <Tabs value={cur} onChange={fn} items={items} />;

  return (
    <>
      {back && <BackTop label={back[0]} onClick={() => { nav(back[1]); window.scrollTo(0, 0); }} />}
      <h1 className="text-2xl font-bold tracking-tight">Mensajes</h1>
      <p className="mt-1 text-sm text-muted">Configura los recordatorios y los mensajes automáticos que reciben tus clientes.</p>

      <h2 className="mt-6 text-lg font-bold">Envío de recordatorios</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {[['email', 'Correo electrónico', 'Recordatorios con los detalles de la cita'], ['sms', 'SMS', 'Recordatorios por mensaje de texto'], ['wa', 'WhatsApp', 'Recordatorios con detalles y ubicación']].map(([c, l, x]) => (
          <div key={c} className="card flex items-start justify-between gap-3">
            <div><p className="font-semibold">{l}</p><p className="text-sm text-muted">{x}</p><p className={`mt-2 text-xs ${d.channels[c] ? 'text-ok' : 'text-muted'}`}>{d.channels[c] ? 'Activo' : 'Desactivado'}</p></div>
            <Switch on={d.channels[c]} onChange={(v) => setCfg({ [c]: v }, `${v ? 'Activado: ' : 'Desactivado: '}${d.channelNames[c]}`)} label={`Enviar recordatorios por ${l}`} />
          </div>
        ))}
      </div>
      <div className="card mt-4 flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-semibold">Antelación del recordatorio</p><p className="text-sm text-muted">Valor por defecto. También puedes elegirlo en cada reserva.</p></div>
        <select value={d.reminderDays} onChange={(e) => setCfg({ reminderDays: +e.target.value }, 'Antelación actualizada')} aria-label="Días de antelación" className="field !w-auto">
          {[1, 2, 3].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'día' : 'días'} antes</option>)}
        </select>
      </div>

      <h2 className="mt-8 text-lg font-bold">Plantillas de mensajes</h2>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {tabs(Object.entries(d.types), type, selT)}
        {tabs(Object.entries(d.channelNames), ch, selC)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card min-w-0">
          {!isS && (
            <>
              <h3 className="text-sm font-semibold">1. Elige un diseño</h3>
              <div className="mt-2">
                <DesignPicker ch={ch} design={tpl.design} onPick={(v) => setT({ design: v })} style={style} waDesigns={d.waDesigns} negocio={d.businessName || ''} onPaste={() => setPaste(true)} onUpload={upload} onRemoveCustom={removeCustom} />
              </div>
              {ch === 'email' && (
                <>
                  <h3 className="mt-5 text-sm font-semibold">2. Colores y logo</h3>
                  <EmailStyle style={style} set={setS} toast={toast} onProfile={() => nav('/negocio/perfil')} onInsert={(v) => ins(`{${v}}`)} />
                </>
              )}
              <h3 className="mt-5 text-sm font-semibold">{ch === 'email' ? '3' : '2'}. Escribe el mensaje</h3>
            </>
          )}
          <div className="mt-2">
            {ch === 'email' && <div className="mb-3"><label className="label" htmlFor="tps">Asunto</label><input id="tps" className="field" value={tpl.subject} onChange={(e) => setT({ subject: e.target.value })} /></div>}
            <div className="mb-2 flex flex-wrap items-center gap-1" role="toolbar" aria-label="Formato del mensaje">
              {!isS && <><button onClick={() => wrap('*')} aria-label="Negrita" className="btn-ghost !px-3 !py-1.5 font-bold">B</button><button onClick={() => wrap('_')} aria-label="Cursiva" className="btn-ghost !px-3 !py-1.5 italic">I</button><button onClick={() => wrap('~')} aria-label="Tachado" className="btn-ghost !px-3 !py-1.5 line-through">S</button></>}
              <button onClick={() => setEmo(!emo)} aria-label="Insertar emoji" aria-expanded={emo} className="btn-ghost !px-3 !py-1.5">😊</button>
              {!isS && <button onClick={() => setInfo(!info)} aria-label="Cómo dar formato al texto" aria-expanded={info} className="grid h-8 w-8 place-items-center rounded-full border border-line text-sm font-semibold italic transition hover:bg-soft">i</button>}
            </div>
            {emo && <div className="pop mb-2 grid grid-cols-10 gap-1 rounded-xl border border-line bg-surface p-2">{EMOJIS.map((e) => <button key={e} onClick={() => ins(e)} aria-label={`Emoji ${e}`} className="rounded-lg p-1 text-lg transition hover:bg-soft">{e}</button>)}</div>}
            {info && !isS && (
              <div className="pop mb-2 rounded-xl border border-line bg-soft p-3 text-sm" role="note">
                <p className="font-semibold">{ch === 'wa' ? 'Formato en WhatsApp' : 'Formato en el correo'}</p>
                <ul className="mt-1 space-y-0.5 text-muted">
                  <li>*texto* se ve en <b>negrita</b></li>
                  <li>_texto_ se ve en <i>cursiva</i></li>
                  <li>~texto~ se ve <s>tachado</s></li>
                  {ch === 'wa' && <li>```texto``` se ve en <code>monoespaciado</code></li>}
                </ul>
                <p className="mt-1 text-xs text-muted">Escribe el símbolo al inicio y al final, sin espacios. Los botones B, I y S lo hacen por ti.</p>
              </div>
            )}
            <label className="label" htmlFor="tpb">Mensaje</label>
            <textarea id="tpb" ref={ta} rows={7} className="field resize-y" value={tpl.body} onChange={(e) => setT({ body: e.target.value })} />
            {!tpl.body.trim() && <p className="mt-1 text-xs text-bad" role="alert">El mensaje no puede estar vacío: no se guardará hasta que escribas algo.</p>}
          </div>
          <p className="mt-3 text-xs text-muted">Toca una variable para insertarla:</p>
          <div className="mt-1 flex flex-wrap gap-1.5">{VARS.map((v) => <button key={v} onClick={() => ins(`{${v}}`)} className="rounded-full border border-line px-2.5 py-1 text-xs transition hover:bg-soft">{`{${v}}`}</button>)}</div>
          <p className="mt-3 text-xs text-muted">A los clientes sin cuenta se les añade una invitación para registrarse en Turnia.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={reset} className="btn-ghost">Restaurar plantilla</button>
            <button onClick={test} className="btn-ghost">Enviar prueba</button>
          </div>
        </div>
        <div className="card min-w-0">
          <p className="text-sm font-medium text-muted">Vista previa{ch === 'wa' ? ' (así se ve en WhatsApp)' : ''}</p>
          <div className="mt-3"><Preview ch={ch} prev={prev} /></div>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-bold">Historial de envíos</h2>
      <p className="text-sm text-muted">Registro de envíos: aquí verás los mensajes enviados, simulados (sin proveedor configurado) y programados.</p>
      <div className="mt-3">{!log ? <Spinner /> : log.length ? <LogTable log={log} names={d.channelNames} /> : <Empty>Aún no se han enviado mensajes.</Empty>}</div>

      {paste && (
        <HtmlPasteModal
          initial={style.custom?.name === 'HTML pegado' ? style.custom.html : ''}
          onClose={() => setPaste(false)}
          onSave={(v) => { setPaste(false); applyCustom('HTML pegado', v, v.includes('{mensaje}') ? 'Diseño aplicado' : 'Diseño aplicado. No incluiste {mensaje}: el texto se añade al final'); }}
        />
      )}
    </>
  );
}

function Preview({ ch, prev }) {
  if (!prev) return <Spinner label="" />;
  if (ch === 'email') {
    return (
      <>
        <p className="text-xs text-muted">Asunto</p>
        <p className="mb-3 font-semibold">{prev.subject}</p>
        {prev.custom
          ? prev.html
            ? <iframe sandbox="" title="Vista previa del correo con tu diseño" srcDoc={prev.html} className="h-96 w-full rounded-xl border border-line bg-white" />
            : <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">Sube un archivo HTML para ver tu diseño.</p>
          : <div className="overflow-hidden rounded-xl border border-line" dangerouslySetInnerHTML={{ __html: prev.html }} />}
      </>
    );
  }
  if (prev.text == null) return <Spinner label="" />;
  if (ch === 'wa') {
    return (
      <div className="rounded-2xl p-3" style={{ background: '#E7DDD4' }}>
        <div className="ml-auto max-w-sm rounded-xl rounded-tr-sm p-3 text-sm leading-relaxed shadow-sm" style={{ background: '#DCF8C6', color: '#111', overflowWrap: 'anywhere' }}>
          <div dangerouslySetInnerHTML={{ __html: fmtH(prev.text) }} />
          <p className="mt-1 text-right text-[10px]" style={{ color: '#667' }}>10:30 ✓✓</p>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="max-w-sm whitespace-pre-line rounded-2xl bg-soft p-3 text-sm leading-relaxed" style={{ overflowWrap: 'anywhere' }}>{prev.text}</div>
      <p className="mt-2 text-xs text-muted">{prev.length} caracteres{prev.length > 160 ? ', se enviará en varios SMS' : ''}</p>
    </>
  );
}

function LogTable({ log, names }) {
  const { slice, pager } = usePaged(log, 10);
  const status = (l) => (l.status === 'programado' && l.scheduledFor ? `Programado para ${new Date(l.scheduledFor).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}` : ST[l.status] || l.status);
  return (
    <>
      <Table
        min="min-w-[860px]"
        head={['Canal', 'Destinatario', 'Tipo', 'Diseño', 'Estado', 'Mensaje']}
        rows={slice.map((l) => [
          <span key="c">{names[l.channel]}{l.via && <span className="block text-xs text-muted">Desde {l.via}</span>}</span>,
          l.clientId
            ? <span key="t"><Link to={`/negocio/clientes/${l.clientId}`} className="font-medium hover:underline">{l.clientName}</Link><span className="block text-xs text-muted">{l.to}</span></span>
            : <span key="t">{l.clientName && l.clientName !== 'Prueba' ? <>{l.clientName}<span className="block text-xs text-muted">{l.to}</span></> : l.clientName === 'Prueba' ? 'tu contacto (prueba)' : l.to}</span>,
          `${l.type}${l.invite ? ' + invitación' : ''}`,
          l.designName || '-',
          <span key="s" className={l.status === 'error' ? 'text-bad' : ''}>{status(l)}<span className="block text-xs text-muted">{dShortT(l.createdAt)}</span></span>,
          <span key="m" className="line-clamp-2 max-w-xs">{l.subject ? `${l.subject}: ` : ''}{l.body}</span>,
        ])}
      />
      {pager}
    </>
  );
}
