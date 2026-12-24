import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api, token } from '../lib/api.js';
import { OkCheck } from '../components/ui.jsx';
import { BIc, Ico, P } from '../components/public/kit.jsx';

// Clave donde el panel del negocio guarda la sesión para entrar con biometría (Configuración > Entrar con biometría)
export const BIO_KEY = 'turnia-bio';

/**
 * Acceso v5. Parámetros: tab=login|reg, role=client|business, skip=1 (omite la elección de perfil), next=ruta.
 * Al registrarse primero se elige el perfil (cliente o negocio), luego datos, código OTP y entrada.
 */
export default function Auth() {
  const [sp] = useSearchParams();
  const { login, toast, user } = useApp();
  const nav = useNavigate();
  const [tab, setTab] = useState(sp.get('tab') === 'reg' ? 'reg' : 'login');
  const [role, setRole] = useState(sp.get('role') === 'business' ? 'business' : 'client');
  const [step, setStep] = useState(sp.get('tab') === 'reg' && sp.get('skip') !== '1' ? -1 : 0);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState('');
  const [bio, setBio] = useState(false);
  const otp = useRef([]);
  const nameRef = useRef();
  const biz = role === 'business', reg = tab === 'reg';

  // Si cambian los parámetros (enlaces del menú o del pie) se reinicia el formulario
  useEffect(() => {
    const t = sp.get('tab') === 'reg' ? 'reg' : 'login';
    setTab(t);
    setRole(sp.get('role') === 'business' ? 'business' : 'client');
    setStep(t === 'reg' && sp.get('skip') !== '1' ? -1 : 0);
    setErr('');
  }, [sp]);
  useEffect(() => { try { setBio(!!localStorage.getItem(BIO_KEY)); } catch { setBio(false); } }, []);

  const enter = (data) => {
    login(data);
    toast('Sesión iniciada');
    nav(data.user.role === 'business' ? '/negocio' : sp.get('next') || '/');
  };
  const done = (data) => { setStep(2); setTimeout(() => enter(data), 1800); };

  const pick = (r) => { setRole(r); setTab('reg'); setStep(0); setErr(''); setTimeout(() => nameRef.current?.focus(), 60); };
  const setT = (t) => { setTab(t); setErr(''); setStep(t === 'reg' ? -1 : 0); };

  const submit = async (e) => {
    e?.preventDefault();
    setErr('');
    const em = f.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setErr('Escribe un correo válido');
    if (reg && !f.name.trim()) return setErr(biz ? 'Escribe el nombre de tu negocio' : 'Escribe tu nombre');
    if (!f.password) return setErr('Escribe tu contraseña');
    setBusy(true);
    try {
      if (reg) {
        const r = await api.post('/auth/register', { name: f.name.trim(), email: em, password: f.password, role });
        setDevCode(r.devCode || '');
        setStep(1);
        toast(r.message);
        setTimeout(() => otp.current[0]?.focus(), 60);
      } else {
        enter(await api.post('/auth/login', { email: em, password: f.password }));
      }
    } catch (ex) {
      if (ex.details?.needsVerification) {
        setDevCode(ex.details.devCode || '');
        setStep(1);
        setTimeout(() => otp.current[0]?.focus(), 60);
      }
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    const code = otp.current.map((i) => i?.value || '').join('');
    setErr('');
    if (code.length < 6) return setErr('Escribe los 6 dígitos del código');
    try {
      done(await api.post('/auth/verify', { email: f.email.trim(), code }));
    } catch (ex) {
      setErr(ex.message);
      otp.current.forEach((i) => i && (i.value = ''));
      otp.current[0]?.focus();
    }
  };
  const resend = async () => {
    try { const r = await api.post('/auth/resend', { email: f.email.trim() }); setDevCode(r.devCode || ''); toast('Código reenviado'); } catch (ex) { setErr(ex.message); }
  };
  // Entrar con biometría: usa la sesión guardada en este dispositivo al activar la opción en el panel
  const bioLogin = async () => {
    toast('Verificando biometría…');
    try {
      const t = localStorage.getItem(BIO_KEY);
      token.set(t);
      const me = await api.get('/auth/me');
      enter({ token: t, user: me });
    } catch {
      token.set(null);
      try { localStorage.removeItem(BIO_KEY); } catch { /* */ }
      setBio(false);
      setErr('La biometría ya no es válida en este dispositivo. Inicia sesión con tu correo.');
    }
  };

  const fc = 'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-accent';
  let h;
  if (step === -1) {
    const opt = (k, t, d, p) => (
      <button type="button" onClick={() => pick(k)} className="flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-brand hover:shadow-md focus-visible:border-brand">
        <BIc c={k === 'business' ? '#4233CE' : '#0A8CA0'}>{p}</BIc>
        <span className="min-w-0 flex-1"><span className="block font-semibold">{t}</span><span className="block text-sm text-muted">{d}</span></span>
        <span aria-hidden="true" className="text-muted">›</span>
      </button>
    );
    h = (
      <>
        <h1 className="text-2xl font-bold tracking-tight">¿Cómo quieres usar Turnia?</h1>
        <p className="mb-5 mt-1 text-sm text-muted">Elige una opción para crear tu cuenta. Después te pediremos tus datos.</p>
        <div className="space-y-3">
          {opt('client', 'Soy cliente', 'Reserva citas y recibe recordatorios por WhatsApp, SMS y correo.', P.person)}
          {opt('business', 'Tengo un negocio', 'Gestiona tu agenda, tus clientes y los recordatorios automáticos.', P.shop)}
        </div>
        <p className="mt-6 text-center text-sm text-muted">¿Ya tienes cuenta? <button type="button" onClick={() => setT('login')} className="font-medium text-bt underline">Inicia sesión</button></p>
      </>
    );
  }
  if (step === 0) {
    h = (
      <form onSubmit={submit} noValidate>
        <h1 className="text-2xl font-bold tracking-tight">{reg ? (biz ? 'Crea la cuenta de tu negocio' : 'Crea tu cuenta de cliente') : 'Bienvenido de nuevo'}</h1>
        <p className="mb-5 mt-1 text-sm text-muted">{biz ? 'Gestiona la agenda, los servicios y el equipo de tu negocio.' : 'Reserva y gestiona tus citas en un solo lugar.'}</p>
        {reg ? (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-soft px-4 py-2.5 text-sm">
            <span>Te registras como <b>{biz ? 'negocio' : 'cliente'}</b></span>
            <button type="button" onClick={() => { setStep(-1); setErr(''); }} className="font-medium text-bt underline">Cambiar</button>
          </div>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-soft p-1">
              {[['client', 'Soy cliente'], ['business', 'Tengo un negocio']].map(([k, l]) => (
                <button type="button" key={k} onClick={() => { setRole(k); setErr(''); }} aria-pressed={role === k} className={`rounded-xl py-2 text-sm font-medium transition ${role === k ? 'bg-surface shadow-card' : 'text-muted'}`}>{l}</button>
              ))}
            </div>
            <div className="mb-5 flex gap-1 rounded-full border border-line bg-soft p-1">
              {[['login', 'Ingresar'], ['reg', 'Crear cuenta']].map(([k, l]) => (
                <button type="button" key={k} onClick={() => setT(k)} className={`flex-1 rounded-full py-2 text-sm font-medium transition ${tab === k ? 'bg-brand text-white' : 'text-muted'}`}>{l}</button>
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={() => toast('El acceso con Google estará disponible próximamente')} className="flex w-full items-center justify-center gap-3 rounded-full border border-line py-3 font-medium transition hover:bg-soft"><span className="font-bold text-[#4285F4]">G</span>Continuar con Google</button>
        {biz && !reg && bio && (
          <button type="button" onClick={bioLogin} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-line py-3 font-medium transition hover:bg-soft"><Ico>{P.bio}</Ico>Entrar con biometría</button>
        )}
        <p className="my-4 text-center text-xs text-muted">o con tu correo</p>
        {reg && <input ref={nameRef} className={`${fc} mb-3`} placeholder={biz ? 'Nombre del negocio' : 'Tu nombre'} aria-label={biz ? 'Nombre del negocio' : 'Tu nombre'} autoComplete={biz ? 'organization' : 'name'} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
        <input type="email" className={fc} placeholder="Correo electrónico" aria-label="Correo electrónico" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input type="password" className={`${fc} mt-3`} placeholder="Contraseña" aria-label="Contraseña" autoComplete={reg ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {reg && <p className="mt-2 text-xs text-muted">Mínimo 8 caracteres, con un número y una mayúscula.</p>}
        <p className="mt-2 min-h-5 text-sm text-bad" role="alert">{err}</p>
        <button disabled={busy} className="mt-2 w-full rounded-full bg-brand py-3 font-semibold text-white transition active:scale-95 disabled:opacity-40">{busy ? 'Un momento…' : reg ? 'Enviar código' : 'Ingresar'}</button>
        {reg && <p className="mt-4 text-center text-sm text-muted">¿Ya tienes cuenta? <button type="button" onClick={() => setT('login')} className="font-medium text-bt underline">Inicia sesión</button></p>}
      </form>
    );
  }
  if (step === 1) {
    h = (
      <>
        <h1 className="text-2xl font-bold tracking-tight">Revisa tu correo</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Enviamos un código de 6 dígitos a {f.email}</p>
        {devCode && <p className="mb-4 rounded-xl bg-soft p-3 text-sm">Modo desarrollo (sin correo configurado): tu código es <b>{devCode}</b></p>}
        <div className="flex justify-between gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <input
              key={i}
              ref={(el) => (otp.current[i] = el)}
              inputMode="numeric"
              maxLength={1}
              aria-label={`Dígito ${i + 1}`}
              onInput={(e) => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value && i < 5) otp.current[i + 1].focus(); }}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !e.target.value && i > 0) otp.current[i - 1].focus(); if (e.key === 'Enter') verify(); }}
              onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t.length === 6) { e.preventDefault(); t.split('').forEach((c, k) => (otp.current[k].value = c)); verify(); } }}
              className="h-14 w-12 rounded-xl border border-line bg-surface text-center text-xl font-semibold outline-none transition focus:border-brand focus:ring-2 focus:ring-accent"
            />
          ))}
        </div>
        <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
        <button onClick={verify} className="mt-2 w-full rounded-full bg-brand py-3 font-semibold text-white transition active:scale-95">Verificar código</button>
        <div className="mt-4 flex justify-between text-sm">
          <button onClick={() => { setStep(0); setErr(''); }} className="text-muted hover:text-ink">Cambiar correo</button>
          <button onClick={resend} className="font-medium text-bt">Reenviar código</button>
        </div>
      </>
    );
  }
  if (step === 2) h = <div className="py-6 text-center"><OkCheck /><h1 className="mt-5 text-xl font-bold">¡Cuenta verificada!</h1><p className="mt-1 text-sm text-muted">Entrando a Turnia…</p></div>;

  return (
    <section className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-10">
      <div className="pop w-full rounded-3xl border border-line bg-surface p-8 shadow-card">
        {user && step === 0 && !reg && <p className="mb-4 rounded-xl bg-soft p-3 text-sm text-muted">Ya iniciaste sesión como {user.name}. Si entras con otra cuenta se cerrará la actual.</p>}
        {h}
      </div>
    </section>
  );
}
