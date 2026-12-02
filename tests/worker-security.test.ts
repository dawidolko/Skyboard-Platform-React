/*
 * Security-focused tests for the Skyboard Worker: bounds validation, origin allow-list,
 * rate limiting, the OpenSky OAuth2 bearer flow, the METAR proxy and the absence of any open
 * proxy route.
 */
import { describe, expect, it } from 'vitest';
import { createSkyboardWorker, parseBounds } from '../worker/src/index';

describe('parseBounds', () => {
  it('accepts a sane Polish bounding box', () => {
    expect(parseBounds({ lamin: '49', lamax: '55', lomin: '14', lomax: '24' })).toEqual({
      lamin: 49,
      lamax: 55,
      lomin: 14,
      lomax: 24,
    });
  });

  it('rejects non-numeric, out-of-range, inverted and oversized boxes', () => {
    expect(parseBounds({ lamin: '49', lamax: '55', lomin: '14' })).toBeNull();
    expect(parseBounds({ lamin: 'x', lamax: '55', lomin: '14', lomax: '24' })).toBeNull();
    expect(parseBounds({ lamin: '1e3', lamax: '55', lomin: '14', lomax: '24' })).toBeNull();
    expect(parseBounds({ lamin: '95', lamax: '99', lomin: '14', lomax: '24' })).toBeNull();
    expect(parseBounds({ lamin: '55', lamax: '49', lomin: '14', lomax: '24' })).toBeNull();
    expect(parseBounds({ lamin: '-80', lamax: '80', lomin: '-170', lomax: '170' })).toBeNull();
  });
});

describe('Skyboard Worker hardening', () => {
  it('sets CORS only for the allowed origins and answers preflight', async () => {
    const app = createSkyboardWorker();
    const allowed = await app.request(
      'http://localhost/api/health',
      { headers: { Origin: 'https://skyboard.dawidolko.pl' } },
      {},
    );
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://skyboard.dawidolko.pl',
    );
    expect(allowed.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const foreign = await app.request(
      'http://localhost/api/health',
      { headers: { Origin: 'https://evil.example' } },
      {},
    );
    expect(foreign.headers.get('Access-Control-Allow-Origin')).toBeNull();

    const preflight = await app.request(
      'http://localhost/api/board/EPWA',
      { method: 'OPTIONS', headers: { Origin: 'https://skyboard.dawidolko.pl' } },
      {},
    );
    expect(preflight.status).toBe(204);
  });

  it('exposes no open proxy: unknown paths and a url parameter are not fetched', async () => {
    let calls = 0;
    const app = createSkyboardWorker({
      fetchImpl: async () => {
        calls += 1;
        return new Response('{}');
      },
    });
    const unknown = await app.request(
      'http://localhost/api/proxy?url=http://169.254.169.254/',
      {},
      {},
    );
    expect(unknown.status).toBe(404);
    const ssrf = await app.request(
      'http://localhost/api/board/http%3A%2F%2Fevil',
      {},
      {
        AERODATABOX_API_KEY: 'k',
      },
    );
    expect(ssrf.status).toBe(400);
    expect(calls).toBe(0);
  });

  it('rate limits a client after the configured number of requests', async () => {
    const app = createSkyboardWorker({ rateLimitPerMinute: 2 });
    const headers = { 'CF-Connecting-IP': '203.0.113.9' };
    const first = await app.request('http://localhost/api/board/EPWA', { headers }, {});
    const second = await app.request('http://localhost/api/board/EPWA', { headers }, {});
    const third = await app.request('http://localhost/api/board/EPWA', { headers }, {});
    expect([first.status, second.status, third.status]).toEqual([200, 200, 429]);
    expect(third.headers.get('Retry-After')).toBe('60');
  });

  it('calls OpenSky with an OAuth2 bearer token and returns a trimmed aircraft list', async () => {
    const seen: Array<{ url: string; auth: string | null }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      const auth = new Headers(init?.headers).get('Authorization');
      seen.push({ url, auth });
      if (url.includes('openid-connect/token')) {
        return new Response(JSON.stringify({ access_token: 'tok', expires_in: 300 }));
      }
      return new Response(
        JSON.stringify({
          states: [['abc123', 'LOT385  ', 'Poland', 0, 0, 21.0, 52.1, 3000, false, 200]],
        }),
      );
    };
    const app = createSkyboardWorker({ fetchImpl: mockFetch });
    const env = { OPENSKY_CLIENT_ID: 'id', OPENSKY_CLIENT_SECRET: 'secret' };
    const response = await app.request(
      'http://localhost/api/radar?lamin=49&lamax=55&lomin=14&lomax=24',
      {},
      env,
    );
    const body = (await response.json()) as { aircraft: Array<{ callsign: string }> };
    expect(response.status).toBe(200);
    expect(body.aircraft[0].callsign).toBe('LOT385');
    expect(seen[1].url.startsWith('https://opensky-network.org/api/states/all?')).toBe(true);
    expect(seen[1].auth).toBe('Bearer tok');
  });

  it('proxies one METAR from the fixed aviationweather.gov host and caches it', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async (input) => {
      calls += 1;
      expect(String(input).startsWith('https://aviationweather.gov/api/data/metar?ids=EPWA')).toBe(
        true,
      );
      return new Response(
        JSON.stringify([
          {
            icaoId: 'EPWA',
            temp: -7,
            wdir: 180,
            wspd: 3,
            altim: 1033,
            fltCat: 'VFR',
            rawOb: 'METAR EPWA',
          },
        ]),
      );
    };
    const app = createSkyboardWorker({ fetchImpl: mockFetch });
    const first = await app.request('http://localhost/api/metar/epwa', {}, {});
    const second = await app.request('http://localhost/api/metar/EPWA', {}, {});
    const body = (await first.json()) as { metar: { tempC: number } };
    expect(body.metar.tempC).toBe(-7);
    expect(second.status).toBe(200);
    expect(calls).toBe(1);
    const bad = await app.request('http://localhost/api/metar/EP', {}, {});
    expect(bad.status).toBe(400);
  });
});
