import type { Station } from '../lib/types';

interface Props {
  query: string;
  onQueryChange: (value: string) => void;
  line: string | null;
  onLineChange: (value: string | null) => void;
  lines: string[];
  results: Station[];
  selectedDiva: string;
  favorites: string[];
  onSelect: (diva: string) => void;
  onToggleFavorite: (diva: string) => void;
}

export function StationSearch({
  query,
  onQueryChange,
  line,
  onLineChange,
  lines,
  results,
  selectedDiva,
  favorites,
  onSelect,
  onToggleFavorite,
}: Props) {
  return (
    <section className="panel search" aria-labelledby="search-heading">
      <h2 id="search-heading">Station wählen</h2>
      <label htmlFor="station-query">Name oder Teil des Namens</label>
      <input
        id="station-query"
        type="search"
        value={query}
        placeholder="z. B. Stephansplatz"
        autoComplete="off"
        onChange={(event) => onQueryChange(event.target.value)}
      />

      <fieldset className="line-filter">
        <legend>Linie</legend>
        <button type="button" aria-pressed={line === null} onClick={() => onLineChange(null)}>
          Alle
        </button>
        {lines.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={line === value}
            className={`line-filter-button line-${value}`}
            onClick={() => onLineChange(value)}
          >
            {value}
          </button>
        ))}
      </fieldset>

      <p className="result-count" role="status">
        {results.length} Stationen
      </p>
      {results.length === 0 ? (
        <p>Keine passende Station gefunden.</p>
      ) : (
        <ul className="station-list">
          {results.map((station) => {
            const isFavorite = favorites.includes(station.diva);
            return (
              <li key={station.diva}>
                <button
                  type="button"
                  className="station-button"
                  aria-current={selectedDiva === station.diva ? 'true' : undefined}
                  onClick={() => onSelect(station.diva)}
                >
                  <span className="station-name">{station.name}</span>
                  <span className="station-lines">
                    {station.lines.map((value) => (
                      <span key={value} className={`line-dot line-${value}`}>
                        {value}
                      </span>
                    ))}
                  </span>
                </button>
                <button
                  type="button"
                  className="favorite-button"
                  aria-pressed={isFavorite}
                  aria-label={`${isFavorite ? 'Favorit entfernen' : 'Als Favorit merken'}: ${station.name}`}
                  onClick={() => onToggleFavorite(station.diva)}
                >
                  {isFavorite ? 'Gemerkt' : 'Merken'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
