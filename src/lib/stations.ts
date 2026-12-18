import stationsJson from '../data/stations.json';
import type { Station } from './types';

export const stations = stationsJson as Station[];
export const lines = [...new Set(stations.flatMap((station) => station.lines))].sort();
export const defaultStation = stations.find((station) => station.diva === '60201320') ?? stations[0];

export function findStations(query: string, line: string | null): Station[] {
  const needle = query.trim().toLocaleLowerCase('de');
  return stations.filter(
    (station) =>
      (!line || station.lines.includes(line)) &&
      (!needle || station.name.toLocaleLowerCase('de').includes(needle)),
  );
}
