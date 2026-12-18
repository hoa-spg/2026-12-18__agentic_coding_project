# Manueller Zeitenabgleich: Stephansplatz (Issue #6)

## Ergebnis

Der vereinbarte Abgleich ist abgeschlossen: je zwei Züge für U1 Richtung Leopoldau/Oberlaa und U3 Richtung Simmering/Ottakring wurden von der echten WL-Rohantwort über den lokalen Proxy bis zur sichtbaren Abfahrtstafel geprüft. Planzeit, Istzeit, Countdown, Verspätung und Pünktlichkeitsstatus stimmen für alle acht Stichproben überein. Die Darstellung wurde auf Desktop- und Mobilbreite visuell geprüft.

Ein zusätzlicher Beschriftungsbefund ist offen: Bei vorhandener Istzeit, aber fehlender Planzeit zeigt die App „keine Echtzeit“. Dieser Fall ist unten erklärt und als [lokaler Bugbericht](bugs/6-fehlende-planzeit.md) festgehalten. Der Abgleich bestätigt die Zeitwerte; er erklärt die Beschriftung nicht für fehlerfrei.

## Prüfrahmen und Herkunft

| Merkmal | Wert |
| --- | --- |
| Datum | 18.12.2026 |
| Station | Stephansplatz, DIVA `60201320` |
| Branch / geprüfter Programmstand | `feature/6-zeitenabgleich`, unveränderter Anwendungscode auf Basis von `b192be3` |
| Eingang der WL-Antwort | `2026-12-18T15:34:16.202Z` = 16:34:16,202 MEZ |
| Proxy-Datenstand `updatedAt` | `2026-12-18T15:34:16.220Z` |
| Upstream | HTTP 200; genau ein WL-Request für die Station |
| Umfang | 114 normalisierte `ptMetro`-Abfahrten, U1/U3; zusätzlich Kurzführungen nach Praterstern/Alaudagasse |
| RBL-Zuordnung aus den Monitoren | 4111: U1 Leopoldau/Praterstern; 4118: U1 Oberlaa/Alaudagasse; 4911: U3 Simmering; 4906: U3 Ottakring |
| Browser | Google Chrome unter Windows; angezeigte Uhrzeiten entsprechen Wien (MEZ, UTC+01:00) |
| Desktop | CSS-Viewport 1440 × 1000; Dokumentbreite 1425 px einschließlich Platzabzug für die Scrollleiste |
| Mobil | CSS-Viewport 390 × 844; Dokumentbreite 375 px einschließlich Platzabzug für die Scrollleiste; kein Element in `main` ragt rechts aus dem Viewport |

**Gültigkeit des Belegs:** Tabellen und Screenshots dokumentieren den oben genannten Programmstand `b192be3` zum Erfassungszeitpunkt. Die später auf `main` integrierten Änderungen aus Issues #3–#5 (Abfahrten-Limit, sprachneutrale Statuscodes/Übersetzungen und Live-Quote) sind in diesen Aufnahmen noch nicht enthalten. Die deutschen Proxy-Statuswerte in den Tabellen sind deshalb historische Werte; aktuell heißen die entsprechenden Codes `onTime`, `early`, `late` und `noRealtime`. Der Befund B1 bleibt in der deutschen Anzeige nachvollziehbar. Der Branch wurde vor dem Pull Request auf den aktuellen `main`-Stand aktualisiert; dies ersetzt keinen erneuten Live-Abgleich dieses neueren Programmstands.

WL-Request:

```text
https://www.wienerlinien.at/ogd_realtime/monitor?stopId=4111&stopId=4118&stopId=4906&stopId=4911&activateTrafficInfo=stoerunglang&activateTrafficInfo=stoerungkurz
```

Lokaler Proxy: `GET /api/departures?diva=60201320`.

## Methode

1. Die Anwendung wurde mit ihrer vorhandenen Vite-Konfiguration in einem temporären lokalen Prüfprozess gestartet. Dieser hat die echte, erfolgreiche Antwort des vom Proxy ausgeführten WL-Requests vor der Normalisierung mitgelesen. Anschließend wurde die Antwort des echten Proxy-Endpunkts separat festgehalten. Damit stammen beide Ansichten aus demselben Request; es wurden keine zeitversetzten Live-Abfragen miteinander verglichen.
2. Für die Sichtprüfung lieferte ausschließlich dieser temporäre Prüfprozess die einmal erfasste Proxy-Antwort unverändert an den Browser zurück. Das Frontend blieb unverändert. Polling im Browser erzeugte so keine weiteren WL-Abfragen und veränderte die Stichprobe nicht. Die produktive Cache-/Polling-Konfiguration wurde nicht angepasst.
3. Aus jeder der vier regulären Zielgruppen wurden die ersten zwei tatsächlich gelieferten Abfahrten gewählt. Die U1-Kurzführungen wurden zusätzlich betrachtet; sie ersetzen keine der acht vereinbarten Stichproben.
4. Die Sekundenwerte der Rohantwort und des Proxys wurden nebeneinander geprüft und die Differenz Ist minus Plan unabhängig nachgerechnet. Danach wurden Plan/Ist, Countdown, Verspätung und Status in der sichtbaren Desktop- und Mobilansicht kontrolliert. Die `datetime`-Attribute der acht UI-Zeilen wurden zusätzlich mit den Proxy-Zeitstempeln verglichen.
5. Ein einmaliger lokaler Hilfsvergleich bestätigte außerdem für alle 114 normalisierten Abfahrten die Plan-/Istzeit und den unveränderten Countdown gegenüber der Rohantwort. Dies ist kein wiederkehrender Live-Test und kein Bestandteil von `npm test`.

Rohantwort, Proxy-JSON und Hilfsskripte liegen nur im temporären Arbeitsverzeichnis außerhalb des Repositories. Versioniert werden dieses Protokoll, der lokale Bugbericht und die begrenzten Screenshot-Belege; es wird keine neue Live-JSON-Fixture angelegt. Die bestehenden Unit-Tests bleiben offline.

## Rohantwort und Proxy: acht Stichproben

Alle Zeitwerte gehören zum **18.12.2026**. WL-Spalten zeigen `HH:mm:ss+01:00`, Proxy-Spalten `HH:mm:ssZ` (UTC); der vollständige Zeitstempel beginnt jeweils mit `2026-12-18T`. Ein Stundenunterschied ist die korrekte Offset-Umrechnung. Die Proxy-Zeitwerte und die `datetime`-Attribute in der UI bezeichnen denselben Zeitpunkt.

| ID / Ziel | RBL | WL Plan (+01:00) | WL Ist (+01:00) | Proxy Plan (Z) | Proxy Ist (Z) | Countdown WL / Proxy |
| --- | --- | --- | --- | --- | --- | --- |
| L1 · U1 Leopoldau | 4111 | 16:33:00 | 16:34:20 | 15:33:00 | 15:34:20 | 0 / 0 |
| L2 · U1 Leopoldau | 4111 | 16:35:30 | 16:37:49 | 15:35:30 | 15:37:49 | 3 / 3 |
| O1 · U1 Oberlaa | 4118 | 16:33:00 | 16:35:54 | 15:33:00 | 15:35:54 | 1 / 1 |
| O2 · U1 Oberlaa | 4118 | 16:38:00 | 16:40:26 | 15:38:00 | 15:40:26 | 6 / 6 |
| S1 · U3 Simmering | 4911 | 16:34:00 | 16:34:20 | 15:34:00 | 15:34:20 | 0 / 0 |
| S2 · U3 Simmering | 4911 | 16:36:40 | 16:35:51 | 15:36:40 | 15:35:51 | 1 / 1 |
| T1 · U3 Ottakring | 4906 | 16:34:00 | 16:34:50 | 15:34:00 | 15:34:50 | 1 / 1 |
| T2 · U3 Ottakring | 4906 | 16:36:40 | 16:36:38 | 15:36:40 | 15:36:38 | 2 / 2 |

## Berechnung und sichtbare Anzeige

Die Verspätung wird vor jeder Anzeigeformatierung aus den vollständigen Sekundenwerten berechnet. „Pünktlich“ umfasst −60 bis +180 Sekunden einschließlich. Die UI zeigt Plan/Ist ohne Sekunden, den gelieferten Countdown (`0` → „jetzt“) und eine auf ganze Minuten gerundete Verspätung; bei weniger als 30 Sekunden Betrag steht dort „pünktlich“.

| ID | Plan UI | Ist UI | Countdown UI | Ist − Plan = Proxy `delaySec` | Verspätung UI | Status erwartet / Proxy / UI | Desktop / Mobil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | 16:33 | 16:34 | jetzt | +80 s | +1 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| L2 | 16:35 | 16:37 | 3 min | +139 s | +2 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| O1 | 16:33 | 16:35 | 1 min | +174 s | +3 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| O2 | 16:38 | 16:40 | 6 min | +146 s | +2 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| S1 | 16:34 | 16:34 | jetzt | +20 s | pünktlich | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| S2 | 16:36 | 16:35 | 1 min | −49 s | −1 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| T1 | 16:34 | 16:34 | 1 min | +50 s | +1 min | pünktlich / pünktlich / pünktlich | stimmt / stimmt |
| T2 | 16:36 | 16:36 | 2 min | −2 s | pünktlich | pünktlich / pünktlich / pünktlich | stimmt / stimmt |

Die scheinbaren Unterschiede sind erklärt: L2 zeigt 16:35/16:37, obwohl die sekundengenaue Differenz 139 s beträgt. S2 bleibt mit −49 s pünktlich, auch wenn die gerundete Abweichung −1 min lautet. Ebenso ist O1 mit +174 s pünktlich; ein gerundetes Minutenlabel entscheidet nicht über den Status. L1 und S1 haben `onStop=true`; „am Bahnsteig“ wird zusätzlich zu „jetzt“ angezeigt.

## Zusätzliche Fälle und Abweichungen

| Fall | WL Plan / Ist (MEZ) | Proxy Plan / Ist (UTC) | Countdown | Differenz / UI | Bewertung |
| --- | --- | --- | --- | --- | --- |
| U1 Alaudagasse, erste Abfahrt | 16:30:30 / 16:34:50 | 15:30:30Z / 15:34:50Z | 1 / 1 min | +260 s / +4 min | korrekt „spät“ |
| U1 Alaudagasse, zweite Abfahrt | 16:35:30 / 16:38:59 | 15:35:30Z / 15:38:59Z | 4 / 4 min | +209 s / +3 min | korrekt „spät“, obwohl das Minutenlabel ebenfalls +3 min lautet wie bei O1 |
| U3 Simmering, dritte Abfahrt | 16:39:20 / 16:38:19 | 15:39:20Z / 15:38:19Z | 4 / 4 min | −61 s / −1 min | korrekt „früh“; im mobilen Simmering-Beleg sichtbar |
| U1 Praterstern | `null` / 16:35:57 | `null` / 15:35:57Z | 1 / 1 min | `delaySec=null`; UI Plan „–“, Ist 16:35 | keine Pünktlichkeitsbewertung möglich; Beschriftungsbefund B1 |

**B1 – „keine Echtzeit“ trotz vorhandener Istzeit:** Die Praterstern-Abfahrt hat in der WL-Antwort `realtimeSupported=true` und `timeReal`, aber keine Planzeit. Ohne Planzeit ist die Differenz nicht berechenbar. Der Proxy verwendet dafür wie vorgesehen bei `delaySec=null` den bestehenden Status „keine Echtzeit“; die UI übernimmt ihn sowohl als Abweichungstext als auch als Badge. Die numerische Behandlung ist korrekt, die Formulierung ist missverständlich. Erwartet wäre beispielsweise „keine Planzeit“ oder „nicht bewertbar“. Siehe [Bugbericht mit Reproduktion und Abnahmekriterien](bugs/6-fehlende-planzeit.md). Es wurde dafür kein GitHub-Issue veröffentlicht.

**Datenalter und Countdown:** Die Screenshots zeigen die festgehaltene Antwort, daher steigt „Aktualisiert vor …“, während der originale Countdown unverändert bleibt. Dies ist Teil der Prüfmethode. Der Abgleich bewertet den Countdown zum Erfassungszeitpunkt; er belegt keine sekundengenaue Fortschreibung zwischen zwei Polls. Die weitere Sortier-/Zeitbasisentscheidung bleibt Issue #2.

## Visuelle Sichtprüfung und Belege

Auf beiden Breiten wurden die acht Zeilen sowie die Kurzführungen betrachtet: Plan/Ist sind getrennt beschriftet, Countdown und Verspätung lesbar, der Status enthält Klartext und Farbe, Bahnsteig und `onStop`-Hinweis sind sichtbar. In der Mobilansicht wandert das Status-Badge in eine zusätzliche Zeile; es überlagert keine Zeitwerte. Die langen Abfahrtstafeln lassen sich vertikal durchscrollen. Kein horizontaler Seitenüberlauf wurde festgestellt. Die Browserkonsole meldete während der Prüfung keine Warnungen oder Fehler.

Kopfbereich mit Stationsauswahl und gewähltem Stephansplatz wurde auf beiden Breiten betrachtet. Im mobilen Footer-Beleg sind außerdem die stationsbezogene Störungsmeldung und die Datenquellenangabe sichtbar. Es handelt sich um eine Prüfung der responsiven Browserdarstellung, nicht um einen Test auf einem physischen Mobilgerät. Die Screenshots sind unveränderte Browseraufnahmen.

| Ansicht / Zielgruppe | Desktop | Mobil |
| --- | --- | --- |
| Kopfbereich / Station | [Screenshot](assets/issue-6/desktop-overview.jpg) | [Screenshot](assets/issue-6/mobile-overview.jpg) |
| U1 Leopoldau (L1, L2) | [Screenshot](assets/issue-6/desktop-leopoldau.jpg) | [Screenshot](assets/issue-6/mobile-leopoldau.jpg) |
| U1 Oberlaa (O1, O2) | [Screenshot](assets/issue-6/desktop-oberlaa.jpg) | [Screenshot](assets/issue-6/mobile-oberlaa.jpg) |
| U3 Simmering (S1, S2) | [Screenshot](assets/issue-6/desktop-simmering.jpg) | [Screenshot, auch „früh“](assets/issue-6/mobile-simmering.jpg) |
| U3 Ottakring (T1, T2) | [Screenshot](assets/issue-6/desktop-ottakring.jpg) | [Screenshot](assets/issue-6/mobile-ottakring.jpg) |
| U1 Alaudagasse („spät“) | [Screenshot](assets/issue-6/desktop-alaudagasse.jpg) | [Screenshot](assets/issue-6/mobile-alaudagasse.jpg) |
| U1 Praterstern (B1) | [Screenshot](assets/issue-6/desktop-praterstern.jpg) | [Screenshot](assets/issue-6/mobile-praterstern.jpg) |
| Störung / Quellenangabe | — | [Screenshot](assets/issue-6/mobile-footer.jpg) |

## Weitere Prüfungen

Am 18.12.2026 erfolgreich ausgeführt:

- `npm run lint`
- `npm run typecheck`
- `npm test`: 2 Testdateien, 11 Tests bestanden; bestehende Offline-Fixture/Mocks
- `npm run build`: Typprüfung und Vite-Produktionsbuild erfolgreich

Der Anwendungscode wurde für dieses Dokumentations-Issue nicht geändert. Die offenen Fragen aus Issue #6 sind für diesen Durchlauf entschieden: manueller Abgleich, acht Stichproben über die vier regulären Richtungen, Desktop- und Mobilbreite. B1 bleibt als nachvollziehbare Folgeaufgabe dokumentiert.
