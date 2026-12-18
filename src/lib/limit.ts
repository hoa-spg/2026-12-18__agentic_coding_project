import type { Departure } from './types.ts';

export const MAX_DEPARTURES_PER_GROUP = 4;

export function limitDepartures(
  departures: readonly Departure[],
  maxPerGroup: number = MAX_DEPARTURES_PER_GROUP,
): Departure[] {
  const counts = new Map<string, number>();
  const result: Departure[] = [];

  for (const departure of departures) {
    const key = `${departure.line}|${departure.towards}`;
    const count = counts.get(key) ?? 0;
    if (count >= maxPerGroup) continue;
    counts.set(key, count + 1);
    result.push(departure);
  }

  return result;
}
