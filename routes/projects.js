import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { auth, parseBody, json } from '../lib/utils.js';
import { awardPoints } from '../lib/notify.js';

const r = new Router();

// GET /api/projects — mes projets + exemples statiques
r.get('/api/projects', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });

  const mine = db.prepare('SELECT * FROM projects WHERE user_id=? ORDER BY created DESC').all(me.id);
  const staticOnes = db.prepare('SELECT * FROM projects WHERE is_static=1 ORDER BY id').all();

  if (!mine.length && !staticOnes.length) {
    return json(res, 200, {
      mine: [],
      examples: [
        { id: 0, titre: 'Champion Régional de Jeux d\'Échecs', description: 'Vainqueur de la compétition régionale.', tag: 'Échecs', is_static: 1 },
        { id: 0, titre: 'Matchs de Basketball', description: 'Tournois régionaux et nationaux.', tag: 'Sport', is_static: 1 },
        { id: 0, titre: 'Laboratoires Cybersécurité - TryHackMe', description: 'Défis et rooms régulières.', tag: 'Cybersécurité', is_static: 1 },
      ],
    });
  }
  json(res, 200, { mine, examples: staticOnes });
});

// POST /api/projects
r.post('/api/projects', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { titre, description, tag } = await parseBody(req);
  if (!titre) return json(res, 400, { error: 'titre requis' });

  const p = db.prepare(
    'INSERT INTO projects (user_id,titre,description,tag,is_static) VALUES (?,?,?,?,0) RETURNING *'
  ).get(me.id, titre, description || '', tag || '');
  awardPoints(me.id, 50, 'Nouveau projet');
  json(res, 201, p);
});

// PUT /api/projects/:id
r.put('/api/projects/:id', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { titre, description, tag } = await parseBody(req);
  db.prepare(`UPDATE projects SET titre=COALESCE(?,titre), description=COALESCE(?,description), tag=COALESCE(?,tag)
    WHERE id=? AND user_id=? AND is_static=0`)
    .run(titre ?? null, description ?? null, tag ?? null, req.params.id, me.id);
  json(res, 200, { ok: true });
});

// DELETE /api/projects/:id
r.delete('/api/projects/:id', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  db.prepare('DELETE FROM projects WHERE id=? AND user_id=? AND is_static=0').run(req.params.id, me.id);
  json(res, 200, { ok: true });
});

export default r;
