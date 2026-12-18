import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import stationsJson from '../src/data/stations.json' with { type: 'json' };
import { limitDepartures } from '../src/lib/limit.ts';
import { normalizeDepartures, normalizeMessages } from '../src/lib/normalize.ts';
import type { DeparturesResponse, Station, WlResponse } from '../src/lib/types.ts';

const stations = stationsJson as Station[];
const byDiva = new Map(stations.map((station) => [station.diva, station]));
const CACHE_TTL_MS = 25_000;
const cache = new Map<string, { at: number; payload: DeparturesResponse }>();
const inflight = new Map<string, Promise<DeparturesResponse>>();

function send(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function fetchStation(station: Station): Promise<DeparturesResponse> {
  const url = new URL('https://www.wienerlinien.at/ogd_realtime/monitor');
  for (const rbl of station.rbls) {
    url.searchParams.append('stopId', String(rbl));
  }
  url.searchParams.append('activateTrafficInfo', 'stoerunglang');
  url.searchParams.append('activateTrafficInfo', 'stoerungkurz');

  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`WL-API antwortet mit HTTP ${response.status}`);
  }

  const body = (await response.json()) as WlResponse;
  if (!Array.isArray(body.data?.monitors)) {
    throw new Error('WL-API liefert keine Monitore');
  }

  return {
    station,
    departures: limitDepartures(normalizeDepartures(body.data.monitors)),
    messages: normalizeMessages(body.data, station),
    updatedAt: new Date().toISOString(),
  };
}

function getPayload(station: Station): Promise<DeparturesResponse> {
  const cached = cache.get(station.diva);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return Promise.resolve(cached.payload);
  }

  const pending = inflight.get(station.diva);
  if (pending) return pending;

  const request = fetchStation(station)
    .then((payload) => {
      cache.set(station.diva, { at: Date.now(), payload });
      return payload;
    })
    .finally(() => {
      inflight.delete(station.diva);
    });
  inflight.set(station.diva, request);
  return request;
}

function handle(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    send(res, 405, { error: 'Nur GET ist erlaubt' });
    return;
  }

  const url = new URL(req.url ?? '/', 'http://localhost');
  const diva = url.searchParams.get('diva');
  if (!diva) {
    send(res, 400, { error: 'diva fehlt' });
    return;
  }

  const station = byDiva.get(diva);
  if (!station) {
    send(res, 404, { error: 'Unbekannte Station' });
    return;
  }

  getPayload(station).then(
    (payload) => send(res, 200, payload),
    (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
      send(res, 502, { error: `Live-Daten nicht verfügbar: ${message}` });
    },
  );
}

export function departuresApi(): Plugin {
  return {
    name: 'departures-api',
    configureServer(server) {
      server.middlewares.use('/api/departures', handle);
    },
  };
}
