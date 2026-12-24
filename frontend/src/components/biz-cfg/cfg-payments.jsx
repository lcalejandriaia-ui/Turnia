// Configuración: métodos de pago con opciones activables y opciones propias
import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Switch } from '../ui.jsx';

const PMD = {
  'Coordinar en el local': 'El cliente y el negocio acuerdan cómo pagar al llegar o por mensaje.',
  'Pasarela de pago': 'Cobro en línea con tarjeta a través de una pasarela. En esta demo no se procesan pagos reales.',
  'Billetera digital': 'Elige qué billeteras muestras a tus clientes.',
};

export default function PayCfg({ methods, onChange }) {
  const { toast } = useApp();
  const [draft, setDraft] = useState({});

  const patch = async (pm, body, msg) => {
    try {
      const up = await api.patch(`/biz/settings/payments/${pm.id}`, body);
      onChange(methods.map((p) => (p.id === pm.id ? up : p)));
      if (msg) toast(msg);
      return true;
    } catch (e) { toast(e.message); return false; }
  };
  const togPM = (pm) => {
    if (pm.enabled && methods.filter((x) => x.enabled).length === 1) return toast('Debe haber al menos un método de pago activo');
    patch(pm, { enabled: !pm.enabled });
  };
  const togPS = (pm, j) => patch(pm, { options: pm.options.map((o, k) => (k === j ? { ...o, on: !o.on } : o)) });
  const addPS = async (pm) => {
    const v = String(draft[pm.id] || '').trim().replace(/[<>&"'\\]/g, '');
    if (!v) return toast('Escribe el nombre de la opción');
    if (v.length > 30) return toast('Máximo 30 caracteres');
    if (pm.options.some((y) => y.n.toLowerCase() === v.toLowerCase())) return toast('Esa opción ya existe');
    if (await patch(pm, { options: [...pm.options, { n: v, on: true, cu: true }] }, `Opción añadida: ${v}`)) setDraft({ ...draft, [pm.id]: '' });
  };
  const delPS = (pm, j) => patch(pm, { options: pm.options.filter((_, k) => k !== j) }, `Opción quitada: ${pm.options[j].n}`);

  return (
    <div className="card">
      <h2 className="font-semibold">Métodos de pago</h2>
      <p className="mt-1 text-sm text-muted">Tus clientes solo verán los métodos activos.</p>
      {methods.map((x) => {
        const sub = x.options.length > 0;
        return (
          <div key={x.id} className={`mt-3 ${sub ? 'rounded-xl border border-line p-3' : ''}`}>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm">{x.name}</span>
                {PMD[x.name] && <span className="block text-xs text-muted">{PMD[x.name]}</span>}
              </span>
              <Switch on={x.enabled} onChange={() => togPM(x)} label={x.name} />
            </div>
            {sub && x.enabled && (
              <div className="mt-3 space-y-2 border-t border-line pt-3">
                <p className="text-xs font-medium text-muted">Elige cuáles se muestran</p>
                {x.options.map((y, j) => (
                  <div key={y.n} className="flex items-center justify-between gap-3 text-sm">
                    <span>{y.n}</span>
                    <span className="flex items-center gap-2">
                      {y.cu && <button onClick={() => delPS(x, j)} aria-label={`Quitar ${y.n}`} className="grid h-7 w-7 place-items-center rounded-full text-xs text-bad transition hover:bg-soft">✕</button>}
                      <Switch on={y.on} onChange={() => togPS(x, j)} label={`Mostrar ${y.n}`} />
                    </span>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input value={draft[x.id] || ''} onChange={(e) => setDraft({ ...draft, [x.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addPS(x)} maxLength={30} aria-label={`Otra opción de ${x.name}`} placeholder="Otra opción (ej. Pago móvil)" className="field min-w-0" />
                  <button onClick={() => addPS(x)} className="btn-ghost shrink-0">+ Añadir</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
