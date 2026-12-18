import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { formatTime } from '../lib/format';
import type { Departure } from '../lib/types';
import { DepartureBoard } from './DepartureBoard';

function departure(
  line: string,
  towards: string,
  index: number,
  overrides: Partial<Departure> = {},
): Departure {
  return {
    id: `${line}|${towards}|${index}`,
    line,
    towards,
    platform: null,
    plannedAt: '2026-12-18T14:00:00.000Z',
    realAt: '2026-12-18T14:00:00.000Z',
    countdown: index,
    delaySec: 0,
    status: 'onTime',
    onStop: false,
    ...overrides,
  };
}

afterEach(cleanup);

describe('Abfahrtstafel', () => {
  it('zeigt höchstens vier Abfahrten pro Linie/Richtung und begrenzt die Quote entsprechend', () => {
    const departures = [
      ...Array.from({ length: 6 }, (_, index) => departure('U1', 'Leopoldau', index)),
      ...Array.from({ length: 5 }, (_, index) => departure('U1', 'Oberlaa', index)),
    ];

    const { container } = render(
      <DepartureBoard
        departures={departures}
        updatedAt="2026-12-18T14:00:00.000Z"
        now={Date.parse('2026-12-18T14:00:05.000Z')}
        locale="de"
      />,
    );

    expect(container.querySelectorAll('.departure-list')).toHaveLength(2);
    expect(container.querySelectorAll('.departure')).toHaveLength(8);
    expect(
      screen.getByText('Live: 8 von 8 pünktlich · nur Live-Daten, keine Historie'),
    ).toBeTruthy();
  });

  it('sortiert Abfahrten und Gruppen nach der effektiven Zeit', () => {
    const departures = [
      departure('U3', 'Simmering', 0, {
        id: 'U3-later',
        plannedAt: '2026-12-18T14:07:00.000Z',
        realAt: '2026-12-18T14:07:00.000Z',
      }),
      departure('U1', 'Leopoldau', 0, {
        id: 'U1-later',
        plannedAt: '2026-12-18T14:10:00.000Z',
        realAt: '2026-12-18T14:10:00.000Z',
      }),
      departure('U1', 'Leopoldau', 1, {
        id: 'U1-earlier',
        plannedAt: '2026-12-18T14:05:00.000Z',
        realAt: '2026-12-18T14:05:00.000Z',
      }),
    ];

    const { container } = render(
      <DepartureBoard
        departures={departures}
        updatedAt="2026-12-18T14:00:00.000Z"
        now={Date.parse('2026-12-18T14:00:05.000Z')}
        locale="de"
      />,
    );

    const groups = [...container.querySelectorAll('.direction-group')];
    expect(groups.map((group) => group.querySelector('h3')?.textContent)).toEqual([
      'U1Richtung Leopoldau',
      'U3Richtung Simmering',
    ]);
    expect(groups[0].querySelectorAll('.departure')[0].textContent).toContain(
      formatTime('de', '2026-12-18T14:05:00.000Z'),
    );
    expect(groups[0].querySelectorAll('.departure')[1].textContent).toContain(
      formatTime('de', '2026-12-18T14:10:00.000Z'),
    );
  });
});
