import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { Art, bgStyle, Spinner } from '../components/ui.jsx';
import { BIc, BX, CHN, GB, HERO_BG, HeroFloat } from '../components/public/kit.jsx';
import { api } from '../lib/api.js';
import { CATEGORIES } from '../lib/format.js';

// Abanico de la portada: [slug, nombre, línea, nota, color 1, color 2, ilustración, giro, desplazamiento]
const FAN = [
  ['studio-brisa', 'Studio Brisa', 'Cabello y color', 4.8, '#6D5BF5', '#2C1F9B', 0, -9, 40],
  ['nacar-nails-spa', 'Nácar Nails Spa', 'Uñas y spa', 4.7, '#E0455F', '#B02347', 1, -4.5, 18],
  ['atelier-lumen', 'Atelier Lumen', 'Cabello, uñas y facial', 4.9, '#0A8CA0', '#085E73', 2, 0, 0],
  ['barberia-norte', 'Barbería Norte', 'Barbería', 4.9, '#1F9D55', '#146B3A', 3, 4.5, 18],
  ['casa-zen', 'Casa Zen', 'Masajes y facial', 4.8, '#5B6CE8', '#3A2BB8', 2, 9, 40],
];
const SPANS = ['col-span-2 row-span-2', '', 'row-span-2', '', '', 'col-span-2', '', '', 'col-span-2', '', '', '', ''];
const r1 = (n) => Number(n).toFixed(1).replace('.', ',');

export default function Home() {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('Todos');
  const nav = useNavigate();
  const { hash } = useLocation();

  useEffect(() => { api.get('/businesses?all=1').then((l) => setList([...l].sort((a, b) => a.id - b.id))).catch(() => setList([])); }, []);
  useEffect(() => {
    if (hash === '#negocios' && list) setTimeout(() => document.getElementById('negocios')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }, [hash, list]);

  const shown = (list || []).filter((b) => filter === 'Todos' || b.tags.includes(filter));
  const fan = FAN.map((f) => {
    const b = (list || []).find((x) => x.slug === f[0]);
    return b ? { slug: b.slug, n: b.name, t: b.tagline, r: b.rating, g: b.colors, k: b.artKind, img: b.images?.c, rot: f[7], y: f[8] } : { slug: f[0], n: f[1], t: f[2], r: f[3], g: [f[4], f[5]], k: f[6], rot: f[7], y: f[8] };
  });

  return (
    <>
      <section className="relative overflow-hidden text-white" style={HERO_BG}>
        <Navbar dark />
        <HeroFloat />
        <div className="relative mx-auto max-w-4xl px-4 pt-8 text-center sm:pt-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" />Citas con recordatorios por WhatsApp, SMS y correo
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tighter sm:text-6xl sm:leading-[1.05]">
            Agenda tus citas<br />
            <span className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">y no olvides ninguna</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-white/70">Turnia es la aplicación para agendar citas: reserva en línea con los negocios mejor valorados y recibe la confirmación y los recordatorios por WhatsApp, SMS y correo electrónico.</p>
          <SearchBar />
          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-white/75">
            <Link to="/como-funciona" className="underline-offset-4 hover:underline">Cómo funciona</Link>
            <Link to="/funciones" className="underline-offset-4 hover:underline">Funciones</Link>
            <Link to="/negocios" className="underline-offset-4 hover:underline">Soy un negocio</Link>
          </p>
        </div>
        <div className="mx-auto mt-12 flex h-[19rem] max-w-6xl items-start justify-center overflow-hidden px-4 pt-8 sm:h-[25rem]">
          {fan.map((f, i) => (
            <button key={f.slug} onClick={() => nav(`/n/${f.slug}`)} aria-label={`Ver ${f.n}`} className={`fc ${i === 2 ? 'z-10 w-52 sm:w-64' : 'w-40 sm:w-52'} -ml-5 shrink-0 text-left first:ml-0`} style={{ '--r': `${f.rot}deg`, '--y': `${f.y}px` }}>
              <div className="relative h-72 overflow-hidden rounded-3xl p-4 text-white shadow-2xl sm:h-[22rem]" style={bgStyle(f.img, f.g, 160)}>
                <p className="font-bold leading-tight tracking-tight sm:text-xl">{f.n}</p>
                <p className="text-xs text-white/90">{f.t}</p>
                <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-xs">★ {r1(f.r)}</span>
                {!f.img && <div className="absolute inset-x-5 bottom-12 top-28"><Art k={f.k} /></div>}
                {i === 2 && (
                  <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white py-1.5 pl-4 pr-1.5 text-xs font-semibold text-navy">
                    Reservar<span className="grid h-6 w-6 place-items-center rounded-full bg-accent">↗</span>
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section id="negocios" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-4 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Negocios destacados</h2>
            <p className="mt-1 text-muted">Elige uno para ver sus servicios, profesionales y ubicación.</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
            {CATEGORIES.map((c) => (
              <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)} className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${filter === c ? 'border-accent bg-accent text-navy' : 'border-line bg-surface text-muted hover:border-accent'}`}>{c}</button>
            ))}
          </div>
        </div>
        {!list ? <Spinner /> : (
          <div className="mt-6 grid auto-rows-[9rem] grid-flow-dense grid-cols-2 gap-3 sm:auto-rows-[11rem] md:grid-cols-4">
            {shown.map((b, j) => {
              const all = filter === 'Todos';
              return (
                <button key={b.id} onClick={() => nav(`/n/${b.slug}`)} aria-label={`Ver ${b.name}`} className={`group relative overflow-hidden rounded-3xl p-4 text-left text-white transition hover:shadow-card ${all ? SPANS[j] || '' : ''}`} style={bgStyle(b.images?.c, b.colors, 150, true)}>
                  <p className={`font-bold leading-tight tracking-tight ${all && j === 0 ? 'text-2xl sm:text-3xl' : 'sm:text-lg'}`}>{b.name}</p>
                  <p className="text-xs text-white/90">{b.tagline}</p>
                  <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-xs">★ {r1(b.rating)}</span>
                  {!b.images?.c && <div className="absolute bottom-3 right-3 h-1/2 w-1/2 transition duration-500 group-hover:scale-110"><Art k={b.artKind} /></div>}
                </button>
              );
            })}
            {!shown.length && <p className="col-span-full rounded-2xl border border-dashed border-line p-10 text-center text-muted">No hay negocios en esta categoría todavía.</p>}
          </div>
        )}
      </section>
      <HomeMore />
    </>
  );
}

// Más secciones del inicio: recordatorios, así funciona y banda para negocios
function HomeMore() {
  const steps = [['Elige y reserva', 'Busca un negocio, escoge servicio, profesional y una fecha disponible.'], ['Confirma con un clic', 'Recibes la confirmación y puedes cambiar o cancelar la cita cuando lo necesites.'], ['Recibe recordatorios', 'Turnia te avisa por WhatsApp, SMS y correo antes de tu cita para que no se te pase.']];
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Recordatorios donde sí los lees</h2>
          <p className="mt-2 text-muted">Turnia es una aplicación para agendar citas y avisar a tus clientes por <b>WhatsApp, SMS y correo electrónico</b>, sin llamadas ni cuadernos.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {CHN.map((c) => (
            <article key={c[0]} className={`${BX} flex flex-col`}>
              <BIc c={c[1]}>{c[2]}</BIc>
              <h3 className="mt-4 text-lg font-semibold">{c[0]}</h3>
              <p className="text-sm font-medium">{c[3]}</p>
              <p className="mt-1 text-sm text-muted">{c[4]}</p>
              <div className="mt-auto pt-4">{c[5]}</div>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-soft py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Así funciona</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s[0]} className={BX}>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{s[0]}</h3>
                <p className="mt-1 text-sm text-muted">{s[1]}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center"><Link to="/como-funciona" className={`${GB} inline-block`}>Ver cómo funciona en detalle</Link></div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="overflow-hidden rounded-3xl p-8 text-white sm:p-12" style={HERO_BG}>
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Para negocios</span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">Envía los recordatorios desde tu propio WhatsApp</h2>
              <p className="mt-3 max-w-xl text-white/70">Vincula tu número escaneando un código QR o con la API de WhatsApp, y deja que Turnia confirme y recuerde cada cita. Mira tus ventas, no-shows y servicios más pedidos en un solo panel.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/funciones" className="rounded-full bg-white px-6 py-3 font-semibold text-navy transition active:scale-95">Ver funciones</Link>
                <Link to="/planes" className="rounded-full border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10">Ver planes y precios</Link>
              </div>
            </div>
            <ul className="space-y-3 text-sm">
              {['Agenda en línea 24/7 y recordatorios automáticos', 'WhatsApp con tu propio número (QR o API)', 'Estadísticas de ventas, no-shows y servicios', 'Clientes con historial, fotos y calificaciones'].map((t) => (
                <li key={t} className="flex items-start gap-3 rounded-2xl bg-white/10 p-4"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ok text-xs font-bold text-white" aria-hidden="true">✓</span><span>{t}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
