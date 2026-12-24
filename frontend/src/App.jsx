import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import { Overlays, Spinner } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Results from './pages/Results.jsx';
import Shop from './pages/Shop.jsx';
import Auth from './pages/Auth.jsx';
import ForBusiness, { PlansGrid } from './pages/ForBusiness.jsx';
import Account from './pages/Account.jsx';
import BizLayout from './pages/biz/BizLayout.jsx';
import Panel from './pages/biz/Panel.jsx';
import Stats from './pages/biz/Stats.jsx';
import Catalog from './pages/biz/Catalog.jsx';
import Professionals from './pages/biz/Professionals.jsx';
import Clients from './pages/biz/Clients.jsx';
import ClientDetail from './pages/biz/ClientDetail.jsx';
import Ratings from './pages/biz/Ratings.jsx';
import Messages from './pages/biz/Messages.jsx';
import Profile from './pages/biz/Profile.jsx';
import Settings from './pages/biz/Settings.jsx';
import Agenda from './pages/biz/Agenda.jsx';
import Integrations from './pages/biz/Integrations.jsx';
import Features from './pages/Features.jsx';
import HowItWorks from './pages/HowItWorks.jsx';

// Páginas con la barra superior clara y el pie de página
function Shell() {
  return (
    <>
      <Navbar />
      <main className="min-h-[60vh]"><Outlet /></main>
      <Footer />
    </>
  );
}
// Portadas oscuras con su propia barra
function HeroShell() {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
}

function RequireRole({ role }) {
  const { user, ready } = useApp();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (!user || user.role !== role) {
    return <Navigate to={`/acceso?tab=login&role=${role}&next=${encodeURIComponent(loc.pathname)}`} replace />;
  }
  return <Outlet />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<HeroShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/negocios" element={<ForBusiness />} />
          <Route path="/funciones" element={<Features />} />
          <Route path="/como-funciona" element={<HowItWorks />} />
        </Route>
        <Route element={<Shell />}>
          <Route path="/buscar" element={<Results />} />
          <Route path="/n/:slug" element={<Shop />} />
          <Route path="/acceso" element={<Auth />} />
          <Route path="/planes" element={<PlansGrid />} />
          <Route element={<RequireRole role="client" />}>
            <Route path="/cuenta" element={<Account />} />
          </Route>
          <Route element={<RequireRole role="business" />}>
            <Route path="/negocio" element={<BizLayout />}>
              <Route index element={<Panel />} />
              <Route path="agenda" element={<Agenda />} />
              <Route path="estadisticas" element={<Stats />} />
              <Route path="catalogo" element={<Catalog />} />
              <Route path="profesionales" element={<Professionals />} />
              <Route path="profesionales/:id" element={<Professionals />} />
              <Route path="clientes" element={<Clients />} />
              <Route path="clientes/:id" element={<ClientDetail />} />
              <Route path="calificaciones" element={<Ratings />} />
              <Route path="mensajes" element={<Messages />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="integraciones" element={<Integrations />} />
              <Route path="configuracion" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<div className="mx-auto max-w-md px-4 py-20 text-center"><h1 className="text-2xl font-bold">Página no encontrada</h1><a href="/" className="mt-4 inline-block font-medium text-bt underline">Ir al inicio</a></div>} />
        </Route>
      </Routes>
      <Overlays />
    </>
  );
}
