import type { Departure } from './types';

export interface PunctualitySummary {
  onTime: number;
  rated: number;
}

export function summarizePunctuality(departures: Departure[]): PunctualitySummary {
  let onTime = 0;
  let rated = 0;

  for (const departure of departures) {
    if (departure.status === 'keine Echtzeit') continue;
    rated += 1;
    if (departure.status === 'pünktlich') onTime += 1;
  }

  return { onTime, rated };
}

export function formatPunctuality(summary: PunctualitySummary): string {
  if (summary.rated === 0) {
    return 'Live: keine bewerteten Züge · nur Live-Daten, keine Historie';
  }
  return `Live: ${summary.onTime} von ${summary.rated} pünktlich · nur Live-Daten, keine Historie`;
}
