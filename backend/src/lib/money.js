// Los precios se guardan en USD y se muestran en la moneda del negocio con tasas de referencia.
export const CURRENCIES = {
  USD: { symbol: '$', rate: 1, decimals: 2, name: 'Dólar estadounidense' },
  VES: { symbol: 'Bs.', rate: 895, decimals: 2, name: 'Bolívar venezolano' },
  EUR: { symbol: '€', rate: 0.92, decimals: 2, name: 'Euro' },
  COP: { symbol: 'COL$', rate: 4000, decimals: 0, name: 'Peso colombiano' },
  MXN: { symbol: 'MX$', rate: 17, decimals: 0, name: 'Peso mexicano' },
  PEN: { symbol: 'S/', rate: 3.7, decimals: 2, name: 'Sol peruano' },
  ARS: { symbol: 'AR$', rate: 900, decimals: 0, name: 'Peso argentino' },
  CLP: { symbol: 'CLP$', rate: 950, decimals: 0, name: 'Peso chileno' },
};

export function money(n, code = 'USD') {
  const c = CURRENCIES[code] || CURRENCIES.USD;
  const v = Math.round(n * c.rate * 10 ** c.decimals) / 10 ** c.decimals;
  return c.symbol + v.toLocaleString('es', { minimumFractionDigits: Number.isInteger(v) ? 0 : c.decimals, maximumFractionDigits: c.decimals });
}

// Descuento en USD: por porcentaje (discountPct) o por monto fijo (discountAmt)
export const discountOf = (s) => {
  if (s.discountAmt > 0) return Math.min(s.discountAmt, s.price);
  if (s.discountPct > 0) return Math.round(s.price * Math.min(s.discountPct, 100)) / 100;
  return 0;
};
export const servicePrice = (s) => Math.max(0, Math.round((s.price - discountOf(s)) * 100) / 100);
