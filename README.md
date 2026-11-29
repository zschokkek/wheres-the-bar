# Where’s the bar?

A small map guessing game for NYC and Boston. Five randomly chosen bars per game, one guess per round.

[Play NYC](https://zschokkek.github.io/wheres-the-bar/?city=nyc) · [Play Boston](https://zschokkek.github.io/wheres-the-bar/?city=boston)

## Run locally

```sh
python3 -m http.server 4173 --directory docs
```

Open http://localhost:4173. No install or build step. The map requires internet access and a browser with WebGL.

## Edit

- `docs/bars.json`: bar names, addresses, coordinates, and official source links.
- `docs/app.mjs`: map and five-round game flow.
- `docs/core.mjs`: distance, scoring, and random selection.
- `docs/style.css`: plain responsive layout.

Scores run from 0 to 1,000 per round. A guess within 100 meters earns 1,000; after that the score falls exponentially with distance. Maximum: 5,000. The current game is stored only in the browser tab’s session storage.

## Data and map

24 NYC bars and 12 Boston bars. Addresses checked against venue websites on November 28, 2026. NYC coordinates come from NYC Planning GeoSearch; Boston coordinates come from the US Census geocoder. The 100-meter scoring allowance accounts for address interpolation and building entrances. Each revealed address links to the venue source.

Map data © OpenStreetMap contributors, rendered with Leaflet 1.9.4, MapLibre GL JS 5.24.0 and the MapLibre Leaflet adapter 0.1.4. Tiles and base style from OpenFreeMap / OpenMapTiles. Business labels are excluded from the map. Street and water labels remain. Vendored libraries retain their own licenses.

## Test

```sh
node --test core.test.mjs
```

## Hosting

GitHub Pages serves the `docs/` directory on `main`. Push changes to update the site.
