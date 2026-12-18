import { describe, expect, it } from 'vitest';
import { limitDepartures, MAX_DEPARTURES_PER_GROUP } from './limit';
import type { Departure } from './types';

function departure(line: string, towards: string, index: number, countdown: number | null = index): Departure {
  return {
    id: `${line}|${towards}|${index}`,
    line,
    towards,
    platform: null,
    plannedAt: null,
    realAt: null,
    countdown,
    delaySec: null,
    status: 'noRealtime',
    onStop: false,
  };
}

describe('Begrenzung der Abfahrten', () => {
  it('begrenzt jede Linie/Richtung auf vier Abfahrten und erhält die Reihenfolge', () => {
    const departures = [
      ...Array.from({ length: 6 }, (_, index) => departure('U1', 'Leopoldau', index)),
      ...Array.from({ length: 5 }, (_, index) => departure('U1', 'Oberlaa', index)),
      departure('U3', 'Simmering', 0),
    ];

    const limited = limitDepartures(departures);

    expect(MAX_DEPARTURES_PER_GROUP).toBe(4);
    expect(limited.map((item) => item.id)).toEqual([
      'U1|Leopoldau|0',
      'U1|Leopoldau|1',
      'U1|Leopoldau|2',
      'U1|Leopoldau|3',
      'U1|Oberlaa|0',
      'U1|Oberlaa|1',
      'U1|Oberlaa|2',
      'U1|Oberlaa|3',
      'U3|Simmering|0',
    ]);
  });

  it('behält Abfahrten ohne countdown ganz normal bei der Begrenzung', () => {
    const departures = [
      departure('U1', 'Leopoldau', 0, null),
      departure('U1', 'Leopoldau', 1, null),
      departure('U1', 'Leopoldau', 2, null),
      departure('U1', 'Leopoldau', 3, null),
      departure('U1', 'Leopoldau', 4, null),
    ];

    expect(limitDepartures(departures).map((item) => item.id)).toEqual([
      'U1|Leopoldau|0',
      'U1|Leopoldau|1',
      'U1|Leopoldau|2',
      'U1|Leopoldau|3',
    ]);
  });

  it('arbeitet mit einer leeren Liste und respektiert ein eigenes Limit', () => {
    expect(limitDepartures([])).toEqual([]);
    const departures = Array.from({ length: 5 }, (_, index) =>
      departure('U3', 'Simmering', index),
    );
    expect(limitDepartures(departures, 2)).toHaveLength(2);
  });
});
