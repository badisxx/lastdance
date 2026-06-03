// routes/clubs.js
import { Router } from '../lib/router.js';
import db          from '../db/database.js';
import { auth, parseBody, json } from '../lib/utils.js';

const r = new Router();

// GET /api/clubs?q=search&wilaya=16
r.get('/api/clubs', (req, res) => {
  const url   = new URL(req.url, 'http://x');
  const q     = url.searchParams.get('q') || '';
  const wilaya = url.searchParams.get('wilaya') || '';

  let sql = 'SELECT id,nom,description,wilaya,directeur,membres FROM clubs WHERE 1=1';
  const params = [];
  if (q)      { sql += ' AND (nom LIKE ? OR description LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  if (wilaya) { sql += ' AND wilaya LIKE ?'; params.push(`%${wilaya}%`); }
  sql += ' ORDER BY membres DESC';

  json(res, 200, db.prepare(sql).all(...params));
});

// GET /api/clubs/mine — clubs dont l'utilisateur est propriétaire
r.get('/api/clubs/mine', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  json(res, 200, db.prepare('SELECT * FROM clubs WHERE owner_id=? ORDER BY nom').all(me.id));
});

// GET /api/clubs/:id
r.get('/api/clubs/:id', (req, res) => {
  const club = db.prepare('SELECT * FROM clubs WHERE id=?').get(req.params.id);
  if (!club) return json(res, 404, { error: 'Club introuvable' });
  json(res, 200, club);
});

// POST /api/clubs  — créer un club (role: club ou entreprise)
r.post('/api/clubs', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { nom, description, wilaya, directeur } = await parseBody(req);
  if (!nom) return json(res, 400, { error: 'nom requis' });

  const club = db.prepare(
    'INSERT INTO clubs (nom,description,wilaya,directeur,owner_id) VALUES (?,?,?,?,?) RETURNING *'
  ).get(nom, description, wilaya, directeur, me.id);
  json(res, 201, club);
});

// POST /api/clubs/:id/join
r.post('/api/clubs/:id/join', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });

  try {
    db.prepare('INSERT INTO memberships (user_id,club_id) VALUES (?,?)').run(me.id, req.params.id);
    db.prepare('UPDATE clubs SET membres=membres+1 WHERE id=?').run(req.params.id);
    json(res, 200, { ok: true });
  } catch {
    json(res, 409, { error: 'Déjà membre' });
  }
});

// DELETE /api/clubs/:id/leave
r.delete('/api/clubs/:id/leave', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const changed = db.prepare('DELETE FROM memberships WHERE user_id=? AND club_id=?').run(me.id, req.params.id).changes;
  if (changed) db.prepare('UPDATE clubs SET membres=MAX(0,membres-1) WHERE id=?').run(req.params.id);
  json(res, 200, { ok: !!changed });
});

// GET /api/clubs/:id/members
r.get('/api/clubs/:id/members', (req, res) => {
  const members = db.prepare(`
    SELECT u.id, u.nom, u.wilaya, u.statut, m.joined
    FROM memberships m JOIN users u ON u.id=m.user_id
    WHERE m.club_id=?`).all(req.params.id);
  json(res, 200, members);
});

export default r;
