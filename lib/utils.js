// lib/utils.js — helpers natifs, zéro dépendance
import { createHmac, randomBytes, createHash } from 'node:crypto';

const SECRET = process.env.JWT_SECRET || 'origo-secret-2026';

// ── Hash mot de passe (SHA-256 + salt) ──────────────────────
export function hashPwd(pwd) {
  const salt = randomBytes(8).toString('hex');
  const hash = createHash('sha256').update(salt + pwd).digest('hex');
  return `${salt}:${hash}`;
}

export function checkPwd(pwd, stored) {
  const [salt, hash] = stored.split(':');
  return createHash('sha256').update(salt + pwd).digest('hex') === hash;
}

// ── Token JWT-like simple (header.payload.sig) ───────────────
export function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig  = createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token) return null;
  const [data, sig] = token.split('.');
  const expected = createHmac('sha256', SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try { return JSON.parse(Buffer.from(data, 'base64url').toString()); }
  catch { return null; }
}

// ── Parse body JSON ──────────────────────────────────────────
export function parseBody(req) {
  return new Promise((res, rej) => {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      try { res(JSON.parse(raw || '{}')); }
      catch { res({}); }
    });
    req.on('error', rej);
  });
}

// ── Réponses JSON ────────────────────────────────────────────
export function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

// ── Auth middleware (extrait token du header Authorization) ──
export function auth(req) {
  const h = req.headers['authorization'] || '';
  return verifyToken(h.replace('Bearer ', '').trim());
}
