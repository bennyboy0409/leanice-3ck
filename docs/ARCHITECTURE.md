# So funktioniert LEANICE

## Von der Startseite zur Sortenwahl

Astro baut [index.astro](../src/pages/index.astro) als HTML. Header, Abschnitt zur Idee, Verkauf und Footer sind statisch. `<Showcase client:load />` startet den interaktiven Teil im Browser. Alle fünf Mixes stehen in [mixes.js](../src/mixes.js). Diese Datei liefert Text, Akzentfarbe, Lichtfarbe und die Pfade der drei Bildvarianten einer Sorte.

`Showcase.jsx` speichert den ausgewählten Index und die Wechselrichtung. Die große Vorschau, der markierte Mini-Becher, die Beschreibung und der Akzent folgen dieser Auswahl. Der linke Pfeil holt die vorige Sorte von links. Der rechte Pfeil holt die nächste Sorte von rechts. Die Auswahl läuft am Ende der Liste wieder zum Anfang und umgekehrt. Im Sortenmenü kann man mit den Pfeiltasten wechseln. Direkt am fokussierten Becher drehen die Pfeiltasten den Becher, und Pos1 setzt dessen Drehwinkel zurück. Ziehen dreht den Becher ebenfalls.

## Die beiden Darstellungswege

| Pfad | Ablauf |
|---|---|
| Startansicht | Das HTML liefert die scharfe Vorderansicht gleich mit. Sobald der Becher nahe am sichtbaren Bereich ist, lädt `Showcase` den passenden Renderer. |
| WebGL | [ProductScene.jsx](../src/components/ProductScene.jsx) lädt das GLB mit React Three Fiber und Drei. Der Renderer setzt Etikett, Sorte, Toppings und Licht. |
| Drehbilder | [SpriteScene.jsx](../src/components/SpriteScene.jsx) zeigt im 2D-Canvas je nach Drehwinkel eines von 24 Blender-Renderings. Dieser Weg wird bei fehlendem WebGL oder einem verlorenen WebGL-Kontext verwendet. |
| Reduzierte Bewegung | Die Auswahl verwendet die Standbilder. Die interaktiven Render-Module werden bei dieser Einstellung umgangen. |

WebGL nutzt einen gemeinsamen Becher. Beim Wechsel tauscht der Renderer die Textur des Knotens `Wrap`, aktiviert die Gruppe `Mix-<id>` und blendet die passenden losen Toppings aus `Air-<id>` ein. Die fünf IDs sind `lotus`, `cookies`, `smarties`, `berries` und `twix`. Die Lotus-Etiketttextur steckt bereits im GLB. Die anderen vier lädt der Renderer aus `public/model/`.

Die Bildersätze für den 2D-Pfad liegen in `public/art/studio/`. Jedes `spin-<id>.webp` enthält 24 Ansichten in sechs Spalten und vier Reihen. Eine Zelle misst 480 × 480 Pixel und entspricht einem Winkel von 15 Grad. Der Renderer lädt den benötigten Satz, kann den vorherigen wiederverwenden und ignoriert verspätete Ergebnisse älterer Auswahlen. `<id>.webp` ist die Vorderansicht und `mini-<id>.webp` die Version für die Sortenkarte.

## Die Einfluganimation

[stage-motion.js](../src/stage-motion.js) ist die gemeinsame Bewegungslogik. Beide Renderer lesen daraus Winkel, horizontalen Versatz, Hüpfer, Größe und Deckkraft. Der WebGL-Pfad nutzt zusätzlich den Höhenversatz für lose Toppings.

| Phase | Bedeutung |
|---|---|
| `intro`, 870 ms | Beim ersten sichtbaren Becher startet eine volle Drehung mit kleinem Versatz und Landung. |
| `exit`, 135 ms | Beim Wechsel dreht und schiebt sich der alte Becher seitlich heraus. |
| `enter`, 680 ms | Die neue Sorte dreht sich aus der gewählten Richtung hinein und landet. |
| `settle`, 210 ms | Bei einem abgebrochenen Wechsel federt die aktuelle Ansicht zur Ruhe zurück. |
| `rest` | Der Becher hält seine Pose. Eine neue Auswahl, Scrollen oder Ziehen fordert weitere Frames an. |

Für eine längere oder kürzere Animation ändere die jeweilige Dauer in `sampleStage`. Für weniger seitlichen Versatz passe `arrive` und den Versatz in `exit` an. So ändern sich WebGL und Drehbilder gemeinsam.

## So wurden die Modelle und Bilder erstellt

Die Hintergrundbüste und die Nahaufnahme im Infoabschnitt sind generierte Motive. Die fünf Produktentwürfe in `tools/material-reference/` wurden als Vorlagen für die Oberflächen verwendet. Die Artikelbilder auf der Seite sind Produktvisualisierungen.

1. `tools/make_food_materials.py` gewinnt aus Ausschnitten der Vorlagen wiederholbare Farbtexturen und eine Normal Map. Die Normal Map lässt kleine Rillen und Poren auf wechselndes Licht reagieren.
2. `tools/make_labels.py` zeichnet die Etiketten mit den Schriften aus dem installierten npm-Projekt.
3. `tools/make_product.py` baut Becher, Rand, Kugeln und Toppings in Blender. Beim Twix bestehen Hülle, Keksbruch und Karamellfüllung aus eigener Geometrie. Bei den anderen Sorten sind etwa Kekse, Schokolinsen und Beeren als räumliche Teile modelliert.
4. Blender rendert mit Cycles die fünf Vorderansichten. Mit `--spin` rendert es 24 Winkel je Sorte aus derselben Kamera. Der Becher dreht sich in gleichmäßigen Schritten.
5. `tools/pack_renders.py` erstellt die komprimierten WebP-Dateien. `tools/optimize_model.mjs` packt die 3D-Geometrie und die verwendeten Texturen in `public/model/leanice-studio.glb`.

Für Renderings brauchst du Blender 4.3 oder neuer, Python und die Pakete NumPy, Pillow und fontTools. Für die normalen Website-Änderungen sind die fertigen Dateien bereits enthalten. Wähle zwei leere Ausgabeordner außerhalb des Repos, wenn du neu renderst.

```sh
npm ci
python -m pip install numpy Pillow fonttools
python tools/make_labels.py
python tools/make_food_materials.py
blender -b -t 8 -P tools/make_product.py -- ../leanice-front
blender -b -t 8 -P tools/make_product.py -- ../leanice-spin --spin
python tools/pack_renders.py ../leanice-front
python tools/pack_renders.py ../leanice-spin --spin
node tools/optimize_model.mjs ../leanice-front/leanice-raw.glb
npm run build
```

Die Skripte schreiben Bild- und Modellassets zurück ins Projekt. Wenn sich Kamera oder Becherform ändern, erstelle die drei Bildtypen und das GLB zusammen neu. Achte darauf, dass die Kameraausrichtung und der Rahmen bei Vorderansicht und Drehbildern zusammenpassen.

## Verkauf, Footer und Freigabe

`nextSale` ist in [mixes.js](../src/mixes.js) derzeit `null`. In diesem Fall verweist der Verkaufsabschnitt auf Instagram. Bei einem bestätigten Termin kannst du diese Form verwenden.

```js
export const nextSale = {
  date: "<Datum>",
  time: "<Uhrzeit>",
  location: "<Ort>",
  price: "<Preis>", // Dieses Feld ist optional.
};
```

Passe den Footer direkt in [index.astro](../src/pages/index.astro) an. Die Klassennamen für den Abschnitt bleiben beim Ändern von Texten gleich, damit das Layout erhalten bleibt.

Vor einer Live-Veröffentlichung in ChatGPT Sites sind diese Prüfungen sinnvoll.

- `npm run build` läuft durch. In `dist/` sind alle verwendeten Assets enthalten.
- Die fünf Mini-Becher, Beschreibungen und Etiketten passen zusammen. Die rechten und linken Pfeile wechseln in der richtigen Richtung, auch am Ende der Liste.
- Beim Ziehen kann man drehen und beim vertikalen Wischen auf dem Handy weiter scrollen. Die schmale Ansicht hat keine horizontale Scrollleiste.
- Bei Tests der eigentlichen 3D-Ansicht ist im Produktbereich `data-viewer="webgl"` sichtbar. `frames` bezeichnet den 2D-Pfad und `poster` die Standbildansicht.
- Footer, Verkauf und Instagram-Link erscheinen wie erwartet.

Das Live-Hosting in ChatGPT Sites und das GitHub-Repo sind zwei getrennte Ziele. `npm run build` liefert die statischen Dateien unter `dist/client/` sowie den Worker unter `dist/server/`. Bei einer Veröffentlichung des vorhandenen LEANICE-Projekts wird die vorbereitete Fassung in Sites übernommen. Versionsspezifische Einstellungen für dieses Hosting gehören zum bestehenden Projekt.

## Abstimmung und Teamansicht

Astro rendert Startseite und Teamansicht vorab in `dist/client/`. Der Worker unter `dist/server/` bedient die Abstimmungs-API und reicht Seiten- und Asset-Anfragen an die statische Auslieferung weiter. Details stehen in [TURNIER.md](TURNIER.md).
