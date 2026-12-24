// Formato de dinero, fechas y estados
export const CURRENCIES = {
  USD: ['$', 1, 2], VES: ['Bs.', 895, 2], EUR: ['€', 0.92, 2], COP: ['COL$', 4000, 0],
  MXN: ['MX$', 17, 0], PEN: ['S/', 3.7, 2], ARS: ['AR$', 900, 0], CLP: ['CLP$', 950, 0],
};
export const CURRENCY_NAMES = {
  USD: 'Dólar estadounidense', VES: 'Bolívar venezolano', EUR: 'Euro', COP: 'Peso colombiano',
  MXN: 'Peso mexicano', PEN: 'Sol peruano', ARS: 'Peso argentino', CLP: 'Peso chileno',
};

export function money(n, code = 'USD') {
  const [s, r, d] = CURRENCIES[code] || CURRENCIES.USD;
  const v = Math.round((n || 0) * r * 10 ** d) / 10 ** d;
  return s + v.toLocaleString('es', { minimumFractionDigits: Number.isInteger(v) ? 0 : d, maximumFractionDigits: d, useGrouping: 'always' });
}
export const priceLabel = (n, code) => (n === 0 ? 'Gratis' : money(n, code));
export const toBase = (v, code = 'USD') => v / (CURRENCIES[code] || CURRENCIES.USD)[1];

export const iso = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const todayIso = () => iso(new Date());
export const addDays = (date, n) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const parseIso = (date) => new Date(`${date}T00:00:00`);
export const dShort = (date) => parseIso(date).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
export const dLong = (date) => parseIso(date).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const dMid = (date) => parseIso(date).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
export const hm = (t) => fromMin(toMin(t)); // "09:30" → "9:30"
export const endTime = (t, dur) => fromMin(toMin(t) + dur);

export const initials = (s = '') => {
  const w = s.trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[1][0] : s.trim().slice(0, 2)).toUpperCase();
};

export const STATUS = {
  confirmada: ['Confirmada', 'var(--bt)', 'rgba(66,51,206,.12)'],
  proceso: ['En proceso', 'var(--wt)', 'rgba(245,158,11,.14)'],
  pagada: ['Pagada', 'var(--okt)', 'rgba(16,185,129,.14)'],
  cancelada: ['Cancelada', 'var(--badt)', 'rgba(239,68,68,.12)'],
  noshow: ['No-show', 'var(--badt)', 'rgba(239,68,68,.12)'],
  noasistio: ['No asistió', 'var(--wt)', 'rgba(245,158,11,.14)'],
};
export const isDead = (a) => ['cancelada', 'noshow', 'noasistio'].includes(a.status);

export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const CATEGORIES = ['Todos', 'Cabello', 'Uñas', 'Facial', 'Barbería', 'Masajes', 'Odontología', 'Medicina general', 'Fisioterapia', 'Psicología', 'Nutrición'];
// Nombre corto que conserva el título: "Dra. Paula Méndez" → "Dra. Paula"
export const firstName = (n = '') => { const w = String(n).split(' '); return /\.$/.test(w[0]) && w[1] ? `${w[0]} ${w[1]}` : w[0]; };
export const ZONES = ['Centro', 'Mar', 'Norte', 'Río', 'Sur'];

// Reduce una imagen a dataURL JPEG
export function readImage(file, max = 900) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) return reject(new Error('Elige un archivo de imagen'));
    if (file.size > 8e6) return reject(new Error('La imagen pesa más de 8 MB'));
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = () => reject(new Error('No se pudo leer la imagen'));
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
