import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { auth, json } from '../lib/utils.js';

const r = new Router();

// GET /api/notifications
r.get('/api/notifications', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const rows = db.prepare(
    'SELECT * FROM notifications WHERE user_id=? ORDER BY created DESC LIMIT 30'
  ).all(me.id);
  json(res, 200, rows);
});

// GET /api/notifications/unread-count
r.get('/api/notifications/unread-count', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  const { n } = db.prepare('SELECT COUNT(*) as n FROM notifications WHERE user_id=? AND lu=0').get(me.id);
  json(res, 200, { count: n });
});

// PUT /api/notifications/read-all (avant :id/read)
r.put('/api/notifications/read-all', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  db.prepare('UPDATE notifications SET lu=1 WHERE user_id=?').run(me.id);
  json(res, 200, { ok: true });
});

r.put('/api/notifications/:id/read', (req, res) => {
  const me = auth(req);
  if (!me) return json(res, 401, { error: 'Non autorisé' });
  db.prepare('UPDATE notifications SET lu=1 WHERE id=? AND user_id=?').run(req.params.id, me.id);
  json(res, 200, { ok: true });
});

export default r;
