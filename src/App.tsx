import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DepartureBoard } from './components/DepartureBoard';
import { Disruptions } from './components/Disruptions';
import { StationSearch } from './components/StationSearch';
import { getDepartures } from './lib/api';
import { loadFavorites, saveFavorites } from './lib/favorites';
import { defaultStation, findStations, lines, stations } from './lib/stations';
import type { Station } from './lib/types';

const byDiva = new Map(stations.map((station) => [station.diva, station]));
const SELECTED_KEY = 'ubahn-wien:selected';

function initialStation(): string {
  try {
    const saved = localStorage.getItem(SELECTED_KEY);
    return saved && byDiva.has(saved) ? saved : defaultStation.diva;
  } catch {
    return defaultStation.diva;
  }
}

export default function App() {
  const [selectedDiva, setSelectedDiva] = useState(initialStation);
  const [query, setQuery] = useState('');
  const [line, setLine] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_KEY, selectedDiva);
    } catch {
      return;
    }
  }, [selectedDiva]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5_000);
    return () => window.clearInterval(timer);
  }, []);

  const station: Station = byDiva.get(selectedDiva) ?? defaultStation;

  const results = useMemo(() => {
    const found = findStations(query, line);
    if (query || line) return found;
    const favoriteSet = new Set(favorites);
    return [...found].sort(
      (a, b) =>
        Number(favoriteSet.has(b.diva)) - Number(favoriteSet.has(a.diva)) ||
        a.name.localeCompare(b.name, 'de'),
    );
  }, [query, line, favorites]);

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['departures', station.diva],
    queryFn: ({ signal }) => getDepartures(station.diva, signal),
    refetchInterval: 30_000,
    staleTime: 20_000,
    retry: 1,
  });

  const toggleFavorite = useCallback((diva: string) => {
    setFavorites((current) =>
      current.includes(diva) ? current.filter((id) => id !== diva) : [...current, diva],
    );
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>U-Bahn Wien: Pünktlichkeit</h1>
        <p>
          Nächste Züge mit Live-Verspätung. Pünktlich bedeutet eine Verspätung von −60 s bis +180 s.
        </p>
      </header>

      <main>
        <StationSearch
          query={query}
          onQueryChange={setQuery}
          line={line}
          onLineChange={setLine}
          lines={lines}
          results={results}
          selectedDiva={station.diva}
          favorites={favorites}
          onSelect={setSelectedDiva}
          onToggleFavorite={toggleFavorite}
        />

        <section className="panel selected" aria-labelledby="selected-heading">
          <h2 id="selected-heading" tabIndex={-1} aria-live="polite">{station.name}</h2>
          <p className="station-lines">
            {station.lines.map((value) => (
              <span key={value} className={`line-dot line-${value}`}>
                {value}
              </span>
            ))}
          </p>
        </section>

        <div className="board-actions">
          <button type="button" onClick={() => void refetch()} disabled={isFetching}>
            Aktualisieren
          </button>
          {isFetching && <span role="status">Lade neue Daten …</span>}
        </div>

        {isPending ? (
          <p className="panel state" role="status">
            Lade Abfahrten …
          </p>
        ) : isError ? (
          <div className="panel state error" role="alert">
            <p>{error instanceof Error ? error.message : 'Daten konnten nicht geladen werden.'}</p>
            <button type="button" onClick={() => void refetch()}>
              Erneut versuchen
            </button>
          </div>
        ) : data ? (
          <>
            <DepartureBoard departures={data.departures} updatedAt={data.updatedAt} now={now} />
            <Disruptions messages={data.messages} />
          </>
        ) : null}
      </main>

      <footer className="app-footer">
        <p>
          Datenquelle: Stadt Wien – data.wien.gv.at (CC BY 4.0), Wiener Linien OGD Realtime.
          Pünktlichkeitsregel nach ÖffiGo, ohne deren Daten zu verwenden.
        </p>
      </footer>
    </div>
  );
}
