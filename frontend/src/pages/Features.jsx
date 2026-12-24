import { Link } from 'react-router-dom';
import { BIc, BX, CHN, CtaBand, NOTIF, P, PageHero, heroBtn, heroBtn2 } from '../components/public/kit.jsx';

const F = [
  [P.cal, '#4233CE', 'Agenda y reservas en línea', 'Tus clientes reservan solos, a cualquier hora. Solo ven fechas y horas disponibles.'],
  [P.bars, '#E0455F', 'Estadísticas claras', 'Ventas y no-shows por día, semana, mes y año, con gráficas y conclusiones.'],
  [P.users, '#0A86A0', 'Clientes e historial', 'Ficha con datos, historial de citas y fotos de tratamientos.'],
  [P.card, '#2FA55B', 'Pagos y monedas', 'Efectivo, tarjeta, billeteras, pasarelas y bolívares (VES), entre otras monedas.'],
  [P.star, '#E8742C', 'Calificaciones', 'Reseñas con fecha, profesional y servicio. Tú decides si se muestran.'],
  [P.link, '#6D5BF5', 'Integraciones', 'Vincula tu WhatsApp por QR o por API y envía desde tu número.'],
];

export default function Features() {
  return (
    <>
      <PageHero badge="Funciones" a="Todo para agendar y" b="recordar tus citas" sub="Reservas en línea, recordatorios por WhatsApp, SMS y correo, clientes, pagos y estadísticas en un mismo lugar.">
        <Link to="/acceso?tab=reg&role=business&skip=1" className={heroBtn}>Registrar mi negocio</Link>
        <Link to="/planes" className={heroBtn2}>Ver planes y precios</Link>
      </PageHero>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Tres canales, un solo panel</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {CHN.map((c) => (
            <article key={c[0]} className={BX}><BIc c={c[1]}>{c[2]}</BIc><h3 className="mt-4 text-lg font-semibold">{c[0]}</h3><p className="text-sm font-medium">{c[3]}</p><p className="mt-1 text-sm text-muted">{c[4]}</p></article>
          ))}
        </div>
      </section>
      <section className="bg-soft py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Tipos de mensajes automáticos</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-muted">Cada negocio elige cuáles enviar, cuándo y por qué canal. Los textos se personalizan.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NOTIF.map((n, i) => (
              <div key={n[0]} className={`${BX} !p-4`}><span className="text-xs font-semibold text-bt">{String(i + 1).padStart(2, '0')}</span><h3 className="mt-1 font-semibold">{n[0]}</h3><p className="mt-1 text-sm text-muted">{n[1]}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium">WhatsApp con tu número</span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Tus clientes reconocen el remitente</h2>
            <p className="mt-3 text-muted">Los mensajes salen desde el número de tu negocio, así aumentan las probabilidades de que se lean. Vincúlalo en pocos minutos:</p>
            <ol className="mt-5 space-y-3 text-sm">
              {['Entra a Integraciones en el panel de tu negocio.', 'Elige WhatsApp y el método: código QR o número de teléfono.', 'Escanea el código o ingresa el código de vinculación.', 'Personaliza los mensajes y el horario de envío.'].map((t, i) => (
                <li key={t} className="flex items-start gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span><span>{t}</span></li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-muted">También puedes conectar la API oficial de WhatsApp Business para volúmenes altos.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {F.map((f) => <article key={f[2]} className={`${BX} !p-4`}><BIc c={f[1]}>{f[0]}</BIc><h3 className="mt-3 font-semibold">{f[2]}</h3><p className="mt-1 text-sm text-muted">{f[3]}</p></article>)}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
