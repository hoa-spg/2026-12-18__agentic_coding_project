import { describe, expect, it } from 'vitest';
import { formatPunctuality, summarizePunctuality } from './punctuality';
import type { Departure, DepartureStatus } from './types';

function departure(status: DepartureStatus): Departure {
  return {
    id: status,
    line: 'U1',
    towards: 'Leopoldau',
    platform: null,
    plannedAt: null,
    realAt: status === 'keine Echtzeit' ? null : '2026-12-18T14:00:00.000Z',
    countdown: null,
    delaySec: status === 'keine Echtzeit' ? null : 0,
    status,
    onStop: false,
  };
}

describe('Live-Pünktlichkeitsquote', () => {
  it('zählt früh und spät als unpünktlich und lässt keine Echtzeit außen vor', () => {
    const summary = summarizePunctuality([
      departure('pünktlich'),
      departure('pünktlich'),
      departure('pünktlich'),
      departure('früh'),
      departure('spät'),
      departure('keine Echtzeit'),
      departure('keine Echtzeit'),
    ]);

    expect(summary).toEqual({ onTime: 3, rated: 5 });
    expect(formatPunctuality(summary)).toBe(
      'Live: 3 von 5 pünktlich · nur Live-Daten, keine Historie',
    );
  });

  it('arbeitet mit einer leeren Menge', () => {
    const summary = summarizePunctuality([]);

    expect(summary).toEqual({ onTime: 0, rated: 0 });
    expect(formatPunctuality(summary)).toBe(
      'Live: keine bewerteten Züge · nur Live-Daten, keine Historie',
    );
  });
});
