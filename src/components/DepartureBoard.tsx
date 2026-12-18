import { formatAge, formatCountdown, formatDelay, formatTime, statusLabel } from '../lib/format';
import { limitDepartures } from '../lib/limit';
import { formatPunctuality, summarizePunctuality } from '../lib/punctuality';
import { sortDepartures } from '../lib/sort';

import { t, type Locale } from '../lib/i18n';
import type { Departure } from '../lib/types';

interface Props {
  departures: Departure[];
  updatedAt: string;
  now: number;
  locale: Locale;
}

export function DepartureBoard({ departures, updatedAt, now, locale }: Props) {
  const limited = limitDepartures(sortDepartures(departures));
  const groups = new Map<string, Departure[]>();
  for (const departure of limited) {
    const key = `${departure.line}|${departure.towards}`;
    const group = groups.get(key) ?? [];
    group.push(departure);
    groups.set(key, group);
  }
  const punctuality = formatPunctuality(summarizePunctuality(limited));

  return (
    <section className="panel board" aria-labelledby="board-heading">
      <div className="board-heading-row">
        <h2 id="board-heading">{t(locale, 'boardHeading')}</h2>
        <p className="data-age" role="status">
          {t(locale, 'updatedAge', { age: formatAge(locale, updatedAt, now) })}
        </p>
        <p className="punctuality" role="status">
          {punctuality}
        </p>
      </div>

      {limited.length === 0 ? (
        <p>{t(locale, 'noDepartures')}</p>
      ) : (
        [...groups].map(([key, group]) => (
          <div className="direction-group" key={key}>
            <h3>
              <span className={`line-badge line-${group[0].line}`}>{group[0].line}</span>
              <span>{t(locale, 'direction', { towards: group[0].towards })}</span>
            </h3>
            <ul className="departure-list">
              {group.map((departure) => (
                <li className="departure" key={departure.id}>
                  <span className="time-pair">
                    <span>
                      <span className="time-label">{t(locale, 'plannedLabel')}</span>
                      <time dateTime={departure.plannedAt ?? undefined}>
                        {formatTime(locale, departure.plannedAt)}
                      </time>
                    </span>
                    <span>
                      <span className="time-label">{t(locale, 'actualLabel')}</span>
                      <time dateTime={departure.realAt ?? undefined}>
                        {formatTime(locale, departure.realAt)}
                      </time>
                    </span>
                  </span>
                  <span className="countdown">{formatCountdown(locale, departure.countdown)}</span>
                  <span className="delay">{formatDelay(locale, departure.delaySec)}</span>
                  <span className={`status status-${departure.status}`}>
                    {statusLabel(locale, departure.status)}
                  </span>
                  {departure.onStop && <span className="on-stop">{t(locale, 'onStop')}</span>}
                  {departure.platform && (
                    <span className="platform">
                      {t(locale, 'platform', { platform: departure.platform })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
