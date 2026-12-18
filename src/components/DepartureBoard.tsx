import { formatAge, formatCountdown, formatDelay, formatTime } from '../lib/format';
import { formatPunctuality, summarizePunctuality } from '../lib/punctuality';
import type { Departure } from '../lib/types';

interface Props {
  departures: Departure[];
  updatedAt: string;
  now: number;
}

const STATUS_CLASS: Record<Departure['status'], string> = {
  pünktlich: 'puenktlich',
  früh: 'frueh',
  spät: 'spaet',
  'keine Echtzeit': 'keine-echtzeit',
};

export function DepartureBoard({ departures, updatedAt, now }: Props) {
  const groups = new Map<string, Departure[]>();
  for (const departure of departures) {
    const key = `${departure.line}|${departure.towards}`;
    const group = groups.get(key) ?? [];
    group.push(departure);
    groups.set(key, group);
  }
  const punctuality = formatPunctuality(summarizePunctuality(departures));

  return (
    <section className="panel board" aria-labelledby="board-heading">
      <div className="board-heading-row">
        <h2 id="board-heading">Nächste Züge</h2>
        <p className="data-age" role="status">
          Aktualisiert {formatAge(updatedAt, now)}
        </p>
        <p className="punctuality" role="status">
          {punctuality}
        </p>
      </div>

      {departures.length === 0 ? (
        <p>Keine Abfahrten vorhanden.</p>
      ) : (
        [...groups].map(([key, group]) => (
          <div className="direction-group" key={key}>
            <h3>
              <span className={`line-badge line-${group[0].line}`}>{group[0].line}</span>
              <span>Richtung {group[0].towards}</span>
            </h3>
            <ul className="departure-list">
              {group.map((departure) => (
                <li className="departure" key={departure.id}>
                  <span className="time-pair">
                    <span>
                      <span className="time-label">Plan</span>
                      <time dateTime={departure.plannedAt ?? undefined}>
                        {formatTime(departure.plannedAt)}
                      </time>
                    </span>
                    <span>
                      <span className="time-label">Ist</span>
                      <time dateTime={departure.realAt ?? undefined}>
                        {formatTime(departure.realAt)}
                      </time>
                    </span>
                  </span>
                  <span className="countdown">{formatCountdown(departure.countdown)}</span>
                  <span className="delay">{formatDelay(departure.delaySec)}</span>
                  <span className={`status status-${STATUS_CLASS[departure.status]}`}>
                    {departure.status}
                  </span>
                  {departure.onStop && <span className="on-stop">am Bahnsteig</span>}
                  {departure.platform && (
                    <span className="platform">Bahnsteig {departure.platform}</span>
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
