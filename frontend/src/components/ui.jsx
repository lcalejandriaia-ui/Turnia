import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { STATUS, initials } from '../lib/format.js';

export const Icon = ({ d, className = 'text-muted', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
export const IC = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  cal: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
};

export const Logo = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#4233CE" />
    <path d="M9 11h14M16 11v12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <circle cx="23" cy="22" r="3" fill="#9CABF9" />
  </svg>
);

const ART = [
  <g key="0"><g fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"><circle cx="38" cy="86" r="14" /><circle cx="82" cy="86" r="14" /><path d="M46 74 82 22M74 74 38 22" /></g><circle cx="60" cy="52" r="5" fill="#FFE27A" /></g>,
  <g key="1"><rect x="38" y="54" width="44" height="52" rx="14" fill="#fff" /><rect x="48" y="62" width="10" height="34" rx="5" fill="#9CABF9" fillOpacity=".5" /><rect x="50" y="22" width="20" height="34" rx="6" fill="#1D194C" /></g>,
  <g key="2"><g fill="#fff"><ellipse cx="60" cy="68" rx="13" ry="32" /><ellipse cx="60" cy="68" rx="13" ry="32" transform="rotate(-50 60 100)" fillOpacity=".75" /><ellipse cx="60" cy="68" rx="13" ry="32" transform="rotate(50 60 100)" fillOpacity=".75" /></g><circle cx="60" cy="102" r="6" fill="#FFE27A" /></g>,
  <g key="3"><rect x="20" y="36" width="80" height="24" rx="9" fill="#fff" /><path d="M28 62h6v28h-6zM40 62h6v28h-6zM52 62h6v28h-6zM64 62h6v28h-6zM76 62h6v28h-6zM88 62h6v28h-6z" fill="#fff" /><circle cx="84" cy="48" r="5" fill="#FFE27A" /></g>,
  // Clínicas y consultorios: cruz médica, diente, fisioterapia, psicología y nutrición
  <g key="4"><rect x="48" y="22" width="24" height="76" rx="7" fill="#fff" /><rect x="22" y="48" width="76" height="24" rx="7" fill="#fff" /><circle cx="92" cy="28" r="6" fill="#FFE27A" /></g>,
  <g key="5"><path d="M36 30c9-7 17-3 24 1 7-4 15-8 24-1 10 8 6 26 2 36-3 9-4 22-8 30-3 6-8 5-9-1l-3-15c-1-6-11-6-12 0l-3 15c-1 6-6 7-9 1-4-8-5-21-8-30-4-10-8-28 2-36z" fill="#fff" /><circle cx="78" cy="42" r="5" fill="#FFE27A" /></g>,
  <g key="6"><circle cx="60" cy="26" r="11" fill="#fff" /><path d="M60 42v30M60 52 36 40M60 52l24-12M60 72 44 98M60 72l16 26" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" /><circle cx="96" cy="34" r="5" fill="#FFE27A" /></g>,
  <g key="7"><path d="M60 98S20 74 20 46a20 20 0 0 1 40-6 20 20 0 0 1 40 6c0 28-40 52-40 52z" fill="#fff" /><path d="M34 58h14l6-11 8 21 6-10h18" stroke="#9CABF9" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>,
  <g key="8"><path d="M28 92C28 52 52 26 94 24c2 42-22 68-62 68z" fill="#fff" /><path d="M30 90 76 44" stroke="#2FA55B" strokeWidth="5" strokeLinecap="round" /><circle cx="88" cy="92" r="6" fill="#FFE27A" /></g>,
];
export const Art = ({ k = 0 }) => (
  <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">{ART[k % ART.length]}</svg>
);

export const bgStyle = (img, colors = ['#4233CE', '#1D194C'], angle = 150, shade = false) =>
  img
    ? { background: `${shade ? 'linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,0) 65%),' : ''}url('${img}') center/cover` }
    : { background: `linear-gradient(${angle}deg,${colors[0]},${colors[1]})` };

export const Avatar = ({ name = '', url, size = 'h-8 w-8' }) =>
  url ? (
    <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-navy`}>{initials(name)}</span>
  );

export const Badge = ({ status, label }) => {
  const s = STATUS[status] || STATUS.confirmada;
  return (
    <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium" style={{ color: s[1], background: s[2] }}>
      {label || s[0]}
    </span>
  );
};

export const Switch = ({ on, onChange, label }) => (
  <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-ok' : 'bg-[var(--swoff)]'}`}>
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
  </button>
);

export const Empty = ({ children }) => (
  <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">{children}</div>
);

export const Spinner = ({ label = 'Cargando…' }) => (
  <div className="grid place-items-center py-16 text-sm text-muted" role="status">
    <span className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-line border-t-brand" />
    {label}
  </div>
);

export const Field = ({ label, id, children }) => (
  <div>
    <label htmlFor={id} className="label">{label}</label>
    {children}
  </div>
);

export const Stars = ({ n }) => (
  <span className="text-warn" role="img" aria-label={`${n} de 5 estrellas`}>
    {'★'.repeat(n)}
    <span className="text-line">{'★'.repeat(5 - n)}</span>
  </span>
);

export const Tabs = ({ items, value, onChange }) => (
  <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-soft p-1">
    {items.map(([k, l]) => (
      <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${value === k ? 'bg-brand text-white' : 'text-muted hover:text-ink'}`}>
        {l}
      </button>
    ))}
  </div>
);

export function Table({ head, rows, min = 'min-w-[640px]' }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
      <table className={`w-full ${min} text-left text-sm`}>
        <thead className="text-muted">
          <tr>{head.map((h, i) => <th key={i} scope="col" className="p-4 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line transition hover:bg-soft">
              {r.map((c, j) => <td key={j} className="p-4">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Paginación en el cliente
export function usePaged(list, initial = 10) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(initial);
  const pages = Math.max(1, Math.ceil(list.length / size));
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const slice = list.slice((page - 1) * size, page * size);
  const pager = <Pager page={Math.min(page, pages)} pages={pages} size={size} total={list.length} setPage={setPage} setSize={(n) => { setSize(n); setPage(1); }} />;
  return { slice, pager, setPage };
}

function Pager({ page, pages, size, total, setPage, setSize }) {
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
  const a = (page - 1) * size;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
      <label className="flex items-center gap-2 text-muted">
        Mostrar
        <select value={size} onChange={(e) => setSize(+e.target.value)} className="field !w-auto !py-1.5" aria-label="Resultados por página">
          {[10, 20, 30, 50, 100].map((v) => <option key={v}>{v}</option>)}
        </select>
        por página
      </label>
      <span className="text-muted">{total ? a + 1 : 0} a {Math.min(a + size, total)} de {total}</span>
      <nav aria-label="Paginación" className="flex items-center gap-1">
        <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Página anterior" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft disabled:opacity-30">‹</button>
        {nums.map((i, k) => (
          <span key={i} className="flex items-center">
            {k > 0 && i - nums[k - 1] > 1 && <span className="px-1 text-muted">…</span>}
            <button onClick={() => setPage(i)} aria-current={i === page ? 'page' : undefined} className={`h-8 min-w-8 rounded-full px-2 ${i === page ? 'bg-brand text-white' : 'hover:bg-soft'}`}>{i}</button>
          </span>
        ))}
        <button onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Página siguiente" className="grid h-8 w-8 place-items-center rounded-full hover:bg-soft disabled:opacity-30">›</button>
      </nav>
    </div>
  );
}

// Panel de filtros plegable
export function Filters({ children, count, onClear }) {
  return (
    <details open={typeof window !== 'undefined' && window.innerWidth >= 640} className="group mb-4 rounded-2xl border border-line bg-soft">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold">
        <Icon d={IC.filter} />Filtros
        {count > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white">{count} {count === 1 ? 'activo' : 'activos'}</span>}
        <span className="ml-auto text-muted transition group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <div className="border-t border-line p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{children}</div>
        <div className="mt-4 flex justify-end"><button onClick={onClear} className="btn-ghost !py-2">Limpiar filtros</button></div>
      </div>
    </details>
  );
}

export function Modal({ children, onClose, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-navy/50" onClick={onClose} />
      <div className={`pop relative max-h-[92vh] w-full ${wide || 'max-w-md'} overflow-y-auto rounded-3xl bg-surface p-6 text-ink shadow-2xl`}>{children}</div>
    </div>
  );
}

// Capa global: confirmaciones, aviso (toast) y deshacer
export function Overlays() {
  const { modal, setModal, toastMsg, undo, setUndo, runUndo } = useApp();
  const close = (v) => { modal?.resolve?.(v); setModal(null); };
  return (
    <>
      {modal?.kind === 'confirm' && (
        <Modal onClose={() => close(false)}>
          <h2 className="text-xl font-bold tracking-tight">{modal.title}</h2>
          <p className="mt-2 text-sm text-muted">{modal.message}</p>
          <div className="mt-6 flex gap-2">
            <button onClick={() => close(false)} className="btn-ghost flex-1">No, volver</button>
            <button onClick={() => close(true)} className={`flex-1 rounded-full py-2.5 font-semibold text-white transition active:scale-95 ${modal.neutral ? 'bg-brand' : 'bg-[#DC2626]'}`}>{modal.ok}</button>
          </div>
        </Modal>
      )}
      {undo && (
        <div className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-navy px-4 py-3 text-sm text-white shadow-xl" role="status">
          <span className="flex-1">{undo.message}</span>
          <button onClick={runUndo} className="rounded-full bg-white/15 px-4 py-1.5 font-semibold hover:bg-white/25">Deshacer ({undo.n} s)</button>
          <button onClick={() => setUndo(null)} aria-label="Cerrar aviso" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15">✕</button>
        </div>
      )}
      <Toast msg={toastMsg} />
    </>
  );
}
function Toast({ msg }) {
  return (
    <div role="status" className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-3 text-sm font-medium text-white shadow-xl transition-all duration-300 ${msg ? 'opacity-100' : 'translate-y-4 opacity-0'}`}>
      {msg}
    </div>
  );
}

export const OkCheck = () => (
  <svg className="pop mx-auto" width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
    <circle cx="36" cy="36" r="34" fill="#10B981" fillOpacity=".15" />
    <circle cx="36" cy="36" r="26" fill="#10B981" />
    <path d="M25 37l8 8 15-17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Estrellas con relleno parcial según la nota (ej. 4,7). Stars (arriba) muestra estrellas enteras.
export const StarsBar = ({ value = 0, className = 'text-xs', off = 'text-line' }) => {
  const v = Math.max(0, Math.min(5, Number(String(value).replace(',', '.')) || 0));
  return (
    <span className={`relative inline-block leading-none tracking-tight ${className}`} role="img" aria-label={`${String(value).replace('.', ',')} de 5 estrellas`}>
      <span className={off}>★★★★★</span>
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-[#FFD166]" style={{ width: `${(v / 5) * 100}%` }}>★★★★★</span>
    </span>
  );
};

// Botón de volver: siempre arriba a la izquierda
export const BackTop = ({ label = 'Volver', onClick }) => (
  <div className="mb-4 flex justify-start">
    <button onClick={onClick} className="btn-ghost">← {label}</button>
  </div>
);
