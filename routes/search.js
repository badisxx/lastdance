import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { json } from '../lib/utils.js';

const r = new Router();

// GET /api/search?q=
r.get('/api/search', (req, res) => {
  const q = (new URL(req.url, 'http://x').searchParams.get('q') || '').trim();
  if (!q) return json(res, 200, { clubs: [], events: [], jobs: [], themes: [] });

  const like = `%${q}%`;
  const clubs = db.prepare(
    'SELECT id,nom,description,wilaya,membres FROM clubs WHERE nom LIKE ? OR description LIKE ? OR wilaya LIKE ? LIMIT 10'
  ).all(like, like, like);

  const events = db.prepare(
    `SELECT e.*, c.nom as club_nom FROM events e JOIN clubs c ON c.id=e.club_id
     WHERE e.titre LIKE ? OR e.description LIKE ? OR e.lieu LIKE ? LIMIT 10`
  ).all(like, like, like);

  const jobs = db.prepare(
    'SELECT * FROM job_offers WHERE titre LIKE ? OR description LIKE ? OR entreprise LIKE ? LIMIT 10'
  ).all(like, like, like);

  const themes = db.prepare(
    'SELECT * FROM search_items WHERE type=\'theme\' AND (label LIKE ? OR keywords LIKE ?) LIMIT 5'
  ).all(like, like);

  const catalog = db.prepare(
    'SELECT * FROM search_items WHERE label LIKE ? OR keywords LIKE ? LIMIT 10'
  ).all(like, like);

  json(res, 200, { clubs, events, jobs, themes, catalog, query: q });
});

export default r;
