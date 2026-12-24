// Integraciones: piezas comunes (iconos, insignias, pasos, QR de ejemplo)
export const WAI = <><path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.2A8 8 0 1 1 21 12z" /><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2-1.8-1-.8.7a3.5 3.5 0 0 1-1.6-1.6l.7-.8-1-1.8z" /></>;
export const SMI = <><rect x="3" y="4" width="18" height="12" rx="3" /><path d="M8 20l3-4M8 9h8M8 12h5" /></>;
export const MLI = <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m3 7 9 6 9-6" /></>;
export const CALI = <><rect x="4" y="5" width="16" height="16" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></>;
export const APII = <path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" />;
export const BOLTI = <path d="M13 3 4 14h7l-1 7 9-11h-7z" />;

export const BIc = ({ children, c }) => (
  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: c }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  </span>
);

export const IntBadge = ({ on }) => (
  <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${on ? 'bg-ok/10 text-ok' : 'bg-soft text-muted'}`}>{on ? 'Conectado' : 'No conectado'}</span>
);

export const Steps = ({ items }) => (
  <ol className="space-y-2 text-sm">
    {items.map((t, i) => (
      <li key={i} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span><span>{t}</span></li>
    ))}
  </ol>
);

// Opción con botón de radio
export const Opt = ({ on, onClick, t, d, tag }) => (
  <button onClick={onClick} aria-pressed={on} className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${on ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`}>
    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-brand bg-brand' : 'border-line'}`}>{on && <span className="h-2 w-2 rounded-full bg-surface" />}</span>
    <span className="flex-1">
      <span className="flex flex-wrap items-center gap-2 font-semibold">{t}{tag && <span className="rounded-full bg-ok/10 px-2 py-0.5 text-xs font-medium text-ok">{tag}</span>}</span>
      <span className="block text-sm text-muted">{d}</span>
    </span>
  </button>
);

// Código QR de ejemplo (no escaneable), determinista según la semilla
export function QrSvg({ seed }) {
  let s = (seed * 2654435761) >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const N = 25;
  const cells = [];
  const fin = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (fin(x, y)) continue; if (r() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />); }
  const F = (x, y) => (
    <g key={`f${x}${y}`}><rect x={x} y={y} width="7" height="7" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" /></g>
  );
  return (
    <svg viewBox={`-1 -1 ${N + 2} ${N + 2}`} className="h-56 w-56 rounded-xl bg-white p-2" role="img" aria-label="Código QR de ejemplo, no es escaneable" shapeRendering="crispEdges">
      <g fill="#1D194C">{cells}{F(0, 0)}{F(N - 7, 0)}{F(0, N - 7)}</g>
    </svg>
  );
}

export const waDigits = (v) => String(v || '').replace(/\D/g, '');
export function waCode(seed, num) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = seed * 7919 + waDigits(num).length * 31;
  let o = '';
  for (let i = 0; i < 8; i++) { s = (s * 1103515245 + 12345) >>> 0; o += A[s % A.length]; }
  return `${o.slice(0, 4)}-${o.slice(4)}`;
}
export function waNumErr(d) {
  if (!d) return 'Escribe tu número de WhatsApp.';
  if (d.length < 8 || d.length > 15) return 'El número debe tener entre 8 y 15 dígitos, con el código de país.';
  return '';
}
export function copyTxt(t, toast) {
  try { navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => toast('No se pudo copiar')); } catch { toast('Copia el texto manualmente'); }
}
