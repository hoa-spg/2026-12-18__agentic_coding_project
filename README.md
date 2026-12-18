# U-Bahn Wien: Pünktlichkeit

Lokale Browser-App: Station wählen, nächste U-Bahn-Züge mit Live-Verspätung und Pünktlichkeitsbewertung sehen. Kein Login, kein Hosting.

## Start

```bash
npm install
npm run dev
```

Die App läuft unter der von Vite ausgegebenen lokalen Adresse (standardmäßig `http://localhost:5173`). Aktualisiert wird alle 30 Sekunden; der Proxy cachet 25 Sekunden.

## Stationskarte

Unter der Suche wechselt „Karte“ von der Liste zur Karte. Suche, Linienfilter, Auswahl und Favoriten bleiben erhalten. Einen Marker anklicken oder mit der Eingabe- oder Leertaste auswählen, um die Abfahrten zu sehen. Im Popup lässt sich die Station als Favorit merken.

Erst beim Öffnen der Karte lädt der Browser den Hintergrund von [OpenStreetMap](https://www.openstreetmap.org/copyright). Bei fehlender Verbindung bleiben die Stationsdaten lokal verfügbar.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver inklusive `/api/departures` |
| `npm run build` | Typprüfung und Produktionsbuild |
| `npm run typecheck` | TypeScript ohne Emission |
| `npm run lint` | ESLint |
| `npm test` | Unit-Tests mit Vitest |
| `npm run generate:stations` | Stationskatalog neu aus den OGD-CSVs erzeugen |

Der manuelle [Zeitenabgleich für Stephansplatz (Issue #6)](docs/zeitenabgleich-stephansplatz.md) dokumentiert den Vergleich von WL-Rohantwort, Proxy und UI mit Desktop-/Mobil-Screenshots sowie einen offenen Beschriftungsbefund.

## Aufbau

- `src/data/stations.json`: statischer Katalog mit `diva`, `name`, `lat`, `lon`, `lines`, `rbls` (98 Stationen).
- `server/departures.ts`: Vite-Middleware, ein WL-Request pro Station mit allen RBLs, 25-s-Cache, Fehlerzustände.
- `src/lib/normalize.ts`: Filter auf `ptMetro`, Deduplizierung, Verspätung und Statuslogik.
- `src/lib/sort.ts`: sortiert global nach effektiver Abfahrtszeit (`realAt`, sonst `plannedAt`), ohne Zeitangabe zuletzt nach `countdown`.
- `src/lib/limit.ts`: begrenzt die Abfahrten auf höchstens 4 pro Linie/Richtung (im Proxy nach der Sortierung angewendet).
- `src/lib/i18n.ts`: Oberflächentexte auf Deutsch und Englisch; Sprache folgt der Browsersprache und ist im Header umschaltbar.
- `src/App.tsx` und `src/components/`: Suche, Linienfilter, Favoriten (ohne Limit), Abfahrtstafel, Störungen.

Pünktlich ist eine Verspätung von −60 s bis +180 s. Ohne `timeReal` oder mit `realtimeSupported = false` wird nur die Planzeit angezeigt. Pro Linie/Richtung werden höchstens 4 Abfahrten angezeigt; die Begrenzung erfolgt bereits im Proxy nach der Sortierung. Züge werden nach `timeReal` (sonst `timePlanned`) sortiert; Gruppen erscheinen nach ihrer frühesten Abfahrt. `onStop` wird nur als textliches Badge angezeigt und nicht vorgezogen; abgefahrene Züge bleiben bis zum nächsten Polling in der Zeitreihenfolge.

## Datenquellen

- Wiener Linien OGD Realtime (`/ogd_realtime/monitor`), live über den lokalen Proxy.
- Stadt Wien OGD-CSVs: `wienerlinien-ogd-haltestellen.csv`, `wienerlinien-ogd-steige.csv`, `wienerlinien-ogd-linien.csv` (CC BY 4.0).
- Die offiziellen Daten enthalten U1–U4 und U6, aber keine U5.

Die Pünktlichkeitsregel folgt der ÖffiGo-Definition; ÖffiGo-Daten werden nicht verwendet.

Zusätzlich zeigt die Kopfzeile der Abfahrtstafel die Live-Quote der aktuell geladenen Abfahrten („Live: X von N pünktlich · nur Live-Daten, keine Historie“). `früh` und `spät` zählen als unpünktlich, Abfahrten ohne Echtzeit bleiben außen vor. Es werden ausschließlich die gerade geladenen Live-Daten zusammengefasst, keine Historie.

## Mitarbeit

- `main` ist geschützt: keine direkten Commits, keine direkten Pushes.
- Arbeit ausschließlich auf Feature-Branches: `feature/<issue-nr>-<kurzname>` (z. B. `feature/7-dark-bright-mode`).
- Änderungen kommen nur per Pull Request nach `main` zurück.
