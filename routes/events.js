import { Router } from '../lib/router.js';
import db          from '../db/database.js';
import { auth, parseBody, json } from '../lib/utils.js';
import { notifyMatchingUsers, awardPoints } from '../lib/notify.js';

const r = new Router();

r.get('/api/events', (req, res) => {
  const club_id = new URL(req.url, 'http://x').searchParams.get('club_id');
  const sql = club_id
    ? 'SELECT e.*,c.nom as club_nom FROM events e JOIN clubs c ON c.id=e.club_id WHERE e.club_id=? ORDER BY e.date'
    : 'SELECT e.*,c.nom as club_nom FROM events e JOIN clubs c ON c.id=e.club_id ORDER BY e.date LIMIT 20';
  const rows = db.prepare(sql).all(...(club_id ? [club_id] : []));
  json(res, 200, rows);
});

r.post('/api/events', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { club_id, titre, date, lieu, description, themes } = await parseBody(req);
  if (!club_id || !titre) return json(res, 400, { error: 'club_id et titre requis' });

  const th = themes ? JSON.stringify(themes) : '[]';
  const ev = db.prepare(
    'INSERT INTO events (club_id,titre,description,date,lieu,themes) VALUES (?,?,?,?,?,?) RETURNING *'
  ).get(club_id, titre, description || '', date, lieu, th);

  const themeArr = typeof themes === 'string' ? JSON.parse(th) : (themes || []);
  notifyMatchingUsers({
    type: 'event_match',
    themes: themeArr,
    titre: `Événement : ${titre}`,
    contenu: `${description || ''} — ${date || ''} à ${lieu || ''}. Cet événement correspond à vos intérêts !`,
    meta: { event_id: ev.id, club_id },
  });

  json(res, 201, ev);
});

// POST /api/events/:id/join — participer à un événement
r.post('/api/events/:id/join', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  try {
    db.prepare('INSERT INTO event_participants (user_id, event_id) VALUES (?,?)').run(me.id, req.params.id);
    awardPoints(me.id, 30, 'Participation événement');
    json(res, 200, { ok: true });
  } catch {
    json(res, 409, { error: 'Déjà inscrit à cet événement' });
  }
});

export default r;
