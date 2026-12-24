// Utilidades de fecha y hora. Las fechas llegan como "YYYY-MM-DD" y las horas como "HH:mm"
// y se interpretan en la zona horaria del servidor (variable TZ).

export const DEAD = ['cancelada', 'noshow', 'noasistio'];
export const isDead = (a) => DEAD.includes(a.status);

export const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const atDate = (date, hhmm = '00:00') => new Date(`${date}T${hhmm}:00`);
export const isoDate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const hhmmOf = (d) => {
  const x = new Date(d);
  return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};
export const dayRange = (date) => {
  const start = atDate(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};
export const addDays = (date, n) => {
  const d = atDate(date);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
// 0 = lunes ... 6 = domingo
export const weekdayOf = (date) => (atDate(date).getDay() + 6) % 7;
export const today = () => isoDate(new Date());

export const fmtLong = (d) =>
  new Date(d).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
