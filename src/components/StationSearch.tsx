import { t, type Locale } from '../lib/i18n';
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
  locale: Locale;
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
  locale,
}: Props) {
  return (
    <section className="panel search" aria-labelledby="search-heading">
      <h2 id="search-heading">{t(locale, 'stationSearchHeading')}</h2>
      <label htmlFor="station-query">{t(locale, 'stationQueryLabel')}</label>
      <input
        id="station-query"
        type="search"
        value={query}
        placeholder={t(locale, 'stationQueryPlaceholder')}
        autoComplete="off"
        onChange={(event) => onQueryChange(event.target.value)}
      />

      <fieldset className="line-filter">
        <legend>{t(locale, 'lineLegend')}</legend>
        <button type="button" aria-pressed={line === null} onClick={() => onLineChange(null)}>
          {t(locale, 'lineAll')}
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
        {t(locale, results.length === 1 ? 'stationCountOne' : 'stationCountMany', {
          count: results.length,
        })}
      </p>
      {results.length === 0 ? (
        <p>{t(locale, 'noStationsFound')}</p>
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
                  aria-label={`${t(locale, isFavorite ? 'favoriteRemove' : 'favoriteAdd')}: ${station.name}`}
                  onClick={() => onToggleFavorite(station.diva)}
                >
                  {t(locale, isFavorite ? 'favoriteSaved' : 'favoriteSave')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
