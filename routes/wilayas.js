import { Router } from '../lib/router.js';
import { WILAYAS } from '../lib/wilayas.js';
import { json } from '../lib/utils.js';

const r = new Router();

r.get('/api/wilayas', (_req, res) => json(res, 200, WILAYAS));

export default r;
