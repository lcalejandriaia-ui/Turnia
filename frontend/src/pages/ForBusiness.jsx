import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { BB, BIc, BX, HERO_BG, P, heroBtn, heroBtn2 } from '../components/public/kit.jsx';

const F = [
  [P.cal, '#4233CE', 'Agenda online 24/7', 'Tus clientes reservan solos, a cualquier hora, y tú ves todo en una agenda por profesional.'],
  [P.bell, '#6D5BF5', 'Recordatorios automáticos', 'Correo, SMS y WhatsApp con los detalles y la ubicación, 1 a 3 días antes. Menos ausencias.'],
  [P.users, '#0A86A0', 'Base de clientes', 'Cada reserva guarda al cliente con su cédula, correo y celular. Búscalos en segundos.'],
  [P.card, '#2FA55B', 'Pagos a tu manera', 'Activa los métodos que aceptas y cambia la moneda cuando lo necesites.'],
  [P.star, '#E8742C', 'Calificaciones', 'Reseñas de tus clientes con fecha, profesional y método de pago. Tú decides si se muestran.'],
  [P.bars, '#E0455F', 'Métricas claras', 'Ingresos, ocupación, completadas y no-shows, con detalle al tocar cada indicador.'],
];

export const PLANS = [
  { n: 'Esencial', p: 0, d: 'Para empezar a recibir reservas', f: ['1 profesional', 'Página pública del negocio', 'Agenda y reservas en línea', 'Recordatorios por correo', 'Hasta 100 clientes'], x: ['SMS y WhatsApp', 'Métricas avanzadas'] },
  { n: 'Profesional', p: 19, pop: true, d: 'Para negocios en crecimiento', f: ['Hasta 5 profesionales', 'Recordatorios por correo, SMS y WhatsApp*', 'Clientes ilimitados', 'Calificaciones y reseñas', 'Métodos de pago y moneda configurables', 'Métricas y reportes'], x: ['Varias sedes'] },
  { n: 'Premium', p: 39, d: 'Para equipos y varias sedes', f: ['Profesionales ilimitados', 'Varias sedes', 'Marca personalizada', 'Entrada con biometría', 'Soporte prioritario', 'Todo lo del plan Profesional'], x: [] },
];

function Grid({ top }) {
  const [ply, setPly] = useState('m');
  const pr = (p) => (p === 0 ? 'Gratis' : `$${ply === 'm' ? p : Math.round(p * 0.8 * 100) / 100}`);
  const H = top ? 'h1' : 'h2';
  const HP = top ? 'h2' : 'h3';
  return (
    <section id="planes" className={`mx-auto max-w-6xl scroll-mt-20 px-4 pb-8 ${top ? 'pt-12' : 'pt-16'}`}>
      <div className="text-center">
        <H className={`${top ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-3xl'} font-bold tracking-tight`}>{top ? 'Planes simples, sin sorpresas' : 'Planes y precios'}</H>
        <p className="mx-auto mt-3 max-w-xl text-muted">Elige el paquete que se ajusta al tamaño de tu negocio. Cambia de plan cuando quieras.</p>
        <div className="mt-6 inline-flex gap-1 rounded-full border border-line bg-soft p-1" role="group" aria-label="Periodo de facturación">
          {[['m', 'Mensual'], ['a', 'Anual, 20 % menos']].map(([k, l]) => (
            <button key={k} onClick={() => setPly(k)} aria-pressed={ply === k} className={`rounded-full px-5 py-2 text-sm font-medium transition ${ply === k ? 'bg-brand text-white' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.n} className={`${BX} relative flex flex-col ${p.pop ? '!border-brand ring-2 ring-accent' : ''}`}>
            {p.pop && <span className="absolute -top-3 left-5 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">Más elegido</span>}
            <HP className="text-xl font-bold">{p.n}</HP>
            <p className="text-sm text-muted">{p.d}</p>
            <p className="mt-4"><span className="text-4xl font-bold tracking-tight">{pr(p.p)}</span>{p.p ? <span className="text-muted"> USD al mes</span> : null}</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {p.f.map((x) => <li key={x} className="flex gap-2"><span className="text-ok" aria-hidden="true">✓</span>{x}</li>)}
              {p.x.map((x) => <li key={x} className="flex gap-2 text-muted"><span aria-hidden="true">–</span>{x}</li>)}
            </ul>
            <Link to={`/acceso?tab=reg&role=business&skip=1&plan=${p.n}`} className={`mt-6 block w-full rounded-full py-3 text-center font-semibold transition active:scale-95 ${p.pop ? 'bg-brand text-white' : 'border border-line hover:bg-soft'}`}>{p.p ? `Elegir ${p.n}` : 'Empezar gratis'}</Link>
          </article>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">*Los mensajes de SMS y WhatsApp se cobran por envío según el país. Precios de referencia en USD.</p>
      {!top && <p className="mt-2 text-center text-sm"><Link to="/planes" className="font-medium text-bt underline">Ver métodos de pago y preguntas sobre los planes</Link></p>}
    </section>
  );
}

// Página Planes (/planes): planes, métodos de pago y preguntas. Con embedded solo la cuadrícula.
export function PlansGrid({ embedded = false }) {
  if (embedded) return <Grid top={false} />;
  const M = [['Tarjeta de crédito o débito', 'Visa, Mastercard y American Express', P.card], ['Transferencia bancaria', 'Facturación mensual o anual', P.bank], ['Billeteras digitales', 'Pagos desde tu móvil', P.phone], ['Débito automático', 'Renovación sin preocuparte', P.repeat]];
  const Q = [['¿Hay permanencia?', 'No. Puedes cancelar o cambiar de plan en cualquier momento.'], ['¿Qué pasa si supero el límite de profesionales?', 'Te avisamos y puedes subir de plan sin perder tu información.'], ['¿Los precios incluyen impuestos?', 'Los precios son de referencia y no incluyen impuestos locales.']];
  return (
    <>
      <Grid top />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold tracking-tight">Métodos de pago aceptados</h2>
        <p className="mt-1 text-muted">Paga tu suscripción de la forma que prefieras.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {M.map((m) => <div key={m[0]} className={`${BX} flex items-start gap-3`}><BIc c="#4233CE">{m[2]}</BIc><div><p className="font-semibold">{m[0]}</p><p className="text-sm text-muted">{m[1]}</p></div></div>)}
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-10">
        <h2 className="text-2xl font-bold tracking-tight">Preguntas sobre los planes</h2>
        <div className="mt-5 space-y-3">
          {Q.map((q) => <details key={q[0]} className={BX}><summary className="cursor-pointer list-none font-medium">{q[0]}</summary><p className="mt-2 text-sm text-muted">{q[1]}</p></details>)}
        </div>
      </section>
    </>
  );
}

export default function ForBusiness() {
  const steps = [['Crea tu cuenta', 'Registra tu negocio con tu correo y verifica el código.'], ['Configura tu catálogo', 'Añade servicios, precios, categorías y a tu equipo.'], ['Recibe reservas', 'Comparte tu página y deja que Turnia confirme y recuerde por ti.']];
  const FAQ = [['¿Mis clientes necesitan crear una cuenta?', 'No. Pueden reservar como invitados dejando su nombre y correo, y opcionalmente su celular para los recordatorios.'], ['¿Cómo se envían los recordatorios?', 'Por correo, SMS y WhatsApp, según lo que actives en la sección Mensajes. Tú eliges cuántos días antes.'], ['¿Puedo cobrar en mi moneda?', 'Sí. Desde Configuración eliges la moneda y los métodos de pago que aceptas.']];
  return (
    <>
      <section className="relative overflow-hidden text-white" style={HERO_BG}>
        <Navbar dark />
        <div className="mx-auto max-w-4xl px-4 pb-20 pt-12 text-center sm:pt-16">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Turnia para negocios</span>
          <h1 className="mt-5 text-4xl font-bold tracking-tighter sm:text-6xl sm:leading-[1.05]">Llena tu agenda y<br /><span className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">olvídate del cuaderno</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-white/70">Reservas en línea, recordatorios automáticos, clientes y pagos en un solo panel pensado para salones, barberías, spas y centros de estética.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/acceso?tab=reg&role=business&skip=1" className={heroBtn}>Registrar mi negocio</Link>
            <button onClick={() => document.getElementById('planes')?.scrollIntoView({ behavior: 'smooth' })} className={heroBtn2}>Ver planes y precios</button>
          </div>
          <p className="mt-4 text-sm text-white/60">¿Ya tienes cuenta? <Link to="/acceso?tab=login&role=business" className="font-medium text-white underline">Inicia sesión</Link></p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Todo lo que necesitas para crecer</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {F.map(([d, c, t, x]) => <article key={t} className={BX}><BIc c={c}>{d}</BIc><h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1 text-sm leading-relaxed text-muted">{x}</p></article>)}
        </div>
      </section>
      <section className="bg-soft py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Empieza en tres pasos</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map(([t, d], i) => <li key={t} className={BX}><span className="grid h-9 w-9 place-items-center rounded-full bg-brand font-bold text-white">{i + 1}</span><h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1 text-sm text-muted">{d}</p></li>)}
          </ol>
        </div>
      </section>
      <PlansGrid embedded />
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight">Preguntas frecuentes</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map(([q, a]) => <details key={q} className={`${BX} group`}><summary className="cursor-pointer list-none font-medium">{q}</summary><p className="mt-2 text-sm text-muted">{a}</p></details>)}
        </div>
        <div className="mt-10 text-center"><Link to="/acceso?tab=reg&role=business&skip=1" className={`${BB} inline-block px-8 py-3 text-base`}>Crear cuenta de negocio</Link></div>
      </section>
    </>
  );
}
