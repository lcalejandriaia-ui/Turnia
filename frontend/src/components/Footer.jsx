import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Logo } from './ui.jsx';

export default function Footer() {
  const { toast } = useApp();
  const L = ({ to, children }) => (
    <li>{to ? <Link to={to} className="text-sm text-muted transition hover:text-ink">{children}</Link> : <button onClick={() => toast('Disponible próximamente')} className="text-sm text-muted transition hover:text-ink">{children}</button>}</li>
  );
  return (
    <footer className="mt-16 border-t border-line bg-soft">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2 font-bold"><Logo /><span className="text-lg" style={{ color: 'var(--logo)' }}>Turnia</span></div>
          <p className="mt-3 max-w-xs text-sm text-muted">Turnia es una aplicación para agendar citas y enviar recordatorios por WhatsApp, SMS y correo electrónico.</p>
        </div>
        <div><h2 className="text-sm font-semibold">Clientes</h2><ul className="mt-3 space-y-2"><L to="/">Explorar negocios</L><L to="/acceso?tab=reg&role=client">Crear cuenta</L><L to="/acceso?tab=login&role=client">Iniciar sesión</L></ul></div>
        <div><h2 className="text-sm font-semibold">Turnia</h2><ul className="mt-3 space-y-2"><L to="/como-funciona">Cómo funciona</L><L to="/funciones">Funciones</L><L to="/planes">Planes y precios</L></ul></div>
        <div><h2 className="text-sm font-semibold">Negocios</h2><ul className="mt-3 space-y-2"><L to="/negocios">Para negocios</L><L to="/acceso?tab=login&role=business">Ingresar al panel</L></ul></div>
        <div><h2 className="text-sm font-semibold">Soporte</h2><ul className="mt-3 space-y-2"><L>Centro de ayuda</L><L>Términos y condiciones</L><L>Política de privacidad</L></ul></div>
      </div>
      <div className="border-t border-line"><p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted">© {new Date().getFullYear()} Turnia. Todos los derechos reservados.</p></div>
    </footer>
  );
}
