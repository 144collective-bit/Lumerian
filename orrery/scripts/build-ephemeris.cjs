// To run: in an empty folder, `npm install sweph`, download sepl_18.se1, semo_18.se1, seas_18.se1 and
// sefstars.txt from github.com/aloistr/swisseph (ephe/) into ./ephe next to this script, then
//   node build-ephemeris.cjs ../src/data/ephem.bin
// The Swiss Ephemeris is used here only to produce data and test references; it is not part of the app.
// Builds orrery/src/data/ephem.bin from the Swiss Ephemeris:
//  - heliocentric J2000 equatorial positions (geometric, AU, indexed by TT) of Chiron and the four big asteroids
//  - a correction from the Meeus mean lunar apogee to the Swiss Ephemeris mean apogee (Black Moon Lilith)
// Also reports the interpolation error of each table against the Swiss Ephemeris itself.
const s = require('sweph'), path = require('path'), fs = require('fs');
s.set_ephe_path(path.join(__dirname, 'ephe'));
const C = s.constants, out = process.argv[2];
const START = 2414990.5, END = 2488100.5;       // 1899-12-01 to 2100-01-31: a month of margin either side of 1900-2100
const HEL = C.SEFLG_SWIEPH | C.SEFLG_HELCTR | C.SEFLG_J2000 | C.SEFLG_XYZ | C.SEFLG_TRUEPOS | C.SEFLG_NONUT | C.SEFLG_EQUATORIAL;
const BODIES = [['chiron', 15, 64], ['ceres', 17, 16], ['pallas', 18, 16], ['juno', 19, 16], ['vesta', 20, 16], ['jupiter', 5, 16], ['saturn', 6, 32], ['uranus', 7, 64], ['neptune', 8, 64], ['pluto', 9, 64]];
const LIL_STEP = 8;
const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const meanNode = (jdUT) => { const T = (jdUT - 2451545) / 36525; return 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T; };
const meeus = (jdUT) => { const T = (jdUT - 2451545) / 36525; return (83.3532465 + 4069.0137287 * T - 0.01032 * T * T + 180) % 360; };
const lag = (y, u) => { // 4-point Lagrange at u in [0,1) between y[1] and y[2]
  const a = -u * (u - 1) * (u - 2) / 6, b = (u + 1) * (u - 1) * (u - 2) / 2, c = -(u + 1) * u * (u - 2) / 2, d = (u + 1) * u * (u - 1) / 6;
  return a * y[0] + b * y[1] + c * y[2] + d * y[3];
};
const header = [0x32485045, BODIES.length, LIL_STEP]; // 'EPH2': Lilith and mean-node corrections share the step and count
// Lilith correction in tenths of an arcsecond
const nL = Math.ceil((END - START) / LIL_STEP) + 3, lil = new Int16Array(nL);
for (let k = 0; k < nL; k++) { const jd = START + (k - 1) * LIL_STEP; lil[k] = Math.round(wrap(s.calc_ut(jd, 12, C.SEFLG_SWIEPH).data[0] - meeus(jd)) * 36000); }
header.push(nL);
// mean lunar node correction, same layout
const nN = nL, node = new Int16Array(nN);
for (let k = 0; k < nN; k++) { const jd = START + (k - 1) * LIL_STEP; node[k] = Math.round(wrap(s.calc_ut(jd, 10, C.SEFLG_SWIEPH).data[0] - meanNode(jd)) * 36000); }
let errN = 0;
for (let i = 0; i < 4000; i++) { const jd = START + 10 + Math.random() * (END - START - 20), f = (jd - START) / LIL_STEP + 1, k = Math.floor(f);
  const v = lag([node[k - 1], node[k], node[k + 1], node[k + 2]], f - k) / 36000; errN = Math.max(errN, Math.abs(wrap(meanNode(jd) + v - s.calc_ut(jd, 10, C.SEFLG_SWIEPH).data[0])) * 3600); }
console.error(`mean node: max interpolation error ${errN.toFixed(2)}"`);
let errL = 0;
for (let i = 0; i < 4000; i++) { const jd = START + 10 + Math.random() * (END - START - 20), f = (jd - START) / LIL_STEP + 1, k = Math.floor(f);
  const v = lag([lil[k - 1], lil[k], lil[k + 1], lil[k + 2]], f - k) / 36000; errL = Math.max(errL, Math.abs(wrap(meeus(jd) + v - s.calc_ut(jd, 12, C.SEFLG_SWIEPH).data[0])) * 3600); }
console.error(`lilith: ${nL} values, max interpolation error ${errL.toFixed(2)}"`);
const blocks = [];
for (const [name, code, step] of BODIES) {
  const n = Math.ceil((END - START) / step) + 3, xyz = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const d = s.calc(START + (k - 1) * step, code, HEL).data; xyz.set([d[0], d[1], d[2]], k * 3); }
  header.push(step, n); blocks.push(xyz);
  // interpolation check, as the angle seen from the Sun (arcsec) and the position error (AU)
  let err = 0;
  for (let i = 0; i < 3000; i++) { const jd = START + 10 + Math.random() * (END - START - 40), f = (jd - START) / step + 1, k = Math.floor(f), u = f - k;
    const p = [0, 1, 2].map((c) => lag([xyz[(k - 1) * 3 + c], xyz[k * 3 + c], xyz[(k + 1) * 3 + c], xyz[(k + 2) * 3 + c]], u)), t = s.calc(jd, code, HEL).data;
    err = Math.max(err, Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])); }
  console.error(`${name}: step ${step} d, ${n} nodes, max position error ${err.toExponential(2)} AU (~${(err / 1 * 206265).toFixed(2)}" seen from 1 AU)`);
}
const head = new Uint32Array(header);
const size = head.byteLength + 2 * (lil.byteLength + (lil.byteLength % 4)) + blocks.reduce((a, b) => a + b.byteLength, 0);
const buf = Buffer.alloc(size); let o = 0;
Buffer.from(head.buffer).copy(buf, o); o += head.byteLength;
Buffer.from(lil.buffer).copy(buf, o); o += lil.byteLength + (lil.byteLength % 4);
Buffer.from(node.buffer).copy(buf, o); o += node.byteLength + (node.byteLength % 4);
for (const b of blocks) { Buffer.from(b.buffer).copy(buf, o); o += b.byteLength; }
fs.writeFileSync(out, buf);
console.error(`wrote ${out}: ${buf.length} bytes; header ${JSON.stringify(header)}`);
