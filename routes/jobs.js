import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { auth, parseBody, json } from '../lib/utils.js';
import { notifyMatchingUsers } from '../lib/notify.js';

const r = new Router();

r.get('/api/jobs', (req, res) => {
  const rows = db.prepare('SELECT * FROM job_offers ORDER BY created DESC LIMIT 20').all();
  json(res, 200, rows);
});

r.post('/api/jobs', async (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { titre, entreprise, description, wilaya, themes } = await parseBody(req);
  if (!titre) return json(res, 400, { error: 'titre requis' });
  const th = themes ? JSON.stringify(themes) : '[]';
  const job = db.prepare(
    'INSERT INTO job_offers (titre,entreprise,description,wilaya,themes) VALUES (?,?,?,?,?) RETURNING *'
  ).get(titre, entreprise, description, wilaya, th);

  notifyMatchingUsers({
    type: 'job_offer',
    themes: typeof themes === 'string' ? JSON.parse(th) : (themes || []),
    titre: `Offre : ${titre}`,
    contenu: `${entreprise || 'Entreprise'} — ${description || ''} (${wilaya || ''})`,
    meta: { job_id: job.id },
  });
  json(res, 201, job);
});

export default r;
