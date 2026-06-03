// lib/router.js — routeur léger maison
export class Router {
  constructor() { this.routes = []; }

  add(method, path, fn) {
    // Transforme /users/:id en regex
    const keys = [];
    const rx = new RegExp(
      '^' + path.replace(/:([^/]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$'
    );
    this.routes.push({ method, rx, keys, fn });
  }

  get(path, fn)    { this.add('GET',    path, fn); }
  post(path, fn)   { this.add('POST',   path, fn); }
  put(path, fn)    { this.add('PUT',    path, fn); }
  delete(path, fn) { this.add('DELETE', path, fn); }

  handle(req, res, pathname) {
    for (const r of this.routes) {
      if (r.method !== req.method) continue;
      const m = pathname.match(r.rx);
      if (!m) continue;
      req.params = {};
      r.keys.forEach((k, i) => req.params[k] = decodeURIComponent(m[i + 1]));
      r.fn(req, res);
      return true;
    }
    return false;
  }
}
