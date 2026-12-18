import { expect, it } from 'vitest';
import { stations } from './stations';

it('enthält für jede U-Bahn-Station gültige Koordinaten im Raum Wien', () => {
  expect(stations).toHaveLength(98);
  for (const { name, lat, lon } of stations) {
    expect(lat, name).toBeGreaterThan(47.9);
    expect(lat, name).toBeLessThan(48.5);
    expect(lon, name).toBeGreaterThan(16);
    expect(lon, name).toBeLessThan(16.8);
  }
});
