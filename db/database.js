// db/database.js — SQLite natif Node.js v22+
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';

const db = new DatabaseSync('./origo.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    email        TEXT UNIQUE NOT NULL,
    password     TEXT NOT NULL,
    nom          TEXT,
    role         TEXT DEFAULT 'jeune',
    wilaya       TEXT,
    age          INTEGER,
    statut       TEXT,
    bio          TEXT,
    telephone    TEXT,
    club_equipe  TEXT,
    themes       TEXT DEFAULT '[]',
    skills       TEXT DEFAULT '[]',
    points_total INTEGER DEFAULT 0,
    points_month INTEGER DEFAULT 0,
    points_year  INTEGER DEFAULT 0,
    created      INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS clubs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nom         TEXT NOT NULL,
    description TEXT,
    wilaya      TEXT,
    directeur   TEXT,
    membres     INTEGER DEFAULT 0,
    owner_id    INTEGER REFERENCES users(id),
    created     INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS memberships (
    user_id  INTEGER REFERENCES users(id),
    club_id  INTEGER REFERENCES clubs(id),
    joined   INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, club_id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    club_id     INTEGER REFERENCES clubs(id),
    titre       TEXT NOT NULL,
    description TEXT,
    date        TEXT,
    lieu        TEXT,
    themes      TEXT DEFAULT '[]',
    created     INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    from_id    INTEGER,
    to_id      INTEGER REFERENCES users(id),
    contenu    TEXT NOT NULL,
    type       TEXT DEFAULT 'user',
    lu         INTEGER DEFAULT 0,
    meta       TEXT,
    created    INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER REFERENCES users(id),
    titre      TEXT NOT NULL,
    contenu    TEXT,
    type       TEXT DEFAULT 'info',
    lu         INTEGER DEFAULT 0,
    meta       TEXT,
    created    INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id),
    titre       TEXT NOT NULL,
    description TEXT,
    tag         TEXT,
    is_static   INTEGER DEFAULT 0,
    created     INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS job_offers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    titre       TEXT NOT NULL,
    entreprise  TEXT,
    description TEXT,
    wilaya      TEXT,
    themes      TEXT DEFAULT '[]',
    created     INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS feed_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    author     TEXT NOT NULL,
    contenu    TEXT NOT NULL,
    tag        TEXT,
    is_static  INTEGER DEFAULT 1,
    created    INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS search_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL,
    label      TEXT NOT NULL,
    keywords   TEXT,
    ref_id     INTEGER,
    created    INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS event_participants (
    user_id   INTEGER REFERENCES users(id),
    event_id  INTEGER REFERENCES events(id),
    joined    INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, event_id)
  );

  CREATE TABLE IF NOT EXISTS point_logs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER REFERENCES users(id),
    points       INTEGER NOT NULL,
    reason       TEXT,
    period_month TEXT,
    period_year  TEXT,
    created      INTEGER DEFAULT (unixepoch())
  );
`);

// Migrations colonnes anciennes DB
for (const sql of [
  'ALTER TABLE users ADD COLUMN telephone TEXT',
  'ALTER TABLE users ADD COLUMN club_equipe TEXT',
  'ALTER TABLE users ADD COLUMN points_total INTEGER DEFAULT 0',
  'ALTER TABLE users ADD COLUMN points_month INTEGER DEFAULT 0',
  'ALTER TABLE users ADD COLUMN points_year INTEGER DEFAULT 0',
  'ALTER TABLE messages ADD COLUMN type TEXT DEFAULT \'user\'',
  'ALTER TABLE messages ADD COLUMN meta TEXT',
  'ALTER TABLE events ADD COLUMN description TEXT',
  'ALTER TABLE events ADD COLUMN themes TEXT DEFAULT \'[]\'',
  'ALTER TABLE feed_posts ADD COLUMN user_id INTEGER',
]) {
  try { db.exec(sql); } catch { /* déjà présent */ }
}

function seedIfEmpty(table, countSql, seedFn) {
  const { n } = db.prepare(countSql).get();
  if (n === 0) seedFn();
}

seedIfEmpty('clubs', 'SELECT COUNT(*) as n FROM clubs', () => {
  const seed = [
    ['Club Robotique ESI', 'Innovation IA et systèmes embarqués.', '16 - Alger', 'M. Ahmed Benali', 45],
    ['Association GreenEarth', 'Projets écologiques et recyclage.', 'Bab Ezzouar', 'Mme Fatima Chali', 30],
    ['Startup InnovTech', 'Incubateur de solutions numériques.', 'Hydra, Alger', 'M. Karim Slimane', 22],
    ['Club Échecs Master', 'Stratégie et tournois nationaux.', 'Oran, Centre', 'M. Youssef Aidi', 18],
    ['Esprit Basket Club', 'Coaching et championnats de sport.', 'Constantine', 'M. Bilal Mekki', 35],
    ['Design & Arts Lab', 'Créativité numérique et design.', 'Annaba', 'Mme Sara Boucif', 28],
    ['Code Academy DZ', 'Formation gratuite en programmation.', 'Blida', 'M. Amine Ferhat', 60],
  ];
  const ins = db.prepare('INSERT INTO clubs (nom,description,wilaya,directeur,membres) VALUES (?,?,?,?,?)');
  seed.forEach(r => ins.run(...r));
});

function quickHash(pwd) {
  const salt = randomBytes(8).toString('hex');
  return `${salt}:${createHash('sha256').update(salt + pwd).digest('hex')}`;
}

seedIfEmpty('demo_users', "SELECT COUNT(*) as n FROM users WHERE email LIKE '%@demo.odej.dz'", () => {
  const ins = db.prepare(`INSERT INTO users (email,password,nom,role,statut,themes,points_total,points_month,points_year) VALUES (?,?,?,?,?,?,?,?,?)`);
  const demos = [
    ['sami@demo.odej.dz', 'Sami Aouad', 'jeune', 'Étudiant', '["Informatique","Tech"]', 2880, 420, 2880],
    ['lina@demo.odej.dz', 'Lina Benaissa', 'jeune', 'Étudiante', '["Art","Design"]', 2540, 380, 2540],
    ['karim@demo.odej.dz', 'Karim Meziani', 'jeune', 'Travailleur', '["Sport","Basketball"]', 2210, 310, 2210],
    ['amine@demo.odej.dz', 'Amine Khelifi', 'jeune', 'Étudiant', '["Informatique","IA"]', 1980, 290, 1980],
    ['sarah@demo.odej.dz', 'Sarah Boudiaf', 'jeune', 'Élève', '["Art","Culture"]', 1750, 260, 1750],
  ];
  const pwd = quickHash('demo1234');
  demos.forEach(([email, nom, role, statut, themes, pt, pm, py]) =>
    ins.run(email, pwd, nom, role, statut, themes, pt, pm, py)
  );
});

seedIfEmpty('feed', 'SELECT COUNT(*) as n FROM feed_posts', () => {
  const ins = db.prepare('INSERT INTO feed_posts (author,contenu,tag,is_static,created) VALUES (?,?,?,1,?)');
  const now = Math.floor(Date.now() / 1000);
  [
    ['Amine', 'Je viens de terminer mon robot suiveur de ligne !', 'Informatique', now - 600],
    ['ODEJ Algérie', 'Un grand tournoi de football inter-clubs est organisé ce weekend.', 'Sport', now - 7200],
    ['Sarah', 'Sarah fait maintenant partie du club Jeunes Peintres d\'Alger.', 'Art & Culture', now - 86400],
  ].forEach(r => ins.run(...r));
});

seedIfEmpty('jobs', 'SELECT COUNT(*) as n FROM job_offers', () => {
  const ins = db.prepare('INSERT INTO job_offers (titre,entreprise,description,wilaya,themes) VALUES (?,?,?,?,?)');
  ins.run('Développeur Web Junior', 'InnovTech', 'Stage 6 mois — React/Node', '16 - Alger', '["Informatique","Tech"]');
  ins.run('Designer UI/UX', 'Design & Arts Lab', 'CDD 3 mois', '23 - Annaba', '["Art","Design"]');
  ins.run('Coach Sportif', 'Esprit Basket Club', 'Temps partiel', '25 - Constantine', '["Sport"]');
});

seedIfEmpty('events_seed', 'SELECT COUNT(*) as n FROM events', () => {
  const club = db.prepare('SELECT id FROM clubs LIMIT 1').get();
  if (!club) return;
  const ins = db.prepare('INSERT INTO events (club_id,titre,description,date,lieu,themes) VALUES (?,?,?,?,?,?)');
  ins.run(club.id, 'Hackathon ODEJ Alger', 'Compétition coding 48h', '2026-06-15', 'Alger Centre', '["Informatique","Tech"]');
  ins.run(club.id, 'Tournoi Inter-Clubs Football', 'Inscriptions ouvertes', '2026-06-20', 'Stade 5 Juillet', '["Sport"]');
});

// Participations événements démo
const epCount = db.prepare('SELECT COUNT(*) as n FROM event_participants').get();
if (epCount.n === 0) {
  const evs = db.prepare('SELECT id FROM events').all();
  const demos = db.prepare("SELECT id FROM users WHERE email LIKE '%@demo.odej.dz'").all();
  const insEp = db.prepare('INSERT OR IGNORE INTO event_participants (user_id, event_id) VALUES (?,?)');
  demos.forEach((u, i) => {
    if (evs[0]) insEp.run(u.id, evs[0].id);
    if (evs[1] && i < 3) insEp.run(u.id, evs[1].id);
  });
}

// Projets démo par utilisateur
const demoProjs = db.prepare("SELECT COUNT(*) as n FROM projects WHERE is_static=1 AND user_id IS NOT NULL").get();
if (demoProjs.n === 0) {
  const sami = db.prepare("SELECT id FROM users WHERE email='sami@demo.odej.dz'").get();
  const lina = db.prepare("SELECT id FROM users WHERE email='lina@demo.odej.dz'").get();
  const insPr = db.prepare('INSERT INTO projects (user_id,titre,description,tag,is_static) VALUES (?,?,?,?,1)');
  if (sami) insPr.run(sami.id, 'Robot suiveur de ligne', 'Projet Arduino terminé avec succès.', 'Informatique');
  if (lina) insPr.run(lina.id, 'Exposition peinture', 'Participation au salon des jeunes artistes.', 'Art');
}

// Lier auteurs du fil aux comptes
for (const [author, like] of [['Amine', 'Amine%'], ['Sarah', 'Sarah%']]) {
  const u = db.prepare('SELECT id FROM users WHERE nom LIKE ?').get(like);
  if (u) db.prepare('UPDATE feed_posts SET user_id=? WHERE author=?').run(u.id, author);
}

seedIfEmpty('search', 'SELECT COUNT(*) as n FROM search_items', () => {
  const ins = db.prepare('INSERT INTO search_items (type,label,keywords,ref_id) VALUES (?,?,?,?)');
  const clubs = db.prepare('SELECT id,nom,description,wilaya FROM clubs').all();
  clubs.forEach(c => ins.run('club', c.nom, `${c.nom} ${c.description} ${c.wilaya}`, c.id));
  ins.run('theme', 'Informatique', 'code programming tech javascript');
  ins.run('theme', 'Sport', 'football basketball sport');
  ins.run('theme', 'Art & Culture', 'design peinture culture');
});

export default db;
