// Datos de ejemplo de Turnia (los mismos del prototipo)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createBusiness } from '../src/services/business.js';
import { isoDate, addDays, today } from '../src/lib/time.js';

const prisma = new PrismaClient();

const SV = [
  { k: 1, c: 'Cabello', n: 'Corte y peinado', d: 45, p: 35, b: 10 },
  { k: 2, c: 'Cabello', n: 'Color completo', d: 120, p: 90, b: 15 },
  { k: 3, c: 'Cabello', n: 'Balayage', d: 150, p: 140, b: 15 },
  { k: 4, c: 'Uñas', n: 'Manicura semipermanente', d: 60, p: 30, b: 10 },
  { k: 5, c: 'Uñas', n: 'Pedicura spa', d: 60, p: 38, b: 10 },
  { k: 6, c: 'Facial', n: 'Limpieza profunda', d: 60, p: 55, b: 10 },
  { k: 7, c: 'Facial', n: 'Hidratación luminosa', d: 45, p: 48, b: 5, pct: 15, note: 'Promo de temporada' },
  { k: 8, c: 'Barbería', n: 'Corte de barba', d: 30, p: 20, b: 5 },
  { k: 9, c: 'Barbería', n: 'Corte y barba', d: 60, p: 38, b: 10 },
  { k: 10, c: 'Masajes', n: 'Masaje relajante', d: 60, p: 60, b: 10 },
  { k: 11, c: 'Masajes', n: 'Masaje descontracturante', d: 45, p: 50, b: 10 },
  { k: 12, c: 'Facial', n: 'Valoración facial', d: 30, p: 0, b: 5, ds: 'Diagnóstico de piel sin costo' },
  // Clínicas y consultorios (st: solo esos profesionales lo realizan)
  { k: 13, c: 'Odontología', n: 'Limpieza dental', d: 45, p: 40, b: 10 },
  { k: 14, c: 'Odontología', n: 'Consulta odontológica', d: 30, p: 25, b: 5 },
  { k: 15, c: 'Odontología', n: 'Blanqueamiento dental', d: 60, p: 120, b: 10, pct: 20, note: 'Mes de la sonrisa' },
  { k: 16, c: 'Odontología', n: 'Control de ortodoncia', d: 30, p: 30, b: 5, st: ['Dr. Iván Correa'] },
  { k: 17, c: 'Medicina general', n: 'Consulta de medicina general', d: 30, p: 35, b: 5, st: ['Dr. Andrés Salinas'] },
  { k: 18, c: 'Medicina general', n: 'Chequeo preventivo', d: 45, p: 60, b: 10, st: ['Dr. Andrés Salinas'] },
  { k: 19, c: 'Medicina general', n: 'Certificado médico', d: 30, p: 20, b: 5, st: ['Dr. Andrés Salinas'] },
  { k: 20, c: 'Fisioterapia', n: 'Sesión de fisioterapia', d: 60, p: 45, b: 10 },
  { k: 21, c: 'Fisioterapia', n: 'Rehabilitación deportiva', d: 60, p: 55, b: 10, st: ['Lic. Ana Beltrán'] },
  { k: 22, c: 'Fisioterapia', n: 'Valoración fisioterapéutica', d: 30, p: 0, b: 5, ds: 'Primera evaluación sin costo' },
  { k: 23, c: 'Pediatría', n: 'Consulta pediátrica', d: 30, p: 40, b: 5, st: ['Dra. Laura Pinto'] },
  { k: 24, c: 'Psicología', n: 'Sesión de psicología', d: 60, p: 50, b: 10 },
  { k: 25, c: 'Dermatología', n: 'Consulta dermatológica', d: 30, p: 55, b: 5, st: ['Dra. Clara Ruiz'] },
  { k: 26, c: 'Nutrición', n: 'Consulta de nutrición', d: 45, p: 40, b: 10 },
];

const BZ = [
  { n: 'Atelier Lumen', t: 'Cabello, uñas y facial', tg: ['Cabello', 'Uñas', 'Facial'], r: 4.9, rv: 312, a: 'Calle Mayor 24, Centro', z: 'Centro', g: ['#0A8CA0', '#085E73'], k: 2, sv: [1, 2, 3, 4, 5, 6, 7, 12] },
  { n: 'Studio Brisa', t: 'Cabello y color', tg: ['Cabello'], r: 4.8, rv: 186, a: 'Av. del Mar 8', z: 'Mar', g: ['#6D5BF5', '#2C1F9B'], k: 0, sv: [1, 2, 3] },
  { n: 'Nácar Nails Spa', t: 'Uñas y spa', tg: ['Uñas'], r: 4.7, rv: 274, a: 'Plaza Nueva 3', z: 'Centro', g: ['#E0455F', '#B02347'], k: 1, sv: [4, 5] },
  { n: 'Barbería Norte', t: 'Barbería', tg: ['Barbería'], r: 4.9, rv: 540, a: 'Calle Norte 51', z: 'Norte', g: ['#1F9D55', '#146B3A'], k: 3, sv: [1, 8, 9] },
  { n: 'Casa Zen', t: 'Masajes y facial', tg: ['Masajes', 'Facial'], r: 4.8, rv: 229, a: 'Paseo del Río 17', z: 'Río', g: ['#5B6CE8', '#3A2BB8'], k: 2, sv: [10, 11, 6, 7] },
  { n: 'Glow Skin Lab', t: 'Cuidado facial', tg: ['Facial'], r: 4.8, rv: 143, a: 'Calle Olivos 12', z: 'Centro', g: ['#D9631F', '#A8430F'], k: 2, sv: [6, 7] },
  { n: 'Pelo & Co', t: 'Cabello', tg: ['Cabello'], r: 4.6, rv: 97, a: 'Calle Sol 9', z: 'Sur', g: ['#7B5CF0', '#4B33B8'], k: 0, sv: [1, 2, 3] },
  { n: 'Zafiro Nails', t: 'Uñas', tg: ['Uñas'], r: 4.7, rv: 121, a: 'Av. Central 140', z: 'Centro', g: ['#2D7FE0', '#1A4FA8'], k: 1, sv: [4, 5] },
  // Clínicas y consultorios: cualquier negocio que trabaje con citas
  { n: 'Sonrisa Dental', t: 'Clínica odontológica', tg: ['Odontología'], r: 4.9, rv: 208, a: 'Av. Libertad 77', z: 'Norte', g: ['#1E88E5', '#0D5AA7'], k: 5, sv: [14, 13, 15, 16],
    staff: [{ name: 'Dra. Paula Méndez', role: 'Odontóloga' }, { name: 'Dr. Iván Correa', role: 'Ortodoncista' }] },
  { n: 'Clínica Vitalia', t: 'Medicina general, pediatría y dermatología', tg: ['Medicina general', 'Pediatría', 'Dermatología'], r: 4.8, rv: 356, a: 'Calle Salud 15', z: 'Centro', g: ['#0F9D8F', '#0A6B62'], k: 4, sv: [17, 18, 19, 23, 25],
    staff: [{ name: 'Dr. Andrés Salinas', role: 'Médico general' }, { name: 'Dra. Laura Pinto', role: 'Pediatra' }, { name: 'Dra. Clara Ruiz', role: 'Dermatóloga' }] },
  { n: 'FisioActiva', t: 'Fisioterapia y rehabilitación', tg: ['Fisioterapia'], r: 4.9, rv: 167, a: 'Paseo del Río 40', z: 'Río', g: ['#E07B39', '#B4531A'], k: 6, sv: [22, 20, 21],
    staff: [{ name: 'Lic. Tomás Vera', role: 'Fisioterapeuta' }, { name: 'Lic. Ana Beltrán', role: 'Fisioterapia deportiva' }] },
  { n: 'Consultorio Mente Clara', t: 'Psicología', tg: ['Psicología'], r: 5.0, rv: 89, a: 'Calle Olivos 30', z: 'Centro', g: ['#8E5BD8', '#5B2FA0'], k: 7, sv: [24],
    staff: [{ name: 'Psic. Marina Soler', role: 'Psicóloga clínica' }, { name: 'Psic. Jorge Ibáñez', role: 'Psicólogo infantil' }] },
  { n: 'Centro Nutrivida', t: 'Nutrición', tg: ['Nutrición'], r: 4.7, rv: 74, a: 'Av. del Mar 22', z: 'Mar', g: ['#43A047', '#2E7031'], k: 8, sv: [26],
    staff: [{ name: 'Nut. Diego Arce', role: 'Nutricionista' }] },
];

const STAFF_MAIN = [
  { name: 'Valeria Ortiz', role: 'Estilista' },
  { name: 'Mateo Ríos', role: 'Uñas y facial' },
  { name: 'Camila Duarte', role: 'Colorista' },
];
const STAFF_OTHER = [
  [{ name: 'Lucía Prado', role: 'Especialista' }, { name: 'Tomás Vidal', role: 'Especialista' }],
  [{ name: 'Andrés Soto', role: 'Barbero' }, { name: 'Sara Núñez', role: 'Terapeuta' }],
];

const CL = [
  ['Lucía Fernández', '1012345678', 'lucia.f@correo.com', '3001112233'],
  ['Andrea Molina', '1023456789', 'andrea.m@correo.com', '3002223344'],
  ['Paula Vega', '1034567890', 'paula.v@correo.com', '3003334455'],
  ['Diego Sánchez', '1045678901', 'diego.s@correo.com', '3004445566'],
  ['Sofía Reyes', '1056789012', 'sofia.r@correo.com', '3005556677'],
  ['Marta Gil', '1067890123', 'marta.g@correo.com', '3006667788'],
  ['Elena Castro', '1078901234', 'elena.c@correo.com', '3007778899'],
  ['Julián Pardo', '1089012345', 'julian.p@correo.com', '3008889900'],
  ['Irene Lara', '1090123456', 'irene.l@correo.com', '3009990011'],
  ['Alex Rivera', '1001234567', 'alex.r@correo.com', '3000001122'],
];

const TXS = {
  5: ['Excelente atención, salí feliz.', 'Todo perfecto, muy recomendado.'],
  4: ['Muy buen servicio, volveré pronto.', 'Gran resultado, aunque esperé un poco.'],
  3: ['Servicio correcto, pero esperaba más.', 'Buen resultado, la atención fue regular.'],
  2: ['No quedé conforme con el resultado.'],
  1: ['Mala experiencia: tardaron mucho y no cumplieron lo acordado.'],
};
const SS = [5, 5, 4, 3, 5, 2, 4, 5, 1, 3, 5, 4];
const PMS = ['Tarjeta de crédito o débito', 'Efectivo en el local', 'Transferencia bancaria'];

const at = (date, h) => {
  const H = Math.floor(h), M = Math.round((h - H) * 60);
  return new Date(`${date}T${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}:00`);
};

// Busca un día laborable (lunes a viernes) a partir de hoy
function nextWeekday(from, dir = 1) {
  let d = from;
  for (let i = 0; i < 7; i++) {
    const w = (new Date(`${d}T00:00:00`).getDay() + 6) % 7;
    if (w < 5) return d;
    d = addDays(d, dir);
  }
  return d;
}

async function main() {
  console.log('Limpiando base de datos…');
  for (const m of ['messageLog', 'messageTemplate', 'review', 'appointmentPhoto', 'appointment', 'booking', 'client', 'serviceStaff', 'service', 'category', 'addOn', 'staff', 'paymentMethod', 'businessHour', 'business', 'otpCode', 'user']) {
    await prisma[m].deleteMany();
  }

  const pass = await bcrypt.hash('Turnia2026', 10);
  const owner = await prisma.user.create({ data: { email: 'negocio@turnia.app', name: 'Atelier Lumen', passwordHash: pass, role: 'business', verified: true } });
  const alex = await prisma.user.create({ data: { email: 'alex.r@correo.com', name: 'Alex Rivera', passwordHash: pass, role: 'client', verified: true, phone: '3000001122' } });

  const created = [];
  for (let i = 0; i < BZ.length; i++) {
    const z = BZ[i];
    const b = await createBusiness(
      {
        name: z.n,
        tagline: z.t,
        tags: JSON.stringify(z.tg),
        address: z.a,
        zone: z.z,
        city: 'Madrid',
        country: 'España',
        rating: z.r,
        reviewCount: z.rv,
        colorFrom: z.g[0],
        colorTo: z.g[1],
        artKind: z.k,
        phone: '+34 600 123 456',
        ...(i === 0
          ? {
              description: 'Salón de belleza integral en el centro de la ciudad. Cabello, uñas y cuidado facial con un equipo especializado y productos de calidad.',
              email: 'hola@atelierlumen.com',
              website: 'atelierlumen.com',
              amenities: JSON.stringify(['Wi-Fi', 'Aire acondicionado']),
              socials: JSON.stringify({ ig: '@atelierlumen' }),
            }
          : {}),
      },
      i === 0 ? owner.id : null,
    );
    const staffDefs = i === 0 ? STAFF_MAIN : z.staff || STAFF_OTHER[i % 2];
    const staff = [];
    for (const s of staffDefs) staff.push(await prisma.staff.create({ data: { ...s, businessId: b.id } }));
    const cats = {};
    const svcs = {};
    for (const k of z.sv) {
      const s = SV.find((x) => x.k === k);
      if (!cats[s.c]) cats[s.c] = await prisma.category.create({ data: { businessId: b.id, name: s.c } });
      svcs[k] = await prisma.service.create({
        data: {
          businessId: b.id,
          categoryId: cats[s.c].id,
          name: s.n,
          description: s.ds || '',
          durationMin: s.d,
          bufferMin: s.b,
          price: s.p,
          discountPct: s.pct || null,
          discountNote: s.note || '',
          staff: { create: staff.filter((x) => !s.st || s.st.includes(x.name)).map((x) => ({ staffId: x.id })) },
        },
      });
    }
    if (i === 0) {
      for (const [name, price] of [['Mascarilla nutritiva', 8], ['Masaje de cuero cabelludo', 10], ['Diseño de uñas', 12]]) {
        await prisma.addOn.create({ data: { businessId: b.id, name, price } });
      }
    }
    created.push({ b, staff, svcs });
  }

  // Clientes y citas de Atelier Lumen
  const { b: main, staff, svcs } = created[0];
  const clients = [];
  for (const [n, c, e, t] of CL) {
    clients.push(
      await prisma.client.create({ data: { businessId: main.id, name: n, docId: c, email: e, phone: t, userId: e === alex.email ? alex.id : null } }),
    );
  }
  const byName = (n) => clients.find((c) => c.name === n);
  const svcByName = (n) => Object.values(svcs).find((s) => s.name === n);

  const day = nextWeekday(today());
  const todayAppts = [
    [0, 9, 'Lucía Fernández', 'Corte y peinado', 'pagada', 'Tarjeta de crédito o débito'],
    [0, 10.5, 'Andrea Molina', 'Color completo', 'proceso'],
    [0, 14, 'Paula Vega', 'Manicura semipermanente', 'confirmada'],
    [1, 9.5, 'Diego Sánchez', 'Limpieza profunda', 'pagada', 'Efectivo en el local'],
    [1, 11.5, 'Sofía Reyes', 'Hidratación luminosa', 'confirmada'],
    [1, 15, 'Marta Gil', 'Pedicura spa', 'cancelada'],
    [2, 9, 'Elena Castro', 'Balayage', 'pagada', 'Transferencia bancaria'],
    [2, 12.5, 'Julián Pardo', 'Corte y peinado', 'noshow', 'Sin pago'],
    [2, 16, 'Irene Lara', 'Manicura semipermanente', 'confirmada'],
  ];
  for (const [s, h, cl, sv, st, pm] of todayAppts) {
    const svc = svcByName(sv);
    await prisma.appointment.create({
      data: { businessId: main.id, clientId: byName(cl).id, staffId: staff[s].id, serviceId: svc.id, serviceName: svc.name, startAt: at(day, h), durationMin: svc.durationMin, price: svc.price, status: st, paymentMethod: pm || null },
    });
  }

  // Reserva próxima de Alex (cliente demo)
  const next = addDays(today(), 1); // mañana: día de ejemplo con 50 citas desde las 6:00
  const mani = svcByName('Manicura semipermanente');
  await prisma.booking.create({
    data: {
      businessId: main.id,
      clientId: byName('Alex Rivera').id,
      total: mani.price,
      paymentMethod: 'Efectivo en el local',
      appointments: {
        create: [{ businessId: main.id, clientId: byName('Alex Rivera').id, staffId: staff[1].id, serviceId: mani.id, serviceName: mani.name, startAt: at(next, 16), durationMin: 60, price: mani.price, paymentMethod: 'Efectivo en el local' }],
      },
    },
  });

  // Historial: 40 días hacia atrás
  const pool = [1, 2, 3, 4, 5, 6, 7], short = [1, 4, 5, 6, 7];
  let k = 0;
  const past = [];
  for (let d = -1; d >= -40; d--) {
    const date = addDays(today(), d);
    const n = 2 + (-d % 2);
    for (let j = 0; j < n; j++, k++) {
      const P = j === 2 ? short : pool;
      const svc = svcs[P[(k * 3 + j) % P.length]];
      const c = clients[(k + j * 3) % 10];
      const st = k % 11 === 5 ? 'noshow' : k % 9 === 4 ? 'cancelada' : 'pagada';
      const isAlex = c.name === 'Alex Rivera';
      const data = {
        businessId: main.id,
        clientId: c.id,
        staffId: staff[(k + j) % 3].id,
        serviceId: svc.id,
        serviceName: svc.name,
        startAt: at(date, 9 + j * 3.5),
        durationMin: svc.durationMin,
        price: svc.price,
        status: st,
        paymentMethod: st === 'pagada' ? PMS[k % 3] : st === 'noshow' ? 'Sin pago' : null,
      };
      const a = isAlex
        ? (await prisma.booking.create({ data: { businessId: main.id, clientId: c.id, total: svc.price, paymentMethod: data.paymentMethod || 'Efectivo en el local', appointments: { create: [data] } }, include: { appointments: true } })).appointments[0]
        : await prisma.appointment.create({ data });
      past.push(a);
    }
  }

  // v6: clientes nuevos y exclientes
  const NN = ['Ana Gómez', 'Carlos Díaz', 'María Torres', 'José Herrera', 'Laura Medina', 'Pedro Castillo', 'Carmen Rojas', 'Luis Morales', 'Rosa Vargas', 'Jorge Flores', 'Isabel Ramírez', 'Miguel Pérez', 'Teresa López', 'Raúl Martínez', 'Patricia Núñez', 'Hugo Salazar', 'Natalia Ortega', 'Óscar Delgado', 'Gabriela Ríos', 'Tomás Aguilar'];
  const EX = ['Verónica Campos', 'Ricardo Fuentes', 'Daniela Paredes', 'Esteban Lozano', 'Silvia Navarro', 'Fernando Guerra'];
  const slug = (n) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '.');
  let ci = 0;
  for (const n of [...NN, ...EX]) {
    clients.push(await prisma.client.create({ data: { businessId: main.id, name: n, docId: String(1110000000 + ci * 7919), email: slug(n) + '@correo.com', phone: '300' + String(1000000 + ci * 48271).slice(0, 7) } }));
    ci++;
  }

  // v6: el día siguiente con 50 citas desde las 6:00 (49 + la reserva de Alex)
  {
    const S = [1, 12, 7, 4, 1, 12, 6, 7, 1, 5];
    const cur = Object.fromEntries(staff.map((x) => [x.id, 6]));
    const busy = [{ staffId: staff[1].id, t: 16, d: 1 }];
    const poolC = [...NN, ...CL.slice(0, 9).map((c) => c[0])];
    for (let n = 0, guard = 0; n < 49 && guard < 400; guard++) {
      const sid = staff.map((x) => x.id).reduce((a, b) => (cur[b] < cur[a] ? b : a));
      const svc = svcs[S[n % S.length]], d = svc.durationMin / 60, t = cur[sid];
      if (t + d > 21) break;
      if (busy.some((x) => x.staffId === sid && t < x.t + x.d && x.t < t + d)) { cur[sid] += 0.25; continue; }
      await prisma.appointment.create({
        data: { businessId: main.id, clientId: byName(poolC[n % poolC.length]).id, staffId: sid, serviceId: svc.id, serviceName: svc.name, startAt: at(next, t), durationMin: svc.durationMin, price: svc.price, status: n % 9 === 4 ? 'proceso' : 'confirmada', paymentMethod: n % 4 === 0 ? 'Efectivo en el local' : null },
      });
      cur[sid] = t + d;
      n++;
    }
  }

  // v6: visitas antiguas de clientes que no han vuelto (para "Clientes más recurrentes")
  const OLD = [['Verónica Campos', [-48, -95, -140]], ['Ricardo Fuentes', [-72]], ['Daniela Paredes', [-35, -66, -101, -130, -170]], ['Esteban Lozano', [-120, -155]], ['Silvia Navarro', [-41]], ['Fernando Guerra', [-88, -118]], ['Ana Gómez', [-60, -90]], ['Carlos Díaz', [-75]]];
  const OS = [1, 4, 6, 7, 5, 12, 2];
  for (let j = 0; j < OLD.length; j++) {
    const [n, ds] = OLD[j];
    for (let q = 0; q < ds.length; q++) {
      const svc = svcs[OS[(j + q) % OS.length]];
      await prisma.appointment.create({
        data: { businessId: main.id, clientId: byName(n).id, staffId: staff[(j + q) % 3].id, serviceId: svc.id, serviceName: svc.name, startAt: at(addDays(today(), ds[q]), 10 + ((j + q) % 6)), durationMin: svc.durationMin, price: svc.price, status: 'pagada', paymentMethod: PMS[(j + q) % 3] },
      });
    }
  }

  // v6: profesional eliminado de ejemplo, con motivo, historial y reseñas
  {
    const bruno = await prisma.staff.create({ data: { businessId: main.id, name: 'Bruno Peña', role: 'Estilista', deleted: true, deletedReason: 'Renunció para abrir su propio estudio de peluquería.', deletedAt: new Date(Date.now() - 20 * 864e5) } });
    const BR = [[-22, 1, 5, 'Me encantó el corte, muy detallista.'], [-24, 2, 4, 'Buen color, aunque tardó un poco.'], [-26, 1, 5, 'Excelente, siempre puntual.'], [-28, 4, 3, 'Correcto, pero esperaba más cuidado en los detalles.'], [-31, 1, 5, 'El mejor corte que me han hecho.'], [-33, 2, 4, 'Muy profesional y amable.'], [-36, 1, 2, 'Llegó tarde y el corte quedó disparejo.'], [-38, 3, 5, 'Resultado espectacular con el balayage.'], [-39, 1, 4, 'Buen servicio, volvería.']];
    for (let q = 0; q < BR.length; q++) {
      const [dy, k2, stars, comment] = BR[q];
      const svc = svcs[k2], c = clients[(q * 3) % 9];
      const a = await prisma.appointment.create({ data: { businessId: main.id, clientId: c.id, staffId: bruno.id, serviceId: svc.id, serviceName: svc.name, startAt: at(addDays(today(), dy), 9 + (q % 4) * 2), durationMin: svc.durationMin, price: svc.price, status: 'pagada', paymentMethod: PMS[q % 3] } });
      await prisma.review.create({ data: { businessId: main.id, appointmentId: a.id, clientId: c.id, staffId: bruno.id, serviceName: svc.name, stars, comment, createdAt: a.startAt } });
    }
    const cp = svcs[1];
    for (const [dy, st] of [[-23, 'pagada'], [-29, 'noshow']]) {
      await prisma.appointment.create({ data: { businessId: main.id, clientId: clients[2].id, staffId: bruno.id, serviceId: cp.id, serviceName: cp.name, startAt: at(addDays(today(), dy), 15), durationMin: cp.durationMin, price: cp.price, status: st, paymentMethod: st === 'pagada' ? PMS[0] : 'Sin pago' } });
    }
  }

  // Calificaciones (dejamos sin calificar las de Alex para que pueda probarlo)
  let i = 0;
  for (const a of past.filter((x) => x.status === 'pagada' && x.id % 2 === 0)) {
    if (a.clientId === byName('Alex Rivera').id) continue;
    const s = SS[i % 12];
    await prisma.review.create({ data: { businessId: main.id, appointmentId: a.id, clientId: a.clientId, staffId: a.staffId, serviceName: a.serviceName, stars: s, comment: TXS[s][i % TXS[s].length], createdAt: a.startAt } });
    i++;
  }

  // Reseñas de ejemplo para los demás negocios
  const REV = [['Camila R.', 5, 'Atención cálida y puntual. Volveré pronto.', 'Corte y peinado'], ['Andrés M.', 5, 'Muy buen servicio y ambiente agradable.', 'Servicio completo'], ['Valentina P.', 4, 'Todo bien, el local es muy cómodo.', 'Manicura']];
  for (const [ix, { b, staff: st, svcs: sv2 }] of created.slice(1).entries()) {
    if (!st.length) continue;
    for (const [n, s, tx, sv0] of REV) {
      const sv = ix >= 7 ? Object.values(sv2)[0].name : sv0;
      const c = await prisma.client.create({ data: { businessId: b.id, name: n } });
      await prisma.review.create({ data: { businessId: b.id, clientId: c.id, staffId: st[0].id, serviceName: sv, stars: s, comment: tx, createdAt: new Date(Date.now() - 864e5 * (3 + Math.random() * 20)) } });
    }
  }

  console.log(`Listo. ${created.length} negocios, ${clients.length} clientes, ${past.length + todayAppts.length + 1} citas.`);
  console.log('Cuenta de negocio: negocio@turnia.app / Turnia2026');
  console.log('Cuenta de cliente: alex.r@correo.com / Turnia2026');
  console.log(`Agenda de ejemplo del día: ${isoDate(at(day, 9))}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
