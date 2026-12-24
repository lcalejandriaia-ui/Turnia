import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { api, token } from '../../lib/api.js';
import { Switch, Tabs } from '../../components/ui.jsx';
import PasswordForm from '../../components/PasswordForm.jsx';
import PayCfg from '../../components/biz-cfg/cfg-payments.jsx';
import { CURRENCIES, CURRENCY_NAMES } from '../../lib/format.js';
import { useBiz } from './BizLayout.jsx';

// La biometría depende del dispositivo: se recuerda en este navegador
const BIO_KEY = 'turnia-bio';
const readBio = () => { try { return !!localStorage.getItem(BIO_KEY); } catch { return false; } };

export default function Settings() {
  const { toast, user, logout, confirm, theme, setTheme } = useApp();
  const { settings, setSettings, profile } = useBiz();
  const [bio, setBio] = useState(readBio);

  const setCur = async (currency) => {
    try {
      await api.patch('/biz/settings/currency', { currency });
      setSettings({ ...settings, currency });
      toast(`Moneda cambiada a ${currency}`);
    } catch (e) { toast(e.message); }
  };
  const togBio = (v) => {
    setBio(v);
    // Guarda la sesión actual: en Acceso, "Entrar con biometría" la usa para entrar sin contraseña
    try { v ? localStorage.setItem(BIO_KEY, token.get() || '') : localStorage.removeItem(BIO_KEY); } catch { /* sin almacenamiento */ }
    toast(v ? 'Biometría activada: podrás entrar con huella o rostro' : 'Biometría desactivada');
  };
  const doLogout = async () => {
    if (await confirm('Cerrar sesión', '¿Quieres cerrar tu sesión?', { ok: 'Sí, cerrar sesión', neutral: true })) logout();
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">Moneda</h2>
          <p className="mt-1 text-sm text-muted">Se usa en toda la aplicación. Los precios se convierten con tasas de referencia.</p>
          <select value={settings.currency} onChange={(e) => setCur(e.target.value)} aria-label="Moneda" className="field mt-3">
            {Object.keys(CURRENCIES).map((k) => <option key={k} value={k}>{k}, {CURRENCY_NAMES[k]} ({CURRENCIES[k][0]})</option>)}
          </select>
          {settings.currency === 'VES' && <p className="mt-2 text-xs text-muted">Tasa de referencia del BCV al 5 de noviembre de 2026: 894,89 Bs por USD. Los valores son orientativos.</p>}
        </div>
        <PayCfg methods={settings.paymentMethods} onChange={(paymentMethods) => setSettings({ ...settings, paymentMethods })} />
        <div className="card flex items-start justify-between gap-4">
          <div><h2 className="font-semibold">Entrar con biometría</h2><p className="mt-1 text-sm text-muted">Inicia sesión con huella o reconocimiento facial en dispositivos compatibles.</p></div>
          <Switch on={bio} onChange={togBio} label="Entrar con biometría" />
        </div>
        <div className="card flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="font-semibold">Tema</h2><p className="mt-1 text-sm text-muted">Elige cómo se ve Turnia en este dispositivo.</p></div>
          <Tabs value={theme} onChange={(v) => { setTheme(v); toast(v === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado'); }} items={[['light', 'Claro'], ['dark', 'Oscuro']]} />
        </div>
      </div>
      <h2 className="mt-8 text-lg font-bold">Seguridad</h2>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="max-w-md"><PasswordForm /></div>
        <div className="card h-fit max-w-md">
          <h2 className="text-lg font-bold">Sesión</h2>
          <p className="mt-1 text-sm text-muted">Sesión iniciada como {profile?.name || user?.name}.</p>
          <button onClick={doLogout} className="mt-4 w-full rounded-full border border-bad/40 py-3 font-semibold text-bad transition hover:bg-bad/10">Cerrar sesión</button>
        </div>
      </div>
    </>
  );
}
