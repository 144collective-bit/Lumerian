# Lumerian Orrery

A 3D, browser-based solar system that reports live astrological data, with natal charts,
a sky calendar and a daily briefing. Everything is computed on the device.

```
npm install
npm run dev      # local development
npm test         # accuracy checks against reference values
npm run build    # production build in dist/
npm run vault    # rebuild public/data/vault.json from the vault's Gaskell entries
```

## How it is put together

| File | What it does |
|---|---|
| `src/ephemeris.ts` | Positions, aspects, void-of-course Moon, planetary hours. Tropical, geocentric. |
| `src/compute.ts`, `src/worker.ts`, `src/rpc.ts` | Slower searches (calendar, transit timeline, look-ahead) run in a web worker. |
| `src/natal.ts`, `src/chart.ts` | Natal charts: houses, transits, synastry, progressions, solar return, wheel. |
| `src/scene.ts` | The Three.js scene: planets, shaders, sky, zodiac ring, camera. |
| `src/arcana.ts`, `src/cards.ts` | The Arcana sheet: all 78 cards in depth, spreads, the Tree of Life, the Great Work. |
| `src/alerts.ts` | Optional alerts for sky events and a calendar-file export. |
| `src/sheets.ts`, `src/panel.ts` | Today, Sky and Calendar sheets; planet and sign panels. |
| `src/sync.ts` | Optional accounts (Supabase, email and password); syncs charts, journal and location. |
| `src/tools.ts` | Fixed stars, declinations and parallels, midpoints. |
| `src/correspondences.ts` | Golden Dawn tables: signs, decans, court cards, tarot connections, alchemy. |
| `src/profile.ts` | The Me sheet: your chart and big three, journal archive, personal calendar, readings and starred cards. |
| `src/lore.ts` | The longer written descriptions of every planet, sign and card. |
| `src/fonts.ts` | Typeface pairings offered in Settings; all but the default load on demand. |
| `src/motion.ts` | Card foil sheen that follows device tilt or the pointer; card-to-page flight. |
| `src/poster.ts` | The Moon drawn at its phase, and the shareable poster of the day's sky. |
| `src/main.ts`, `src/style.css` | Wiring, dock, settings, styles (tokens at the top of the stylesheet). |

## Notes on accuracy

- Sun, Moon and planets come from `astronomy-engine`.
- Ceres, Pallas, Juno, Vesta and Chiron are integrated numerically from seed orbital elements,
  good to a fraction of a degree across 1900-2100. Chiron is within about a third of a degree.
- Zodiac: tropical by default; sidereal (Lahiri or Fagan-Bradley) as an option. Houses: Placidus, Whole Sign,
  Equal, Koch, Porphyry, Regiomontanus.
- Fixed star longitudes are a table of 22 stars at J2000, precessed to the date.
- Lunar nodes are mean by default, true (osculating) as an option. Lilith is the mean apogee.
- `npm test` pins these against published reference values. House cusps are checked against the Swiss
  Ephemeris and star longitudes against the star catalogue (`tests/reference.json`).

## Data and privacy

- Charts, journal, location and preferences live in the browser (`localStorage`); Settings can export
  and import them as one file. Nothing is uploaded unless someone signs in.
- Signing in (optional) stores charts, journal and location in one database row per person, protected by
  row-level security so only that account can read it. Preferences stay on the device.
- Birthplace and location search send only the typed place name to the Open-Meteo geocoding service.
- The app installs to a home screen and works offline (`public/sw.js`).

## Credits

- Planet textures: Solar System Scope, CC BY 4.0.
- Stars and constellation figures: d3-celestial (BSD-3, `public/data/LICENSE-d3-celestial.txt`).
- Tarot images: the 1909 Rider-Waite-Smith deck, via `@cometpisces/tarot-kit-images`.
- Dictionary quotations: G. A. Gaskell, *Dictionary of All Scriptures and Myths*, from the vault.
