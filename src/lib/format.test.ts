import { describe, expect, it } from 'vitest';
import {
  formatAge,
  formatCountdown,
  formatDelay,
  formatTime,
  statusLabel,
} from './format';

describe('Formatierung', () => {
  it('übersetzt Statusbezeichnungen', () => {
    expect(statusLabel('de', 'onTime')).toBe('pünktlich');
    expect(statusLabel('de', 'early')).toBe('früh');
    expect(statusLabel('de', 'late')).toBe('spät');
    expect(statusLabel('de', 'noRealtime')).toBe('keine Echtzeit');
    expect(statusLabel('en', 'onTime')).toBe('on time');
    expect(statusLabel('en', 'early')).toBe('early');
    expect(statusLabel('en', 'late')).toBe('late');
    expect(statusLabel('en', 'noRealtime')).toBe('no realtime');
  });

  it('formatiert Countdown sprachabhängig', () => {
    expect(formatCountdown('de', 0)).toBe('jetzt');
    expect(formatCountdown('en', 0)).toBe('now');
    expect(formatCountdown('en', 5)).toBe('5 min');
    expect(formatCountdown('de', null)).toBe('–');
  });

  it('formatiert Verspätungen sprachabhängig', () => {
    expect(formatDelay('de', null)).toBe('keine Echtzeit');
    expect(formatDelay('en', null)).toBe('no realtime');
    expect(formatDelay('de', 20)).toBe('pünktlich');
    expect(formatDelay('en', 20)).toBe('on time');
    expect(formatDelay('de', 120)).toBe('+2 min');
    expect(formatDelay('en', -120)).toBe('−2 min');
  });

  it('formatiert das Datenalter sprachabhängig', () => {
    const updatedAt = '2026-12-18T14:00:00.000Z';
    const now = Date.parse(updatedAt) + 125_000;
    expect(formatAge('de', updatedAt, now)).toBe('vor 2 min');
    expect(formatAge('en', updatedAt, now)).toBe('2 min ago');
    expect(formatAge('de', updatedAt, Date.parse(updatedAt) + 5_000)).toBe('vor 5 s');
    expect(formatAge('en', updatedAt, Date.parse(updatedAt) + 5_000)).toBe('5 s ago');
  });

  it('formatiert Uhrzeiten und fehlende Werte', () => {
    expect(formatTime('de', null)).toBe('–');
    expect(formatTime('de', '2026-12-18T14:30:00.000Z')).toMatch(/^\d{2}:\d{2}$/);
    expect(formatTime('en', '2026-12-18T14:30:00.000Z')).toMatch(/^\d{2}:\d{2}$/);
  });
});
