# Planungsdokument – „U-Bahn Wien: Pünktlichkeit“

Stand: 2026-12-18

## 1. Ziel

Lokale Browser-App (React): U-Bahn-Station wählen → nächste Züge mit Live-Verspätung und Pünktlichkeitsbewertung sehen. Kein Login, keine historische Statistik, kein öffentliches Hosting.

## 2. Getroffene Entscheidungen

| Punkt | Entscheidung |
| --- | --- |
| Live-Datenquelle | Eigener lokaler Proxy vor der Wiener-Linien-OGD-API (`/ogd_realtime/monitor`) |
| Pünktlichkeit | Nur live bewerten; `pünktlich` = Verspätung −60 s bis +180 s (ÖffiGo-Definition als Regel, ohne ÖffiGo-Daten zu nutzen) |
| Stationsumfang | U1–U4 und U6, Suche nach Name und Linie |
| Live-Pünktlichkeitsquote | Global pro gewählter Station über die gerade geladenen Abfahrten; kein Zeitfenster, keine Historie, keine Aufteilung nach Linie/Richtung |
| Stationsumfang | Alle U1–U6, Suche nach Name und Linie |
| Störungen | Ja, WL-Meldungen (`stoerunglang`, `stoerungkurz`) |
| Betrieb | Nur lokal (`npm run dev`), kein Deployment |
| Sprache | Deutsch und Englisch; automatisch aus der Browsersprache (`de*` → Deutsch, sonst Englisch), im Header manuell umschaltbar. Auswahl in `localStorage` (`ubahn-wien:language`), `<html lang>` und Seitentitel folgen der Sprache. |
| Störungsmeldungen | WL-Meldungen werden ungefiltert in der gelieferten Sprache angezeigt (kein `languageId`-Filter); die Sprachwahl betrifft nur die Oberfläche |
| Favoriten | Kein Limit; unbegrenzt in `localStorage` (`ubahn-wien:favorites`), Favoriten werden in der Stationsliste oben einsortiert |
| Dark Mode | Offen → Issue #7 (nicht Teil von Issue #4) |
| Sortierung der Züge | Global nach effektiver Abfahrtszeit: `realAt` (beste Live-Prognose), sonst `plannedAt`; ohne beide Zeitangaben zuletzt nach `countdown`, sonst stabile Ursprungsreihenfolge. Gruppen (Linie/Richtung) erscheinen nach ihrer frühesten Abfahrt, innerhalb der Gruppe gilt dieselbe Sortierung. `onStop` wird nur als Badge angezeigt und nicht vorgezogen; abgefahrene Züge bleiben bis zum nächsten Polling in der Zeitreihenfolge. |
| Abfahrten-Limit | Höchstens 4 Abfahrten pro Linie/Richtung, direkt im Proxy nach Deduplizierung angewendet (`src/lib/limit.ts`) und in der Abfahrtstafel zusätzlich abgesichert; kein „Mehr anzeigen“, Abfahrten ohne `countdown` werden normal mitgezählt |
| Zeitenabgleich (Issue #6) | Manuell; je zwei Züge für U1 Leopoldau/Oberlaa und U3 Simmering/Ottakring; Sichtprüfung auf Desktop- und Mobilbreite |

## 3. Datenquellen (am 2026-12-18 verifiziert)

- **Wiener Linien OGD Realtime:** `GET https://www.wienerlinien.at/ogd_realtime/monitor?stopId=4111`
  - Felder: `timePlanned`, `timeReal`, `countdown`, `realtimeSupported`, `towards`, `platform`, `onStop`, `type`.
  - `stopId` ist die RBL eines Bahnsteigs pro Richtung; wiederholter Parameter für ganze Station; alternativ `diva`/`aArea`.
  - Kein API-Key nötig. Fair Use: Abfragen nur für sichtbare Station, Intervall nicht unter 20–30 s.
  - Antwort hat **keinen** `Access-Control-Allow-Origin`-Header → direkte Browser-Anfrage nicht möglich, daher Proxy.
  - Dokumentation: <https://www.wienerlinien.at/ogd_realtime/doku/ogd/wienerlinien-echtzeitdaten-dokumentation.pdf>
- **Stationskatalog:** `https://data.wien.gv.at/csv/wienerlinien-ogd-haltestellen.csv` (DIVA-Nummer, Name, Koordinaten), `wienerlinien-ogd-steige.csv` (RBL_NUMMER je Haltestelle) und `wienerlinien-ogd-linien.csv` (U-Linien, `VERKEHRSMITTEL = ptMetro`). CC BY 4.0. Die OGD-Daten enthalten U1–U4 und U6, aber keine U5.
- **GTFS-Fahrplandaten:** `https://wienerlinien.at/ogd_realtime/doku/ogd/gtfs/gtfs.zip` (Planzeiten, Strecken). CC BY 4.0.
- **Nicht verwendet:** ÖffiGo-API. Deren 30-Tage-Pünktlichkeit würde CC BY-NC 4.0 und zusätzliche Namensnennung erfordern und passt nicht zum „nur live“-Scope.

## 4. Architektur

- **Frontend:** Vite + React + TypeScript; TanStack Query für Polling, Cache und Fehlerzustände.
- **Lokaler Proxy:** Vite-Middleware (`configureServer`) unter `/api/departures?diva=…`; nutzt das eingebaute Node-`fetch`. Ein einziger Upstream-Request pro Station mit allen RBLs, Cache 25 s, 10-s-Timeout, Merge, Filter auf `ptMetro`, Deduplizierung. Meldungen werden auf RBLs/Linien der Station gefiltert.
- **Stationskatalog:** statisch aus den drei OGD-CSVs generiert: `{ diva, name, lat, lon, lines, rbls }`; keine CSV zur Laufzeit. Ergebnis: 98 U-Bahn-Stationen.
- **Beispiel-Request:** `monitor?stopId=4111&stopId=…&activateTrafficInfo=stoerunglang&activateTrafficInfo=stoerungkurz`
- **Datenfluss:** Browser → `/api/departures?diva=…` → WL-API → Normalisierung → JSON.

## 5. Datenmodell und Bewertungsregeln

`Departure { line, towards, platform, plannedAt, realAt, countdown, delaySec, status, onStop }`

- `delaySec = timeReal − timePlanned`.
- Status: `pünktlich` (−60 … +180 s), `früh` (< −60 s), `spät` (> 180 s), `keine Echtzeit`.
- Fehlt `timeReal` oder ist `realtimeSupported = false`: nur Planzeit zeigen, **keine** Bewertung.
- Live-Quote (`src/lib/punctuality.ts`): Zähler = Abfahrten mit `status = pünktlich`; Nenner = alle bewerteten Abfahrten (`pünktlich`, `früh`, `spät`). `früh` und `spät` gelten als unpünktlich; `keine Echtzeit` wird nicht gezählt. Bei Nenner 0 wird „keine bewerteten Züge“ angezeigt. Die Quote betrifft nur die aktuell geladenen, deduplizierten Abfahrten der gewählten Station.
- Deduplizierung nach `(line, towards, plannedAt)`; `type` muss `ptMetro` sein.
- Sortierung (`src/lib/sort.ts`): effektive Abfahrtszeit ist `realAt`, ohne Echtzeit `plannedAt`; fehlen beide, wird zuletzt nach `countdown` sortiert (ohne `countdown` stabil ans Ende). Die Normalisierung sortiert vor der Begrenzung, die Abfahrtstafel zusätzlich vor der Gruppierung. Gruppen erscheinen nach ihrer frühesten Abfahrt; innerhalb der Gruppe gilt dieselbe Reihenfolge. `onStop` beeinflusst die Sortierung nicht (nur Badge), abgefahrene Züge werden nicht entfernt, sondern bis zum nächsten Polling in der Zeitreihenfolge belassen.
- Meldungen: `{ title, text }` aus der WL-Antwort; ausgefallene Züge sind daraus nicht zuverlässig erkennbar (bekanntes Limit).

## 6. UI-Skizze

- Stationssuche mit Linienfilter für U1–U4 und U6; Favoriten in `localStorage`.
- Abfahrtstafel gruppiert nach Linie/Richtung: Ziel, Planzeit, Istzeit, Countdown, Verspätungs-Badge mit Klartext (`+2 min`, `pünktlich`, `spät`, `keine Echtzeit`), Herkunft der Zeit.
- Kopfzeile der Abfahrtstafel mit Klartext-Quote „Live: X von N pünktlich · nur Live-Daten, keine Historie“ (keine Farbe als alleiniger Indikator).
- Störungsblock pro Station; Datenstand „aktualisiert vor X s“.
- Lade-, Fehler- und Leerzustände; mobile-first; Tastatur und Screenreader; Ampelfarben nie ohne Textbegleitung.
- Footer/Info-Seite: „Datenquelle: Stadt Wien – data.wien.gv.at (CC BY 4.0)“.

### Stationskarte (Issue #1)

- Die Liste bleibt die Startansicht. „Karte“ lädt Leaflet und React Leaflet bei Bedarf. Der Browser ruft dann Kartenkacheln direkt von [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) ab. Bei Ladefehlern bleiben Marker und Liste verwendbar. Keine Standortabfrage und kein Offline-Download.
- Der Generator übernimmt `WGS84_LAT` und `WGS84_LON` aus den Haltestellendaten der Stadt Wien und prüft vor dem Schreiben, ob die Koordinaten im Raum Wien liegen. Die Karte zeigt alle 98 Stationen oder die Treffer der gemeinsamen Suche und Linienfilter. U5 bleibt bis zur Aufnahme in die Quelldaten ausgeschlossen.
- Die Linienfarben kennzeichnen die Stationen, ein Stern markiert Favoriten. Die Auswahl hat einen zusätzlichen Ring. Klick, Antippen, Eingabe- oder Leertaste wählen eine Station aus. Das Popup zeigt Name, Linien und die Favoritenfunktion. Über „Karte überspringen“ erreicht man die Abfahrten direkt.
- Liste und Karte nutzen `selectedDiva` aus `App.tsx`. Filtern und Ansichtswechsel ändern die Auswahl nicht. Nur die ausgewählte Station löst Abfahrtsabfragen aus. Die Marker verwenden ausschließlich lokale Daten.

## 7. Umsetzungsschritte

1. Stationskatalog aus den WL-OGD-CSVs generieren (`npm run generate:stations`).
2. Lokalen Proxy mit Cache, Merge, Filter und Deduplizierung bauen.
3. React/Vite/TS-Grundgerüst mit TanStack Query; Adapter und Statuslogik mit Unit-Tests gegen eine echte WL-Fixture.
4. Abfahrtstafel, Stationssuche, Störungsblock, Zustände und A11y.
5. `lint`, `typecheck`, `build` und Tests; README mit Startbefehlen.

Meilensteine: M1 Datenpipeline · M2 Abfahrtstafel · M3 Störungen und Politur.

## 8. Verifikation

- Unit-Tests für Verspätungsberechnung, Statusgrenzen, Deduplizierung, Sortierung (Echtzeit, Planzeit, fehlende Echtzeit, `onStop`, echte WL-Fixture) und Live-Quote (gemischte Statuswerte, leere Menge).
- `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` (sobald vorhanden).
- Manueller Abgleich der angezeigten Zeiten mit der WL-Monitor-Antwort für Stephansplatz (`diva=60201320`) → Issue #6: am 2026-12-18 durchgeführt; [Protokoll mit acht Stichproben, Sonderfällen und Screenshots](zeitenabgleich-stephansplatz.md). Die Zeitwerte stimmen überein. Der [Bugbericht B1](bugs/6-fehlende-planzeit.md) dokumentiert die missverständliche Anzeige „keine Echtzeit“ bei fehlender Planzeit trotz vorhandener Istzeit.

## 9. Offene Punkte

1. Erledigt (Issue #2): Sortierung global nach effektiver Abfahrtszeit (`realAt`, sonst `plannedAt`; ohne Zeitangabe zuletzt nach `countdown`), umgesetzt in `src/lib/sort.ts` inklusive Unit-Tests. `onStop` bleibt reines Badge; abgefahrene Züge bleiben bis zum nächsten Polling in der Zeitreihenfolge.
2. Erledigt (Issue #3): Höchstens 4 Abfahrten pro Linie/Richtung, im Proxy begrenzt (`src/lib/limit.ts`), kein Zeitfenster und kein „Mehr anzeigen“.
3. Erledigt (Issue #4): Sprache (Deutsch/Englisch automatisch nach Browsersprache, manuell umschaltbar) und Favoriten-Limit (bewusst kein Limit) sind in Abschnitt 2 entschieden. Dark/Bright Mode → Issue #7.
4. Soll ein live abgeleiteter Indikator „pünktlich von N bewerteten Zügen“ ergänzt werden? → Issue #5.

## 10. Umsetzungsstand (2026-12-18)

Grundgerüst, Datenpipeline und UI sind angelegt: React 19.3.1, Vite 8, TanStack Query 5, TypeScript 6 (typescript-eslint 8 unterstützt noch kein TypeScript 7), Vitest 5, ESLint 10. Unit-Tests laufen gegen eine echte, auf `ptMetro` eingekürzte Monitor-Antwort für Stephansplatz; `src/App.test.tsx` prüft Suche, Linienfilter, Favoriten und Statusanzeige. Der headless DOM-Render der laufenden App enthält Titel, Station, Abfahrtstafel, Datenstand und Footer.

Zu Punkt 9.1 (Issue #2, umgesetzt): Die Abfahrten werden in `src/lib/sort.ts` global nach effektiver Abfahrtszeit sortiert (`realAt`, sonst `plannedAt`; ohne Zeitangabe zuletzt nach `countdown`). Die Normalisierung sortiert vor der Begrenzung, die Tafel zusätzlich vor der Gruppierung; Gruppen erscheinen nach ihrer frühesten Abfahrt. `onStop` wird nur als Badge angezeigt, abgefahrene Züge bleiben bis zum nächsten Polling in der Zeitreihenfolge. Zu Punkt 9.2 (Issue #3, umgesetzt): Die Abfahrtstafel zeigt höchstens 4 Abfahrten pro Linie/Richtung. Die Grenze liegt als pure Funktion in `src/lib/limit.ts`, wird im Proxy nach Normalisierung und Deduplizierung angewendet (weniger Daten über die Leitung) und ist per Unit-Test abgedeckt. Ein Zeitfenster und ein „Mehr anzeigen“ gibt es bewusst nicht; Abfahrten ohne `countdown` werden regulär mitgezählt. Die Live-Quote bezieht sich damit auf die tatsächlich geladenen, begrenzten Abfahrten. Issue #5 ist umgesetzt: `src/lib/punctuality.ts` berechnet die Live-Quote, die Kopfzeile der Abfahrtstafel zeigt sie im Klartext, Unit-Tests decken gemischte Statuswerte und die leere Menge ab, und `README.md` weist auf den reinen Live-Charakter hin. Die übrigen offenen Punkte sind als GitHub-Issues #1–#4 und #6 erfasst; Issue #7 ergänzt Dark/Bright Mode, Issue #8 die Arbeitsweise.

Zu Issue #4 (umgesetzt): Die Oberfläche liegt auf Deutsch und Englisch vor (`src/lib/i18n.ts`). Ohne gespeicherte Auswahl entscheidet die primäre Browsersprache (`de*` → Deutsch, sonst Englisch, ohne Browsersprache Deutsch); der Umschalter im Header speichert die Wahl in `localStorage`. Statuscodes im Datenmodell sind sprachneutral (`onTime`, `early`, `late`, `noRealtime`), die Anzeige übersetzt sie. WL-Störungsmeldungen bleiben unverändert in der gelieferten Sprache. Favoriten haben bewusst kein Limit.

Issue #6: Der manuelle Zeitenabgleich ist dokumentiert. Eine echte WL-Antwort mit 114 normalisierten U1/U3-Abfahrten wurde am 2026-12-18 um 16:34:16 MEZ mit dem Proxy und der UI verglichen. Je zwei Züge der vier regulären Zielgruppen stimmen bei Planzeit, Istzeit, Countdown, Verspätung und Status überein. Die Sichtprüfung erfolgte bei 1440 × 1000 und 390 × 844 CSS-Pixeln. Es wurde genau eine WL-Abfrage ausgeführt; für die Sichtprüfung wurde dieselbe Antwort im temporären Prüfprozess festgehalten. Roh-/Proxy-JSON und Hilfsskripte werden nicht versioniert. Screenshots und Protokoll liegen unter `docs/`. Der zusätzliche Beschriftungsbefund B1 bleibt offen; Anwendungscode und Live-Polling wurden nicht geändert. Lint, Typprüfung, Build und alle 11 bestehenden Offline-Tests sind erfolgreich.

## 11. Arbeitsweise

Für alle Mitarbeitenden gilt: Es wird ausschließlich auf Feature-Branches gearbeitet, nie direkt auf `main`. Branches folgen dem Muster `feature/<issue-nr>-<kurzname>` (Beispiel: `feature/7-dark-bright-mode`). Jede Änderung gelangt über einen Pull Request zurück nach `main`; `main` bleibt damit frei von Direkt-Commits.
