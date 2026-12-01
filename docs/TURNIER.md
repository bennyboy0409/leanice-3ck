# Schulturnier und Mengenplanung

Beim Öffnen der Startseite erscheint die Umfrage automatisch, sobald der Tab sichtbar ist. „Später“ schließt sie für den laufenden Seitenaufruf. Beim erneuten Laden setzt sie den im Browser gespeicherten Entwurf fort. Nach erfolgreicher Abgabe öffnet sie sich nur noch über „Schulturnier“, „Stimme ändern“ oder den Direktlink mit `#turnier`. Wer vor Einführung der Mengenfrage abgestimmt hat, bekommt einmal die Gelegenheit zur Ergänzung und verwendet dabei seinen bisherigen Schlüssel.

Wer „Ja“ oder „Vielleicht“ wählt, gibt null bis drei Portionen an. Pro Portion wird eine der fünf Sorten ausgewählt. Wiederholungen sind möglich. „Zurück“ erlaubt Korrekturen. Vor der Abgabe sieht man die gesamte Auswahl und bewertet die Kaufwahrscheinlichkeit für diese Menge. „Kein Eis für mich“ überspringt Sorten und Kaufabsicht. „Nein“ speichert direkt.

| Was | Wo |
|---|---|
| Name, Anzeigedatum, ID und Stimmabgabe aktiv/inaktiv | `src/tournament.js` |
| Texte und Auswahl | `src/components/TournamentPoll.astro` |
| Becherbewegung, Farbwechsel, Handy-Ansicht | `src/styles/tournament.css` |
| Fotorealistische Becherbilder im Dialog (Higgsfield) | `public/art/turnier/cups/` |
| Sporthallen-Clip | `public/art/turnier/frost.mp4` |
| Zugang, Übersicht, Regler und CSV | `src/pages/turnier-team.astro` |
| Rechenweg | `src/planning.js` |
| HTTP-Endpunkte und Datenbankzugriffe | `worker/poll.js` |
| D1-Schema und aufeinanderfolgende Migrationen | `drizzle/*.sql` |

Die Becherfotos im Dialog wurden aus den Blender-Rendern als visuelle Referenz mit Higgsfield (GPT Image 2.6) erstellt. Die 3D-Ansicht der Startseite verwendet weiterhin das rotierbare GLB-Modell.

## Antworten und Mengen

Ein zufälliger Browser-Schlüssel wird lokal gespeichert. Die Datenbank speichert nur dessen Hash, die Veranstaltung, die Anwesenheit, die bis zu drei gewünschten Sorten und die Kaufwahrscheinlichkeit. Der Schlüssel erlaubt Änderungen im selben Browser. Mit einem anderen Gerät oder nach Löschen des Browser-Speichers ist eine weitere Stimme möglich. Die Abstimmung erfasst keine Namen oder E-Mail-Adressen. Die öffentliche Seite gibt keine Stimmenzahlen aus.

In `/turnier-team/` öffnet der Team-Schlüssel die aggregierte Auswertung. Ein optionaler Einladungslink kann mit `#key=<Schlüssel>` enden. Der Browser entfernt das Fragment nach dem Einlesen. Der Schlüssel berechtigt zur Abfrage der Summen. Wer einen Schlüssel erhalten hat, kann ihn weitergeben.

Die Teamansicht zählt jede Person für die Anwesenheit einmal, jede gewünschte Portion aber einzeln für ihre Sorte. Zwei Twix plus ein Mixed Berries ergeben zwei Wunschportionen Twix und eine Wunschportion Mixed Berries. Die Teamtabelle und ihr CSV enthalten pro Sorte die ungewichteten Wünsche nach Anwesenheit und Kaufabsicht sowie die gewichtete Mitnahmeempfehlung. Die Schätzung multipliziert für jede Stimme die Kaufquote mit der Anwesenheitsquote. Die vier Startwerte für die Kaufquote sind 90 %, 60 %, 25 % und 10 %. Die Anwesenheitsquote beträgt 100 % für „Ja“ und ist für „Vielleicht“ auf 50 % voreingestellt. Ältere Stimmen ohne Kaufwahrscheinlichkeit zählen weiter mit den ursprünglichen Gesamtquoten von 70 % bei Ja und 30 % bei Vielleicht. Pro Sorte addiert die Ansicht die erwarteten Käufe, rechnet die Reserve von standardmäßig 10 % auf und rundet auf ganze Portionen auf. Diese Werte sind Planungshilfen. „Nein“ und „Kein Eis für mich“ erhöhen keine Sorte.

Die Migration `drizzle/0001_purchase_likelihood.sql` ergänzt die bestehende Datenbank um ein optionales Feld. Die Migration `drizzle/0002_portions.sql` ergänzt die zweite und dritte Sorte. Bei früheren Stimmen zählt die bereits gespeicherte Sorte als eine Portion. Ein erneutes Absenden mit demselben Browser-Schlüssel ersetzt alle bisherigen Portionen atomar. Der CSV-Export enthält die Verteilung sowie die geplanten Portionen.

## Lokal und live

`npm ci` und `npm run develop` starten die Website mit einer temporären SQLite-Datenbank. Die lokalen Antworten sind nach dem Neustart weg. Um `/turnier-team/` zu öffnen, setze vor `npm run develop` einen eigenen lokalen Wert für `POLL_RESULTS_KEY`. Ersetze in der passenden Befehlszeile den Platzhalter durch deinen lokalen Schlüssel und gib denselben Wert in der Teamansicht ein.

- PowerShell: `$env:POLL_RESULTS_KEY = '<dein-lokaler-schlüssel>'`
- Bash: `export POLL_RESULTS_KEY='<dein-lokaler-schlüssel>'`

`npm run build` erzeugt die Astro-Seiten unter `dist/client/` und den Worker unter `dist/server/`. `npm run preview` zeigt das statische Frontend des Builds. Nutze für einen lokalen Test der Abstimmung `npm run develop`.

Der veröffentlichte Worker verwendet die D1-Bindung `DB`. Die bestehende Sites-Instanz setzt `POLL_RESULTS_KEY` als Secret. Nach dem Turnier `enabled` auf `false` setzen und veröffentlichen. Das schließt die Abstimmung, die Teamansicht bleibt zur Auswertung verfügbar. Für ein neues Turnier eine frische Ereignis-ID in `src/tournament.js` eintragen. Das trennt dessen Stimmen von früheren Veranstaltungen. Bestehende Migrationsdateien bleiben erhalten.

Vor Veröffentlichung mit zwei Browserprofilen jeweils eine Stimme abgeben, eine davon ändern und im Team-Dashboard die Summen sowie den CSV-Export prüfen. Auf Handygröße und bei reduzierter Bewegung abstimmen. Lokale Daten für diese Prüfung getrennt von Produktionsstimmen halten.
