// Cloudflare Pages Function: handles every /api/* request.
// Answers that are allowed to be cached (Cache-Control max-age) are kept in the Cloudflare
// edge cache for that many seconds, so repeat requests skip the football data provider.
import { handle } from '../../server/router.js';

export const onRequest = async (context) => {
  const req = context.request;
  if (req.method !== 'GET' || typeof caches === 'undefined') return handle(context);
  const cache = caches.default, key = new Request(req.url, { method: 'GET' });
  try { const hit = await cache.match(key); if (hit) return hit; } catch (e) { /* cache optional */ }
  const res = await handle(context);
  const cc = res.headers.get('Cache-Control') || '';
  if (res.status === 200 && /max-age=[1-9]/.test(cc) && !/no-store|private/.test(cc)) {
    try { context.waitUntil(cache.put(key, res.clone())); } catch (e) { /* cache optional */ }
  }
  return res;
};
