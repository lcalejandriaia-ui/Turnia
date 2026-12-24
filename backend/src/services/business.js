import { prisma, parse } from '../lib/db.js';
import { slugify } from '../lib/http.js';
import { defaultTemplates } from './templates.js';

export const DEFAULT_PAYMENTS = [
  { name: 'Efectivo en el local', enabled: true },
  { name: 'Tarjeta de crédito o débito', enabled: true },
  { name: 'Transferencia bancaria', enabled: true },
  { name: 'Billetera digital', enabled: true, options: [{ n: 'Zinli', on: true }, { n: 'Wally', on: true }, { n: 'Binance Pay', on: true }, { n: 'Pago móvil', on: true }, { n: 'PayPal', on: false }, { n: 'Otros', on: false }] },
  { name: 'Coordinar en el local', enabled: true },
  { name: 'Pasarela de pago', enabled: true, options: [{ n: 'Stripe', on: true }, { n: 'Mercado Pago', on: true }, { n: 'PayU', on: true }] },
];

export async function uniqueSlug(name) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await prisma.business.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;
  return slug;
}

// Crea un negocio nuevo con horario, métodos de pago y plantillas por defecto
export async function createBusiness(data, ownerId = null) {
  const slug = data.slug || (await uniqueSlug(data.name));
  return prisma.business.create({
    data: {
      ...data,
      slug,
      ownerId,
      hours: {
        create: Array.from({ length: 7 }, (_, i) => ({
          weekday: i,
          open: i < 6,
          opensAt: i === 5 ? '10:00' : '09:00',
          closesAt: i === 5 ? '15:00' : '18:00',
        })),
      },
      paymentMethods: {
        create: DEFAULT_PAYMENTS.map((p, i) => ({ name: p.name, enabled: p.enabled, options: JSON.stringify(p.options || []), position: i })),
      },
      templates: { create: defaultTemplates() },
    },
  });
}

// Forma pública del negocio (sin datos internos)
export function publicBusiness(b) {
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    tagline: b.tagline,
    description: b.description,
    tags: parse(b.tags, []),
    address: b.showLocation ? b.address : '',
    city: b.city,
    zone: b.zone,
    country: b.country,
    phone: b.phone,
    email: b.email,
    website: b.website,
    mapsUrl: b.showLocation ? b.mapsUrl : '',
    showLocation: b.showLocation,
    rating: b.rating,
    reviewCount: b.reviewCount,
    colors: [b.colorFrom, b.colorTo],
    artKind: b.artKind,
    images: parse(b.images, {}),
    amenities: parse(b.amenities, []),
    socials: parse(b.socials, {}),
    isOpen: b.isOpen,
    currency: b.currency,
  };
}

// Recalcula la nota media y el número de reseñas
export async function refreshRating(businessId) {
  const agg = await prisma.review.aggregate({ where: { businessId }, _avg: { stars: true }, _count: true });
  await prisma.business.update({
    where: { id: businessId },
    data: { rating: Math.round((agg._avg.stars || 0) * 10) / 10, reviewCount: agg._count },
  });
}
