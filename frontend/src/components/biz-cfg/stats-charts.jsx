// Gráficas y tablas de Estadísticas (barSvg, axisM y dataTbl del prototipo v5)
import { Table } from '../ui.jsx';
import { CURRENCIES } from '../../lib/format.js';

const niceMax = (v) => {
  if (v <= 0) return 1;
  const e = 10 ** Math.floor(Math.log10(v)), f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
};

// Etiqueta corta de dinero para el eje: $1,2 k, Bs.3,4 M
// Dinero con separador de miles siempre ($1.863), como money() del prototipo
export const moneyG = (n, code = 'USD') => {
  const [s, r, d] = CURRENCIES[code] || CURRENCIES.USD;
  const v = Math.round((n || 0) * r * 10 ** d) / 10 ** d;
  return s + v.toLocaleString('es', { useGrouping: 'always', minimumFractionDigits: Number.isInteger(v) ? 0 : d, maximumFractionDigits: d });
};

export const axisM = (code) => (v) => {
  const [s, r] = CURRENCIES[code] || CURRENCIES.USD;
  const x = v * r;
  const c = x >= 1e6 ? `${(x / 1e6).toLocaleString('es', { maximumFractionDigits: 1 })} M` : x >= 1e3 ? `${(x / 1e3).toLocaleString('es', { maximumFractionDigits: 1 })} k` : Math.round(x).toLocaleString('es', { useGrouping: 'always' });
  return s + c;
};

export function BarSvg({ items, color, fmt = (v) => v, alt }) {
  const W = 640, H = 250, L = 58, R = 8, T = 18, B = 34, pw = W - L - R, ph = H - T - B;
  const mx = niceMax(Math.max(0, ...items.map((i) => i.v)));
  const n = items.length, bw = Math.min(38, (pw / n) * 0.62), step = n > 14 ? 2 : 1;
  const pk = items.reduce((b, it, k) => (it.v > items[b].v ? k : b), 0);
  const pkx = L + (pw / n) * (pk + 0.5), pky = T + ph - (ph * items[pk].v) / mx;
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={`${alt}. En pantallas pequeñas, desplázate para verla completa.`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[540px]" role="img" aria-label={alt} style={{ maxHeight: 300 }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const y = T + ph - (ph * i) / 4;
          return (
            <g key={i}>
              <line x1={L} x2={W - R} y1={y} y2={y} stroke="var(--line)" />
              <text x={L - 6} y={y + 4} fontSize="12" textAnchor="end" fill="var(--muted)">{fmt((mx * i) / 4)}</text>
            </g>
          );
        })}
        {items.map((it, k) => {
          const x = L + (pw / n) * (k + 0.5) - bw / 2, hgt = (ph * it.v) / mx, y = T + ph - hgt;
          return (
            <g key={k}>
              <rect x={x.toFixed(1)} y={y.toFixed(1)} width={bw.toFixed(1)} height={Math.max(hgt, it.v > 0 ? 1.5 : 0).toFixed(1)} rx="4" fill={color} opacity={it.part ? 0.55 : 1}>
                <title>{`${it.t}: ${fmt(it.v)}`}</title>
              </rect>
              {k % step === 0 && <text x={(x + bw / 2).toFixed(1)} y={H - 14} fontSize="12" textAnchor="middle" fill="var(--muted)">{it.l}</text>}
            </g>
          );
        })}
        {items[pk].v > 0 && (
          <text x={Math.min(Math.max(pkx, L + 20), W - R - 20).toFixed(1)} y={Math.max(pky - 5, 11).toFixed(1)} fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--ink)">{fmt(items[pk].v)}</text>
        )}
      </svg>
    </div>
  );
}

export const DataTbl = ({ head, rows }) => (
  <details className="mt-3 text-sm">
    <summary className="cursor-pointer font-medium text-bt">Ver los datos en una tabla</summary>
    <div className="mt-2"><Table head={head} rows={rows} min="min-w-[420px]" /></div>
  </details>
);

export const Concl = ({ children }) => (
  <p className="mt-3 rounded-xl bg-soft p-3 text-sm leading-relaxed"><b>Conclusión.</b> {children}</p>
);

// Lista con ranking y barra (Mejores meses / Servicios más solicitados)
export const RankRow = ({ i, label, title, pct, value }) => (
  <li className="flex items-center gap-3 text-sm">
    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i < 3 ? 'bg-brand text-white' : 'bg-soft text-muted'}`} aria-label={`Puesto ${i + 1}`}>{i + 1}</span>
    <span className="w-36 shrink-0 truncate" title={title}>{label}</span>
    <span className="h-2 flex-1 rounded-full bg-line"><span className={`block h-2 rounded-full ${i < 3 ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${pct}%` }} /></span>
    {value}
  </li>
);
