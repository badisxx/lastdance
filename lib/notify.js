import db from '../db/database.js';

function parseThemes(str) {
  try { return JSON.parse(str || '[]'); } catch { return []; }
}

function themeMatch(userThemes, targetThemes) {
  if (!targetThemes?.length) return true;
  const u = userThemes.map(t => t.toLowerCase());
  return targetThemes.some(t => u.some(x => x.includes(t.toLowerCase()) || t.toLowerCase().includes(x)));
}

/** Envoie messages + notifications ODEJ aux users dont les intérêts correspondent */
export function notifyMatchingUsers({ type, themes, titre, contenu, meta = {} }) {
  const users = db.prepare('SELECT id, themes FROM users WHERE role = ?').all('jeune');
  const insMsg = db.prepare(
    `INSERT INTO messages (from_id, to_id, contenu, type, lu, meta) VALUES (NULL, ?, ?, ?, 0, ?)`
  );
  const insNotif = db.prepare(
    `INSERT INTO notifications (user_id, titre, contenu, type, lu, meta) VALUES (?, ?, ?, ?, 0, ?)`
  );
  const fullContenu = titre ? `${titre} — ${contenu}` : contenu;
  const metaStr = JSON.stringify(meta);

  for (const u of users) {
    const ut = parseThemes(u.themes);
    if (!themeMatch(ut, themes)) continue;
    insMsg.run(u.id, fullContenu, type, metaStr);
    insNotif.run(u.id, titre || 'ODEJ', contenu, type, metaStr);
  }
}

export function awardPoints(userId, pts, reason = '') {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const yearKey = String(now.getFullYear());
  db.prepare(`UPDATE users SET
    points_total = COALESCE(points_total,0) + ?,
    points_month = COALESCE(points_month,0) + ?,
    points_year = COALESCE(points_year,0) + ?
    WHERE id=?`).run(pts, pts, pts, userId);
  db.prepare('INSERT INTO point_logs (user_id, points, reason, period_month, period_year) VALUES (?,?,?,?,?)')
    .run(userId, pts, reason, monthKey, yearKey);
}
