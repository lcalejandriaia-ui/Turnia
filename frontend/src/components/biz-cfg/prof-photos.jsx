// Perfil del negocio: fotos con medidas recomendadas y vista previa de cómo se verán
import { initials } from '../../lib/format.js';
import { bgStyle } from '../ui.jsx';

export const PHOTOS = [
  ['p', 'Foto de perfil', 'Cuadrada, 400 × 400 px. Aparece junto al nombre del negocio.', 'aspect-square w-24', 400],
  ['c', 'Portada de tarjeta', 'Horizontal 4:3, 1200 × 900 px. Se muestra en el mosaico del inicio y en los resultados.', 'aspect-[4/3] w-36', 1400],
  ['g0', 'Galería, foto grande', 'Cuadrada, 1200 × 1200 px. Ocupa 2 × 2 en la ficha.', 'aspect-square w-24', 1400],
  ['g1', 'Galería, foto 2', 'Cuadrada, 800 × 800 px.', 'aspect-square w-24', 1400],
  ['g2', 'Galería, foto 3', 'Cuadrada, 800 × 800 px.', 'aspect-square w-24', 1400],
  ['g3', 'Galería, foto ancha', 'Panorámica 2:1, 1600 × 800 px.', 'aspect-[2/1] w-40', 1400],
];

const SPANS = ['col-span-2 row-span-2', '', '', 'col-span-2'];

export function PhotoCards({ images, onUpload, onRemove }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {PHOTOS.map(([k, l, d, c, max]) => (
        <div key={k} className="rounded-2xl border border-line p-3">
          <div className="flex items-center gap-3">
            <div className={`${c} shrink-0 rounded-xl bg-soft`} style={images[k] ? { background: `url('${images[k]}') center/cover` } : undefined} role="img" aria-label={l} />
            <div className="min-w-0"><p className="text-sm font-medium">{l}</p><p className="text-xs text-muted">{d}</p></div>
          </div>
          <div className="mt-3 flex gap-2">
            <label className="btn-ghost cursor-pointer !text-xs focus-within:ring-2 focus-within:ring-brand">
              Subir foto<input type="file" accept="image/*" className="sr-only" onChange={(e) => { onUpload(k, max, e.target.files[0]); e.target.value = ''; }} />
            </label>
            {images[k] && <button onClick={() => onRemove(k)} className="btn-ghost !text-xs text-bad">Quitar</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PhotoPreview({ images, colors, name, tagline, rating }) {
  const n = name.trim() || 'Tu negocio';
  return (
    <>
      <h3 className="mt-6 font-semibold">Así se verán tus fotos</h3>
      <p className="text-sm text-muted">Ejemplo con tus fotos actuales. Si falta alguna, verás un fondo de color.</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-3">
        <figure>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl p-4 text-white" style={bgStyle(images.c, colors, 150, true)}>
            <p className="font-bold leading-tight">{n}</p>
            <p className="text-xs text-white/90">{tagline}</p>
            <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-xs">★ {String(rating).replace('.', ',')}</span>
          </div>
          <figcaption className="mt-1 text-xs text-muted">Tarjeta en el inicio y resultados</figcaption>
        </figure>
        <figure>
          <div className="flex items-center gap-3 rounded-3xl border border-line p-4">
            {images.p
              ? <span className="h-16 w-16 shrink-0 rounded-full border border-line" style={{ background: `url('${images.p}') center/cover` }} role="img" aria-label={`Foto de perfil de ${n}`} />
              : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-xl font-bold text-white" style={bgStyle(null, colors, 135)}>{initials(n)}</span>}
            <div className="min-w-0 leading-tight"><p className="font-bold">{n}</p><p className="text-sm text-muted">{tagline}</p></div>
          </div>
          <figcaption className="mt-1 text-xs text-muted">Foto de perfil en tu página</figcaption>
        </figure>
        <figure>
          <div className="grid h-40 grid-cols-4 grid-rows-2 gap-1 overflow-hidden rounded-3xl">
            {SPANS.map((c, j) => <div key={j} className={c} style={bgStyle(images[`g${j}`], j === 0 ? colors : ['#6D5BF5', '#2C1F9B'], 135)} />)}
          </div>
          <figcaption className="mt-1 text-xs text-muted">Galería en tu página</figcaption>
        </figure>
      </div>
    </>
  );
}
