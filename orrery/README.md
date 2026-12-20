# Lumerian Orrery

A 3D, browser-based solar system that reports live astrological data, with natal charts,
a sky calendar and a daily briefing. Everything is computed on the device.

```
npm install
npm run dev      # local development
npm test         # accuracy checks against reference values
npm run build    # production build in dist/
npm run vault    # rebuild public/data/vault.json from the vault's Gaskell entries
npm run library  # rebuild public/library from the vault's books (needs python3 with Pillow for the plates)
npm run astro    # rebuild public/data/astro.json and craft.json from NASA and JPL (needs network access to the JPL and NSSDCA hosts)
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
| `src/planet-page.ts` | A page for each of the ten bodies, Chiron and the two Nodes (`#p=planet&id=mars`), opened from its tile on Home (Chiron and the Nodes as a smaller row beneath the ten). The Nodes, being points, show a diagram of the Moon's path crossing the Sun's in place of a globe; the South Node's aspects are the North Node's mirrored (A becomes 180° − A): place, decan, speed against its mean, dignity, declination (out of bounds marked), its house in your chart; every aspect it is making with an orb meter and when it is exact; its transits to your chart; when it entered its sign and when it leaves, its stations and retrograde span, and the exact aspects of the weeks ahead (`cycle` in `src/compute.ts`, in the worker); then its meaning, cards, alchemy, astronomy, Gaskell and the Library. Arrows, the glyph strip, a swipe on the hero or the arrow keys step between bodies. |
| `src/sync.ts` | Optional accounts (Supabase, email and password); syncs charts, journal and location. |
| `src/tools.ts` | Fixed stars, declinations and parallels, midpoints. |
| `src/correspondences.ts` | Golden Dawn tables: signs, decans, court cards, tarot connections, alchemy. |
| `src/profile.ts` | The Me sheet: your chart and big three, journal archive, personal calendar, readings and starred cards. |
| `src/lore.ts` | The longer written descriptions of every planet, sign and card. |
| `src/fonts.ts` | Typeface pairings offered in Settings; all but the default load on demand. |
| `src/motion.ts` | Card foil sheen that follows device tilt or the pointer; card-to-page flight. |
| `src/poster.ts` | The Moon drawn at its phase, and the shareable poster of the day's sky. |
| `src/main.ts`, `src/style.css` | Wiring, dock, settings, styles (tokens at the top of the stylesheet). |
| `src/alchemy.ts`, `src/guide/alchemy*.ts` | The Alchemy book (menu › Alchemy): a wheel of the four elements between the four qualities, tied to their signs, suits, court cards and trumps; the three principles, seven metals, the Great Work and the tarot read as alchemy; your elemental balance from your chart and the sky; and a quiz on the correspondences. The Today sheet shows the day's element (the Moon's) with a question, beside the Sun's stage of the Work. |
| `astronomy.html`, `src/astro/` | Astronomy (menu › Astronomy): the solar system as measured, kept apart from the astrological pages. A true-scale 3D model (`sky.ts`; one unit is a kilometre, drawn around the body in focus so the smallest moon and the farthest orbit both hold steady), a page per body with every value footnoted to its source (`pages.ts`), a sortable table of all bodies with CSV download, size line-ups and plots of any two quantities (`charts.ts`), counts of every known small body, moons found by decade, and spacecraft missions, with the paths of 20 spacecraft drawn in the 3D view and a page for each. Positions in `orbits.ts`. Data in `public/data/astro.json` and `public/data/craft.json`, built by `scripts/build-astro.py` and `scripts/build-craft.py` (see below). |
| `src/astro/flight/` | The Lumen LX-01, a starship to fly through the astronomy view (the Fly button, or `#/fly/<body>`). Speed runs from 0.1 km/s to 1000 times the speed of light on a log throttle with seven detents (`physics.ts`). It can never fly into a world: speed towards each body is held to the distance left ÷ 0.5 s, and every step is swept against each world's stand-off sphere. An autopilot turns, cruises and brakes to park about three radii from its target. The ship is built in code with generated hull maps and three levels of detail (`ship-model.ts`); warp streaks (`warp-fx.ts`), a glass HUD with touch controls (`hud.ts`), keyboard, mouse and touch input (`input.ts`). Controls: drag or arrow keys steer, Q/E roll, W/S or the wheel change speed, Space brakes, F autopilot, C chase or cockpit view, R relativity, Tab next target, Esc leaves. Relativity mode (off by default, remembered; `relativity.ts`, `relativity-fx.ts`) shows special relativity below light speed: aberration crowds the stars into a cone ahead, the Doppler factor D = 1/(γ(1 − β cos θ′)) shifts their colour as black bodies at D·T, beaming brightens them as D⁴ (D³ for the point stars) ahead and dims them behind, and a card shows γ and the ship and Earth clocks. The Milky Way picture is resampled at each pixel's aberrated direction; 4,200 made-up point stars with a realistic spread of colours show the effect sharply. Special relativity says nothing above c, so from 1c the ship rides a warp bubble in the manner of Alcubierre's metric: the view is held at its 0.99c look and the ship clock runs with Earth's (γ = 1 inside the bubble). |
| `src/astro/flights-page.ts`, `src/astro/flight/missions.ts` | Flights (`#/flights`): eleven missions for the Lumen in four families. Speed runs: Beat the light (Sun to Earth before sunlight), the Grand tour of the eight planets in order, the Neptune dash. Precision: the four Galilean moons, through Saturn's Cassini Division, Earth to the Moon below light speed. Exploration: catch Voyager 1, the five dwarf planets, comet 67P. Relativity: the twin paradox and the starbow. Missions are flown by hand (the autopilot is off) from `#/fly/mission/<id>`. Each gives up to three stars. Star times for timed missions are set when the flight starts, from a simulated best run over the day's real distances (1.15× and 2× that par), so they are fair whichever side of the Sun a planet is on. Stars add up to a pilot rank (Cadet, Pilot, Navigator, Captain, Commander), shown on the ship's name plate. Stars and bests are kept in this browser only (`localStorage`, `lumen.flights`). |
| `kabbalah.html`, `src/kabbalah/` | The Kabbalah book (Home's fourth door): the Tree of Life as the Golden Dawn drew it, with notes on the Jewish sources. The hall shows the Tree lit by today's sky (a path glows when a planet stands in its sign), the path of the day (the path of the Moon's sign, with a question to journal on) and the reader's own three paths (Sun, Moon and Rising). Five doors lead to a page for each of the ten spheres (`spheres.ts`: divine name, archangel, choir, heaven, virtue, vice, experience, image, colours, cards), the twenty-two paths (`paths.ts`: letter, meaning, number, intelligence, trump), the four worlds, the three pillars, and the three veils and Daath (`frame.ts`); sphere and path pages show where today's sky and the reader's chart touch them. `tests/kabbalah.test.ts` keeps the writing in step with `src/cards.ts`. |
| `quantum.html`, `src/quantum/` | Quantum (Home's sixth door): the geometry of the vacuum explored in eight stages grown from one point: the vector equilibrium, radiation, polarity (star tetrahedra), the 64 tetrahedron grid, spheres to the Flower of Life, Fruit of Life and Metatron's Cube, the Tree of Life on the Flower, the boundary and double torus, and octaves. Each stage plays its growth and holds; a slider scrubs it; layers can be switched off; any part of the shape can be chosen to open its card (`scene.ts` projects an anchor for every part). Four tabs go deeper: the geometry, Haramein's physics (linked to the Black Whole course in `public/quantum/`), the traditions in the Library and Kabbalah pages, and the symbols as each tradition reads them (`content.ts`). Every vertex is on the face-centred cubic lattice and every 2D figure on the matrix's own points seen down (1,1,1) (`geometry.ts`, checked by `tests/quantum.test.ts`). `#equilibrium` … `#octaves` open a stage. |
| `mysticism.html`, `src/soon/` | The part still to come, with a door on Home. Each page has its emblem drawing itself (`figures.ts`: the Tree of Life with the lightning flash, a flame in the vesica, orbitals in a standing wave) over its own moving ground (`field.ts`), the chapters planned for it, and links to what Lumerian already has on the subject (`soon.ts`). The same emblems are drawn on Home's doors. |
| `library.html`, `src/library/` | The Library: the books of Hall, Bullinger and Blavatsky on a curved 3D shelf over a timeline of their years (`shelf.ts`), a sheet that grows out of the cover to show the contents and then each chapter, with bookmarks, highlights and notes (`reader.ts`), and search and marks (`panel.ts`). Built from the vault by `scripts/build-library.mjs`; `scripts/build-library-sky.mjs` picks the chapters each sign, planet, aspect and transit panel in the orrery links to. |

## Notes on accuracy

Everything is checked by `tests/accuracy.test.ts` against the Swiss Ephemeris (JPL-based `.se1` files,
apparent geocentric positions, true equinox of date). Largest difference, mid-1800 to 2200:

| | |
|---|---|
| Sun, Mercury, Venus, Mars | under 0.5" |
| Moon | 2" today; 9" in the 1800s |
| Jupiter to Pluto | under 1" |
| Chiron, Ceres, Pallas, Juno, Vesta | under 0.5" |
| Mean node, Black Moon Lilith | 0.5" |
| True node | 21" |
| Lahiri and Fagan-Bradley ayanamsa | 0.3" |
| House cusps (Placidus, Koch, Regiomontanus, Porphyry, Equal) | 15" |
| 22 fixed stars | 0.6" |
| Sign changes | 30 s (Sun to Saturn); Pluto 2.3 min |
| Exact aspects | 1 min |
| Moon sign changes, New and Full Moons, eclipses | 1 min |
| Stations | Mercury to Mars 1 min; Pluto 40 min |
| Sunrise and sunset | 15 s |

- Positions start from `astronomy-engine`. `public/data/ephem/<year>.bin` (20-year blocks, 1800-2200, about
  90 KB each compressed, fetched when a date needs them) hold Swiss Ephemeris positions of Mercury, Jupiter to
  Pluto, Chiron and the asteroids; corrections for Venus, Mars and the Earth; and corrections for the mean node
  and mean apogee (Lilith). Built by `scripts/build-ephemeris.cjs`; interpolation error is under 0.5".
- Delta T follows the Swiss Ephemeris model, so future dates agree with professional software.
- Sidereal positions are the tropical apparent longitude minus the true ayanamsa, as Swiss Ephemeris computes them.
- Applying and separating are judged from the motion at the instant, as from the planets' speeds.
- The test references come from `scripts/swiss-reference.cjs`.

## The astronomy data

`scripts/build-astro.py` builds `public/data/astro.json` (553 bodies: the Sun, the planets, the five IAU dwarf planets,
every moon in JPL's satellite tables, and the largest and the spacecraft-visited asteroids, comets, centaurs and
trans-Neptunian objects). Every value is stored with its source and the source's own reference.

| Source | Gives |
|---|---|
| JPL Solar System Dynamics: planetary and satellite physical parameters | radius, mass (GM), density, rotation, albedo, with uncertainties |
| JPL satellite mean elements and discovery circumstances | every moon's mean orbit, and who found it, when |
| JPL Small-Body Database (SBDB) API | orbits, sizes, rotation, spectral types and discovery of the small bodies; counts of every known asteroid and comet by orbit class |
| JPL Horizons API | each moon's and small body's osculating orbit at the build date, which places it in the 3D view |
| NASA NSSDCA fact sheets | the planet table (temperature, pressure, obliquity), atmospheres, the Sun |
| `scripts/astro-curated.json` | how the planets were found, the spacecraft missions, and the spacecraft to draw (compiled by hand); published sizes of distant bodies SBDB gives none for (occultations, Herschel, ALMA, JWST, New Horizons), each with its paper |

Where no size has been measured, an asteroid's or trans-Neptunian object's size is estimated from its brightness
(absolute magnitude H) with an albedo between 0.04 and 0.25. Such values are marked as estimates wherever they appear
and are left out of the charts and of derived values. Comets get no estimate, since their brightness includes the coma.

`scripts/build-craft.py` builds `public/data/craft.json`: each spacecraft's position around the Sun, once a day from
JPL Horizons over the span it holds, thinned to the samples needed for the cubic through them (with their velocities)
to stay within 2,000 km of every daily position, or 1 part in 50,000 of the distance from the Sun if that is larger. Close passes by the Sun
are sampled every 10 minutes. Around each flyby listed in `astro-curated.json` the path is fetched centred on the target
(every 10 minutes over five days, every 10 seconds near closest approach) and drawn about the body, so the encounter
lines up with the body as drawn; the closest approach shown is Horizons' own.

The Layers button folds the Layers panel away (on a phone it opens it). In the panel, an "On screen" drop-down
switches the clock, the scale readout and the help hint, and the names of each group of bodies; at first only the clock
and the names of planets, dwarf planets and moons are shown. A chosen body is always named. The Layers panel has a "Lines in the sky" drop-down with a switch for each kind of line: planet, dwarf planet,
moon, asteroid, comet and centaur/TNO orbits, spacecraft paths, and spacecraft loops in orbit. At first only the
planet and dwarf planet orbits are on, so the view opens uncluttered; the choice is kept in localStorage. A chosen
body's own lines show whatever is switched off, so a tour's spacecraft path still appears.

The mission timeline (`src/astro/timeline.ts`), under the clock, marks every spacecraft launch; choosing a spacecraft
shows its own launch, close passes, arrival in orbit, departures and end, with a line for the time shown. Choosing a
mark sets the clock to it and turns the view there (a close pass plays as from its page's Watch button). Arrival dates
come from `scripts/astro-curated.json` and are kept in the orbit index as `arrive`. It can be switched off under On screen.

Guided tours (`src/astro/tours.ts`) set the clock, pace and camera step by step; every number in their captions is
worked out from the data. There are nine: Voyager 2, New Horizons, Parker Solar Probe, Cassini at Saturn, Juno and the
moons of Jupiter, Rosetta at comet 67P, MESSENGER at Mercury, Dawn at Vesta and Ceres, and the scale of the solar system. Vesta's
equatorial radius (from Dawn's shape model, in `scripts/astro-curated.json`) lets heights above it follow its squat
shape. A pass's closest approach is found on the
curve between Horizons' 10-second samples, so even a fast pass such as Cassini's 25 km skim of Enceladus is exact.
Heights above a giant planet are measured from its flattened shape at the latitude of the pass (equatorial radius,
and polar radius from mean³ / equatorial²), so a polar pass such as Voyager 2's over Neptune reads correctly.

Years in orbit (Galileo and Juno at Jupiter, Cassini at Saturn, MESSENGER at Mercury, Dawn at Vesta and Ceres,
Rosetta at comet 67P) are in `public/data/orbits/<craft>.json`, one file per craft, listed with their dates in
`public/data/craft-orbits.json`; the page fetches a craft's file only when the clock comes within two months of its
time in orbit. Each holds positions and velocities from the body every 20 minutes from Horizons (every 5 for
MESSENGER, 10 for Dawn), every minute for four hours around each close pass of the giant planets, thinned to 10 km
(a fiftieth of the radius about a small body: 34 m at 67P) or 1 part in 2,000 of the distance. The view draws the
last 60 days of loops about the body, and the craft rides on this path rather than the daily one while in orbit.

`tests/astro.test.ts` checks the data and compares positions with JPL Horizons vectors (`tests/astro-reference.json`,
from `scripts/astro-reference.mjs`). Planets, Pluto and the Moon come from astronomy-engine; the rest are two-body
orbits from the Horizons elements, so they are most exact near the build date. The reference positions are taken
at the build date. `.github/workflows/astro-refresh.yml` rebuilds everything each Monday and commits the new data
when the tests and the build pass; it can also be run by hand from the Actions tab.

## Data and privacy

- Charts, journal, location and preferences live in the browser (`localStorage`); Settings can export
  and import them as one file. Nothing is uploaded unless someone signs in.
- Signing in (optional) stores charts, journal and location in one database row per person, protected by
  row-level security so only that account can read it. Preferences stay on the device.
- Birthplace and location search send only the typed place name to the Open-Meteo geocoding service.
- The app installs to a home screen and works offline (`public/sw.js`).

## Credits

- Planet textures: Solar System Scope, CC BY 4.0.
- Moon and dwarf-planet maps (Io, Europa, Ganymede, Callisto, Titan, Enceladus, Tethys, Dione, Rhea, Iapetus, Triton,
  Pluto, Charon, Ceres, Vesta): USGS Astrogeology global mosaics from Voyager, Galileo, Cassini, New Horizons and Dawn
  images (public domain), reduced to 2048 × 1024 by `scripts/build-maps.py`. Io and Ganymede are colour mosaics; the
  others are single-band (Triton's colour mosaic, which leans green, is used for brightness only), set to the body's
  albedo and given an approximate overall tint. Areas never imaged are filled with the map's median tone. Titan's map is its surface in near-infrared; in visible light it is hidden by orange haze.
- Astronomy data: NASA/JPL Solar System Dynamics, the JPL Small-Body Database and Horizons, and the NASA NSSDCA planetary fact sheets (US Government works).
- Stars and constellation figures: d3-celestial (BSD-3, `public/data/LICENSE-d3-celestial.txt`).
- Tarot images: the 1909 Rider-Waite-Smith deck (Pamela Colman Smith), via `@cometpisces/tarot-kit-images`. The large
  pictures in `public/tarot/hd` (1089 × 1914) and the small ones are sharpened from Wikimedia Commons' public-domain
  scans of the same 1909 cards, lined up with the earlier pictures and keeping their colours. They are made by the
  book designer: `book-designer/scripts/lumerian/sharpen-card.py all`, then `install-app-cards.py all`.
- Dictionary quotations: G. A. Gaskell, *Dictionary of All Scriptures and Myths*, from the vault.
