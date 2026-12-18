import { FEED_URL, parseNcdrFeed } from './dist/area-alerts.mjs';

// GET /api/alerts: active official alerts from the NCDR public CAP feed (marked Public Domain).
// One upstream request every 3 minutes at most, shared by every visitor.
const TTL = 3 * 60_000;

export async function collectAlerts(fetcher = fetch, now = Date.now()) {
  try {
    const res = await fetcher(FEED_URL, { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/atom+xml, application/xml' } });
    if (!res.ok) throw Error('Upstream unavailable');
    return { state: 'ok', fetchedAt: new Date(now).toISOString(), source: 'NCDR', alerts: parseNcdrFeed(await res.text(), now) };
  } catch {
    return { state: 'unavailable', fetchedAt: null, source: 'NCDR', alerts: [] };
  }
}

export function createAlertsHandler({ fetcher = fetch, clock = Date.now } = {}) {
  let cached = null, pending = null, cachedAt = 0;
  return async function handleAlerts(req, res) {
    if (req.url.split('?')[0] !== '/api/alerts') return false;
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return true; }
    const now = clock();
    if (!cached || now - cachedAt >= TTL) {
      pending ||= collectAlerts(fetcher, now).then(result => {
        // Keep the last good copy when the feed is briefly unavailable, and say how old it is.
        if (result.state === 'ok' || !cached) { cached = result; cachedAt = now; }
        else cachedAt = now - TTL + 30_000;
        return cached;
      }).finally(() => { pending = null; });
      await pending;
    }
    const body = JSON.stringify(cached);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
    return true;
  };
}

export const handleAlerts = createAlertsHandler();
