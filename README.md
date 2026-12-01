# LEANICE

Website der Junior Company der 3CK. Auf der Startseite kann man fünf Eis-Mixes auswählen und den Becher drehen. Bei jedem Sortenwechsel kommt der neue Becher mit einer Drehung ins Bild. Die Startseite fragt außerdem automatisch nach Anwesenheit, null bis drei Wunschportionen, der Sorte jeder Portion und der Kaufwahrscheinlichkeit fürs Schulturnier. Der Browser merkt sich Entwurf und abgegebene Stimme. Das Team plant damit die Portionen pro Sorte. Die Becher, Miniaturen und Drehansichten wurden aus denselben Blender-Modellen erstellt.

[Live-Website öffnen](https://leanice-3ck.vargabenedek0409.chatgpt.site/)

## Lokal starten

Das Projekt ist mit Node.js 24 getestet. Öffne nach dem Klonen ein Terminal im Projektordner und führe diese Befehle aus.

```sh
npm ci
npm run develop
```

Die lokale Adresse steht im Terminal. Modelle, Schriften und Bilder sind im Projekt enthalten. Für Änderungen an Text, Layout oder Animation reicht Node.js.

```sh
npm run build
npm run preview
```

Der Build schreibt die Seiten nach `dist/client/` und die Abstimmungs-API nach `dist/server/`. Mit `npm run preview` kannst du das Frontend dieses Builds ansehen. Zum lokalen Abstimmen `npm run develop` verwenden. Für die [lokale Teamansicht](docs/TURNIER.md#lokal-und-live) setzt du vor dem Start einen eigenen Schlüssel.

## Was ändere ich wo?

| Aufgabe | Datei |
|---|---|
| Sortennamen, Beschreibungen, Akzentfarben und Allergene | [src/mixes.js](src/mixes.js) |
| Turniertermin, Abstimmung und Teamansicht | [docs/TURNIER.md](docs/TURNIER.md) |
| Verkaufstermin, Preis und Instagram-Link | [src/mixes.js](src/mixes.js) |
| Seitentitel, Infotext, Footer und Name des Geschäftsführers | [src/pages/index.astro](src/pages/index.astro) |
| Layout, Schriftgrößen, Karten und Handy-Ansicht | [src/styles/global.css](src/styles/global.css) |
| Sortenwahl, Pfeile und Zeigergesten | [src/components/Showcase.jsx](src/components/Showcase.jsx) |
| Drehdauer, Richtung und Hüpfer | [src/stage-motion.js](src/stage-motion.js) |
| Kamera und Licht der räumlichen Vorschau | [src/components/ProductScene.jsx](src/components/ProductScene.jsx) |
| Eiskugeln, Toppings, Bechergeometrie und Renderings | [tools/make_product.py](tools/make_product.py) |

## Mit Claude Code bearbeiten

Starte `claude` im Projektordner. Claude Code liest [CLAUDE.md](CLAUDE.md) beim Start und findet dort die Projektregeln und Einstiegspunkte. Bei einer Änderung soll es zusätzlich erklären, wie der betroffene Teil funktioniert, wo du ihn selbst anpassen kannst und was geprüft wurde. [Claude Code-Dokumentation](https://code.claude.com/docs/en/memory)

Ein möglicher erster Auftrag ist „Zeig mir kurz, wie die Sortenwahl funktioniert. Ändere dann den Beschreibungstext von Twix und sag mir, in welcher Datei ich ihn künftig finde.“

## 3D und Veröffentlichung

Die [technische Dokumentation](docs/ARCHITECTURE.md) erklärt die 3D-Ansicht, die Drehbilder für andere Browser und die Befehle zum Erzeugen der Assets. Sie enthält auch eine kurze Prüfung für Änderungen am Design.

Änderungen kannst du auf einem Git-Branch vorbereiten und als Pull Request abstimmen. Die Live-Seite wird separat im bestehenden LEANICE-Projekt in ChatGPT Sites veröffentlicht. Wer die Website live aktualisiert, übernimmt den geprüften Code in dieses Projekt und veröffentlicht den Build dort.
