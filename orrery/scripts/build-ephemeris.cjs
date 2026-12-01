// Builds orrery/public/data/ephem/<year>.bin: one file per 20 years from 1800 to 2200, from the Swiss Ephemeris.
//
// To run: in an empty folder, `npm install sweph astronomy-engine@2.1.19`, download sepl_18.se1, semo_18.se1 and
// seas_18.se1 from github.com/aloistr/swisseph (ephe/) into ./ephe next to this script, then
//   node build-ephemeris.cjs ../public/data/ephem
// The Swiss Ephemeris is used only to produce data and test references; it is not part of the app.
//
// Each file holds, for its 20 years plus a margin for interpolation, a set of sections on a fixed day grid:
//   positions:   heliocentric J2000 equatorial, geometric, AU, indexed by TT (Mercury, Jupiter-Pluto, Chiron, asteroids)
//   corrections: Swiss Ephemeris minus astronomy-engine heliocentric position, AU (Venus, Mars, the Earth)
//   angles:      Swiss Ephemeris minus the Meeus formula, 0.1" units, indexed by UT (mean apogee = Lilith, mean node)
// Layout: u32 magic 'EPH3', u32 section count, then per section 6 x u32 [body, kind, step, count, firstK, pad],
// then each section's data (Float32 x3 per node, or Int16 per node padded to 4 bytes).
// Node n of a section is at JD = GRID0 + (firstK + n) * step. Values are read with six-point Lagrange interpolation.
const s = require('sweph'), A = require('astronomy-engine'), path = require('path'), fs = require('fs');
s.set_ephe_path(path.join(__dirname, 'ephe'));
const C = s.constants, out = process.argv[2];
const GRID0 = 2378496.5;                 // 1800-01-01
const HEL = C.SEFLG_SWIEPH | C.SEFLG_HELCTR | C.SEFLG_J2000 | C.SEFLG_XYZ | C.SEFLG_TRUEPOS | C.SEFLG_NONUT | C.SEFLG_EQUATORIAL;
// body ids match TABLE_BODIES in src/ephemeris.ts
const SECTIONS = [
  { body: 0, kind: 2, step: 8, name: 'lilith' }, { body: 1, kind: 2, step: 8, name: 'node' },
  { body: 2, kind: 0, step: 2, name: 'mercury', code: 2 }, { body: 3, kind: 1, step: 16, name: 'venus', code: 3, ae: A.Body.Venus }, { body: 4, kind: 1, step: 16, name: 'mars', code: 4, ae: A.Body.Mars },
  { body: 5, kind: 0, step: 16, name: 'jupiter', code: 5 }, { body: 6, kind: 0, step: 32, name: 'saturn', code: 6 }, { body: 7, kind: 0, step: 64, name: 'uranus', code: 7 },
  { body: 8, kind: 0, step: 64, name: 'neptune', code: 8 }, { body: 9, kind: 0, step: 64, name: 'pluto', code: 9 },
  { body: 10, kind: 0, step: 64, name: 'chiron', code: 15 }, { body: 11, kind: 0, step: 16, name: 'ceres', code: 17 }, { body: 12, kind: 0, step: 16, name: 'pallas', code: 18 },
  { body: 13, kind: 0, step: 16, name: 'juno', code: 19 }, { body: 14, kind: 0, step: 16, name: 'vesta', code: 20 },
  { body: 15, kind: 1, step: 4, name: 'earth', code: 14, ae: A.Body.Earth },
];
const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const meanApogee = (jd) => { const T = (jd - 2451545) / 36525; return 83.3532465 + 4069.0137287 * T - 0.01032 * T * T + 180; };
const meanNode = (jd) => { const T = (jd - 2451545) / 36525; return 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T; };
function values(sec, jd) {
  if (sec.kind === 2) return [Math.round(wrap(s.calc_ut(jd, sec.body === 0 ? 12 : 10, C.SEFLG_SWIEPH).data[0] - (sec.body === 0 ? meanApogee(jd) : meanNode(jd))) * 36000)];
  const r = s.calc(jd, sec.code, HEL);
  if (r.flag < 0) return [NaN, NaN, NaN]; // no data (asteroids before 1800): the app falls back there
  const w = r.data;
  if (sec.kind === 0) return [w[0], w[1], w[2]];
  const v = A.HelioVector(sec.ae, A.AstroTime.FromTerrestrialTime(jd - 2451545));
  return [w[0] - v.x, w[1] - v.y, w[2] - v.z];
}
fs.mkdirSync(out, { recursive: true });
for (let year = 1800; year < 2200; year += 20) {
  const j0 = s.julday(year, 1, 1, 0, C.SE_GREG_CAL), j1 = s.julday(year + 20, 1, 1, 0, C.SE_GREG_CAL);
  const heads = [], blobs = [];
  for (const sec of SECTIONS) {
    const k0 = Math.floor((j0 - 40 - GRID0) / sec.step) - 3, k1 = Math.ceil((j1 + 40 - GRID0) / sec.step) + 3, n = k1 - k0 + 1;
    const arr = sec.kind === 2 ? new Int16Array(n + (n % 2)) : new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = values(sec, GRID0 + (k0 + i) * sec.step); if (sec.kind === 2) arr[i] = v[0]; else arr.set(v, i * 3); }
    heads.push(sec.body, sec.kind, sec.step, n, k0 >>> 0, 0); blobs.push(arr);
  }
  const head = new Uint32Array([0x33485045, SECTIONS.length, ...heads]);
  const parts = [Buffer.from(head.buffer), ...blobs.map((b) => Buffer.from(b.buffer, b.byteOffset, b.byteLength))];
  const buf = Buffer.concat(parts);
  fs.writeFileSync(path.join(out, `${year}.bin`), buf);
  process.stderr.write(`${year}: ${buf.length} bytes\n`);
}
