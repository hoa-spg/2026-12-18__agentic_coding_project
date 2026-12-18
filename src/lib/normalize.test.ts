import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/monitor-stephansplatz.json';
import { getDelaySec, getStatus, normalizeDepartures, normalizeMessages, toIso } from './normalize';
import type { Station, WlData, WlMonitor } from './types';

const stephansplatz: Station = {
  diva: '60201320',
  name: 'Stephansplatz',
  lat: 48.208134,
  lon: 16.371634,
  lines: ['U1', 'U3'],
  rbls: [4111, 4118, 4906, 4911],
};

describe('Zeit und Status', () => {
  it('versteht WL-Zeitstempel mit Offset ohne Doppelpunkt', () => {
    expect(toIso('2026-12-18T15:46:40.000+0100')).toBe('2026-12-18T14:46:40.000Z');
  });

  it('berechnet die Verspätung in Sekunden', () => {
    expect(
      getDelaySec('2026-12-18T14:46:40.000Z', '2026-12-18T14:49:47.000Z'),
    ).toBe(187);
  });

  it('hält die Statusgrenzen ein', () => {
    expect(getStatus(null)).toBe('keine Echtzeit');
    expect(getStatus(-61)).toBe('früh');
    expect(getStatus(-60)).toBe('pünktlich');
    expect(getStatus(0)).toBe('pünktlich');
    expect(getStatus(180)).toBe('pünktlich');
    expect(getStatus(181)).toBe('spät');
  });
});

describe('Normalisierung', () => {
  const monitors = fixture.data.monitors as WlMonitor[];

  it('filtert auf ptMetro und verarbeitet die echte WL-Fixture', () => {
    const departures = normalizeDepartures(monitors);

    expect(departures).toHaveLength(20);
    expect(new Set(departures.map((departure) => departure.line))).toEqual(new Set(['U1', 'U3']));
    expect(departures.every((departure) => departure.plannedAt && departure.realAt)).toBe(true);
    expect(departures.every((departure) => departure.delaySec !== null)).toBe(true);
    expect(departures.every((departure) => departure.status !== 'keine Echtzeit')).toBe(true);
  });

  it('dedapliziert nach Linie, Richtung und Planzeit und bevorzugt Echtzeit', () => {
    const time = { timePlanned: '2026-12-18T15:00:00.000+0100' };
    const monitors: WlMonitor[] = [
      {
        lines: [
          {
            name: 'U1',
            towards: 'Leopoldau',
            type: 'ptMetro',
            departures: {
              departure: [
                { departureTime: { ...time }, vehicle: { type: 'ptMetro' } },
                {
                  departureTime: { ...time, timeReal: '2026-12-18T15:02:00.000+0100' },
                  vehicle: { type: 'ptMetro' },
                },
              ],
            },
          },
        ],
      },
    ];

    const departures = normalizeDepartures(monitors);
    expect(departures).toHaveLength(1);
    expect(departures[0].delaySec).toBe(120);
  });

  it('bewertet Verbindungen ohne Echtzeit nicht', () => {
    const monitors: WlMonitor[] = [
      {
        lines: [
          {
            name: 'U6',
            towards: 'Siebenhirten',
            type: 'ptMetro',
            realtimeSupported: false,
            departures: {
              departure: [
                {
                  departureTime: {
                    timePlanned: '2026-12-18T15:00:00.000+0100',
                    timeReal: '2026-12-18T15:05:00.000+0100',
                  },
                  vehicle: { name: 'U6', towards: 'Siebenhirten', type: 'ptMetro' },
                },
              ],
            },
          },
        ],
      },
    ];

    const [departure] = normalizeDepartures(monitors);
    expect(departure.realAt).toBeNull();
    expect(departure.status).toBe('keine Echtzeit');
    expect(departure.plannedAt).toBe('2026-12-18T14:00:00.000Z');
  });

  it('filtert Störungen nach RBL oder Linie und entfernt Duplikate', () => {
    const data: WlData = {
      trafficInfos: [
        {
          title: 'U1 gestört',
          description: 'Ersatzverkehr',
          relatedStops: [4111],
          relatedLines: ['U1'],
        },
        {
          title: 'U3 gestört',
          description: 'Verzögerungen',
          relatedLines: ['U3'],
          relatedStops: [],
        },
        {
          title: 'U4 gestört',
          description: 'Unbeteiligt',
          relatedLines: ['U4'],
          relatedStops: [9999],
        },
        {
          title: 'U1 gestört',
          description: 'Ersatzverkehr',
          relatedStops: [4118],
        },
      ],
    };

    expect(normalizeMessages(data, stephansplatz)).toEqual([
      { title: 'U1 gestört', text: 'Ersatzverkehr' },
      { title: 'U3 gestört', text: 'Verzögerungen' },
    ]);
  });

  it('liest Störungen auch aus dem gewrappeden Format', () => {
    const data: WlData = {
      trafficInfos: {
        trafficInfo: [{ title: 'Aufzug', description: 'Außer Betrieb', relatedStops: [4906] }],
      },
    };

    expect(normalizeMessages(data, stephansplatz)).toHaveLength(1);
  });
});
