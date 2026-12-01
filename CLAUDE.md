# LEANICE – Hinweise für Claude Code

LEANICE ist die deutschsprachige Website der Junior Company der 3CK. Astro baut eine statische Seite. Ein React-Baustein steuert die fünf Eis-Mixes. Blender liefert den Becher, die Eisformen, die Toppings und die Drehansichten. Details, Dateipfade und die Befehle zur Wiederherstellung stehen in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## So erklärst du Änderungen

- Antworte in der Sprache des Auftraggebers. Erkläre bei einer Änderung in zwei bis vier verständlichen Sätzen, was jetzt anders ist und wie der betroffene Teil funktioniert.
- Nenne die konkreten Dateien und Einstellungen, die der Auftraggeber selbst ändern kann. Erkläre z. B. bei einer Änderung der Drehdauer, welcher Wert zu welcher Phase der Animation gehört.
- Berichte, welche Prüfung du tatsächlich ausgeführt hast. Wenn du nur gebaut oder nur den Modus mit Drehbildern gesehen hast, sag das.
- Lies vor einer Änderung die relevanten Dateien. Nutze die ausführliche Dokumentation gezielt für den Bereich, den du bearbeitest. Aktualisiere sie bei Änderungen an Dateipfaden, Befehlen oder am Zusammenspiel der Renderer.

## Einstiegspunkte

| Bereich | Stelle |
|---|---|
| Sortendaten, Allergene und Verkauf | `src/mixes.js` |
| Seitenaufbau und Footer | `src/pages/index.astro` |
| Farben, Karten und Handy-Layout | `src/styles/global.css` |
| Auswahl, Pfeile, Ziehen und Tastatur | `src/components/Showcase.jsx` |
| Zeitablauf beider Renderer | `src/stage-motion.js` |
| 3D-Modell und Ersatz aus 24 Drehbildern | `src/components/ProductScene.jsx` und `src/components/SpriteScene.jsx` |
| Blender-Modell und vorbereitete Bilder | `tools/` und `public/` |

## Arbeiten und prüfen

- Installieren mit `npm ci`. Lokal starten mit `npm run develop`. Den Produktionsbuild prüfen mit `npm run build` und bei visuellen Änderungen mit `npm run preview`.
- Bei Änderungen am Becher oder an der Animation beide Darstellungswege berücksichtigen. Die Sortenwahl soll auch mit Standbildern bei reduzierter Bewegung funktionieren. Prüfe Pfeile, direkten Klick auf die Mini-Becher und Ziehen an der Hauptansicht.
- `Wrap`, `Mix-<id>` und `Air-<id>` sind Namen im GLB-Modell, die die Website verwendet. Wenn du sie änderst, passe auch die Zuordnung im Renderer an.
- Verwende bestätigte Angaben für Termine, Preise, Portionen, Allergene und Nährwerte. Bei offenen Terminen nutzt die Seite den Instagram-Hinweis.
- Die Live-Seite ist ein bestehendes ChatGPT Sites-Projekt. Ein GitHub-Commit kann lokal geprüft und danach bei einem gewünschten Live-Update separat in Sites veröffentlicht werden.

## Schulturnier

- Termin, Ereignis-ID und Ein-/Ausschalter stehen in `src/tournament.js`. Die fünf Auswahlen nutzen dieselben Produktdaten wie die 3D-Ansicht.
- `src/components/TournamentPoll.astro` enthält den Einstieg, das wischbare Sortenkarussell und die Abstimmung, `src/styles/tournament.css` die Animation. Der optional eingebundene Higgsfield-Clip in `public/art/turnier/frost.mp4` ist stumm und wird bei reduzierter Bewegung nicht geladen.
- Die Fotomotive im Turnierdialog liegen in `public/art/turnier/cups/`. Karussell, Sortenkarten und Stimmabgabe verwenden dieselbe Auswahl. Prüfe bei Änderungen Pfeile, Tastatur, Wischen und die vorausgewählte Sorte.
- `worker/poll.js` validiert und speichert Antworten in der D1-Datenbank. `src/pages/turnier-team.astro` zeigt nach Eingabe des Team-Schlüssels die Stimmen nach Kaufwahrscheinlichkeit. `src/planning.js` gewichtet Kaufabsicht und Anwesenheit und rechnet die Reserve auf. Ältere Stimmen ohne Kaufabsicht nutzen weiterhin die bisherigen Quoten.
- Eine Stimme steht für eine Person mit null bis drei Portionen. Derselbe Mix darf mehrfach vorkommen. Die drei Sortenspalten derselben Zeile werden gemeinsam überschrieben. In der Auswertung die Person einmal zählen und danach jede Portion für ihre Sorte gewichten.
- Mit `node --test tests/portions.test.js` prüfst du Speicherung, Obergrenze, Mehrfachwahl, ältere Clients und Mengenberechnung lokal.
- Prüfe den automatischen Dialog beim ersten sichtbaren Besuch, einen Neuladevorgang mitten in der Wahl und nach dem Absenden. Alte Einzelstimmen behalten ihren Browser-Schlüssel und zählen weiterhin. Die Sortenfotos im Dialog und die drehbaren Modelle auf der Hauptseite sind zwei getrennte Asset-Gruppen.
- Fasse bei Änderungen an der Umfrage den Weg einer Stimme zusammen und erkläre, welche Kaufquoten und Reserve das Team ändern kann. Nenne den lokalen Testweg und prüfe, ob eine zweite Antwort im selben Browser die erste ersetzt.
- Den Schlüssel `POLL_RESULTS_KEY` nur als Laufzeit-Secret setzen. Teile einen Team-Schlüssel nur mit berechtigten Personen. Lege ihn weder im Git-Repo noch in veröffentlichten Seiten oder Demos ab.
- Lies [die Turnierdokumentation](docs/TURNIER.md) für Datenbank, Planung, Betrieb und Abschluss.
