import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Departure } from '../lib/types';
import { DepartureBoard } from './DepartureBoard';

function departure(line: string, towards: string, index: number): Departure {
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
});
