import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';

export default function PasswordForm() {
  const { toast, confirm } = useApp();
  const [p, setP] = useState({ c: '', n: '', r: '' });
  const k = { cur: !!p.c, len: p.n.length >= 8, num: /\d/.test(p.n), up: /[A-Z]/.test(p.n), same: !!p.n && p.n === p.r };
  const ok = Object.values(k).every(Boolean);
  const hints = [['cur', 'Escribiste tu contraseña actual'], ['len', 'Mínimo 8 caracteres'], ['num', 'Incluye un número'], ['up', 'Incluye una mayúscula'], ['same', 'Las contraseñas coinciden']];
  const save = async () => {
    if (!(await confirm('Cambiar contraseña', '¿Quieres guardar tu nueva contraseña?', { ok: 'Sí, cambiar', neutral: true }))) return;
    try { await api.post('/auth/change-password', { current: p.c, next: p.n }); setP({ c: '', n: '', r: '' }); toast('Contraseña actualizada'); } catch (e) { toast(e.message); }
  };
  return (
    <div className="h-fit max-w-md rounded-2xl border border-line bg-surface p-6 shadow-card">
      <h2 className="text-lg font-bold">Cambiar contraseña</h2>
      <div className="mt-4 space-y-3">
        <input type="password" value={p.c} onChange={(e) => setP({ ...p, c: e.target.value })} className="field" placeholder="Contraseña actual" aria-label="Contraseña actual" />
        <input type="password" value={p.n} onChange={(e) => setP({ ...p, n: e.target.value })} className="field" placeholder="Nueva contraseña" aria-label="Nueva contraseña" />
        <input type="password" value={p.r} onChange={(e) => setP({ ...p, r: e.target.value })} className={`field ${p.r && !k.same ? '!border-bad' : ''}`} placeholder="Confirmar nueva contraseña" aria-label="Confirmar nueva contraseña" />
      </div>
      <ul className="mt-4 space-y-1">{hints.map(([x, l]) => <li key={x} className={`flex items-center gap-2 text-sm ${k[x] ? 'text-ok' : 'text-muted'}`}><span aria-hidden="true">{k[x] ? '✓' : '○'}</span>{l}</li>)}</ul>
      <button disabled={!ok} onClick={save} className="mt-5 w-full rounded-full bg-brand py-3 font-semibold text-white transition active:scale-95 disabled:pointer-events-none disabled:opacity-40">Guardar contraseña</button>
    </div>
  );
}
