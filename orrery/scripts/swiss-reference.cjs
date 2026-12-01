// Reference values from the Swiss Ephemeris (JPL-based .se1 files) for tests/accuracy.test.ts.
// Setup as in build-ephemeris.cjs (plus sefstars.txt in ./ephe); run `node swiss-reference.cjs > ../tests/swiss.json`.
const s = require('sweph'), path = require('path');
s.set_ephe_path(path.join(__dirname, 'ephe'));
const C = s.constants, F = C.SEFLG_SWIEPH | C.SEFLG_SPEED;
const IDS = { sun: 0, moon: 1, mercury: 2, venus: 3, mars: 4, jupiter: 5, saturn: 6, uranus: 7, neptune: 8, pluto: 9, meannode: 10, truenode: 11, lilith: 12, chiron: 15, ceres: 17, pallas: 18, juno: 19, vesta: 20 };
const jdOf = (ms) => 2440587.5 + ms / 864e5;
const msOf = (jd) => (jd - 2440587.5) * 864e5;
const pos = (ms, code, flags = F) => { const r = s.calc_ut(jdOf(ms), code, flags); if (r.flag < 0) throw new Error(r.error); return r.data; };
// positions: 321 moments spread evenly over mid-1800 to 2200, at varied times of day
const out = { positions: [], events: {} };
const t0 = Date.UTC(1800, 6, 1), t1 = Date.UTC(2199, 11, 30); // Chiron and the asteroids are tabulated from mid-1800
for (let k = 0; k <= 320; k++) {
  const t = Math.round(t0 + (t1 - t0) * (k / 320) + ((k * 7919) % 86400) * 1000);
  const row = { t, b: {} };
  for (const [name, code] of Object.entries(IDS)) {
    const d = pos(t, code), q = pos(t, code, F | C.SEFLG_EQUATORIAL);
    row.b[name] = [+d[0].toFixed(6), +d[1].toFixed(6), +d[3].toFixed(6), +q[1].toFixed(6)]; // lon, lat, lon speed (deg/day), declination
  }
  s.set_sid_mode(C.SE_SIDM_LAHIRI, 0, 0); row.lahiri = +s.get_ayanamsa_ex_ut(jdOf(t), C.SEFLG_SWIEPH).data.toFixed(6);
  s.set_sid_mode(C.SE_SIDM_FAGAN_BRADLEY, 0, 0); row.fagan = +s.get_ayanamsa_ex_ut(jdOf(t), C.SEFLG_SWIEPH).data.toFixed(6);
  out.positions.push(row);
}
// events in 2024-2028
const from = Date.UTC(2024, 0, 1), to = Date.UTC(2028, 0, 1);
const lon = (code, ms) => pos(ms, code)[0], spd = (code, ms) => pos(ms, code)[3];
const bisect = (f, a, b) => { let fa = f(a); for (let i = 0; i < 60; i++) { const m = (a + b) / 2, fm = f(m); if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };
const wrap = (x) => ((x + 540) % 360) - 180;
// ingresses of every planet into each sign
out.events.ingress = [];
for (const [name, code] of Object.entries(IDS).filter(([n]) => ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].includes(n))) {
  const step = name === 'moon' ? 3 * 3600e3 : 864e5, end = name === 'moon' ? from + 120 * 864e5 : to;
  let a = from, sa = Math.floor(lon(code, a) / 30);
  for (let b = a + step; b <= end; b += step) {
    const sb = Math.floor(lon(code, b) / 30);
    if (sb !== sa) { const target = (sa + (wrap(lon(code, b) - lon(code, a)) > 0 ? 1 : 0)) % 12 * 30; const sign = wrap(lon(code, b) - lon(code, a)) > 0 ? sb : sb; out.events.ingress.push({ body: name, sign, t: Math.round(bisect((m) => wrap(lon(code, m) - (wrap(lon(code, b) - lon(code, a)) > 0 ? sb * 30 : sa * 30)), a, b)) }); }
    a = b; sa = sb;
  }
}
// stations (speed changes sign)
out.events.station = [];
for (const name of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) {
  const code = IDS[name]; let a = from, va = spd(code, a);
  for (let b = a + 864e5; b <= to; b += 864e5) { const vb = spd(code, b); if (Math.sign(va) !== Math.sign(vb)) out.events.station.push({ body: name, retrograde: vb < 0, t: Math.round(bisect((m) => spd(code, m), a, b)) }); a = b; va = vb; }
}
// new and full moons
out.events.lunation = [];
{ const el = (m) => wrap(lon(1, m) - lon(0, m)); let a = from, ea = el(a);
  for (let b = a + 6 * 3600e3; b <= to; b += 6 * 3600e3) { const eb = el(b);
    if (ea < 0 && eb >= 0) out.events.lunation.push({ phase: 'new', t: Math.round(bisect(el, a, b)) });
    const fa = wrap(ea - 180), fb = wrap(eb - 180); if (fa < 0 && fb >= 0 && Math.abs(fb - fa) < 90) out.events.lunation.push({ phase: 'full', t: Math.round(bisect((m) => wrap(el(m) - 180), a, b)) });
    a = b; ea = eb; } }
// eclipses (time of greatest eclipse)
out.events.eclipse = [];
for (let jd = jdOf(from); ;) { const r = s.sol_eclipse_when_glob(jd, C.SEFLG_SWIEPH, 0, false); const t = msOf(r.data[0]); if (t > to) break; out.events.eclipse.push({ kind: 'solar', t: Math.round(t), type: r.flag }); jd = r.data[0] + 10; }
for (let jd = jdOf(from); ;) { const r = s.lun_eclipse_when(jd, C.SEFLG_SWIEPH, 0, false); const t = msOf(r.data[0]); if (t > to) break; out.events.eclipse.push({ kind: 'lunar', t: Math.round(t), type: r.flag }); jd = r.data[0] + 10; }
// exact aspects among the slower movers (for checking aspect timing)
out.events.aspect = [];
const SLOW = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
for (let i = 0; i < SLOW.length; i++) for (let j = i + 1; j < SLOW.length; j++) for (const ang of [0, 60, 90, 120, 180]) {
  const ci = IDS[SLOW[i]], cj = IDS[SLOW[j]];
  const f = (m) => { const d = Math.abs(wrap(lon(ci, m) - lon(cj, m))); return d - ang; };
  let a = Date.UTC(2026, 0, 1), fa = f(a);
  for (let b = a + 864e5; b <= Date.UTC(2027, 0, 1); b += 864e5) { const fb = f(b); if (Math.sign(fa) !== Math.sign(fb) && ang !== 0 && ang !== 180) out.events.aspect.push({ a: SLOW[i], b: SLOW[j], angle: ang, t: Math.round(bisect(f, a, b)) }); a = b; fa = fb; }
}
// fixed stars (apparent longitude), the same names as src/tools.ts
const STARS = ["Algol", "Alcyone", "Aldebaran", "Rigel", "Capella", "Betelgeuse", "Sirius", "Castor", "Pollux", "Procyon", "Regulus", "Denebola", "Spica", "Arcturus", "Zubenelgenubi", "Antares", "Vega", "Altair", "Fomalhaut", "Deneb Adige", "Achernar", "Scheat"];
out.stars = [];
for (const y of [1805, 1850, 1905, 1950, 1999, 2026, 2061, 2095, 2150, 2195]) {
  const jd = s.julday(y, 3, 17, 6, C.SE_GREG_CAL), row = { t: Math.round(msOf(jd)), lon: {} };
  for (const n of STARS) row.lon[n] = +s.fixstar2_ut(n, jd, C.SEFLG_SWIEPH).data[0].toFixed(6);
  out.stars.push(row);
}
// sunrise and sunset (upper limb, standard refraction)
out.sun = [];
for (const [lat, lon, name] of [[51.5074, -0.1278, 'London'], [40.7128, -74.006, 'New York'], [-33.8688, 151.2093, 'Sydney'], [64.1466, -21.9426, 'Reykjavik']])
  for (const [y, m, d] of [[2026, 1, 15], [2026, 6, 21], [2026, 9, 30], [1990, 3, 15]]) {
    const jd = s.julday(y, m, d, 0, C.SE_GREG_CAL) - lon / 360, geo = [lon, lat, 0];
    const rise = s.rise_trans(jd, 0, null, C.SEFLG_SWIEPH, C.SE_CALC_RISE, geo, 1013.25, 15), set = s.rise_trans(jd, 0, null, C.SEFLG_SWIEPH, C.SE_CALC_SET, geo, 1013.25, 15);
    out.sun.push({ name, lat, lon, from: Math.round(msOf(jd)), rise: Math.round(msOf(rise.data)), set: Math.round(msOf(set.data)) });
  }
console.log(JSON.stringify(out));
