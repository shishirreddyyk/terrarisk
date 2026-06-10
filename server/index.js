// Local development and self-hosting server.
//
// Vercel serves api/earthquakes.js as a serverless function automatically. For
// local `npm run dev` (and for self-hosting outside Vercel), this Express app
// mounts the exact same handler at /api/earthquakes and, in production, serves
// the built static client. Reusing one handler keeps dev and prod identical.

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import earthquakes from '../api/earthquakes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8787;

const app = express();

// The handler reads req.query and writes via res.status().json(), both of which
// Express supports, so it drops in unchanged.
app.get('/api/earthquakes', (req, res) => earthquakes(req, res));

// Serve the production build when it exists (npm run build && npm start).
const distDir = path.join(__dirname, '..', 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`TerraRisk API listening on http://localhost:${PORT}`);
});
