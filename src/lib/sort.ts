import type { Departure } from './types.ts';

function parseTime(value: string | null): number | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function departureSortTime(departure: Departure): number | null {
  return parseTime(departure.realAt) ?? parseTime(departure.plannedAt);
}

export function sortDepartures(departures: readonly Departure[]): Departure[] {
  return departures
    .map((departure, index) => ({
      departure,
      index,
      time: departureSortTime(departure),
    }))
    .sort((a, b) => {
      if (a.time !== null && b.time !== null) {
        return a.time - b.time || a.index - b.index;
      }
      if (a.time !== null) return -1;
      if (b.time !== null) return 1;

      const countdownA = a.departure.countdown;
      const countdownB = b.departure.countdown;
      if (countdownA !== null && countdownB !== null) {
        return countdownA - countdownB || a.index - b.index;
      }
      if (countdownA !== null) return -1;
      if (countdownB !== null) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.departure);
}
