// server.js — Origo Backend (100% natif Node.js, zéro dépendance)
import { createServer }  from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';

import authRoutes    from './routes/auth.js';
import userRoutes    from './routes/users.js';
import clubRoutes    from './routes/clubs.js';
import msgRoutes     from './routes/messages.js';
import eventRoutes   from './routes/events.js';
import rankingRoutes from './routes/rankings.js';
import projectRoutes from './routes/projects.js';
import notifRoutes   from './routes/notifications.js';
import searchRoutes  from './routes/search.js';
import wilayaRoutes  from './routes/wilayas.js';
import jobRoutes     from './routes/jobs.js';
import feedRoutes    from './routes/feed.js';

// Charge .env sans dépendance externe
try {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^([^#=\s]+)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
} catch { /* .env optionnel */ }

const PORT    = process.env.PORT || 3000;
const ROUTERS = [
  authRoutes, userRoutes, clubRoutes, msgRoutes, eventRoutes,
  rankingRoutes, projectRoutes, notifRoutes, searchRoutes, wilayaRoutes, jobRoutes, feedRoutes,
];

const ALLOWED_ORIGINS = (process.env.FRONTEND_ORIGIN || process.env.CORS_ORIGIN ||
  'http://localhost:5500,http://127.0.0.1:5500,http://localhost:5000'
).split(',').map(o => o.trim());

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
};

const server = createServer((req, res) => {
  // ── CORS ──────────────────────────────────────────────────
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS[0]);
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const url = new URL(req.url, `http://localhost`);
  const path = url.pathname;

  // ── API Routes ────────────────────────────────────────────
  if (path.startsWith('/api/')) {
    for (const router of ROUTERS) {
      if (router.handle(req, res, path)) return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Route introuvable' }));
  }

  // ── Fichiers statiques (les pages HTML du frontend) ───────
  let filePath = join('../front', path === '/' ? 'login-page.html' : path);
  if (!existsSync(filePath)) filePath = '../front/login-page.html';
  if (existsSync(filePath)) {
    const ext  = extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    return res.end(readFileSync(filePath));
  }

  res.writeHead(404); res.end('Not found');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} déjà utilisé. Arrêtez l'autre processus :`);
    console.error(`   netstat -ano | findstr :${PORT}`);
    console.error(`   taskkill /PID <PID> /F`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => console.log(`✅ ODEJ backend → http://localhost:${PORT}`));
