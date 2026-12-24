// Negocio: perfil, horario, fotos y configuración (moneda, pagos)
import { Router } from 'express';
import { z } from 'zod';
import { prisma, parse, str } from '../../lib/db.js';
import { h, check, bad } from '../../lib/http.js';
import { CURRENCIES } from '../../lib/money.js';
import { paymentOut } from '../../lib/serialize.js';

const r = Router();

const okHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const okMaps = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co)$/i.test(x.hostname);
  } catch { return false; }
};

// Redes conocidas; cualquier otra clave de socials es una "otra red" { nombre: https://... }
const SOCN = { ig: ['Instagram', 'instagram.com/'], fb: ['Facebook', 'facebook.com/'], tt: ['TikTok', 'tiktok.com/@'], x: ['X (Twitter)', 'x.com/'], yt: ['YouTube', 'youtube.com/@'], wa: ['WhatsApp (número)', 'wa.me/'], li: ['LinkedIn', 'linkedin.com/company/'] };
const socOk = (k, v) => {
  if (/^https?:\/\//i.test(v)) return okHttps(v);
  const x = v.replace(/^@/, '');
  return k === 'wa' ? /^\d{7,15}$/.test(x) : /^[\w.-]{1,60}$/.test(x);
};
const splitSocials = (all) => {
  const socials = {};
  const otherLinks = [];
  Object.entries(all || {}).forEach(([k, v]) => (SOCN[k] ? (socials[k] = v) : otherLinks.push({ n: k, u: v })));
  return { socials, otherLinks };
};

async function fullProfile(id) {
  const b = await prisma.business.findUnique({ where: { id }, include: { hours: { orderBy: { weekday: 'asc' } } } });
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    tagline: b.tagline,
    description: b.description,
    tags: parse(b.tags, []),
    address: b.address,
    city: b.city,
    zone: b.zone,
    country: b.country,
    phone: b.phone,
    email: b.email,
    website: b.website,
    mapsUrl: b.mapsUrl,
    showLocation: b.showLocation,
    rating: b.rating,
    reviewCount: b.reviewCount,
    colors: [b.colorFrom, b.colorTo],
    images: parse(b.images, {}),
    amenities: parse(b.amenities, []),
    ...splitSocials(parse(b.socials, {})),
    isOpen: b.isOpen,
    currency: b.currency,
    hours: b.hours.map((x) => ({ weekday: x.weekday, open: x.open, opensAt: x.opensAt, closesAt: x.closesAt })),
  };
}

r.get('/profile', h(async (req, res) => res.json(await fullProfile(req.biz.id))));

r.patch('/profile', h(async (req, res) => {
  const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
  const d = check(
    z.object({
      name: z.string().trim().min(1, 'El nombre del negocio es obligatorio').optional(),
      tagline: z.string().trim().max(120).optional(),
      description: z.string().trim().max(2000).optional(),
      tags: z.array(z.string()).optional(),
      address: z.string().trim().optional(),
      city: z.string().trim().optional(),
      zone: z.string().trim().optional(),
      country: z.string().trim().optional(),
      phone: z.string().trim().optional(),
      email: z.string().trim().email('El correo del negocio no es válido').or(z.literal('')).optional(),
      website: z.string().trim().optional(),
      mapsUrl: z.string().trim().optional(),
      showLocation: z.boolean().optional(),
      amenities: z.array(z.string().trim().min(1).max(40)).optional(),
      socials: z.record(z.string().trim().max(200)).optional(),
      otherLinks: z.array(z.object({ n: z.string().trim().max(30, 'El nombre de la red admite hasta 30 caracteres'), u: z.string().trim().max(300) })).max(8, 'Máximo 8 redes adicionales').optional(),
      hours: z.array(z.object({ weekday: z.number().int().min(0).max(6), open: z.boolean(), opensAt: hhmm, closesAt: hhmm })).length(7).optional(),
    }),
    req.body,
  );
  if (d.mapsUrl && !okMaps(d.mapsUrl)) throw bad('El enlace de Google Maps no es válido. Usa el enlace de Compartir de Google Maps');
  if (d.website && !okHttps(d.website) && !/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(d.website)) throw bad('El sitio web no es válido');
  if (d.hours) {
    const badDay = d.hours.find((x) => x.open && x.closesAt <= x.opensAt);
    if (badDay) throw bad('Revisa el horario: la hora de cierre debe ser posterior a la de apertura');
  }
  if (d.amenities) {
    const low = d.amenities.map((a) => a.toLowerCase());
    if (new Set(low).size !== low.length) throw bad('Hay comodidades repetidas');
  }
  // Redes: se guardan juntas en socials (las conocidas por código y las otras por su nombre)
  let socialsJson;
  if (d.socials || d.otherLinks) {
    const cur = splitSocials(parse(req.biz.socials, {}));
    const out = {};
    for (const [k, v] of Object.entries(d.socials || cur.socials)) {
      if (!SOCN[k] || !v) continue;
      if (!socOk(k, v)) throw bad(`Revisa el dato de ${SOCN[k][0]}`);
      out[k] = v;
    }
    for (const o of d.otherLinks || cur.otherLinks) {
      if (!o.n && !o.u) continue;
      if (!o.n) throw bad('Escribe el nombre de la otra red');
      if (!okHttps(o.u)) throw bad(`El enlace de ${o.n} debe empezar con https://`);
      if (SOCN[o.n.toLowerCase()] || out[o.n]) throw bad(`La red ${o.n} está repetida`);
      out[o.n] = o.u;
    }
    socialsJson = str(out);
  }
  const { hours, tags, amenities, socials, otherLinks, ...rest } = d; // eslint-disable-line no-unused-vars
  await prisma.business.update({
    where: { id: req.biz.id },
    data: { ...rest, tags: tags ? str(tags) : undefined, amenities: amenities ? str(amenities) : undefined, socials: socialsJson },
  });
  if (hours) {
    for (const x of hours) {
      await prisma.businessHour.upsert({
        where: { businessId_weekday: { businessId: req.biz.id, weekday: x.weekday } },
        update: x,
        create: { ...x, businessId: req.biz.id },
      });
    }
  }
  res.json(await fullProfile(req.biz.id));
}));

// Fotos: { key: p|c|g0|g1|g2|g3, url: dataURL o URL } ; url null para quitar
r.put('/profile/images', h(async (req, res) => {
  const d = check(z.object({ key: z.enum(['p', 'c', 'g0', 'g1', 'g2', 'g3']), url: z.string().max(3_000_000).nullable() }), req.body);
  const imgs = parse(req.biz.images, {});
  if (d.url) imgs[d.key] = d.url;
  else delete imgs[d.key];
  await prisma.business.update({ where: { id: req.biz.id }, data: { images: str(imgs) } });
  res.json(imgs);
}));

r.patch('/open', h(async (req, res) => {
  const { isOpen } = check(z.object({ isOpen: z.boolean() }), req.body);
  await prisma.business.update({ where: { id: req.biz.id }, data: { isOpen } });
  res.json({ isOpen });
}));

// Configuración: moneda y métodos de pago
r.get('/settings', h(async (req, res) => {
  const pms = await prisma.paymentMethod.findMany({ where: { businessId: req.biz.id }, orderBy: { position: 'asc' } });
  res.json({ currency: req.biz.currency, currencies: CURRENCIES, paymentMethods: pms.map(paymentOut) });
}));

r.patch('/settings/currency', h(async (req, res) => {
  const { currency } = check(z.object({ currency: z.enum(Object.keys(CURRENCIES)) }), req.body);
  await prisma.business.update({ where: { id: req.biz.id }, data: { currency } });
  res.json({ currency });
}));

r.patch('/settings/payments/:id', h(async (req, res) => {
  const d = check(
    z.object({
      enabled: z.boolean().optional(),
      options: z.array(z.object({ n: z.string().trim().min(1, 'Escribe el nombre de la opción').max(30, 'Máximo 30 caracteres').regex(/^[^<>&"'\\]+$/, 'El nombre tiene caracteres no permitidos'), on: z.boolean(), cu: z.boolean().optional() })).max(30).optional(),
    }),
    req.body,
  );
  const id = Number(req.params.id);
  const pm = await prisma.paymentMethod.findFirst({ where: { id, businessId: req.biz.id } });
  if (!pm) throw bad('Método no encontrado');
  if (d.options) {
    const low = d.options.map((o) => o.n.toLowerCase());
    if (new Set(low).size !== low.length) throw bad('Esa opción ya existe');
    // Solo se pueden quitar las opciones añadidas por el negocio
    const fixed = parse(pm.options, []).filter((o) => !o.cu).map((o) => o.n.toLowerCase());
    if (fixed.some((n) => !low.includes(n))) throw bad('Solo puedes quitar las opciones que añadiste tú');
    d.options = d.options.map((o) => (o.cu ? { n: o.n, on: o.on, cu: true } : { n: o.n, on: o.on }));
  }
  if (d.enabled === false) {
    const on = await prisma.paymentMethod.count({ where: { businessId: req.biz.id, enabled: true } });
    if (on <= 1 && pm.enabled) throw bad('Debe haber al menos un método de pago activo');
  }
  const up = await prisma.paymentMethod.update({ where: { id }, data: { enabled: d.enabled, options: d.options ? str(d.options) : undefined } });
  res.json(paymentOut(up));
}));

export default r;
