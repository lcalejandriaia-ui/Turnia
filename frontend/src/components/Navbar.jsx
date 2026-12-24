import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Avatar, Icon, IC, Logo } from './ui.jsx';

// Desplaza al bloque "Negocios destacados" del inicio
export function useGoNeg() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  return () => {
    if (pathname === '/') document.getElementById('negocios')?.scrollIntoView({ behavior: 'smooth' });
    else nav('/#negocios');
  };
}

// Barra de navegación v5: pestañas, versión oscura (portadas) y clara, menú móvil y menú de cuenta
export default function Navbar({ dark = false }) {
  const { user, logout, theme, setTheme, confirm } = useApp();
  const [um, setUm] = useState(false); // menú de cuenta
  const [mn, setMn] = useState(false); // menú móvil
  const nav = useNavigate();
  const { pathname } = useLocation();
  const goNeg = useGoNeg();
  const ref = useRef();

  useEffect(() => {
    const f = (e) => ref.current && !ref.current.contains(e.target) && (setUm(false), setMn(false));
    const k = (e) => e.key === 'Escape' && (setUm(false), setMn(false));
    document.addEventListener('click', f);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', k); };
  }, []);
  useEffect(() => { setUm(false); setMn(false); }, [pathname]);

  const cl = user?.role === 'client';
  const bz = user?.role === 'business';
  // Pestaña activa: la ficha de un negocio y los resultados cuentan como Inicio
  const V = pathname === '/' || pathname.startsWith('/buscar') || pathname.startsWith('/n/') ? 'explore'
    : pathname.startsWith('/funciones') ? 'features' : pathname.startsWith('/como-funciona') ? 'how'
      : pathname.startsWith('/planes') ? 'plans' : pathname.startsWith('/cuenta') ? 'mine' : pathname.startsWith('/negocio') && !pathname.startsWith('/negocios') ? 'biz' : '';
  const T = [
    ['explore', 'Inicio', () => nav('/'), ''],
    ['features', 'Funciones', () => nav('/funciones'), 'hidden lg:block '],
    ['how', 'Cómo funciona', () => nav('/como-funciona'), 'hidden xl:block '],
    ['plans', 'Planes', () => nav('/planes'), 'hidden lg:block '],
    ['neg', 'Negocios', goNeg, 'hidden sm:block '],
    ...(cl ? [['mine', 'Mi cuenta', () => nav('/cuenta'), '']] : []),
    ...(bz ? [['biz', 'Mi negocio', () => nav('/negocio'), '']] : []),
  ];

  const doLogout = async () => {
    setUm(false);
    if (await confirm('Cerrar sesión', '¿Quieres cerrar tu sesión en Turnia?', { ok: 'Sí, cerrar sesión', neutral: true })) {
      logout();
      nav('/');
    }
  };
  const go = (to) => { setUm(false); setMn(false); nav(to); };
  const mi = (t, f, c = '') => <button role="menuitem" onClick={f} className={`block w-full rounded-xl px-4 py-2.5 text-left text-sm transition hover:bg-soft ${c}`}>{t}</button>;
  const dm = 'pop absolute right-4 top-full z-50 mt-1 w-60 rounded-2xl border border-line bg-surface p-2 text-ink shadow-xl';

  return (
    <header className={dark ? 'relative z-30' : 'sticky top-0 z-30 border-b border-line bg-surface'}>
      <div ref={ref} className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <Link to="/" aria-label="Turnia, ir al inicio" className="flex items-center gap-2 font-bold tracking-tight">
          <Logo />
          <span className="hidden text-lg sm:inline" style={{ color: dark ? '#fff' : 'var(--logo)' }}>Turnia</span>
        </Link>
        <div role="tablist" aria-label="Secciones" className={`flex gap-0.5 rounded-full p-1 ${dark ? 'bg-white/10' : 'border border-line bg-soft'}`}>
          {T.map(([v, l, f, h]) => (
            <button key={v} role="tab" aria-selected={V === v} onClick={f} className={`${h}rounded-full px-3 py-1.5 text-[13px] font-medium transition sm:px-4 sm:text-sm ${V === v ? (dark ? 'bg-white/15 text-white' : 'bg-brand text-white') : dark ? 'text-white/60 hover:text-white' : 'text-muted hover:text-ink'}`}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'} className={`grid h-10 w-10 place-items-center rounded-full transition ${dark ? 'text-white hover:bg-white/10' : 'hover:bg-soft'}`}>
            <Icon d={theme === 'dark' ? IC.sun : IC.moon} className="" />
          </button>
          {user ? (
            <div>
              <button onClick={() => { setUm(!um); setMn(false); }} aria-haspopup="menu" aria-expanded={um} aria-label="Menú de cuenta" className="rounded-full">
                <Avatar name={user.name} url={user.avatarUrl} size="h-10 w-10" />
              </button>
              {um && (
                <div className={dm} role="menu">
                  <div className="px-4 py-2"><p className="font-semibold">{user.name}</p><p className="text-xs text-muted">{cl ? 'Cuenta de cliente' : 'Cuenta de negocio'}</p></div>
                  {mi(cl ? 'Mis citas' : 'Panel del negocio', () => go(cl ? '/cuenta?tab=up' : '/negocio'))}
                  {cl && mi('Mi perfil', () => go('/cuenta?tab=prof'))}
                  {mi('Cambiar contraseña', () => go(cl ? '/cuenta?tab=cfg' : '/negocio/configuracion'))}
                  {mi('Cerrar sesión', doLogout, 'text-bad')}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-1 lg:flex">
                <Link to="/acceso?tab=login&role=client" className={`rounded-full px-4 py-2 text-sm font-medium transition hover:opacity-70 ${dark ? 'text-white' : ''}`}>Iniciar sesión</Link>
                <Link to="/negocios" className={`rounded-full border px-4 py-2 text-sm font-medium transition ${dark ? 'border-white/30 text-white hover:bg-white/10' : 'border-line hover:bg-soft'}`}>Para negocios</Link>
                <Link to="/acceso?tab=reg" className={`rounded-full px-5 py-2 text-sm font-semibold transition active:scale-95 ${dark ? 'bg-white text-navy' : 'bg-brand text-white'}`}>Registrarse</Link>
              </div>
              <div className="lg:hidden">
                <button onClick={() => { setMn(!mn); setUm(false); }} aria-haspopup="menu" aria-expanded={mn} aria-label="Menú" className={`grid h-10 w-10 place-items-center rounded-full ${dark ? 'bg-white/10 text-white' : 'border border-line'}`}>☰</button>
                {mn && (
                  <div className={dm} role="menu">
                    {mi('Iniciar sesión', () => go('/acceso?tab=login&role=client'))}
                    {mi('Registrarse', () => go('/acceso?tab=reg'))}
                    {mi('Para negocios', () => go('/negocios'))}
                    <div className="my-1 border-t border-line" />
                    {mi('Funciones', () => go('/funciones'))}
                    {mi('Cómo funciona', () => go('/como-funciona'))}
                    {mi('Planes y precios', () => go('/planes'))}
                    {mi('Negocios', () => { setMn(false); goNeg(); })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
