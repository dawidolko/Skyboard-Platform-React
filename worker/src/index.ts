/*
 * Hono Cloudflare Worker API for Skyboard.
 * Proxies OpenSky Network (non-commercial use only, authenticated with an OAuth2 client),
 * AeroDataBox and aviationweather.gov METAR through fixed upstream hosts only, with edge
 * caching, per-IP rate limiting, an origin allow-list, validated input, security headers and
 * clean "not_connected" responses when a key is unset. Keys are read from Worker secrets.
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

interface TokenEntry {
  expiresAt: number;
  token: string;
}

const OPENSKY_TOKEN_URL =
  'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token';
const OPENSKY_STATES_URL = 'https://opensky-network.org/api/states/all';
const METAR_URL = 'https://aviationweather.gov/api/data/metar';
const USER_AGENT = 'Skyboard/1.0 (+https://github.com/dawidolko/Skyboard-Platform-React)';
const MAX_BOUNDS_SPAN_LAT = 20;
const MAX_BOUNDS_SPAN_LON = 40;

export interface RadarBounds {
  lamin: number;
  lamax: number;
  lomin: number;
  lomax: number;
}

export function parseBounds(query: Record<string, string | undefined>): RadarBounds | null {
  const values = ['lamin', 'lamax', 'lomin', 'lomax'].map((key) => {
    const raw = query[key];
    return raw !== undefined && /^-?\d{1,3}(\.\d{1,4})?$/.test(raw) ? Number(raw) : NaN;
  });
  const [lamin, lamax, lomin, lomax] = values;
  if (values.some((value) => !Number.isFinite(value))) return null;
  if (Math.abs(lamin) > 90 || Math.abs(lamax) > 90) return null;
  if (Math.abs(lomin) > 180 || Math.abs(lomax) > 180) return null;
  if (lamin >= lamax || lomin >= lomax) return null;
  if (lamax - lamin > MAX_BOUNDS_SPAN_LAT || lomax - lomin > MAX_BOUNDS_SPAN_LON) return null;
  return { lamin, lamax, lomin, lomax };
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
  let openskyToken: TokenEntry | null = null;
  const hits = new Map<string, number[]>();
  const cache = new Map<string, CacheEntry>();
  const limit = options.rateLimitPerMinute ?? 30;
  const ttl = options.cacheTtlMs ?? 60_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function getOpenskyToken(env: SkyboardBindings): Promise<string | null> {
    if (openskyToken && openskyToken.expiresAt > Date.now()) return openskyToken.token;
    if (!env.OPENSKY_CLIENT_ID || !env.OPENSKY_CLIENT_SECRET) return null;
    const response = await fetchImpl(OPENSKY_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: env.OPENSKY_CLIENT_ID,
        client_secret: env.OPENSKY_CLIENT_SECRET,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof body.access_token !== 'string') return null;
    const lifetime = typeof body.expires_in === 'number' ? body.expires_in : 300;
    openskyToken = {
      token: body.access_token,
      expiresAt: Date.now() + Math.max(30, lifetime - 30) * 1000,
    };
    return openskyToken.token;
  }

  app.use('/api/*', async (c, next) => {
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'no-referrer');
    c.header('Cross-Origin-Resource-Policy', 'cross-origin');
    const allowed = isAllowedOrigin(c.req.header('Origin'), c.env?.ALLOWED_ORIGIN);
    if (allowed) {
      c.header('Access-Control-Allow-Origin', allowed);
      c.header('Vary', 'Origin');
    }
    c.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (c.req.method === 'OPTIONS') return c.body(null, 204);
    return next();
  });

  function remember(key: string, body: unknown) {
    if (cache.size > 500) cache.clear();
    cache.set(key, { expiresAt: Date.now() + ttl, body });
  }

  function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    if (hits.size > 5000) hits.clear();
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

  app.get('/api/metar/:icao', async (c) => {
    const ip = c.req.header('CF-Connecting-IP') ?? 'local';
    if (!checkRateLimit(ip)) {
      c.header('Retry-After', '60');
      return c.json({ error: 'rate_limited' }, 429);
    }
    const icao = c.req.param('icao').toUpperCase();
    if (!/^[A-Z]{4}$/.test(icao)) {
      return c.json({ error: 'invalid_icao' }, 400);
    }
    const cacheKey = `metar:${icao}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return c.json(cached.body);
    }
    try {
      const response = await fetchImpl(`${METAR_URL}?ids=${icao}&format=json`, {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(12_000),
      });
      if (response.status === 204) {
        return c.json({ icao, status: 'no_report', metar: null });
      }
      if (!response.ok) {
        return c.json({ icao, status: 'error', httpStatus: response.status }, 502);
      }
      const raw = (await response.json()) as unknown;
      const first = Array.isArray(raw)
        ? (raw[0] as Record<string, unknown> | undefined)
        : undefined;
      if (!first || first.icaoId !== icao) {
        return c.json({ icao, status: 'no_report', metar: null });
      }
      const num = (value: unknown) => (typeof value === 'number' ? value : null);
      const payload = {
        icao,
        status: 'ok',
        source: 'aviationweather.gov',
        updatedAt: new Date().toISOString(),
        metar: {
          reportTime: typeof first.reportTime === 'string' ? first.reportTime : null,
          tempC: num(first.temp),
          windDir: num(first.wdir),
          windKt: num(first.wspd),
          qnhHpa: num(first.altim),
          flightCategory: typeof first.fltCat === 'string' ? first.fltCat : null,
          rawOb: typeof first.rawOb === 'string' ? first.rawOb : null,
        },
      };
      remember(cacheKey, payload);
      return c.json(payload);
    } catch {
      return c.json({ icao, status: 'error' }, 502);
    }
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
      remember(cacheKey, payload);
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

    const bounds = parseBounds(c.req.query());
    if (!bounds) {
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

    const radarKey = `radar:${bounds.lamin}:${bounds.lomin}:${bounds.lamax}:${bounds.lomax}`;
    const cachedRadar = cache.get(radarKey);
    if (cachedRadar && cachedRadar.expiresAt > Date.now()) {
      return c.json(cachedRadar.body);
    }

    const url = `${OPENSKY_STATES_URL}?lamin=${bounds.lamin}&lomin=${bounds.lomin}&lamax=${bounds.lamax}&lomax=${bounds.lomax}`;
    try {
      const token = await getOpenskyToken(c.env);
      if (!token) {
        return c.json({ status: 'error', reason: 'opensky_auth' }, 502);
      }
      const response = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(12_000),
      });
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
      const radarPayload = {
        status: 'ok',
        source: 'OpenSky Network API',
        updatedAt: new Date().toISOString(),
        aircraft,
      };
      remember(radarKey, radarPayload);
      return c.json(radarPayload);
    } catch {
      return c.json({ status: 'error' }, 502);
    }
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((_error, c) => c.json({ error: 'internal_error' }, 500));

  return app;
}

export default createSkyboardWorker();
