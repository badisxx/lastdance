// routes/users.js
import { Router } from '../lib/router.js';
import db          from '../db/database.js';
import { auth, parseBody, json } from '../lib/utils.js';

const r = new Router();

// GET /api/users/me
r.get('/api/users/me', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const u = db.prepare(`SELECT id,email,nom,role,wilaya,age,statut,bio,themes,skills,telephone,club_equipe,
    points_total,points_month,points_year,created FROM users WHERE id=?`).get(me.id);
  if (!u) return json(res, 404, { error: 'Introuvable' });
  u.themes = JSON.parse(u.themes || '[]');
  u.skills = JSON.parse(u.skills || '[]');
  json(res, 200, u);
});

// PUT /api/users/me  — mise à jour profil
r.put('/api/users/me', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { nom, wilaya, age, statut, bio, themes, skills, telephone, club_equipe } = await parseBody(req);
  const nil = (v) => (v === undefined ? null : v);

  db.prepare(`UPDATE users SET
    nom=COALESCE(?,nom), wilaya=COALESCE(?,wilaya), age=COALESCE(?,age),
    statut=COALESCE(?,statut), bio=COALESCE(?,bio),
    themes=COALESCE(?,themes), skills=COALESCE(?,skills),
    telephone=COALESCE(?,telephone), club_equipe=COALESCE(?,club_equipe)
    WHERE id=?`
  ).run(
    nil(nom), nil(wilaya), nil(age), nil(statut), nil(bio),
    themes ? JSON.stringify(themes) : null,
    skills ? JSON.stringify(skills) : null,
    nil(telephone), nil(club_equipe),
    me.id
  );

  json(res, 200, { ok: true });
});

// GET /api/users/:id/profile — profil public complet
r.get('/api/users/:id/profile', (req, res) => {
  const me = auth(req);
  const id = Number(req.params.id);
  if (!id) return json(res, 400, { error: 'id invalide' });

  const u = db.prepare(`SELECT id,email,nom,role,wilaya,age,statut,bio,themes,skills,telephone,club_equipe,
    points_total,points_month,points_year,created FROM users WHERE id=?`).get(id);
  if (!u) return json(res, 404, { error: 'Utilisateur introuvable' });

  const isSelf = me && Number(me.id) === id;
  u.themes = JSON.parse(u.themes || '[]');
  u.skills = JSON.parse(u.skills || '[]');
  if (!isSelf) delete u.email;

  const projects = db.prepare(
    'SELECT id,titre,description,tag,created FROM projects WHERE user_id=? ORDER BY is_static DESC, created DESC'
  ).all(id);

  const events = db.prepare(`
    SELECT e.id, e.titre, e.description, e.date, e.lieu, c.nom AS club_nom, ep.joined
    FROM event_participants ep
    JOIN events e ON e.id = ep.event_id
    LEFT JOIN clubs c ON c.id = e.club_id
    WHERE ep.user_id = ?
    ORDER BY ep.joined DESC
  `).all(id);

  const clubs = db.prepare(`
    SELECT c.id, c.nom, c.wilaya, m.joined
    FROM memberships m
    JOIN clubs c ON c.id = m.club_id
    WHERE m.user_id = ?
  `).all(id);

  json(res, 200, { user: u, projects, events, clubs, isSelf });
});

// GET /api/users/me/points
r.get('/api/users/me/points', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const u = db.prepare('SELECT points_total,points_month,points_year FROM users WHERE id=?').get(me.id);
  json(res, 200, u || { points_total: 0, points_month: 0, points_year: 0 });
});

export default r;
