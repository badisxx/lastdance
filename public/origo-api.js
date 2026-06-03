// origo-api.js — Client API à inclure dans toutes les pages HTML
// Usage: <script type="module" src="/origo-api.js"></script>

const BASE = 'http://localhost:3000/api';

// ── Token stocké localement ──────────────────────────────────
const getToken = () => localStorage.getItem('origo_token');
const setToken = t  => localStorage.setItem('origo_token', t);
const delToken = () => localStorage.removeItem('origo_token');

async function req(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  const t = getToken();
  if (t) opts.headers['Authorization'] = 'Bearer ' + t;
  if (body) opts.body = JSON.stringify(body);

  const r = await fetch(BASE + path, opts);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Erreur serveur');
  return data;
}

// ── AUTH ─────────────────────────────────────────────────────
export const Auth = {
  async register(email, password, nom, role = 'jeune') {
    const d = await req('POST', '/auth/register', { email, password, nom, role });
    setToken(d.token);
    return d.user;
  },
  async login(email, password) {
    const d = await req('POST', '/auth/login', { email, password });
    setToken(d.token);
    return d.user;
  },
  logout() { delToken(); window.location.href = '/login-page.html'; },
  isLogged() { return !!getToken(); },
};

// ── PROFIL ───────────────────────────────────────────────────
export const User = {
  me()           { return req('GET',  '/users/me'); },
  update(data)   { return req('PUT',  '/users/me', data); },
};

// ── CLUBS ────────────────────────────────────────────────────
export const Clubs = {
  list(q = '', wilaya = '') {
    const p = new URLSearchParams();
    if (q)      p.set('q', q);
    if (wilaya) p.set('wilaya', wilaya);
    return req('GET', `/clubs?${p}`);
  },
  get(id)      { return req('GET',    `/clubs/${id}`); },
  mine()           { return req('GET',  '/clubs/mine'); },
  create(data)     { return req('POST',   '/clubs', data); },
  join(id)     { return req('POST',   `/clubs/${id}/join`); },
  leave(id)    { return req('DELETE', `/clubs/${id}/leave`); },
  members(id)  { return req('GET',    `/clubs/${id}/members`); },
};

// ── MESSAGES ─────────────────────────────────────────────────
export const Messages = {
  inbox()          { return req('GET',  '/messages'); },
  unreadCount()    { return req('GET',  '/messages/unread-count'); },
  send(to_id, contenu) { return req('POST', '/messages', { to_id, contenu }); },
  markRead(id)     { return req('PUT',  `/messages/${id}/read`); },
};

// ── ÉVÉNEMENTS ───────────────────────────────────────────────
export const Events = {
  list(club_id)       { return req('GET',  club_id ? `/events?club_id=${club_id}` : '/events'); },
  create(club_id, titre, date, lieu) {
    return req('POST', '/events', { club_id, titre, date, lieu });
  },
};

// ── Helper: redirige si pas connecté ─────────────────────────
export function requireAuth() {
  if (!Auth.isLogged()) window.location.href = '/login-page.html';
}
