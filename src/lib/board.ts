/*
 * Board data from the Worker: the query URL and a strict parser. Anything that does not match
 * the expected shape is dropped, so unvalidated upstream data never reaches the UI.
 */
import { API_URL } from './config';
import type { BoardFlight, BoardResponse } from './types';

function text(value: unknown, max = 80): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value.slice(0, max) : undefined;
}

function parseFlight(raw: unknown): BoardFlight | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const item = raw as Record<string, unknown>;
  const movement = (item.movement ?? {}) as Record<string, unknown>;
  const airport = (movement.airport ?? {}) as Record<string, unknown>;
  const scheduled = (movement.scheduledTime ?? {}) as Record<string, unknown>;
  const number = text(item.number, 12);
  if (!number) return null;
  return {
    number,
    status: text(item.status, 30),
    movement: {
      airport: { iata: text(airport.iata, 3), name: text(airport.name) },
      scheduledTime: { local: text(scheduled.local, 40) },
      gate: text(movement.gate, 8),
    },
  };
}

export function parseBoard(raw: unknown, icao: string): BoardResponse {
  if (typeof raw !== 'object' || raw === null) throw new Error('invalid board response');
  const body = raw as Record<string, unknown>;
  const status = body.status === 'ok' || body.status === 'not_connected' ? body.status : 'error';
  const list = (value: unknown) =>
    Array.isArray(value)
      ? value
          .slice(0, 200)
          .map(parseFlight)
          .filter((f): f is BoardFlight => f !== null)
      : [];
  return { icao, status, departures: list(body.departures), arrivals: list(body.arrivals) };
}

export async function fetchBoard(icao: string): Promise<BoardResponse> {
  const response = await fetch(`${API_URL}/api/board/${encodeURIComponent(icao)}`);
  if (!response.ok) throw new Error(String(response.status));
  return parseBoard(await response.json(), icao);
}
