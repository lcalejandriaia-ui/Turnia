// Mensajes: diseños, estilo del correo (colores, logo, imágenes) y HTML propio
import { useEffect, useState } from 'react';
import { Modal, Switch } from '../ui.jsx';

export const EMOJIS = ['😀', '😊', '😍', '🥰', '😉', '🙏', '👏', '🎉', '✨', '💜', '💅', '💇', '💆', '🧖', '✂️', '📅', '⏰', '📍', '✅', '⚠️', '👋', '💬', '📞', '🌸', '🔥', '⭐', '🎁', '💳', '🕒', '❤️'];
export const VARS = ['cliente', 'servicio', 'profesional', 'fecha', 'hora', 'negocio', 'direccion', 'total'];
export const EMD = [['clasico', 'Clásico', '#4233CE', '#4233CE'], ['minimal', 'Minimalista', '#1D194C', '#E0E3F5'], ['tarjeta', 'Tarjeta con detalles', '#4233CE', '#9CABF9'], ['oscuro', 'Oscuro', '#1D194C', '#272263'], ['festivo', 'Festivo', '#E0455F', '#FF8A9B']];
const EMSW = ['#4233CE', '#1D194C', '#0A8CA0', '#2FA55B', '#E0455F', '#E8742C', '#7B2CBF'];
export const SAMPLE = { cliente: 'Lucía Fernández', servicio: 'Corte y peinado', profesional: 'Valeria Ortiz', fecha: 'mañana', hora: '10:30', direccion: 'Calle Mayor 12', total: '$35' };

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fill = (t, x) => String(t).replace(/\{(\w+)\}/g, (m, k) => (x[k] != null ? x[k] : m));
// Formato de WhatsApp a HTML (negrita, cursiva, tachado y monoespaciado)
export const fmtH = (t) => esc(t).replace(/```([\s\S]+?)```/g, '<code>$1</code>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>').replace(/~([^~\n]+)~/g, '<s>$1</s>').replace(/\n/g, '<br>');
export const hexOk = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
export const okImgUrl = (u) => /^https:\/\/[^\s"'<>]{4,480}$/i.test(u || '');
const mixC = (h, k) => {
  const n = (i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const m = (i) => Math.round(n(i) * (1 - k) + 255 * k).toString(16).padStart(2, '0');
  return '#' + m(0) + m(1) + m(2);
};
const thumbC = (k, c1, c2, color) => {
  const C = hexOk(color) ? color : '';
  if (!C || k === 'minimal') return [c1, c2];
  if (k === 'oscuro') return [c1, mixC(C, 0.6)];
  return [C, mixC(C, 0.55)];
};

const pick = (on) => `rounded-xl border p-2 text-left text-xs transition ${on ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`;

export function DesignPicker({ ch, design, onPick, style, waDesigns, negocio, onPaste, onUpload, onRemoveCustom }) {
  if (ch === 'email') {
    const custom = style.custom?.html;
    return (
      <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EMD.map(([k, n, c1, c2]) => {
            const [a, b] = thumbC(k, c1, c2, style.color);
            return (
              <button key={k} onClick={() => onPick(k)} aria-pressed={design === k} className={pick(design === k)}>
                <span className="block h-10 rounded-lg" style={{ background: `linear-gradient(135deg,${a},${b})` }} />
                <span className="mt-1 block font-medium">{n}</span>
              </button>
            );
          })}
          {custom && (
            <button onClick={() => onPick('custom')} aria-pressed={design === 'custom'} className={pick(design === 'custom')}>
              <span className="grid h-10 place-items-center rounded-lg bg-soft text-muted">HTML</span>
              <span className="mt-1 block truncate font-medium">Mi diseño: {style.custom.name}</span>
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={onPaste} className="btn-ghost text-sm">Pegar código HTML</button>
          <label className="btn-ghost cursor-pointer text-sm focus-within:ring-2 focus-within:ring-brand">
            Subir mi diseño (.html)
            <input type="file" accept=".html,.htm,text/html" className="sr-only" onChange={(e) => { onUpload(e.target.files[0]); e.target.value = ''; }} />
          </label>
          {custom && <button onClick={onRemoveCustom} className="btn-ghost text-sm text-bad">Quitar mi diseño</button>}
        </div>
        <p className="mt-1 text-xs text-muted">Usa {'{mensaje}'} donde quieras que aparezca el texto. Los scripts se eliminan por seguridad.</p>
      </>
    );
  }
  const x = { ...SAMPLE, negocio };
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {Object.entries(waDesigns).map(([k, w]) => (
        <button key={k} onClick={() => onPick(k)} aria-pressed={design === k} className={pick(design === k)}>
          <span className="block h-14 overflow-hidden rounded-lg p-1.5 text-[9px] leading-tight" style={{ background: '#DCF8C6', color: '#111' }} dangerouslySetInnerHTML={{ __html: fmtH(fill(w.t.replace('{mensaje}', '…'), x)) }} />
          <span className="mt-1 block font-medium">{w.n}</span>
        </button>
      ))}
    </div>
  );
}

const DropIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 7 3 3M5 19l1-4 9-9a2.1 2.1 0 0 1 3 3l-9 9zM15 5l4 4" /></svg>
);

// Colores (selector, gotero, hex, sugeridos), logo e imágenes enlazadas
export function EmailStyle({ style, set, toast, onProfile, onInsert }) {
  const cur = hexOk(style.color) ? style.color : '';
  const [hex, setHex] = useState(cur);
  const [hexErr, setHexErr] = useState('');
  const drop = typeof window !== 'undefined' && 'EyeDropper' in window;
  useEffect(() => { setHex(cur); }, [cur]);

  const onHex = (v) => {
    setHex(v);
    v = v.trim();
    if (v === '') { setHexErr(''); return set({ color: '' }); }
    let h = v[0] === '#' ? v : `#${v}`;
    if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h.slice(1).split('').map((c) => c + c).join('');
    if (!hexOk(h)) return setHexErr('Escribe un color hex válido, por ejemplo #4233CE.');
    setHexErr('');
    set({ color: h.toUpperCase() });
  };
  const eyeDrop = async () => {
    if (!drop) return toast('Tu navegador no incluye el gotero. Usa el selector o escribe el código hex.');
    try { const r = await new window.EyeDropper().open(); set({ color: r.sRGBHex.toUpperCase() }); } catch { /* cancelado */ }
  };
  const imgs = style.imgs || [];
  const setImg = (i, k, v) => set({ imgs: imgs.map((m, j) => (j === i ? { ...m, [k]: v } : m)) });
  const logoTxt = style.logoUrl && okImgUrl(style.logoUrl) ? 'Se usa el logo del enlace que pegaste.' : style.hasProfileImg ? 'Se usa la foto de perfil que subiste.' : 'Aún no subiste una foto de perfil: se muestra tu inicial.';

  return (
    <div className="mt-2 space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="emc">
          Selector
          <input id="emc" type="color" value={(cur || '#4233CE').toLowerCase()} onChange={(e) => set({ color: e.target.value.toUpperCase() })} className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1" aria-label="Selector de color principal del correo" />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Gotero</span>
          <button onClick={eyeDrop} disabled={!drop} title={drop ? undefined : 'Tu navegador no incluye el gotero'} className="btn-ghost flex h-10 items-center gap-2 !py-0 disabled:opacity-40"><DropIcon />Elegir de la pantalla</button>
        </div>
        <div className="min-w-[9rem] flex-1">
          <label className="label" htmlFor="emh">Código hex</label>
          <input id="emh" value={hex} maxLength={7} onChange={(e) => onHex(e.target.value)} placeholder="#4233CE" autoComplete="off" spellCheck="false" className="field font-mono uppercase" />
        </div>
      </div>
      <p className="min-h-4 text-xs text-bad" role="alert">{hexErr}</p>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Colores sugeridos">
        {EMSW.map((h) => {
          const on = cur.toLowerCase() === h.toLowerCase();
          return <button key={h} onClick={() => set({ color: h })} aria-label={`Usar el color ${h}`} aria-pressed={on} className={`h-8 w-8 rounded-full border-2 transition ${on ? 'border-ink' : 'border-transparent hover:border-line'}`} style={{ background: h }} />;
        })}
        {cur && <button onClick={() => set({ color: '' })} className="btn-ghost ml-2 text-sm">Colores originales</button>}
      </div>
      <p className="text-xs text-muted">{cur ? `Color elegido: ${cur.toUpperCase()}` : 'Cada diseño usa sus colores originales.'} El texto se ajusta solo para que se lea bien.{drop ? '' : ' Tu navegador no tiene gotero: usa el selector o el código hex.'}</p>

      <div className="rounded-xl border border-line p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">Mostrar el logo o la foto de perfil de mi negocio</p>
            <p className="text-xs text-muted">{logoTxt} <button onClick={onProfile} className="font-medium text-bt underline">Cambiar en Perfil</button></p>
          </div>
          <Switch on={style.logo !== false} onChange={(v) => set({ logo: v })} label="Mostrar el logo en los correos" />
        </div>
        <div className="mt-3">
          <label className="label" htmlFor="emlu">Logo desde un enlace (opcional)</label>
          <input id="emlu" value={style.logoUrl || ''} onChange={(e) => set({ logoUrl: e.target.value.trim() })} placeholder="https://tusitio.com/logo.png" className="field" />
          {style.logoUrl && !okImgUrl(style.logoUrl) && <p className="mt-1 text-xs text-bad">Escribe un enlace que empiece por https://.</p>}
        </div>
      </div>

      <div className="rounded-xl border border-line p-3">
        <div className="flex items-center justify-between gap-2">
          <div><p className="text-sm font-medium">Imágenes de la plantilla</p><p className="text-xs text-muted">Enlaza imágenes (https) y colócalas con {'{imagen1}'}, {'{imagen2}'}… en el mensaje o en tu HTML.</p></div>
          <button onClick={() => (imgs.length >= 5 ? toast('Máximo 5 imágenes') : set({ imgs: [...imgs, { n: '', u: '' }] }))} className="btn-ghost shrink-0 text-sm">+ Añadir</button>
        </div>
        <div className="mt-2 space-y-2">
          {imgs.length ? imgs.map((m, i) => (
            <div key={i} className="rounded-xl bg-soft p-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-xs">{`{imagen${i + 1}}`}</span>
                <input value={m.n} onChange={(e) => setImg(i, 'n', e.target.value)} maxLength={40} aria-label={`Descripción de la imagen ${i + 1}`} placeholder="Descripción" className="field !w-40 !py-1.5" />
                <input value={m.u} onChange={(e) => setImg(i, 'u', e.target.value.trim())} aria-label={`Enlace de la imagen ${i + 1}`} placeholder="https://…/imagen.jpg" className="field min-w-0 flex-1 !py-1.5" />
                <button onClick={() => onInsert(`imagen${i + 1}`)} className="btn-ghost !px-3 !py-1.5 text-xs">Insertar</button>
                <button onClick={() => set({ imgs: imgs.filter((_, j) => j !== i) })} aria-label={`Quitar la imagen ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-full text-bad transition hover:bg-surface">✕</button>
              </div>
              {m.u && !okImgUrl(m.u) && <p className="mt-1 text-xs text-bad">El enlace debe empezar por https:// y no tener espacios.</p>}
            </div>
          )) : <p className="text-xs text-muted">Aún no hay imágenes.</p>}
        </div>
      </div>
    </div>
  );
}

const HTML_EX = '<div style="font-family:Arial,sans-serif;background:#F4F4F8;padding:20px"><div style="max-width:520px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden"><div style="background:{color};padding:16px 24px;color:#ffffff;font-size:18px;font-weight:bold">{logo} {negocio}</div><div style="padding:24px;color:#1D194C;font-size:15px;line-height:1.6">{mensaje}{imagen1}</div></div></div>';

export function HtmlPasteModal({ initial, onClose, onSave }) {
  const [v, setV] = useState(initial || '');
  const [err, setErr] = useState('');
  const save = () => {
    const t = v.trim();
    if (!t) return setErr('Pega el código HTML de tu plantilla.');
    if (t.length > 2e5) return setErr('El código pesa más de 200 KB.');
    if (!/<[a-z!][\s\S]*>/i.test(t)) return setErr('No parece código HTML: debe contener etiquetas como <div> o <p>.');
    onSave(t);
  };
  return (
    <Modal onClose={onClose} wide="max-w-2xl">
      <h2 className="text-xl font-bold tracking-tight">Pegar código HTML</h2>
      <p className="mt-1 text-sm text-muted">Pega el HTML de tu plantilla de correo. Usa estas variables donde quieras que aparezcan:</p>
      <p className="mt-2 flex flex-wrap gap-1.5 text-xs">{['{mensaje}', '{negocio}', '{logo}', '{color}', '{cliente}', '{fecha}', '{hora}', '{imagen1}'].map((x) => <code key={x} className="rounded-full bg-soft px-2 py-0.5">{x}</code>)}</p>
      <div className="mt-3">
        <label className="label" htmlFor="hpt">Código HTML</label>
        <textarea id="hpt" rows={10} spellCheck="false" value={v} onChange={(e) => setV(e.target.value)} className="field resize-y font-mono text-xs" placeholder="<div>…</div>" />
      </div>
      <p className="mt-2 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <p className="text-xs text-muted">Por seguridad se eliminan los scripts, formularios y atributos como onclick. Máximo 200 KB.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setV(HTML_EX)} className="btn-ghost">Insertar ejemplo</button>
        <span className="flex-1" />
        <button onClick={onClose} className="btn-ghost">Cancelar</button>
        <button onClick={save} className="btn-primary">Usar este HTML</button>
      </div>
    </Modal>
  );
}
