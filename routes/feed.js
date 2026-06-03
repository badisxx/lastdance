import { Router } from '../lib/router.js';
import db from '../db/database.js';
import { json } from '../lib/utils.js';

const r = new Router();

r.get('/api/feed', (_req, res) => {
  const posts = db.prepare(`
    SELECT f.id, f.author, f.contenu, f.tag, f.created, f.is_static,
      COALESCE(f.user_id, (SELECT id FROM users WHERE nom = f.author LIMIT 1)) AS user_id
    FROM feed_posts f
    ORDER BY f.created DESC LIMIT 20
  `).all();
  json(res, 200, posts);
});

export default r;
