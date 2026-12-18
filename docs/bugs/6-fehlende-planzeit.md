# B1: Fehlende Planzeit wird als „keine Echtzeit“ beschriftet

Status: offen; lokaler Befund aus dem [Zeitenabgleich zu Issue #6](../zeitenabgleich-stephansplatz.md). Noch kein GitHub-Issue veröffentlicht.

## Beobachtung

Am 18.12.2026 um 16:34:16 MEZ enthielt die WL-Antwort für Stephansplatz (DIVA `60201320`, RBL 4111) eine U1-Abfahrt Richtung Praterstern:

- `timePlanned=null`
- `timeReal=2026-12-18T16:35:57+01:00`
- `countdown=1`
- `realtimeSupported=true` auf Linie und Fahrzeug

Der Proxy erhält `realAt=2026-12-18T15:35:57Z`, aber `plannedAt=null` und `delaySec=null`. Die UI zeigt korrekt Plan „–“ und Ist „16:35“, daneben zweimal „keine Echtzeit“. Die Aussage über die fehlende Echtzeit passt nicht zur vorhandenen Istzeit.

Belege: [Desktop](../assets/issue-6/desktop-praterstern.jpg), [Mobil](../assets/issue-6/mobile-praterstern.jpg).

## Reproduktion ohne Live-Abfrage

1. In einer lokalen Testantwort eine `ptMetro`-Abfahrt mit gültigem `timeReal`, `realtimeSupported=true` und `timePlanned=null` bereitstellen. Dies lässt sich aus einer Kopie der bestehenden Offline-Fixture herstellen.
2. Mit `normalizeDepartures` normalisieren und die Abfahrt in `DepartureBoard` anzeigen.
3. Auf dem geprüften Stand `b192be3` liefert `getDelaySec` erwartungsgemäß `null`; `getStatus(null)` liefert „keine Echtzeit“. `DepartureBoard` verwendet denselben Text auch dann, wenn `realAt` vorhanden ist; `formatDelay(null)` gibt ihn ebenfalls aus.

Nach Integration von Issue #4 auf `main` lautet der entsprechende Statuscode `noRealtime`. Für eine Reproduktion auf diesem Stand `DepartureBoard` mit `locale='de'` anzeigen: `statusLabel('de', 'noRealtime')` und `formatDelay('de', null)` ergeben weiterhin „keine Echtzeit“ (`statusNoRealtime` in `src/lib/i18n.ts`).

## Erwartetes Verhalten / Abnahmekriterien für eine Korrektur

- Vorhandene Istzeit und Countdown weiter anzeigen.
- Ohne Planzeit weder Verspätung berechnen noch „pünktlich“, „früh“ oder „spät“ vergeben.
- Fehlende Planzeit eindeutig kennzeichnen, beispielsweise als „keine Planzeit“ oder „nicht bewertbar“.
- Tatsächlich fehlende bzw. deaktivierte Echtzeit weiterhin von fehlender Planzeit unterscheiden.
- Eine spätere Änderung des Statusmodells mit `docs/plan.md` und den betroffenen Tests abstimmen.

Die Korrektur dieses Beschriftungsproblems ist eine Folgeaufgabe; der numerische Zeitenabgleich zu Issue #6 bleibt davon unberührt.
