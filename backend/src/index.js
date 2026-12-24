import 'dotenv/config';
import { createApp } from './app.js';
import { startScheduler } from './services/notify.js';

const port = Number(process.env.PORT || 4000);
createApp().listen(port, () => {
  console.log(`Turnia API escuchando en http://localhost:${port}`);
  startScheduler();
});
