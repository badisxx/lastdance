import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { json } from '../lib/utils.js';

const r = new Router();

// GET /api/rankings?period=all|year|month
r.get('/api/rankings', (req, res) => {
  const period = new URL(req.url, 'http://x').searchParams.get('period') || 'all';
  const cols = { all: 'points_total', year: 'points_year', month: 'points_month' };
  const col = cols[period] || cols.all;

  const rows = db.prepare(`
    SELECT id, nom, statut, role, COALESCE(${col}, 0) as points
    FROM users WHERE role = 'jeune'
    ORDER BY points DESC, nom ASC LIMIT 50
  `).all();

  // Exemples statiques si vide
  if (!rows.length) {
    return json(res, 200, [
      { id: 0, nom: 'Sami Aouad (Club Info)', points: 2880, statut: 'Démo' },
      { id: 0, nom: 'Lina Benaissa (Club Art)', points: 2540, statut: 'Démo' },
      { id: 0, nom: 'Karim Meziani (Club Sport)', points: 2210, statut: 'Démo' },
    ]);
  }
  json(res, 200, rows);
});

export default r;
