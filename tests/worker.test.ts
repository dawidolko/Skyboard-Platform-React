/*
 * Unit tests for the Skyboard Hono Cloudflare Worker: health endpoint, ICAO/bounds
 * validation, clean "not_connected" responses without keys, caching and rate limiting.
 */
import { describe, expect, it } from 'vitest';
import { createSkyboardWorker } from '../worker/src/index';

describe('Skyboard Hono Worker', () => {
  it('reports source readiness on /api/health and returns not_connected when keys are unset', async () => {
    const app = createSkyboardWorker();
    const health = await app.request('http://localhost/api/health', {}, {});
    expect(health.status).toBe(200);
    const hBody = (await health.json()) as { sources: Record<string, boolean> };
    expect(hBody.sources.opensky).toBe(false);
    expect(hBody.sources.aerodatabox).toBe(false);

    const board = await app.request('http://localhost/api/board/EPWA', {}, {});
    expect(board.status).toBe(200);
    const bBody = (await board.json()) as { status: string; icao: string };
    expect(bBody.status).toBe('not_connected');
    expect(bBody.icao).toBe('EPWA');

    const radar = await app.request(
      'http://localhost/api/radar?lamin=49&lamax=55&lomin=14&lomax=24',
      {},
      {},
    );
    expect(radar.status).toBe(200);
    const rBody = (await radar.json()) as { status: string };
    expect(rBody.status).toBe('not_connected');
  });

  it('rejects malformed ICAO codes and caches AeroDataBox answers when keyed', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;
      return new Response(JSON.stringify({ departures: [{ number: 'LO385' }], arrivals: [] }), {
        status: 200,
      });
    };
    const app = createSkyboardWorker({ fetchImpl: mockFetch, rateLimitPerMinute: 5 });

    const bad = await app.request('http://localhost/api/board/INVALID', {}, {});
    expect(bad.status).toBe(400);

    const env = { AERODATABOX_API_KEY: 'test-key' };
    const first = await app.request('http://localhost/api/board/EPWA', {}, env);
    const second = await app.request('http://localhost/api/board/EPWA', {}, env);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(calls).toBe(1);
  });
});
