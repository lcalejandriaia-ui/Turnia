import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import meRoutes from './routes/me.js';
import profileRoutes from './routes/biz/profile.js';
import catalogRoutes from './routes/biz/catalog.js';
import agendaRoutes from './routes/biz/agenda.js';
import messageRoutes from './routes/biz/messages.js';
import statsRoutes from './routes/biz/stats.js';
import integrationRoutes from './routes/biz/integrations.js';
import { requireAuth } from './middleware/auth.js';
import { HttpError } from './lib/http.js';
import { CURRENCIES } from './lib/money.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(','), credentials: true }));
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Turnia API' }));
  app.get('/api/currencies', (_req, res) => res.json(CURRENCIES));

  app.use('/api/auth', authRoutes);
  app.use('/api/businesses', publicRoutes);
  app.use('/api/me', meRoutes);

  const biz = express.Router();
  biz.use(requireAuth('business'));
  biz.use(profileRoutes, catalogRoutes, agendaRoutes, messageRoutes, statsRoutes, integrationRoutes);
  app.use('/api/biz', biz);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  // Errores: siempre JSON con un mensaje en español
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El archivo es demasiado grande' });
    console.error(err);
    res.status(500).json({ error: 'Ocurrió un error inesperado. Inténtalo de nuevo.' });
  });
  return app;
}
