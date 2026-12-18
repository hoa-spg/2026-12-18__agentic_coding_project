import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DepartureBoard } from './components/DepartureBoard';
import { Disruptions } from './components/Disruptions';
import { StationSearch } from './components/StationSearch';
import { getDepartures } from './lib/api';
import { loadFavorites, saveFavorites } from './lib/favorites';
import { detectLocale, isLocale, LANGUAGE_KEY, t, type Locale } from './lib/i18n';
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
  const [locale, setLocale] = useState<Locale>(() => detectLocale());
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
    document.documentElement.lang = locale;
    document.title = t(locale, 'appTitle');
    try {
      localStorage.setItem(LANGUAGE_KEY, locale);
    } catch {
      return;
    }
  }, [locale]);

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
        <div className="app-header-row">
          <h1>{t(locale, 'appTitle')}</h1>
          <label className="language-select">
            <span>{t(locale, 'languageLabel')}</span>
            <select
              value={locale}
              onChange={(event) => {
                if (isLocale(event.target.value)) setLocale(event.target.value);
              }}
            >
              <option value="de">Deutsch</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <p>{t(locale, 'appSubtitle')}</p>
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
          locale={locale}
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
            {t(locale, 'refresh')}
          </button>
          {isFetching && <span role="status">{t(locale, 'refreshing')}</span>}
        </div>

        {isPending ? (
          <p className="panel state" role="status">
            {t(locale, 'loadingDepartures')}
          </p>
        ) : isError ? (
          <div className="panel state error" role="alert">
            <p>{t(locale, 'loadError')}</p>
            {error instanceof Error && <p className="error-detail">{error.message}</p>}
            <button type="button" onClick={() => void refetch()}>
              {t(locale, 'retry')}
            </button>
          </div>
        ) : data ? (
          <>
            <DepartureBoard
              departures={data.departures}
              updatedAt={data.updatedAt}
              now={now}
              locale={locale}
            />
            <Disruptions messages={data.messages} locale={locale} />
          </>
        ) : null}
      </main>

      <footer className="app-footer">
        <p>{t(locale, 'footer')}</p>
      </footer>
    </div>
  );
}
