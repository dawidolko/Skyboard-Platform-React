/*
 * Hono Cloudflare Worker API for Skyboard.
 * Proxies OpenSky Network (non-commercial) and AeroDataBox with edge caching,
 * per-IP rate limiting, strict CORS, and clean "not_connected" responses when keys are unset.
 */
import { Hono } from 'hono';

export interface SkyboardBindings {
  ALLOWED_ORIGIN?: string;
  OPENSKY_CLIENT_ID?: string;
  OPENSKY_CLIENT_SECRET?: string;
  AERODATABOX_API_KEY?: string;
}

export interface SkyboardWorkerOptions {
  fetchImpl?: typeof fetch;
  rateLimitPerMinute?: number;
  cacheTtlMs?: number;
}

interface CacheEntry {
  expiresAt: number;
  body: unknown;
}

function isAllowedOrigin(origin: string | undefined, configured?: string): string | null {
  if (!origin) return null;
  if (configured && origin === configured) return origin;
  if (origin === 'https://skyboard.dawidolko.pl') return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

export function createSkyboardWorker(options: SkyboardWorkerOptions = {}) {
  const app = new Hono<{ Bindings: SkyboardBindings }>();
  const hits = new Map<string, number[]>();
  const cache = new Map<string, CacheEntry>();
  const limit = options.rateLimitPerMinute ?? 30;
  const ttl = options.cacheTtlMs ?? 60_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  app.use('/api/*', async (c, next) => {
    const allowed = isAllowedOrigin(c.req.header('Origin'), c.env?.ALLOWED_ORIGIN);
    if (allowed) {
      c.header('Access-Control-Allow-Origin', allowed);
      c.header('Vary', 'Origin');
    }
    c.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (c.req.method === 'OPTIONS') return c.body(null, 204);
    return next();
  });

  function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < 60_000);
    if (recent.length >= limit) return false;
    recent.push(now);
    hits.set(ip, recent);
    return true;
  }

  app.get('/api/health', (c) => {
    return c.json({
      status: 'ok',
      sources: {
        ourairports: true,
        aviationweather: true,
        opensky: Boolean(c.env?.OPENSKY_CLIENT_ID && c.env?.OPENSKY_CLIENT_SECRET),
        aerodatabox: Boolean(c.env?.AERODATABOX_API_KEY),
      },
    });
  });

  app.get('/api/board/:icao', async (c) => {
    const ip = c.req.header('CF-Connecting-IP') ?? 'local';
    if (!checkRateLimit(ip)) {
      c.header('Retry-After', '60');
      return c.json({ error: 'rate_limited' }, 429);
    }

    const icao = c.req.param('icao').toUpperCase();
    if (!/^[A-Z]{4}$/.test(icao)) {
      return c.json({ error: 'invalid_icao' }, 400);
    }

    if (!c.env?.AERODATABOX_API_KEY) {
      return c.json({
        icao,
        status: 'not_connected',
        source: 'AeroDataBox API',
        updatedAt: new Date().toISOString(),
        departures: [],
        arrivals: [],
      });
    }

    const cacheKey = `board:${icao}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return c.json(cached.body);
    }

    const url = `https://aerodatabox.p.rapidapi.com/flights/airports/icao/${icao}?offsetMinutes=-60&durationMinutes=360&withLeg=true&direction=Both&withCancelled=true`;
    try {
      const response = await fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          'X-RapidAPI-Key': c.env.AERODATABOX_API_KEY,
          'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
        },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) {
        return c.json({ icao, status: 'error', httpStatus: response.status }, 502);
      }
      const raw = (await response.json()) as {
        departures?: unknown[];
        arrivals?: unknown[];
      };
      const payload = {
        icao,
        status: 'ok',
        source: 'AeroDataBox API',
        updatedAt: new Date().toISOString(),
        departures: Array.isArray(raw.departures) ? raw.departures : [],
        arrivals: Array.isArray(raw.arrivals) ? raw.arrivals : [],
      };
      cache.set(cacheKey, { expiresAt: Date.now() + ttl, body: payload });
      return c.json(payload);
    } catch {
      return c.json({ icao, status: 'error' }, 502);
    }
  });

  app.get('/api/radar', async (c) => {
    const ip = c.req.header('CF-Connecting-IP') ?? 'local';
    if (!checkRateLimit(ip)) {
      c.header('Retry-After', '60');
      return c.json({ error: 'rate_limited' }, 429);
    }

    const lamin = Number(c.req.query('lamin'));
    const lamax = Number(c.req.query('lamax'));
    const lomin = Number(c.req.query('lomin'));
    const lomax = Number(c.req.query('lomax'));
    if (
      !Number.isFinite(lamin) ||
      !Number.isFinite(lamax) ||
      !Number.isFinite(lomin) ||
      !Number.isFinite(lomax)
    ) {
      return c.json({ error: 'invalid_bounds' }, 400);
    }

    if (!c.env?.OPENSKY_CLIENT_ID || !c.env?.OPENSKY_CLIENT_SECRET) {
      return c.json({
        status: 'not_connected',
        source: 'OpenSky Network API',
        updatedAt: new Date().toISOString(),
        aircraft: [],
      });
    }

    const url = `https://opensky-network.org/api/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(12_000) });
      if (!response.ok) {
        return c.json({ status: 'error', httpStatus: response.status }, 502);
      }
      const raw = (await response.json()) as { states?: unknown[][] };
      const aircraft = Array.isArray(raw.states)
        ? raw.states.slice(0, 120).map((row) => ({
            icao24: String(row[0] ?? ''),
            callsign: String(row[1] ?? '').trim(),
            originCountry: String(row[2] ?? ''),
            lon: typeof row[5] === 'number' ? row[5] : null,
            lat: typeof row[6] === 'number' ? row[6] : null,
            altitudeM: typeof row[7] === 'number' ? Math.round(row[7]) : null,
            velocityMs: typeof row[9] === 'number' ? Math.round(row[9]) : null,
          }))
        : [];
      return c.json({
        status: 'ok',
        source: 'OpenSky Network API',
        updatedAt: new Date().toISOString(),
        aircraft,
      });
    } catch {
      return c.json({ status: 'error' }, 502);
    }
  });

  return app;
}

export default createSkyboardWorker();
