import { Link } from 'react-router-dom';
import { BX, CtaBand, PageHero, heroBtn, heroBtn2 } from '../components/public/kit.jsx';

const T = [
  ['Para clientes', '#0A8CA0', [['Busca y elige', 'Explora negocios por servicio, ubicación o fecha.'], ['Reserva en minutos', 'Elige servicio, profesional y una fecha disponible.'], ['Confirma y recibe avisos', 'Te llega la confirmación y recordatorios por WhatsApp, SMS y correo.'], ['Gestiona y califica', 'Cambia o cancela tu cita y deja tu calificación después.']]],
  ['Para negocios', '#4233CE', [['Crea tu cuenta', 'Regístrate como negocio y verifica tu correo.'], ['Configura tu catálogo', 'Servicios, precios, descuentos, equipo y horarios.'], ['Vincula tu WhatsApp', 'Por código QR o API, para enviar desde tu número.'], ['Mide y mejora', 'Revisa ventas, no-shows y qué servicios piden más.']]],
];
const Q = [
  ['¿Mis clientes necesitan una cuenta?', 'No. Pueden reservar como invitados con su nombre, correo y celular. Con cuenta ven y gestionan todas sus citas.'],
  ['¿Cómo se envían los recordatorios?', 'Por WhatsApp, SMS y correo, según lo que actives. Tú eliges con cuántos días de antelación y el horario de envío.'],
  ['¿Puedo usar mi propio número de WhatsApp?', 'Sí: desde Integraciones puedes vincularlo con un código QR o por API.'],
  ['¿Qué pasa si un cliente no llega?', 'Puedes registrar No-show o No asistió y ver cuánto representa en tus estadísticas.'],
  ['¿Puedo cobrar en bolívares?', 'Sí. Desde Configuración eliges la moneda (incluido el bolívar venezolano, VES) y los métodos de pago.'],
  ['¿Hay permanencia?', 'No. Puedes cambiar de plan o cancelar cuando quieras.'],
];

export default function HowItWorks() {
  return (
    <>
      <PageHero badge="Cómo funciona" a="De la reserva al recordatorio," b="sin complicaciones" sub="Turnia conecta a clientes y negocios: se reserva en línea y los avisos salen solos por WhatsApp, SMS y correo.">
        <Link to="/#negocios" className={heroBtn}>Encontrar un negocio</Link>
        <Link to="/negocios" className={heroBtn2}>Soy un negocio</Link>
      </PageHero>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 lg:grid-cols-2">
          {T.map((t) => (
            <div key={t[0]} className={BX}>
              <h2 className="text-xl font-bold tracking-tight">{t[0]}</h2>
              <ol className="mt-5 space-y-4">
                {t[2].map((s, i) => (
                  <li key={s[0]} className="flex items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold text-white" style={{ background: t[1] }}>{i + 1}</span><span><b className="block">{s[0]}</b><span className="text-sm text-muted">{s[1]}</span></span></li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 pb-16">
        <h2 className="text-center text-2xl font-bold tracking-tight">Preguntas frecuentes</h2>
        <div className="mt-8 space-y-3">
          {Q.map((q) => <details key={q[0]} className={`${BX} group`}><summary className="cursor-pointer list-none font-medium">{q[0]}</summary><p className="mt-2 text-sm text-muted">{q[1]}</p></details>)}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
