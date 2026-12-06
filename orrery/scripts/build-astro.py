#!/usr/bin/env python3
"""Build public/data/astro.json, the dataset behind astronomy.html, from NASA and JPL sources.

Every value keeps the source it came from (and the source's own reference, where it gives one), so the page can
show where each number was measured. Downloads are cached in scripts/.astro-cache/; delete that folder (or pass
--fresh) to fetch everything again. Standard library only.

  python3 scripts/build-astro.py [--fresh]

Sources
  JPL Solar System Dynamics: planetary physical parameters, satellite physical parameters, satellite mean
    orbital elements, satellite discovery circumstances
  JPL Small-Body Database (SBDB) API: orbits, physical parameters and discovery of asteroids, comets and dwarf
    planets; SBDB Query API: counts of every known small body by orbit class
  NASA NSSDCA planetary fact sheets: planet table, per-planet atmospheres, the Sun
  scripts/astro-curated.json: what no table holds (discovery of the planets, spacecraft missions), compiled by hand
"""
import hashlib, html, json, os, re, sys, time, urllib.request, urllib.parse
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.astro-cache')
OUT = os.path.join(HERE, '..', 'public', 'data', 'astro.json')
FRESH = '--fresh' in sys.argv
G = 6.6743e-20  # km^3 kg^-1 s^-2 (CODATA 2018)

def cache_path(url: str) -> str:
    return os.path.join(CACHE, re.sub(r'[^\w.-]+', '_', url)[:80] + '-' + hashlib.sha1(url.encode()).hexdigest()[:16])

def fetch(url: str, quiet=False) -> str:
    os.makedirs(CACHE, exist_ok=True)
    path = cache_path(url)
    if not FRESH and os.path.exists(path):
        return open(path, encoding='utf-8').read()
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'lumerian-orrery-build/1.0'})
            with urllib.request.urlopen(req, timeout=90) as r:
                text = r.read().decode('utf-8', 'replace')
            open(path, 'w', encoding='utf-8').write(text)
            time.sleep(0.15)
            return text
        except Exception as e:  # noqa: BLE001
            if attempt == 5: raise
            if not quiet: print(f'  retry {url[:90]}: {e}', file=sys.stderr)
            time.sleep(3 * (attempt + 1))
    raise RuntimeError(url)

def prefetch(urls, workers=4):
    """Fill the cache for many URLs, a few at a time (JPL asks that its APIs not be flooded)."""
    from concurrent.futures import ThreadPoolExecutor
    todo = [u for u in urls if FRESH or not os.path.exists(cache_path(u))]
    if not todo: return
    print(f'  fetching {len(todo)} of {len(urls)}')
    with ThreadPoolExecutor(workers) as ex:
        for k, _ in enumerate(ex.map(lambda u: fetch(u, quiet=True), todo)):
            if k % 50 == 49: print(f'  {k + 1}/{len(todo)}')

def clean(cell: str) -> str:
    cell = re.sub(r'<sup>\s*(.*?)\s*</sup>', r'^\1', cell, flags=re.S)
    cell = re.sub(r'<sub>\s*(.*?)\s*</sub>', r'\1', cell, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', cell))).strip()

def rows(fragment: str):
    out = []
    for tr in re.findall(r'<tr[^>]*>(.*?)(?=<tr|</tbody|</table)', fragment, re.S):
        out.append([clean(c) for c in re.findall(r'<t[dh][^>]*>(.*?)(?=<t[dh]|</tr|$)', tr, re.S)])
    return out

def tables(page: str): return re.findall(r'<table.*?</table>', page, re.S)

def num(s):
    if s is None: return None
    s = str(s).replace(',', '').replace('+', '').strip().rstrip('*').rstrip('.')
    if s.endswith('.'): s = s[:-1]
    try: return float(s)
    except ValueError: return None

def text_of(page: str) -> str:
    page = re.sub(r'<sup>\s*(.*?)\s*</sup>', r'^\1', page, flags=re.S)
    page = re.sub(r'<sub>\s*(.*?)\s*</sub>', r'\1', page, flags=re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', page))

def slug(s: str) -> str:
    s = s.lower().replace('ʻ', '').replace('ā', 'a').replace('ū', 'u').replace("'", '').replace('/', '-')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

# ---------------------------------------------------------------- sources
SSD = 'https://ssd.jpl.nasa.gov'
NSSDC = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
SOURCES = {
    'jpl-planets': {'title': 'JPL Solar System Dynamics: Planetary Physical Parameters', 'url': f'{SSD}/planets/phys_par.html'},
    'jpl-sat-phys': {'title': 'JPL Solar System Dynamics: Planetary Satellite Physical Parameters', 'url': f'{SSD}/sats/phys_par/'},
    'jpl-sat-elem': {'title': 'JPL Solar System Dynamics: Planetary Satellite Mean Elements', 'url': f'{SSD}/sats/elem/'},
    'jpl-sat-disc': {'title': 'JPL Solar System Dynamics: Planetary Satellite Discovery Circumstances', 'url': f'{SSD}/sats/discovery.html'},
    'sbdb': {'title': 'NASA/JPL Small-Body Database (SBDB)', 'url': f'{SSD}/tools/sbdb_lookup.html'},
    'sbdb-query': {'title': 'NASA/JPL SBDB Query API (counts of known small bodies)', 'url': 'https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html'},
    'nssdc-table': {'title': 'NASA NSSDCA Planetary Fact Sheet (metric)', 'url': NSSDC},
    'nssdc-sun': {'title': 'NASA NSSDCA Sun Fact Sheet', 'url': NSSDC + 'sunfact.html'},
    'curated': {'title': 'Lumerian compilation from mission and historical records (scripts/astro-curated.json)', 'url': None},
}
PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']
for p in PLANETS + ['moon', 'pluto']:
    SOURCES[f'nssdc-{p}'] = {'title': f'NASA NSSDCA {p.capitalize()} Fact Sheet', 'url': f'{NSSDC}{p}fact.html'}
today = date.today().isoformat()
for s in SOURCES.values(): s['retrieved'] = today

bodies: dict[str, dict] = {}
def body(id_, **kw):
    b = bodies.setdefault(id_, {'id': id_, 'f': {}})
    b.update({k: v for k, v in kw.items() if v is not None})
    return b

def put(b, key, value, src, sigma=None, ref=None):
    """A fact: [value, sigma, source, the source's own reference]. Never overwrites a value already set."""
    if value is None or key in b['f']: return
    b['f'][key] = [value, sigma, src, ref]

def val_sigma(cell: str):
    """'2440.53 [ D ] ±0.04' -> (2440.53, 0.04, 'D')"""
    m = re.match(r'\s*([-+]?[\d.,]+(?:e[-+]?\d+)?)\s*(?:\[\s*([^\]]*?)\s*\])?\s*(?:±\s*([\d.,]+))?', cell)
    if not m: return None, None, None
    return num(m.group(1)), num(m.group(3)), (m.group(2) or None)

# ---------------------------------------------------------------- the Sun
print('Sun')
sun = body('sun', name='Sun', kind='star')
for r in rows(fetch(NSSDC + 'sunfact.html')):
    if len(r) < 2: continue
    k, v = r[0], r[1]
    if k.startswith('Mass ('): put(sun, 'mass', num(v) * 1e24, 'nssdc-sun')
    elif k.startswith('GM'): put(sun, 'gm', num(v) * 1e6, 'nssdc-sun')
    elif k.startswith('Volumetric mean radius'): put(sun, 'r', num(v), 'nssdc-sun')
    elif k.startswith('Mean density'): put(sun, 'rho', num(v) / 1000, 'nssdc-sun')
    elif k.startswith('Surface gravity'): put(sun, 'g', num(v), 'nssdc-sun')
    elif k.startswith('Escape velocity'): put(sun, 'vesc', num(v), 'nssdc-sun')
    elif k.startswith('Absolute magnitude'): put(sun, 'absmag', num(v), 'nssdc-sun')
    elif k.startswith('Luminosity'): put(sun, 'lum', num(v) * 1e24, 'nssdc-sun')
    elif k.startswith('Spectral type'): put(sun, 'spectral', v, 'nssdc-sun')
    elif k.startswith('Sidereal rotation period'): put(sun, 'rot', num(v), 'nssdc-sun', ref='adopted period at 16° latitude; the rate varies with latitude')
    elif k.startswith('Obliquity to ecliptic'): put(sun, 'obl', num(v), 'nssdc-sun')
    elif k.startswith('Speed relative to nearby stars'): put(sun, 'vstar', num(v), 'nssdc-sun')
sun_text = text_of(fetch(NSSDC + 'sunfact.html'))
m = re.search(r'Effective temperature:\s*([\d,]+)\s*K', sun_text); put(sun, 'teff', num(m.group(1)), 'nssdc-sun')
m = re.search(r'Central temperature:\s*([\d.]+)\s*x\s*10\^?(\d+)\s*K', sun_text)
if m: put(sun, 'tcore', float(m.group(1)) * 10 ** int(m.group(2)), 'nssdc-sun')
m = re.search(r'Photosphere Composition:\s*(.*?)\n\s*\n', sun_text, re.S)
if m: sun['atm'] = {'text': re.sub(r'[ \t]+', ' ', m.group(1)).strip(), 'src': 'nssdc-sun'}

# ---------------------------------------------------------------- planets and dwarf planets (JPL)
print('Planets')
jt = tables(fetch(f'{SSD}/planets/phys_par.html'))
for ti, scale, kind in ((0, 1e24, 'planet'), (1, 1e18, 'dwarf')):
    for r in rows(jt[ti])[2:]:
        if len(r) < 11: continue
        name = r[0]; id_ = slug(name)
        b = body(id_, name=name, kind=kind, parent='sun')
        req, req_s, req_r = val_sigma(r[1]); rm, rm_s, rm_r = val_sigma(r[2]); ms, ms_s, ms_r = val_sigma(r[3])
        rho, rho_s, rho_r = val_sigma(r[4]); rot, _, rot_r = val_sigma(r[5]); per, _, per_r = val_sigma(r[6])
        v10, v10_s, v10_r = val_sigma(r[7]); alb, alb_s, alb_r = val_sigma(r[8]); g, _, _ = val_sigma(r[9]); ve, _, _ = val_sigma(r[10])
        put(b, 'r', rm, 'jpl-planets', rm_s, rm_r); put(b, 'req', req, 'jpl-planets', req_s, req_r)
        put(b, 'mass', ms * scale if ms else None, 'jpl-planets', ms_s * scale if ms_s else None, ms_r)
        put(b, 'rho', rho, 'jpl-planets', rho_s, rho_r); put(b, 'rot', rot * 24 if rot else None, 'jpl-planets', None, rot_r)
        put(b, 'P', per * 365.25 if per else None, 'jpl-planets', None, per_r)
        put(b, 'v10', v10, 'jpl-planets', v10_s, v10_r); put(b, 'alb', alb, 'jpl-planets', alb_s, alb_r)
        put(b, 'g', g, 'jpl-planets'); put(b, 'vesc', ve, 'jpl-planets')

# ---------------------------------------------------------------- NSSDCA planet table, atmospheres
fact = rows(fetch(NSSDC))
cols = [c.lower() for c in fact[0]]
def fcol(label):
    for r in fact:
        if r and r[0].lower().startswith(label.lower()): return r
    return None
yesno = lambda s: {'Yes': True, 'No': False}.get(s)
for ci, name in enumerate(cols):
    if not name: continue
    id_ = name
    if id_ == 'moon': continue  # the Moon's column is relative to the Earth; it is filled below with the moons
    b = body(id_)
    src = 'nssdc-table'
    def cell(label): r = fcol(label); return r[ci] if r and ci < len(r) else None
    put(b, 'mass', num(cell('Mass')) * 1e24 if num(cell('Mass')) else None, src)
    put(b, 'r', num(cell('Diameter')) / 2 if num(cell('Diameter')) else None, src)
    put(b, 'rho', num(cell('Density')) / 1000 if num(cell('Density')) else None, src)
    put(b, 'g', num(cell('Gravity')), src); put(b, 'vesc', num(cell('Escape')), src)
    put(b, 'rot', num(cell('Rotation Period')), src); put(b, 'day', num(cell('Length of Day')), src)
    for key, label in (('a_au', 'Distance from Sun'), ('q_au', 'Perihelion'), ('Q_au', 'Aphelion')):
        v = num(cell(label)); put(b, key, v * 1e6 / 149597870.7 if v is not None else None, src)
    put(b, 'P', num(cell('Orbital Period')), src); put(b, 'vorb', num(cell('Orbital Velocity')), src)
    put(b, 'i', num(cell('Orbital Inclination')), src); put(b, 'e', num(cell('Orbital Eccentricity')), src)
    put(b, 'obl', num(cell('Obliquity')), src); put(b, 'temp', num(cell('Mean Temperature')), src)
    p = cell('Surface Pressure'); put(b, 'pres', num(p), src)
    put(b, 'rings', yesno(cell('Ring System')), src); put(b, 'magfield', yesno(cell('Global Magnetic Field')), src)

def atmosphere(id_):
    t = text_of(fetch(f'{NSSDC}{id_}fact.html'))
    t = re.sub(r'[ \t]+', ' ', t)
    m = re.search(r'((?:Atmospheric|Estimated) [Cc]omposition.*?)(?:\n\s*\n\s*\n|Satellites of|Notes on|For information|Charon \()', t, re.S)
    if not m: return None
    txt = re.sub(r'\n\s*', '\n', m.group(1)).strip()
    txt = re.sub(r'(\w)\n\((\w)', r'\1 (\2', txt)
    return {'text': txt, 'src': f'nssdc-{id_}'}
for id_ in PLANETS + ['pluto']:
    a = atmosphere(id_)
    if a: bodies[id_]['atm'] = a

# ---------------------------------------------------------------- moons (JPL)
print('Moons')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('s/', 's'))
elem_rows = [r for r in rows(tables(fetch(f'{SSD}/sats/elem/'))[0])[1:] if len(r) >= 19]
elem = {}
for r in elem_rows:  # one row per moon: the most recent epoch where a moon has two solutions
    key = (r[1], r[2])
    if key not in elem or r[6] > elem[key][6]: elem[key] = r
phys = {}
for r in rows(tables(fetch(f'{SSD}/sats/phys_par/'))[0])[2:]:
    if len(r) >= 12: phys[norm(r[1])] = r
disc = {}
planet_of = None
for r in rows(tables(fetch(f'{SSD}/sats/discovery.html'))[0]):
    if len(r) == 1:
        m = re.search(r'Satellites of (?:Dwarf Planet )?(\w+)', r[0]); planet_of = m and m.group(1); continue
    if len(r) == 6 and r[3].isdigit():
        rec = {'planet': planet_of, 'num': r[0], 'name': r[1], 'prov': r[2], 'year': int(r[3]), 'by': r[4], 'ref': r[5]}
        for k in (r[1], r[2]):
            if k: disc[norm(k)] = rec
moon_counts = {}
def find_disc(name):
    k = norm(name)
    if k in disc: return disc[k]
    for dk, rec in disc.items():  # JPL's elements table shortens a few names (Philophrosyn, Magaclite)
        if len(k) >= 6 and (dk.startswith(k) or k[:-1] == dk[:-2]): return rec
    return None
for (planet, name), r in elem.items():
    pid = slug(planet)
    rec = find_disc(name)
    pretty = name
    if re.match(r'^S\d{4}_?[A-Z]_?\d+', name):  # S2003_J_10 -> S/2003 J10
        m = re.match(r'^S(\d{4})_?([A-Z])_?(\d+)', name); pretty = f'S/{m.group(1)} {m.group(2)}{m.group(3)}'
    if rec and rec['name']: pretty = rec['name']
    elif rec and rec['prov']: pretty = rec['prov']
    id_ = 'moon' if name == 'Moon' else slug(pretty) if slug(pretty) not in bodies or bodies[slug(pretty)].get('parent') == pid else f'{slug(pretty)}-{pid}'
    b = body(id_, name=pretty, kind='moon', parent=pid, code=r[3])
    if rec and rec['prov'] and rec['name']: b['alt'] = rec['prov']
    if rec and rec['num']: b['numeral'] = f"{planet} {rec['num']}"
    moon_counts[pid] = moon_counts.get(pid, 0) + 1
    frame = {'ecliptic': 'ecl', 'Laplace': 'laplace', 'equatorial': 'equ'}[r[5]]
    y, mo, d = r[6].split('-'); day = float(d)
    jd = 367 * int(y) - (7 * (int(y) + (int(mo) + 9) // 12)) // 4 + (275 * int(mo)) // 9 + day + 1721013.5
    o = {'frame': frame, 'epoch': round(jd, 3), 'a': num(r[7]), 'e': num(r[8]), 'w': num(r[9]), 'ma': num(r[10]), 'i': num(r[11]),
         'om': num(r[12]), 'P': num(r[13]), 'Pw': num(r[14]), 'Pn': num(r[15]), 'src': 'jpl-sat-elem', 'ref': r[4]}
    if num(r[16]) is not None: o['pole'] = [num(r[16]), num(r[17])]
    b['orb'] = {k: v for k, v in o.items() if v is not None}
    put(b, 'a_km', num(r[7]), 'jpl-sat-elem', ref=r[4]); put(b, 'e', num(r[8]), 'jpl-sat-elem', ref=r[4])
    put(b, 'i', num(r[11]), 'jpl-sat-elem', ref=f"{r[4]}; to the {r[5]} plane"); put(b, 'P', num(r[13]), 'jpl-sat-elem', ref=r[4])
    if rec:
        b['disc'] = {'year': rec['year'], 'by': rec['by'], 'src': 'jpl-sat-disc', 'ref': rec['ref']}
    pr = phys.get(norm(name)) or phys.get(norm(pretty))
    if pr:
        gm, gms = num(pr[3]), num(pr[4])
        if gm: put(b, 'gm', gm, 'jpl-sat-phys', gms, pr[5]); put(b, 'mass', gm / G, 'jpl-sat-phys', gms / G if gms else None, f'from GM ({pr[5]})')
        elif pr[3].startswith('<'): b['f']['mass_lt'] = [num(pr[3][1:]) / G, None, 'jpl-sat-phys', f'upper limit, from GM < {pr[3][1:]} ({pr[5]})']
        put(b, 'r', num(pr[6]), 'jpl-sat-phys', num(pr[7]))
        put(b, 'rho', num(pr[9]), 'jpl-sat-phys', num(pr[10]))
# The mean elements above fix each moon's orbit in its average plane, but some cannot place the moon in it today
# (Mimas, for one, swings 44° about its mean place in its resonance with Tethys). For where each moon is, take its
# osculating orbit about its planet from JPL Horizons at the build date, in the ecliptic frame.
PLANET_CODE = {'earth': 399, 'mars': 499, 'jupiter': 599, 'saturn': 699, 'uranus': 799, 'neptune': 899, 'pluto': 999}
y0, m0, d0 = (int(x) for x in today.split('-'))
JD_NOW = 367 * y0 - (7 * (y0 + (m0 + 9) // 12)) // 4 + (275 * m0) // 9 + d0 + 1721013.5
SOURCES['horizons'] = {'title': 'JPL Horizons: osculating orbital elements about the planet, ecliptic J2000', 'url': 'https://ssd.jpl.nasa.gov/horizons/', 'retrieved': today}
def moon_url(b):
    return 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode({'format': 'json', 'COMMAND': f"'{b['code']}'", 'OBJ_DATA': 'NO',
        'MAKE_EPHEM': 'YES', 'EPHEM_TYPE': 'ELEMENTS', 'CENTER': f"500@{PLANET_CODE[b['parent']]}", 'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF',
        'OUT_UNITS': 'KM-S', 'TLIST': f"'{JD_NOW}'", 'TLIST_TYPE': 'JD', 'TIME_TYPE': 'TDB', 'CSV_FORMAT': 'YES'})
moons_h = [b for b in bodies.values() if b.get('kind') == 'moon' and b.get('code') and b['parent'] in PLANET_CODE]
prefetch([moon_url(b) for b in moons_h])
osc_ok = 0
for b in moons_h:
    try:
        res = json.loads(fetch(moon_url(b))).get('result', '')
    except Exception as e:  # noqa: BLE001
        print('  horizons failed', b['name'], e, file=sys.stderr); continue
    m = re.search(r'\$\$SOE\s*(.*?)\s*\$\$EOE', res, re.S)
    if not m:
        print('  no Horizons orbit for', b['name'], file=sys.stderr); continue
    f = [x.strip() for x in m.group(1).split(',')]
    # JDTDB, Cal, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    ec, inc, om, w, n, ma, a = float(f[2]), float(f[4]), float(f[5]), float(f[6]), float(f[8]), float(f[9]), float(f[11])
    if not (0 <= ec < 1) or a <= 0: continue
    mean = b['orb']
    b['orb'] = {'frame': 'ecl', 'epoch': float(f[0]), 'a': a, 'e': ec, 'i': inc, 'om': om, 'w': w, 'ma': ma, 'P': 360 / (n * 86400),
                'src': 'horizons', 'ref': f"osculating at JD {float(f[0])} TDB", 'mean': {k: mean[k] for k in ('frame', 'a', 'e', 'i', 'om', 'w', 'P', 'Pw', 'Pn', 'pole', 'ref') if k in mean}}
    osc_ok += 1
print(f'  {osc_ok} moons placed from Horizons')

# planets' GM from the same JPL page
for r in rows(tables(fetch(f'{SSD}/sats/phys_par/'))[1])[1:]:
    if len(r) >= 3 and slug(r[0]) in bodies:
        v, s, _ = val_sigma(r[1]); put(bodies[slug(r[0])], 'gm', v, 'jpl-sat-phys', s, r[2])
for pid, n in moon_counts.items():
    bodies[pid]['f']['moons'] = [n, None, 'jpl-sat-elem', 'moons with orbits in the JPL table']
for pid in PLANETS:
    bodies[pid]['f'].setdefault('moons', [0, None, 'jpl-sat-elem', None])
# Earth's Moon: the NSSDCA Moon sheet adds what the JPL tables do not hold
moon = bodies['moon']; moon['name'] = 'Moon'
mt = fact; ci = cols.index('moon')
put(moon, 'g', num(fcol('Gravity')[ci]), 'nssdc-table'); put(moon, 'vesc', num(fcol('Escape')[ci]), 'nssdc-table')
put(moon, 'rot', num(fcol('Rotation Period')[ci]), 'nssdc-table'); put(moon, 'day', num(fcol('Length of Day')[ci]), 'nssdc-table')
put(moon, 'obl', num(fcol('Obliquity')[ci]), 'nssdc-table'); put(moon, 'temp', num(fcol('Mean Temperature')[ci]), 'nssdc-table')
put(moon, 'pres', num(fcol('Surface Pressure')[ci]), 'nssdc-table'); put(moon, 'magfield', yesno(fcol('Global Magnetic Field')[ci]), 'nssdc-table')
a = atmosphere('moon')
if a: moon['atm'] = a

# ---------------------------------------------------------------- small bodies (SBDB)
print('Small bodies')
SMALL = [
    # dwarf planets and the largest trans-Neptunian objects
    ('1', 'dwarf'), ('134340', 'dwarf'), ('136199', 'dwarf'), ('136108', 'dwarf'), ('136472', 'dwarf'),
    ('225088', 'tno'), ('50000', 'tno'), ('90377', 'tno'), ('90482', 'tno'), ('120347', 'tno'), ('28978', 'tno'),
    ('20000', 'tno'), ('486958', 'tno'), ('15760', 'tno'), ('2012 VP113', 'tno'), ('541132', 'tno'), ('2018 AG37', 'tno'),
    ('2018 VG18', 'tno'), ('55637', 'tno'), ('307261', 'tno'),
    # centaurs
    ('2060', 'centaur'), ('5145', 'centaur'), ('10199', 'centaur'),
    # asteroids: the largest, and every one a spacecraft has visited
    ('2', 'asteroid'), ('3', 'asteroid'), ('4', 'asteroid'), ('10', 'asteroid'), ('16', 'asteroid'), ('704', 'asteroid'),
    ('511', 'asteroid'), ('87', 'asteroid'), ('216', 'asteroid'), ('433', 'asteroid'), ('243', 'asteroid'), ('951', 'asteroid'),
    ('253', 'asteroid'), ('21', 'asteroid'), ('2867', 'asteroid'), ('25143', 'asteroid'), ('162173', 'asteroid'),
    ('101955', 'asteroid'), ('99942', 'asteroid'), ('65803', 'asteroid'), ('4179', 'asteroid'), ('152830', 'asteroid'),
    ('52246', 'asteroid'), ('5535', 'asteroid'), ('9969', 'asteroid'), ('3548', 'asteroid'), ('15094', 'asteroid'),
    ('11351', 'asteroid'), ('21900', 'asteroid'), ('617', 'asteroid'), ('624', 'asteroid'), ('1036', 'asteroid'),
    ('3200', 'asteroid'), ('1566', 'asteroid'), ('469219', 'asteroid'), ('2010 TK7', 'asteroid'), ('2024 YR4', 'asteroid'),
    ('3753', 'asteroid'), ('6489', 'asteroid'),
    # comets
    ('1P', 'comet'), ('2P', 'comet'), ('9P', 'comet'), ('19P', 'comet'), ('21P', 'comet'), ('26P', 'comet'), ('29P', 'comet'),
    ('46P', 'comet'), ('55P', 'comet'), ('67P', 'comet'), ('81P', 'comet'), ('103P', 'comet'), ('109P', 'comet'), ('12P', 'comet'),
    ('C/1995 O1', 'comet'), ('C/1996 B2', 'comet'), ('C/2020 F3', 'comet'), ('C/2023 A3', 'comet'), ('C/1997 J2', 'comet'),
    # interstellar visitors
    ('1I', 'interstellar'), ('2I', 'interstellar'), ('3I', 'interstellar'),
]
PHYS = {'diameter': ('r', 0.5), 'radius': ('r', 1), 'GM': ('gm', 1), 'density': ('rho', 1), 'rot_per': ('rot', 1),
        'albedo': ('alb', 1), 'H': ('H', 1)}
MONTHS = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
small_ids = {}
for sstr, kind in SMALL:
    url = 'https://ssd-api.jpl.nasa.gov/sbdb.api?' + urllib.parse.urlencode({'sstr': sstr, 'phys-par': 1, 'discovery': 1, 'full-prec': 1})
    d = json.loads(fetch(url))
    if 'object' not in d:
        print('  not found:', sstr, d.get('message'), file=sys.stderr); continue
    ob = d['object']
    full = ob['fullname'].strip()
    nm = re.match(r'^\d+\s+([^\(]+?)\s*(?:\(|$)', full)
    if ob.get('prefix'):  # comets: 1P/Halley, C/1995 O1 (Hale-Bopp), 1I/'Oumuamua
        m = re.search(r'\(([^)]+)\)$', full); name = m.group(1) if m and not re.match(r'^\d{4}', m.group(1)) else full
        if '/' in name and not name.startswith('C/'): name = name.split('/', 1)[1]
        des = full
    else:
        name = nm.group(1) if nm and not re.match(r'^\d{4}\s', nm.group(1)) else full
        des = full
    if name.isdigit() or name == full and re.match(r'^\(\d{4}', full):
        name = full.strip('()')
    name = {'1I': 'ʻOumuamua', '2I': 'Borisov', '3I': '3I/ATLAS', '469219': 'Kamoʻoalewa', '541132': 'Leleākūhonua'}.get(sstr, name)
    if sstr in ('1I', '2I', '3I'): des = {'1I': '1I/2017 U1', '2I': '2I/2019 Q4', '3I': '3I (C/2025 N1)'}[sstr]
    id_ = slug(name)
    b = body(id_, name=name, kind=kind, parent='sun')
    b['des'] = des; b['spk'] = ob['spkid']
    b['cls'] = ob['orbit_class']['name'].rstrip('*'); b['clsCode'] = ob['orbit_class']['code']
    if ob.get('neo'): b['neo'] = True
    if ob.get('pha'): b['pha'] = True
    src_url = f"{SSD}/tools/sbdb_lookup.html#/?sstr={ob['spkid']}"
    sid = f"sbdb:{ob['spkid']}"
    SOURCES[sid] = {'title': f'NASA/JPL Small-Body Database: {full}', 'url': src_url, 'retrieved': today}
    for p in d.get('phys_par', []) or []:
        k = p['name']
        if k in PHYS:
            key, f = PHYS[k]; v = num(p['value']); s = num(p.get('sigma'))
            if v is None: continue
            ref = p.get('ref')
            if key == 'rho' and v > 30:  # a density entered in kg/m³ under a g/cm³ label (no solid body is denser than 23)
                v, s = v / 1000, s / 1000 if s else None
                ref = f"{ref}; JPL lists {p['value']} g/cm³, read here as kg/m³"
            put(b, key, v * f, sid, s * f if s else None, ref)
        elif k in ('spec_B', 'spec_T'):
            b.setdefault('txt', {})['spec' + k[-1]] = [p['value'], sid, p.get('ref')]
        elif k == 'extent': b.setdefault('txt', {})['extent'] = [p['value'] + ' km', sid, p.get('ref')]
    if 'gm' in b['f'] and 'mass' not in b['f']:
        gm, gs = b['f']['gm'][0], b['f']['gm'][1]
        put(b, 'mass', gm / G, sid, gs / G if gs else None, 'from GM')
    o = d.get('orbit') or {}
    el = {e['name']: num(e['value']) for e in o.get('elements', [])}
    if el:
        orb = {'frame': 'helio', 'epoch': num(o['epoch']), 'e': el.get('e'), 'a': el.get('a'), 'q': el.get('q'), 'i': el.get('i'),
               'om': el.get('om'), 'w': el.get('w'), 'ma': el.get('ma'), 'tp': el.get('tp'), 'n': el.get('n'), 'src': sid,
               'ref': f"JPL orbit {o.get('orbit_id')}, {(o.get('soln_date') or '')[:10]}"}
        b['orb'] = {k: v for k, v in orb.items() if v is not None}
        ref = orb['ref']
        put(b, 'a_au', el.get('a') if el.get('e', 0) < 1 else None, sid, ref=ref); put(b, 'q_au', el.get('q'), sid, ref=ref)
        put(b, 'Q_au', el.get('ad'), sid, ref=ref); put(b, 'e', el.get('e'), sid, ref=ref); put(b, 'i', el.get('i'), sid, ref=ref)
        put(b, 'P', el.get('per'), sid, ref=ref)
        b['arc'] = {'first': o.get('first_obs'), 'last': o.get('last_obs'), 'nobs': o.get('n_obs_used')}
    dc = d.get('discovery') or {}
    if dc.get('date') or dc.get('who') or dc.get('discovery'):
        dd = dc.get('date') or ''
        mm = re.match(r'(\d{4})-(\w{3})-(\d{1,2})', dd)
        dt = f"{mm.group(1)}-{MONTHS[mm.group(2)]:02d}-{int(mm.group(3)):02d}" if mm else None
        yr = int(dd[:4]) if dd[:4].isdigit() else None
        b['disc'] = {k: v for k, v in {'date': dt, 'year': yr, 'by': dc.get('who'), 'where': dc.get('location') or dc.get('site'),
                                        'text': dc.get('discovery'), 'cite': clean(dc.get('citation') or '') or None, 'src': sid}.items() if v}
    small_ids[sstr] = id_

# SBDB gives each orbit at its solution's epoch, years ago for some (Halley's is 1968): the planets have pulled them
# since. For where each body is now, take its osculating orbit from JPL Horizons at the build date.
def small_url(b):
    return 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode({'format': 'json', 'COMMAND': f"'DES={b['spk']};" + ("CAP;NOFRAG;" if str(b['spk']).startswith('1000') else '') + "'",
        'OBJ_DATA': 'NO', 'MAKE_EPHEM': 'YES', 'EPHEM_TYPE': 'ELEMENTS', 'CENTER': '500@10', 'REF_PLANE': 'ECLIPTIC',
        'REF_SYSTEM': 'ICRF', 'OUT_UNITS': 'AU-D', 'TLIST': f"'{JD_NOW}'", 'TLIST_TYPE': 'JD', 'TIME_TYPE': 'TDB', 'CSV_FORMAT': 'YES'})
smalls_h = [b for b in bodies.values() if b.get('spk') and b.get('orb')]
prefetch([small_url(b) for b in smalls_h])
osc_small = 0
for b in smalls_h:
    try: res = json.loads(fetch(small_url(b))).get('result', '')
    except Exception as e:  # noqa: BLE001
        print('  horizons failed', b['name'], e, file=sys.stderr); continue
    m = re.search(r'\$\$SOE\s*(.*?)\s*\$\$EOE', res, re.S)
    if not m:
        print('  no Horizons orbit for', b['name'], res[-300:].replace('\n', ' '), file=sys.stderr); continue
    f = [x.strip() for x in m.group(1).split(',')]
    # JDTDB, Cal, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    ec, qr, inc, om, w, tp, n, ma, a = (float(f[k]) for k in (2, 3, 4, 5, 6, 7, 8, 9, 11))
    sb = b['orb']
    b['orb'] = {k: v for k, v in {'frame': 'helio', 'epoch': float(f[0]), 'e': ec, 'q': qr, 'i': inc, 'om': om, 'w': w, 'tp': tp, 'n': n,
                'ma': ma if ec < 1 else None, 'a': a if ec < 1 else None, 'src': 'horizons-sb', 'ref': f"osculating at JD {float(f[0])} TDB",
                'sbdb': {'epoch': sb.get('epoch'), 'ref': sb.get('ref'), 'src': sb.get('src')}}.items() if v is not None}
    osc_small += 1
SOURCES['horizons-sb'] = {'title': 'JPL Horizons: osculating heliocentric orbital elements, ecliptic J2000', 'url': 'https://ssd.jpl.nasa.gov/horizons/', 'retrieved': today}
print(f'  {osc_small} small bodies placed from Horizons')

# ---------------------------------------------------------------- counts of every known small body
print('Populations')
CLASSES = [('IEO', 'Atira (inside Earth’s orbit)'), ('ATE', 'Aten (near-Earth)'), ('APO', 'Apollo (near-Earth)'),
           ('AMO', 'Amor (near-Earth)'), ('MCA', 'Mars-crossing'), ('IMB', 'Inner main belt'), ('MBA', 'Main belt'),
           ('OMB', 'Outer main belt'), ('TJN', 'Jupiter trojans'), ('CEN', 'Centaurs'), ('TNO', 'Trans-Neptunian objects'),
           ('PAA', 'Parabolic asteroids'), ('HYA', 'Hyperbolic asteroids'), ('AST', 'Other asteroids'),
           ('JFc', 'Jupiter-family comets'), ('JFC', 'Jupiter-family comets (Tisserand)'), ('HTC', 'Halley-type comets'),
           ('ETc', 'Encke-type comets'), ('CTc', 'Chiron-type comets'), ('COM', 'Comets (other)'), ('PAR', 'Parabolic comets'),
           ('HYP', 'Hyperbolic comets')]
pops = []
for code, label in CLASSES:
    d = json.loads(fetch('https://ssd-api.jpl.nasa.gov/sbdb_query.api?' + urllib.parse.urlencode({'fields': 'spkid', 'sb-class': code, 'limit': 1})))
    pops.append({'code': code, 'name': label, 'n': int(d.get('count') or 0), 'comet': code in ('JFc', 'JFC', 'HTC', 'ETc', 'CTc', 'COM', 'PAR', 'HYP')})
totals = {}
for kind, label in (('a', 'asteroids'), ('c', 'comets')):
    d = json.loads(fetch('https://ssd-api.jpl.nasa.gov/sbdb_query.api?' + urllib.parse.urlencode({'fields': 'spkid', 'sb-kind': kind, 'limit': 1})))
    totals[label] = int(d.get('count') or 0)
d = json.loads(fetch('https://ssd-api.jpl.nasa.gov/sbdb_query.api?' + urllib.parse.urlencode({'fields': 'spkid', 'sb-group': 'neo', 'limit': 1})))
totals['near-Earth objects'] = int(d.get('count') or 0)
d = json.loads(fetch('https://ssd-api.jpl.nasa.gov/sbdb_query.api?' + urllib.parse.urlencode({'fields': 'spkid', 'sb-group': 'pha', 'limit': 1})))
totals['potentially hazardous asteroids'] = int(d.get('count') or 0)

# ---------------------------------------------------------------- curated: planet discovery and missions
cur = json.load(open(os.path.join(HERE, 'astro-curated.json'), encoding='utf-8'))
for id_, dsc in cur['discovery'].items():
    if id_ in bodies: bodies[id_]['disc'] = {**dsc, 'src': 'curated'}
known = set(bodies)
for m in cur['missions']:
    for t in m['targets']:
        if t['body'] not in known: raise SystemExit(f"mission {m['name']}: unknown body {t['body']}")

# ---------------------------------------------------------------- sizes SBDB lacks: published measurements, else an estimate from brightness
# (an entry with req only adds the equatorial radius to a body SBDB already sizes)
for id_, z in cur['sizes'].items():
    if id_.startswith('_'): continue
    if id_ not in bodies: raise SystemExit(f'sizes: unknown body {id_}')
    b = bodies[id_]
    sid = 'lit-' + id_
    if z.get('req') and 'req' not in b['f']:   # an equatorial radius, so heights are taken from the flattened shape
        SOURCES[sid] = {'title': f"{z['ref']} ({z['how']})", 'url': None, 'retrieved': today}
        b['f']['req'] = [z['req'], z.get('s_req'), sid, z['how']]
    if 'r' in b['f']: continue
    SOURCES[sid] = {'title': f"{z['ref']} ({z['how']})", 'url': None, 'retrieved': today}
    b['f']['r'] = [z['d'] / 2, z['s'] / 2, sid, z['how']]
    if z.get('extent'): b.setdefault('txt', {})['extent'] = [z['extent'] + ' km', sid, None]
ALB = (0.04, 0.25)
for b in bodies.values():
    f = b['f']
    if 'r' in f or 'H' not in f or b['kind'] not in ('tno', 'centaur', 'asteroid', 'dwarf'): continue
    H = f['H'][0]
    big, small = (1329 / a ** 0.5 * 10 ** (-H / 5) for a in ALB)
    def km(x): return f'{x:,.0f} km' if x >= 10 else f'{x * 1000:,.0f} m' if x < 1 else f'{x:.2g} km'
    sig = lambda x: float(f'{x:.3g}')
    f['r'] = [sig((big + small) / 4), sig((big - small) / 4), 'estimate',
              f'not measured: estimated from H = {H} with an albedo between {ALB[0]} and {ALB[1]}, so a diameter of {km(small)} to {km(big)}']
SOURCES['estimate'] = {'title': 'Estimated here from absolute magnitude H: D = 1329 km / √albedo × 10^(−H/5), albedo unknown so given as a range', 'url': None, 'retrieved': today}

# ---------------------------------------------------------------- derived values (marked as derived)
for b in bodies.values():
    f = b['f']
    if f.get('r', [0, 0, ''])[2] == 'estimate': continue
    if 'r' in f and 'mass' in f and 'g' not in f and b['kind'] != 'star':
        r_m = f['r'][0] * 1000; f['g'] = [6.6743e-11 * f['mass'][0] / r_m ** 2, None, 'derived', 'from mass and mean radius']
        f['vesc'] = [((2 * 6.6743e-11 * f['mass'][0] / r_m) ** 0.5) / 1000, None, 'derived', 'from mass and mean radius']
    if 'r' in f and 'mass' in f and 'rho' not in f:
        vol = 4 / 3 * 3.141592653589793 * (f['r'][0] * 1e5) ** 3
        f['rho'] = [f['mass'][0] * 1000 / vol, None, 'derived', 'from mass and mean radius']
SOURCES['derived'] = {'title': 'Derived here from the other values shown (G = 6.6743e-11)', 'url': None, 'retrieved': today}

ORDER = {'star': 0, 'planet': 1, 'dwarf': 2, 'moon': 3, 'tno': 4, 'centaur': 5, 'asteroid': 6, 'comet': 7, 'interstellar': 8}
out = {
    'built': today,
    'note': 'Built by scripts/build-astro.py. Each fact is [value, sigma, source id, source reference].',
    'units': {'r': 'km', 'req': 'km', 'mass': 'kg', 'gm': 'km³/s²', 'rho': 'g/cm³', 'g': 'm/s²', 'vesc': 'km/s', 'rot': 'h', 'day': 'h',
              'P': 'd', 'a_au': 'au', 'q_au': 'au', 'Q_au': 'au', 'a_km': 'km', 'e': '', 'i': '°', 'obl': '°', 'alb': '', 'v10': 'mag',
              'H': 'mag', 'temp': '°C', 'pres': 'bar', 'vorb': 'km/s', 'lum': 'W', 'teff': 'K', 'tcore': 'K', 'absmag': 'mag', 'vstar': 'km/s'},
    'sources': SOURCES,
    'bodies': sorted(bodies.values(), key=lambda b: (ORDER[b['kind']], ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].index(b['parent']) if b['kind'] == 'moon' else 0, (b['f'].get('a_km') or b['f'].get('a_au') or [9e9])[0] or 0, b['name'])),
    'populations': pops, 'totals': totals,
    'missions': cur['missions'],
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f"{len(bodies)} bodies, {sum(1 for b in bodies.values() if b['kind'] == 'moon')} moons, {len(cur['missions'])} missions -> {os.path.relpath(OUT)} ({os.path.getsize(OUT) // 1024} KB)")
