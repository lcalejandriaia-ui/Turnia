import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Icon, IC, Spinner, bgStyle } from '../../components/ui.jsx';
import { initials } from '../../lib/format.js';

const BizCtx = createContext(null);
export const useBiz = () => useContext(BizCtx);

const LINKS = [
  ['', 'Mi panel', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['agenda', 'Agenda', 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4'],
  ['estadisticas', 'Estadísticas', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['catalogo', 'Catálogo y equipo', 'M4 6h16M4 12h16M4 18h10'],
  ['profesionales', 'Profesionales', 'M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM21 20v-2a4 4 0 0 0-3-3.9'],
  ['clientes', 'Clientes', 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0'],
  ['calificaciones', 'Calificaciones', 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
  ['mensajes', 'Mensajes', 'M4 5h16v11H9l-5 4z'],
  ['perfil', 'Perfil', 'M4 9l1-5h14l1 5M5 9v11h14V9'],
  ['integraciones', 'Integraciones', 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
  ['configuracion', 'Configuración', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4'],
];

export default function BizLayout() {
  const { logout, confirm, toast } = useApp();
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  const reload = () => Promise.all([api.get('/biz/profile').then(setProfile), api.get('/biz/settings').then(setSettings)]).catch((e) => toast(e.message));
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setOpen(false), [loc.pathname]);

  if (!profile || !settings) return <Spinner />;
  const cur = settings.currency;
  const payOn = settings.paymentMethods.filter((p) => p.enabled).map((p) => p.name);

  const doLogout = async () => {
    if (await confirm('Cerrar sesión', '¿Quieres cerrar tu sesión?', { ok: 'Sí, cerrar sesión', neutral: true })) logout();
  };
  const box = (x) => (
    <div className="hero-bg flex h-full min-h-[28rem] flex-col rounded-3xl p-3 text-white">
      <div className="flex items-center gap-3 px-3 py-4">
        {profile.images.p ? <span className="h-10 w-10 shrink-0 rounded-full" style={{ background: `url('${profile.images.p}') center/cover` }} /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold" style={bgStyle(null, profile.colors, 135)}>{initials(profile.name)}</span>}
        <div className="min-w-0 flex-1 leading-tight"><p className="truncate font-semibold">{profile.name}</p><p className="text-xs text-white/60">Panel de administración</p></div>
        {x}
      </div>
      <nav aria-label="Panel del negocio" className="flex-1 space-y-1">
        {LINKS.map(([to, l, d]) => (
          <NavLink key={to} to={`/negocio/${to}`} end={to === ''} className={({ isActive }) => `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
            <Icon d={d} className="" />{l}
          </NavLink>
        ))}
      </nav>
      <button onClick={doLogout} className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#FCA5A5] hover:bg-white/10"><Icon d={IC.logout} className="" />Cerrar sesión</button>
    </div>
  );
  const title = LINKS.find(([to]) => to && loc.pathname.includes(to))?.[1] || 'Mi panel';

  return (
    <BizCtx.Provider value={{ profile, setProfile, settings, setSettings, reload, cur, payOn }}>
      <div className="mx-auto flex max-w-7xl lg:gap-8 lg:px-4">
        <aside className="hidden w-64 shrink-0 lg:block"><div className="sticky top-20 py-6" style={{ height: 'calc(100vh - 5.5rem)' }}>{box()}</div></aside>
        <div className="min-w-0 flex-1 px-4 py-6 lg:px-0 lg:py-8">
          <div className="mb-5 flex items-center gap-3 lg:hidden">
            <button onClick={() => setOpen(true)} aria-label="Abrir menú del panel" className="grid h-10 w-10 place-items-center rounded-full border border-line">☰</button>
            <p className="font-semibold">{title}</p>
          </div>
          <Outlet />
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del panel">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <div className="pop absolute inset-y-0 left-0 w-72 p-2">{box(<button onClick={() => setOpen(false)} aria-label="Cerrar menú" className="grid h-9 w-9 place-items-center rounded-full bg-white/10">✕</button>)}</div>
        </div>
      )}
    </BizCtx.Provider>
  );
}
