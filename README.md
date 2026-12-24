# Turnia

Aplicación para agendar citas y enviar recordatorios por WhatsApp, SMS y correo electrónico.
Proyecto completo con **frontend en React** y **backend en Node.js** en carpetas separadas.

```
Turnia/
├── backend/    API REST (Node.js, Express, Prisma, SQLite)
└── frontend/   Aplicación web (React 18, Vite, Tailwind CSS, React Router)
```

## Requisitos

- Node.js 18 o superior (recomendado 20 o 22)
- npm

## Puesta en marcha

### 1. Backend

```bash
cd backend
cp .env.example .env        # ajusta JWT_SECRET y, si quieres, SMTP y Twilio
npm install
npm run setup               # crea la base de datos SQLite y carga datos de ejemplo
npm run dev                 # http://localhost:4000
```

### 2. Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

En desarrollo, Vite redirige `/api` al backend en el puerto 4000.

> **Importante:** el backend y el frontend deben estar corriendo a la vez. Si en el inicio no aparecen las tarjetas de negocios ni "Negocios destacados", o no puedes iniciar sesión, el backend no está en marcha (revisa la terminal del paso 1).

Los datos de ejemplo son relativos a la fecha en que se cargan: el día siguiente siempre tiene 50 citas desde las 6:00. Si pasan días, vuelve a cargarlos con `npm run db:reset` dentro de `backend`. Si cambias `prisma/schema.prisma`, usa `npm run setup`.

### Cuentas de prueba

| Tipo     | Correo               | Contraseña  |
|----------|----------------------|-------------|
| Negocio  | negocio@turnia.app   | Turnia2026  |
| Cliente  | alex.r@correo.com    | Turnia2026  |

Para volver a los datos de ejemplo: `npm run db:reset` dentro de `backend`.

## Qué incluye

**Clientes**
- Inicio con buscador (servicio, zona, fecha y franja horaria) y negocios destacados por categoría
- Resultados con el primer horario libre de cada negocio
- Ficha del negocio: servicios por categoría, ofertas, equipo, horario, redes, calificaciones y ubicación
- Reserva en 3 pasos: varios servicios seguidos, profesional por servicio o "cualquiera", extras, fecha y hora con disponibilidad real, método de pago, reserva como invitado
- Registro con código de verificación por correo (OTP), inicio de sesión, cambio de contraseña
- Mi cuenta: próximas citas (reagendar y cancelar), historial, calificar citas, perfil con foto y redes

**Negocios** (`/negocio`)
- Mi panel: agenda del día por profesional con arrastrar y soltar, indicadores (ingresos, ocupación, completadas, no-shows) con detalle y filtros, abrir o cerrar reservas en línea
- Citas: nueva reserva para clientes sin cita, cambio de estado, mover o cambiar la reserva con aviso al cliente, cancelar, fotos del tratamiento (antes, durante, después, seguimiento)
- Estadísticas de 7, 30 o 90 días por día, servicio, profesional y método de pago
- Catálogo y equipo: categorías, servicios (duración, descanso, precio, oferta, profesionales, visible en línea), extras y profesionales, con deshacer
- Profesionales con su historial y nota media
- Clientes: mosaico o lista, búsqueda, eliminados y restaurar, ficha con historial, fotos y datos editables
- Calificaciones con alertas de 3 estrellas o menos y opciones de visibilidad pública
- Mensajes: canales (correo, SMS, WhatsApp), antelación del recordatorio, plantillas por tipo y canal con variables, emojis, formato, diseños de correo y de WhatsApp, color del correo, vista previa, envío de prueba e historial
- Perfil público (datos, ubicación, Google Maps, redes, horario, comodidades, fotos) y configuración (moneda y métodos de pago)

## Envío de mensajes

El backend envía de verdad si configuras los proveedores en `backend/.env`:

- **Correo**: cualquier servidor SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`...).
- **SMS y WhatsApp**: Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`).

Sin credenciales, los mensajes se registran en el historial como "simulado" y se muestran en la consola.
En desarrollo, el código de verificación del registro aparece también en pantalla.

Los recordatorios se programan al reservar y un proceso interno los envía cada 5 minutos cuando llega su fecha.

## API (resumen)

| Método y ruta | Descripción |
|---|---|
| `POST /api/auth/register`, `/verify`, `/login`, `/resend` | Registro con OTP e inicio de sesión |
| `GET/PATCH /api/auth/me`, `POST /api/auth/change-password` | Perfil y contraseña |
| `GET /api/businesses?q&zone&date&period&category` | Búsqueda de negocios |
| `GET /api/businesses/:slug` | Ficha pública |
| `POST /api/businesses/:slug/availability` y `/availability/days` | Horarios libres |
| `POST /api/businesses/:slug/bookings` | Crear reserva (con o sin sesión) |
| `GET /api/me/bookings`, `POST /api/me/bookings/:id/cancel`, `/reschedule`, `POST /api/me/reviews` | Cuenta del cliente |
| `GET /api/biz/agenda?date`, `/agenda/month`, `/slots`, `/stats` | Agenda y métricas |
| `/api/biz/appointments`, `/clients`, `/catalog`, `/services`, `/categories`, `/staff`, `/addons` | Gestión del negocio |
| `/api/biz/messages`, `/messages/templates/:type/:channel`, `/messages/log`, `/reviews` | Mensajes y calificaciones |
| `/api/biz/profile`, `/profile/images`, `/open`, `/settings` | Perfil y configuración |

Todas las rutas `/api/biz` y `/api/me` requieren el encabezado `Authorization: Bearer <token>`.

## Producción

- Base de datos: cambia `provider = "sqlite"` por `"postgresql"` en `backend/prisma/schema.prisma` y ajusta `DATABASE_URL`.
- Frontend: `npm run build` genera `frontend/dist`. Si el backend está en otro dominio, define `VITE_API_URL` y añade ese dominio a `CLIENT_URL` en el backend.
- Usa un `JWT_SECRET` largo y aleatorio y configura `TZ` con la zona horaria del negocio.
- Las fotos se guardan comprimidas dentro de la base de datos; para mucho volumen conviene moverlas a un almacenamiento de archivos (S3, Cloudinary...).
