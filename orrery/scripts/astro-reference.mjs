// Fetch reference positions from JPL Horizons for tests/astro.test.ts: heliocentric (or planet-centred, for moons)
// ecliptic J2000 vectors in km at 00:00 UT on the day astro.json was built (its osculating orbits are taken then).
// Run: node scripts/astro-reference.mjs > tests/astro-reference.json   (Node behind a proxy: NODE_USE_ENV_PROXY=1)
import { readFileSync } from 'node:fs';
const built = JSON.parse(readFileSync(new URL('../public/data/astro.json', import.meta.url), 'utf8')).built;
const WHEN = `${built} 00:00`;
const CASES = [
  // [id in astro.json, Horizons COMMAND, CENTER]
  ['ceres', "'1;'", '500@10'], ['vesta', "'4;'", '500@10'], ['bennu', "'101955;'", '500@10'], ['eros', "'433;'", '500@10'],
  ['halley', "'DES=1P;CAP'", '500@10'], ['churyumov-gerasimenko', "'DES=67P;CAP'", '500@10'], ['sedna', "'90377;'", '500@10'],
  ['pluto', "'999'", '500@10'], ['neptune', "'899'", '500@10'], ['earth', "'399'", '500@10'],
  ['titan', "'606'", '500@699'], ['phobos', "'401'", '500@499'], ['triton', "'801'", '500@899'], ['charon', "'901'", '500@999'],
  ['oberon', "'704'", '500@799'], ['himalia', "'506'", '500@599'], ['phoebe', "'609'", '500@699'], ['nereid', "'802'", '500@899'],
  // spacecraft, from craft.json
  ['voyager-1', "'-31'", '500@10'], ['juno-craft', "'-61'", '500@10'], ['parker', "'-96'", '500@10'], ['europa-clipper', "'-159'", '500@10'],
  ['psyche-craft', "'-255'", '500@10'], ['lucy', "'-49'", '500@10'],
];
// craft in orbit about a planet, on fixed dates (UT), from the planet: [craft id, Horizons COMMAND, CENTER, body, time]
const ORBITS = [
  ['juno-craft', "'-61'", '500@599', 'jupiter', '2016-08-27 12:51'], ['juno-craft', "'-61'", '500@599', 'jupiter', '2019-03-01 07:00'],
  ['cassini', "'-82'", '500@699', 'saturn', '2017-09-09 20:00'], ['juno-craft', "'-61'", '500@599', 'jupiter', '2023-12-30 08:00'],
  ['cassini', "'-82'", '500@699', 'saturn', '2010-06-15 00:00'], ['cassini', "'-82'", '500@699', 'saturn', '2017-08-01 12:00'],
  ['galileo-craft', "'-77'", '500@599', 'jupiter', '1999-10-11 03:30'],
  ['messenger', "'-236'", '500@199', 'mercury', '2011-04-04 12:00'], ['messenger', "'-236'", '500@199', 'mercury', '2014-09-12 01:00'],
  ['dawn', "'-203'", '500@2000004', 'vesta', '2012-01-15 10:00'], ['dawn', "'-203'", '500@2000001', 'ceres', '2016-02-01 05:00'],
  ['dawn', "'-203'", '500@2000001', 'ceres', '2018-07-01 00:00'],
  ['rosetta', "'-226'", '500@1000012', 'churyumov-gerasimenko', '2014-10-20 12:00'], ['rosetta', "'-226'", '500@1000012', 'churyumov-gerasimenko', '2016-07-01 00:00'],
];
const out = { when: WHEN, frame: 'ecliptic J2000, km', source: 'JPL Horizons API', retrieved: new Date().toISOString().slice(0, 10), cases: {} };
for (const [id, cmd, center] of CASES) {
  const q = new URLSearchParams({ format: 'json', COMMAND: cmd, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES', EPHEM_TYPE: 'VECTORS', CENTER: center,
    REF_PLANE: 'ECLIPTIC', REF_SYSTEM: 'ICRF', VEC_TABLE: '1', OUT_UNITS: 'KM-S', TLIST: `'${WHEN}'`, TLIST_TYPE: 'CAL', TIME_TYPE: 'UT', CSV_FORMAT: 'YES' });
  const r = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + q);
  const j = await r.json();
  const m = /\$\$SOE\s*(.*?)\s*\$\$EOE/s.exec(j.result ?? '');
  if (!m) { console.error(id, (j.result ?? j.error ?? '').slice(0, 400)); continue; }
  const f = m[1].split(',').map((s) => s.trim());
  out.cases[id] = { center, xyz: [+f[2], +f[3], +f[4]] };
}
out.orbits = [];
for (const [craft, cmd, center, body, when] of ORBITS) {
  const q = new URLSearchParams({ format: 'json', COMMAND: cmd, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES', EPHEM_TYPE: 'VECTORS', CENTER: center,
    REF_PLANE: 'ECLIPTIC', REF_SYSTEM: 'ICRF', VEC_TABLE: '1', OUT_UNITS: 'KM-S', TLIST: `'${when}'`, TLIST_TYPE: 'CAL', TIME_TYPE: 'UT', CSV_FORMAT: 'YES' });
  const j = await (await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + q)).json();
  const m = /\$\$SOE\s*(.*?)\s*\$\$EOE/s.exec(j.result ?? '');
  if (!m) { console.error(craft, when, (j.result ?? j.error ?? '').slice(0, 400)); continue; }
  const f = m[1].split(',').map((s) => s.trim());
  out.orbits.push({ craft, body, when, jd: +f[0], xyz: [+f[2], +f[3], +f[4]] });
}
console.log(JSON.stringify(out, null, 1));
