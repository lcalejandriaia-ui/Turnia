import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, token } from '../lib/api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('turnia-theme') || 'light'; } catch { return 'light'; }
  });
  const [toastMsg, setToastMsg] = useState('');
  const [modal, setModal] = useState(null);
  const [undo, setUndo] = useState(null);
  const tTimer = useRef();
  const uTimer = useRef();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('turnia-theme', theme); } catch { /* */ }
  }, [theme]);

  useEffect(() => {
    if (!token.get()) return setReady(true);
    api.get('/auth/me').then(setUser).catch(() => token.set(null)).finally(() => setReady(true));
  }, []);

  const toast = useCallback((m) => {
    setToastMsg(m);
    clearTimeout(tTimer.current);
    tTimer.current = setTimeout(() => setToastMsg(''), 2800);
  }, []);

  const login = (data) => { token.set(data.token); setUser(data.user); };
  const logout = () => { token.set(null); setUser(null); toast('Sesión cerrada'); };

  // Confirmación genérica
  const confirm = (title, message, { ok = 'Sí, eliminar', neutral = false } = {}) =>
    new Promise((resolve) =>
      setModal({ kind: 'confirm', title, message, ok, neutral, resolve }),
    );

  // Barra de deshacer durante 10 segundos
  const offerUndo = (message, fn) => {
    clearInterval(uTimer.current);
    let n = 10;
    setUndo({ message, fn, n });
    uTimer.current = setInterval(() => {
      n--;
      if (n <= 0) { clearInterval(uTimer.current); setUndo(null); } else setUndo((u) => (u ? { ...u, n } : u));
    }, 1000);
  };
  const runUndo = async () => {
    const u = undo;
    clearInterval(uTimer.current);
    setUndo(null);
    if (u) { await u.fn(); toast('Se deshizo el cambio'); }
  };

  return (
    <Ctx.Provider value={{ user, setUser, ready, login, logout, theme, setTheme, toast, toastMsg, confirm, modal, setModal, undo, setUndo, runUndo, offerUndo }}>
      {children}
    </Ctx.Provider>
  );
}
