import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/monitor-stephansplatz.json';
import { normalizeDepartures } from './normalize';
import { departureSortTime, sortDepartures } from './sort';
import type { Departure, WlMonitor } from './types';

function departure(overrides: Partial<Departure> & { id: string }): Departure {
  return {
    line: 'U1',
    towards: 'Leopoldau',
    platform: null,
    plannedAt: null,
    realAt: null,
    countdown: null,
    delaySec: null,
    status: 'noRealtime',
    onStop: false,
    ...overrides,
  };
}

describe('Sortierung der Abfahrten', () => {
  it('sortiert nach Echtzeit statt nach Planzeit', () => {
    const late = departure({
      id: 'late',
      plannedAt: '2026-12-18T14:00:00.000Z',
      realAt: '2026-12-18T14:05:00.000Z',
    });
    const onTime = departure({
      id: 'on-time',
      plannedAt: '2026-12-18T14:02:00.000Z',
      realAt: '2026-12-18T14:02:00.000Z',
    });

    expect(sortDepartures([late, onTime]).map((item) => item.id)).toEqual(['on-time', 'late']);
  });

  it('nutzt ohne Echtzeit die Planzeit', () => {
    const withoutRealtime = departure({
      id: 'planned',
      plannedAt: '2026-12-18T14:01:00.000Z',
    });
    const late = departure({
      id: 'real',
      plannedAt: '2026-12-18T14:00:00.000Z',
      realAt: '2026-12-18T14:03:00.000Z',
    });

    expect(sortDepartures([late, withoutRealtime]).map((item) => item.id)).toEqual([
      'planned',
      'real',
    ]);
  });

  it('zieht onStop nicht künstlich vor', () => {
    const atPlatform = departure({
      id: 'at-platform',
      plannedAt: '2026-12-18T14:05:00.000Z',
      realAt: '2026-12-18T14:05:00.000Z',
      onStop: true,
    });
    const earlier = departure({
      id: 'earlier',
      plannedAt: '2026-12-18T14:00:00.000Z',
      realAt: '2026-12-18T14:00:00.000Z',
    });

    expect(sortDepartures([atPlatform, earlier]).map((item) => item.id)).toEqual([
      'earlier',
      'at-platform',
    ]);
  });

  it('sortiert Abfahrten ohne Zeitangabe zuletzt und stabil nach countdown', () => {
    const laterCountdown = departure({ id: 'later', countdown: 5 });
    const unknown = departure({ id: 'unknown' });
    const earlierCountdown = departure({ id: 'earlier', countdown: 1 });
    const timed = departure({
      id: 'timed',
      plannedAt: '2026-12-18T14:00:00.000Z',
    });

    expect(sortDepartures([laterCountdown, unknown, earlierCountdown, timed]).map((item) => item.id)).toEqual([
      'timed',
      'earlier',
      'later',
      'unknown',
    ]);
  });

  it('sortiert die echte WL-Fixture nach effektiver Zeit', () => {
    const departures = normalizeDepartures(fixture.data.monitors as WlMonitor[]);
    const times = departures.map(departureSortTime);

    expect(times.every((time) => time !== null)).toBe(true);
    expect([...times].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(times);
  });
});
