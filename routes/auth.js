// routes/auth.js
import { Router }  from '../lib/router.js';
import db           from '../db/database.js';
import { hashPwd, checkPwd, signToken, parseBody, json } from '../lib/utils.js';

const r = new Router();

// POST /api/auth/register
r.post('/api/auth/register', async (req, res) => {
  const { email, password, nom, role = 'jeune' } = await parseBody(req);
  if (!email || !password) return json(res, 400, { error: 'email et password requis' });

  try {
    const user = db.prepare(
      `INSERT INTO users (email, password, nom, role, points_total, points_month, points_year)
       VALUES (?,?,?,?,100,100,100) RETURNING id,email,nom,role`
    ).get(email, hashPwd(password), nom || email.split('@')[0], role);
    json(res, 201, { token: signToken({ id: user.id, role: user.role }), user });
  } catch {
    json(res, 409, { error: 'Email déjà utilisé' });
  }
});

// POST /api/auth/login
r.post('/api/auth/login', async (req, res) => {
  const { email, password } = await parseBody(req);
  if (!email || !password) return json(res, 400, { error: 'email et password requis' });
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user || !checkPwd(password, user.password))
    return json(res, 401, { error: 'Identifiants invalides' });

  const { password: _, ...safe } = user;
  safe.themes = JSON.parse(safe.themes || '[]');
  safe.skills = JSON.parse(safe.skills || '[]');
  json(res, 200, { token: signToken({ id: user.id, role: user.role }), user: safe });
});

export default r;
