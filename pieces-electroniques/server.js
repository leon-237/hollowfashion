import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './src/config.js';
import './src/db.js';
import { apiRouter } from './src/api.js';
import { adminRouter } from './src/admin.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

app.use('/api', apiRouter);
app.use('/api/admin', adminRouter);

app.use(
  express.static(path.join(here, 'public'), {
    maxAge: '1h',
    index: 'index.html',
  })
);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Route introuvable.' }));

// Gestion centralisée des erreurs : messages métier explicites, détails techniques masqués.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Requête JSON invalide.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Requête trop volumineuse.' });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Erreur interne. Réessayez plus tard.' });
});

app.listen(config.port, () => {
  console.log(`${config.shopName} démarré sur http://localhost:${config.port}`);
});
