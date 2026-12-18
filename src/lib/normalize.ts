import { sortDepartures } from './sort.ts';
import type {
  Departure,
  DepartureStatus,
  Message,
  Station,
  WlData,
  WlDeparture,
  WlLine,
  WlMonitor,
} from './types.ts';

export function toIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const timestamp = Date.parse(normalized);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
}

export function getDelaySec(plannedAt: string | null, realAt: string | null): number | null {
  if (!plannedAt || !realAt) return null;
  return Math.round((Date.parse(realAt) - Date.parse(plannedAt)) / 1000);
}

export function getStatus(delaySec: number | null): DepartureStatus {
  if (delaySec === null) return 'noRealtime';
  if (delaySec < -60) return 'early';
  if (delaySec > 180) return 'late';
  return 'onTime';
}

function toDeparture(line: WlLine, raw: WlDeparture): Departure | null {
  const type = raw.vehicle?.type ?? line.type;
  if (type !== 'ptMetro') return null;

  const plannedAt = toIso(raw.departureTime?.timePlanned);
  const realtimeSupported =
    line.realtimeSupported !== false && raw.vehicle?.realtimeSupported !== false;
  const realAt = realtimeSupported ? toIso(raw.departureTime?.timeReal) : null;
  const lineName = raw.vehicle?.name ?? line.name ?? '';
  const towards = raw.vehicle?.towards ?? line.towards ?? '';
  const delaySec = getDelaySec(plannedAt, realAt);

  return {
    id: `${lineName}|${towards}|${plannedAt ?? realAt ?? raw.departureTime?.countdown ?? ''}`,
    line: lineName,
    towards,
    platform: raw.vehicle?.platform ?? line.platform ?? null,
    plannedAt,
    realAt,
    countdown: typeof raw.departureTime?.countdown === 'number' ? raw.departureTime.countdown : null,
    delaySec,
    status: getStatus(delaySec),
    onStop: raw.vehicle?.onStop ?? raw.departureTime?.onStop ?? false,
  };
}

export function normalizeDepartures(monitors: WlMonitor[] | undefined): Departure[] {
  const unique = new Map<string, Departure>();

  for (const monitor of monitors ?? []) {
    for (const line of monitor.lines ?? []) {
      for (const raw of line.departures?.departure ?? []) {
        const departure = toDeparture(line, raw);
        if (!departure) continue;

        const previous = unique.get(departure.id);
        if (!previous || (!previous.realAt && departure.realAt)) {
          unique.set(departure.id, departure);
        }
      }
    }
  }

  return sortDepartures([...unique.values()]);
}

export function normalizeMessages(data: WlData | undefined, station: Station): Message[] {
  const raw = data?.trafficInfos;
  const infos = Array.isArray(raw) ? raw : (raw?.trafficInfo ?? []);
  const rbls = new Set(station.rbls);
  const lines = new Set(station.lines);
  const messages = new Map<string, Message>();

  for (const info of infos) {
    const relevantLines = info.relatedLines ?? [];
    const relevantStops = info.relatedStops ?? [];
    const relevant =
      relevantLines.some((line) => lines.has(line)) ||
      relevantStops.some((rbl) => rbls.has(rbl));
    if (!relevant) continue;

    const title = info.title?.trim() ?? '';
    const text = info.description?.trim() ?? '';
    if (!title && !text) continue;
    messages.set(`${title}|${text}`, { title, text });
  }

  return [...messages.values()];
}
