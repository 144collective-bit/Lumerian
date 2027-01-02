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
| `src/today-card.ts`, `src/todo.ts` | The Today card under Home's greeting: one line for the day (your strongest transit, which unfolds to its reading and the others; with no chart yet, the question of the Moon's element), your Chrism window in a quiet line from three days before it opens until it closes, then your to-dos and today's events, each ticked with a tap. A to-do left undone stays for the next day; one ticked off leaves when the day is over. They are kept in the profile, so they sync and are backed up. On a phone the calendar glance is under Home's More; on a tablet or wider it has its own place in the dashboard |
| `src/dashboard.css` | Home as a dashboard on tablets (760–1179px, `.home.tab`: greeting · Moon, the Today card, then the planets beside the live wheel, the worlds three by two, the calendar across, today beside practice, then the Library; no aurora or turning ring, and pointer effects only for a mouse) and at 1180px and up (`.home.wide`, set in `src/home.ts`): the hero as greeting · Moon · live wheel, the Today card under the first two, over the planets, the Path and your chart; the six worlds in one row; the calendar beside today's reading, practice beside the badges, your reading in the Library, then Explore. A frosted bar of sections (Sky · Worlds · Calendar · Today · Practice · Library · Explore) follows the scroll and lights the one in view. The motion that goes with it: an aurora in the day's colours, a hero that leans from the pointer, a ring of ticks turning round the wheel, a light edge running round a panel under the pointer, sections rising into view. All of it rests under reduced motion. |
| `src/homeCards.css`, `src/homeArt.ts` | Home's lower cards and My chart in colour: each section has its own ground, lit edge and artwork (`--sc` its colour, `--sl` its light). The art is drawn from live data: the planets where they stand, the birth wheel, a flame that grows with the streak, a lamp for each lesson, the next flashcard, and the Library's books gilded by how much has been read. |
| `src/reading.ts` | What Home's Library card counts: chapters finished and how far through each book (by the furthest point reached), where to go on, time read and the reading streak (a day counts from a minute's reading, with the same rest days as practice), highlights, notes and bookmarks. The reader (`src/library/reader.ts`) adds time only while a chapter is open, on show and touched in the last two minutes; it is kept by day with the rest of the Library's data and synced. `feats` is what the Library's ten badges (`lib-` in `src/achievements.ts`, struck in leather and gilt by `src/badges/medal.ts`) are earned by. In the Library itself `src/library/badge.ts` shows one as it is earned: small, silent and clear of the text (on a phone, along the bottom, off the buttons), with the full celebration on a tap. |
| `src/shortcuts.ts` | Keyboard shortcuts: H Home, T Today, S Sky, C Calendar, A Arcana, M Me, `,` Settings, `/` add to the calendar, 1–7 jump to Home's sections, `?` lists them. They rest while you type. |
| `src/planet-page.ts` | A page for each of the ten bodies, Chiron and the two Nodes (`#p=planet&id=mars`), opened from its tile on Home (Chiron and the Nodes as a smaller row beneath the ten). The Nodes, being points, show a diagram of the Moon's path crossing the Sun's in place of a globe; the South Node's aspects are the North Node's mirrored (A becomes 180° − A): place, decan, speed against its mean, dignity, declination (out of bounds marked), its house in your chart; every aspect it is making with an orb meter and when it is exact; its transits to your chart; when it entered its sign and when it leaves, its stations and retrograde span, and the exact aspects of the weeks ahead (`cycle` in `src/compute.ts`, in the worker); then its meaning, cards, alchemy, astronomy, Gaskell and the Library. Arrows, the glyph strip, a swipe on the hero or the arrow keys step between bodies. |
| `src/cal/` | The Calendar page (menu › Calendar, `#p=calendar&cv=month&d=2026-12-20`): Month, Week, Day (hour by hour, with the planetary hours and what each is for), Year, Lunar, My chart and Agenda views over nine layers: your events, the sky (ingresses, stations, retrogrades, aspects), the Moon (quarters, eclipses, sign changes, void of course), your Chrism window (the Moon in your natal Sun sign, with the exact pass, and the days before and after it marked), people (birthdays, returns, progressions), transits to your chart, practice, the day's symbols and the journal. `model.ts` holds your events and their repeats, by the clock and by the Moon (every Full Moon, every Chrism window, every lunar return); `astro.ts` the searches, run in the worker; `data.ts` turns them into calendar items; `views.ts` draws them; `page.ts` holds the state, the editor (`editor.ts`), the good-time planner and templates (`planner.ts`), calendar-file import and export (`ics.ts`) and reminders (`remind.ts`). Month shows the major sky events (`isMajor` in `data.ts`) until "Show all" is switched on. Clicking a day anywhere in the calendar or its glance on Home opens the day's page, whose × (or Escape) goes back to where it was opened (`closeDay` in `pages.ts`). `search.ts` searches a year from the Agenda (the magnifier, or `/`), two months at a time, nearest first. In Month, Week and Day your own events can be carried to another day or hour (`carry.ts`): dragged with a mouse, or held first with a finger. The dock's Calendar sheet (`src/calendar.ts`) stays as a quick month, with a link to the page. `glance.ts` is the calendar at a glance on Home and in the Today sheet: the coming week (each day with the Moon's phase and sign, your events, the sky's turning points, the void of course and the Chrism marks), then what is next, filtered by All, Mine, Moon or Sky. On Home it opens with a countdown to your next Chrism window and a bar for today (night and day from your sunrise and sunset, the planetary hours with the one you are in, the Moon void of course, your timed events, the sky's moments and a line for now), a Week | Month toggle (kept on this device) swaps the week for a month grid with its quarter Moons, eclipses, event dots and Chrism tints, stepped with ‹ › or a swipe, with a chip that jumps to your next Chrism window, holding a day (or right-clicking it) puts it in quick add, ready to type, a tapped day opens in place (its planet, the Moon, the card, the sky and your events to edit, delete, or drag to another day by the grip: `move.ts`; a tap on the grip asks for the day instead, a repeating event asks whether every time moves, and each move or deletion can be undone), and `quickadd.ts` reads one line of plain words into an event ("Tea with Sam tomorrow 3pm", "Ritual every Full Moon #ritual", "Rest in my Chrism window"), with an Undo that gives the line back. |
| `src/sync.ts` | Optional accounts (Supabase, email and password); syncs charts, journal and location. Two devices that have both changed are put together by `merge.ts`, against what they last agreed on: reading in the Library (places, time, highlights, bookmarks) and badges are joined; the rest is one side's, and it asks only when both sides changed it. Deleting the cloud copy turns syncing off, on every device signed in, until Sync now is chosen. |
| `src/tools.ts` | Fixed stars, declinations and parallels, midpoints. |
| `src/correspondences.ts` | Golden Dawn tables: signs, decans, court cards, tarot connections, alchemy. |
| `src/profile.ts` | The Me sheet: your chart and big three, journal archive, personal calendar, readings and starred cards. |
| `src/lore.ts` | The longer written descriptions of every planet, sign and card. |
| `src/fonts.ts` | Typeface pairings offered in Settings; all but the default load on demand. |
| `src/motion.ts` | Card foil sheen that follows device tilt or the pointer; card-to-page flight. |
| `src/poster.ts` | The Moon drawn at its phase, and the shareable poster of the day's sky. |
| `src/main.ts`, `src/style.css` | Wiring, dock, settings, styles (tokens at the top of the stylesheet). |
| `src/alchemy.ts`, `src/guide/alchemy*.ts` | The Alchemy book (menu › Alchemy): a wheel of the four elements between the four qualities, tied to their signs, suits, court cards and trumps; the three principles, seven metals, the Great Work and the tarot read as alchemy; your elemental balance from your chart and the sky; and a quiz on the correspondences. The Today sheet shows the day's element (the Moon's) with a question, beside the Sun's stage of the Work. |
| `kabbalah.html`, `src/kabbalah/` | The Kabbalah book (Home's fourth door): the Tree of Life as the Golden Dawn drew it, with notes on the Jewish sources. The hall shows the Tree lit by today's sky (a path glows when a planet stands in its sign), the path of the day (the path of the Moon's sign, with a question to journal on) and the reader's own three paths (Sun, Moon and Rising). Five doors lead to a page for each of the ten spheres (`spheres.ts`: divine name, archangel, choir, heaven, virtue, vice, experience, image, colours, cards), the twenty-two paths (`paths.ts`: letter, meaning, number, intelligence, trump), the four worlds, the three pillars, and the three veils and Daath (`frame.ts`); sphere and path pages show where today's sky and the reader's chart touch them. `tests/kabbalah.test.ts` keeps the writing in step with `src/cards.ts`. |
| `quantum.html`, `src/quantum/` | Quantum (Home's sixth door): the geometry of the vacuum explored in eight stages grown from one point: the vector equilibrium, radiation, polarity (star tetrahedra), the 64 tetrahedron grid, spheres to the Flower of Life, Fruit of Life and Metatron's Cube, the Tree of Life on the Flower, the boundary and double torus, and octaves. Each stage plays its growth and holds; a slider scrubs it; layers can be switched off; any part of the shape can be chosen to open its card (`scene.ts` projects an anchor for every part). Four tabs go deeper: the geometry, Haramein's physics (linked to the Black Whole course in `public/quantum/`), the traditions in the Library and Kabbalah pages, and the symbols as each tradition reads them (`content.ts`). Every vertex is on the face-centred cubic lattice and every 2D figure on the matrix's own points seen down (1,1,1) (`geometry.ts`, checked by `tests/quantum.test.ts`). `#equilibrium` … `#octaves` open a stage. |
| `learn.html`, `src/learn/` | The Path: learning the tarot a few minutes at a time, reached from the Tarot page. `course.ts` holds the twelve units (all twelve are written: the whole Major Arcana, the pattern of numbers and elements, and the four suits from Ace to Ten, and the court, whose teaching is in `court.ts`, and four ways to read a reversed card, in `turned.ts`, and the ten places of the Celtic Cross, in `table.ts`; the Path ends with a real reading of your own, in `own.ts`), `make.ts` turns a lesson into rounds, `side.ts` holds the optional gold side quests (the signs, planets and elements behind the Major Arcana), `play.ts` plays them over the Deck's weather, and `state.ts` keeps XP, levels, how well each card is known and the day's quests inside `orrery.progress`, so they sync and share the app's streak. Its badges are in `src/achievements.ts`. |
| `profile.html`, `src/me/` | Your profile: every stat in one place, private unless its owner shares it. Going public adds a row to `public_profiles` with a name, level, streak, badges and deck (`face.ts`); going private deletes it. Visitors read one row by its code through `shared_profile`. |
| `mysticism.html`, `src/soon/` | The part still to come, with a door on Home. Each page has its emblem drawing itself (`figures.ts`: the Tree of Life with the lightning flash, a flame in the vesica, orbitals in a standing wave) over its own moving ground (`field.ts`), the chapters planned for it, and links to what Lumerian already has on the subject (`soon.ts`). The same emblems are drawn on Home's doors. |
| `library.html`, `src/library/` | The Library: the books of Hall, Bullinger and Blavatsky on a curved 3D shelf over a timeline of their years (`shelf.ts`), drawn as real bound books in three.js where it can be (`books3d.ts`, loaded after the page; the flat CSS books stay for the pointer and as the fallback). Their cloth, leather and gold are pictures in `public/library/bindings`, made by `scripts/build-bindings.mjs` from the vault's scans of the original covers (Bullinger, Isis Unveiled) or the designs in `covers.ts`; behind them the open book's colour and emblem, a drifting light and dust (`room.ts`), beneath them your streak, week and chapter to go on with (`strip.ts`), and all three share `room.css` with the contents page, a sheet that grows out of the cover to show the contents and then each chapter, with bookmarks, highlights and notes (`reader.ts`), and search and marks (`panel.ts`). Built from the vault by `scripts/build-library.mjs`; `scripts/build-library-sky.mjs` picks the chapters each sign, planet, aspect and transit panel in the orrery links to. |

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

## Data and privacy

- Charts, journal, location and preferences live in the browser (`localStorage`); Settings can export
  and import them as one file. Nothing is uploaded unless someone signs in.
- Signing in (optional) stores charts, journal and location in one database row per person, protected by
  row-level security so only that account can read it. Preferences stay on the device.
- Birthplace and location search send only the typed place name to the Open-Meteo geocoding service.
- The app installs to a home screen and works offline (`public/sw.js`).

## Credits

- Planet textures: Solar System Scope, CC BY 4.0.
- Pluto, Ceres and Vesta maps: USGS Astrogeology global mosaics from New Horizons and Dawn images (public domain), reduced to 2048 × 1024.
- Hebrew letters in the Kabbalah course: outlines of Frank Ruhl Libre Medium (SIL Open Font License 1.1, `src/tree/shapes.ts`).
- Stars and constellation figures: d3-celestial (BSD-3, `public/data/LICENSE-d3-celestial.txt`).
- Tarot images: the 1909 Rider-Waite-Smith deck, via `@cometpisces/tarot-kit-images`.
- Dictionary quotations: G. A. Gaskell, *Dictionary of All Scriptures and Myths*, from the vault.
