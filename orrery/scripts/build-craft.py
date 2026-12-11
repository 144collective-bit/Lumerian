#!/usr/bin/env python3
"""Spacecraft trajectories for the astronomy page, from JPL Horizons.

For each craft in astro-curated.json ("craft"), fetch its heliocentric position (ecliptic J2000, km) once a day over
the whole span Horizons holds for it, then keep only the samples needed so that straight-line interpolation in time
stays within a small tolerance of the daily positions. Writes public/data/craft.json.

  python3 scripts/build-craft.py           # use cached downloads where present
  python3 scripts/build-craft.py --fresh   # download everything again
"""
import hashlib, json, math, os, re, sys, time, urllib.parse, urllib.request
from datetime import date, datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.astro-cache')
OUT = os.path.join(HERE, '..', 'public', 'data', 'craft.json')
FRESH = '--fresh' in sys.argv
TODAY = date.today()
AU = 149597870.7


def cache_path(url):
    return os.path.join(CACHE, re.sub(r'[^\w.-]+', '_', url)[:80] + '-' + hashlib.sha1(url.encode()).hexdigest()[:16])


def fetch(url):
    os.makedirs(CACHE, exist_ok=True)
    path = cache_path(url)
    if not FRESH and os.path.exists(path):
        return open(path, encoding='utf-8').read()
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'lumerian-orrery-build/1.0'})
            with urllib.request.urlopen(req, timeout=180) as r:
                text = r.read().decode('utf-8', 'replace')
            open(path, 'w', encoding='utf-8').write(text)
            return text
        except Exception as e:  # noqa: BLE001
            if attempt == 5: raise
            print(f'  retry: {e}', file=sys.stderr)
            time.sleep(4 * (attempt + 1))


def vectors_url(hid, start, stop):
    return 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': f"'{hid}'", 'OBJ_DATA': 'NO', 'MAKE_EPHEM': 'YES', 'EPHEM_TYPE': 'VECTORS',
        'CENTER': '500@10', 'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF', 'VEC_TABLE': '1', 'OUT_UNITS': 'KM-S',
        'START_TIME': f"'{start}'", 'STOP_TIME': f"'{stop}'", 'STEP_SIZE': "'1 d'", 'CSV_FORMAT': 'YES', 'VEC_LABELS': 'NO'})


MON = {m: k + 1 for k, m in enumerate(['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'])}


def ad_date(s):
    m = re.match(r'(\d{4})-([A-Z]{3})-(\d{2})', s)
    return date(int(m[1]), MON[m[2]], int(m[3]))


def trajectory(c):
    """Daily samples [(jd, x, y, z)] over the span Horizons covers, clipped to the craft's launch and end."""
    start = datetime.strptime(c['launch'], '%Y-%m-%d').date() + timedelta(days=2)
    stop = datetime.strptime(c['end'], '%Y-%m-%d').date() if c.get('end') else TODAY + timedelta(days=3650)
    for _ in range(4):
        res = json.loads(fetch(vectors_url(c['hid'], start, stop)))
        text = res.get('result', '') + res.get('error', '')
        m = re.search(r'\$\$SOE\s*(.*?)\s*\$\$EOE', text, re.S)
        if m:
            name = re.search(r'Target body name:\s*([^{\n]*?)\s*(?:\{|\n)', text)
            out = []
            for line in m[1].splitlines():
                p = [x.strip() for x in line.split(',')]
                out.append((float(p[0]), float(p[2]), float(p[3]), float(p[4])))
            return out, (name[1] if name else '')
        # Horizons names the limits of what it holds: clip to them and ask again
        lo = re.search(r'prior to A\.D\. (\d{4}-[A-Z]{3}-\d{2})', text)
        hi = re.search(r'after A\.D\. (\d{4}-[A-Z]{3}-\d{2})', text)
        if not lo and not hi:
            raise RuntimeError(text[:400])
        if lo: start = max(start, ad_date(lo[1]) + timedelta(days=1))
        if hi: stop = min(stop, ad_date(hi[1]) - timedelta(days=1))
    raise RuntimeError('no span found')


def with_velocity(pts):
    """Velocity (km/day) at each daily sample, by central differences."""
    out = []
    for k, p in enumerate(pts):
        a, b = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]
        dt = (b[0] - a[0]) or 1
        out.append((*p, (b[1] - a[1]) / dt, (b[2] - a[2]) / dt, (b[3] - a[3]) / dt))
    return out


def hermite(a, b, t):
    """Position at time t between samples a and b (jd, x, y, z, vx, vy, vz) on the cubic through both with their velocities."""
    h = b[0] - a[0]; s = (t - a[0]) / h
    h00, h10, h01, h11 = 2 * s**3 - 3 * s**2 + 1, s**3 - 2 * s**2 + s, -2 * s**3 + 3 * s**2, s**3 - s**2
    return tuple(h00 * a[1 + k] + h10 * h * a[4 + k] + h01 * b[1 + k] + h11 * h * b[4 + k] for k in range(3))


def thin(pts):
    """Keep the samples needed for the cubic between neighbours to stay within the tolerance of every daily
    sample: 2,000 km, or 2e-5 of the distance from the Sun when that is larger."""
    keep, i, n = [0], 0, len(pts)
    while i < n - 1:
        j = i + 1
        while j + 1 < n:
            a, b = pts[i], pts[j + 1]
            if any(math.dist(hermite(a, b, pts[k][0]), pts[k][1:4]) > max(2000, 2e-5 * math.hypot(*pts[k][1:4]))
                   for k in range(i + 1, j + 1)):
                break
            j += 1
        keep.append(j)
        i = j
    return [pts[k] for k in keep]


PLANET_CODE = {'mercury': '199', 'venus': '299', 'earth': '399', 'mars': '499', 'jupiter': '599', 'saturn': '699',
               'uranus': '799', 'neptune': '899', 'pluto': '999'}


def body_centre(b):
    """Horizons centre code for a body: the planet or moon number, or a small body's SPK id (2000000 + its number)."""
    if b['id'] in PLANET_CODE: return PLANET_CODE[b['id']]
    if b.get('code'): return b['code']
    spk = int(b['spk'])
    return str(spk - 20000000 + 2000000 if 20000000 < spk < 30000000 else spk)


def vectors(command, start, stop, steps, centre='10'):
    """Ecliptic positions [(jd, x, y, z)] (km) from the centre (the Sun unless given), `steps` equal intervals (TDB)."""
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': f"'{command}'", 'OBJ_DATA': 'NO', 'MAKE_EPHEM': 'YES', 'EPHEM_TYPE': 'VECTORS',
        'CENTER': f'500@{centre}', 'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF', 'VEC_TABLE': '1', 'OUT_UNITS': 'KM-S',
        'START_TIME': f"'JD{start:.6f}'", 'STOP_TIME': f"'JD{stop:.6f}'", 'STEP_SIZE': f"'{steps}'", 'TIME_TYPE': 'TDB',
        'CSV_FORMAT': 'YES', 'VEC_LABELS': 'NO'})
    res = json.loads(fetch(url))
    m = re.search(r'\$\$SOE\s*(.*?)\s*\$\$EOE', res.get('result', ''), re.S)
    if not m: raise RuntimeError((res.get('result', '') + res.get('error', ''))[:300])
    return [tuple(float(p.strip()) for i, p in enumerate(line.split(',')) if i in (0, 2, 3, 4)) for line in m[1].splitlines()]


def vectors_pv(command, start, stop, steps, centre):
    """Positions (km) and velocities (km/day) [(jd, x, y, z, vx, vy, vz)] from the centre, `steps` equal intervals (TDB)."""
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': f"'{command}'", 'OBJ_DATA': 'NO', 'MAKE_EPHEM': 'YES', 'EPHEM_TYPE': 'VECTORS',
        'CENTER': f'500@{centre}', 'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF', 'VEC_TABLE': '2', 'OUT_UNITS': 'KM-S',
        'START_TIME': f"'JD{start:.6f}'", 'STOP_TIME': f"'JD{stop:.6f}'", 'STEP_SIZE': f"'{steps}'", 'TIME_TYPE': 'TDB',
        'CSV_FORMAT': 'YES', 'VEC_LABELS': 'NO'})
    res = json.loads(fetch(url))
    m = re.search(r'\$\$SOE\s*(.*?)\s*\$\$EOE', res.get('result', ''), re.S)
    if not m: raise RuntimeError((res.get('result', '') + res.get('error', ''))[:300])
    out = []
    for line in m[1].splitlines():
        f = [x.strip() for x in line.split(',')]
        out.append((float(f[0]), *(float(x) for x in f[2:5]), *(float(x) * 86400 for x in f[5:8])))
    return out


def thin_np(pts, tol):
    """Keep the samples needed for the cubic Hermite between kept neighbours to pass within tol(distance) of every
    sample; grows each span by doubling, then bisects, testing all the samples inside at once."""
    import numpy as np
    a = np.array(pts); n = len(a); t, P, V = a[:, 0], a[:, 1:4], a[:, 4:7]
    lim = np.maximum(*tol(np.linalg.norm(P, axis=1)))
    def ok(i, j):
        if j - i < 2: return True
        h = t[j] - t[i]; s = ((t[i + 1:j] - t[i]) / h)[:, None]
        q = (2 * s**3 - 3 * s**2 + 1) * P[i] + (s**3 - 2 * s**2 + s) * h * V[i] + (-2 * s**3 + 3 * s**2) * P[j] + (s**3 - s**2) * h * V[j]
        return bool((np.linalg.norm(q - P[i + 1:j], axis=1) <= lim[i + 1:j]).all())
    keep, i = [0], 0
    while i < n - 1:
        step = 1
        while i + step * 2 < n and ok(i, i + step * 2): step *= 2
        lo, hi = i + step, min(n - 1, i + step * 2)   # lo passes; find the furthest passing end below hi
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if ok(i, mid): lo = mid
            else: hi = mid
        if hi == n - 1 and ok(i, hi): lo = hi
        keep.append(lo); i = lo
    return [pts[k] for k in keep]


def orbit_phase(craft_cmd, body, start, stop, step=20):
    """The craft's path about a body it orbits: positions and velocities every `step` minutes from Horizons, centred on
    the body, kept wherever needed for the cubic to stay within 10 km (less about a small body), or 1 part in 2,000 of the
    distance."""
    pts, a, per_day = [], start, 1440 / step
    span = min(365, 60000 / per_day)   # keep each request well under Horizons' limit on output lines
    while a < stop - 1e-6:
        b = min(stop, a + span)
        chunk = vectors_pv(craft_cmd, a, b, max(2, round((b - a) * per_day)), body_centre(body))
        pts += chunk[1:] if pts else chunk
        a = b
    # a close pass takes hours (Juno crosses a Jupiter radius in 20 minutes there): within 5 radii of the planet,
    # replace the samples around each nearest point with positions every minute for 4 hours
    radius = body['f']['r'][0]
    r = [math.hypot(*p[1:4]) for p in pts]
    # (only for the coarse 20-minute paths: the finer ones already sample their close passes well enough)
    mins = [k for k in range(1, len(pts) - 1) if step >= 20 and r[k] < 5 * radius and r[k] <= r[k - 1] and r[k] <= r[k + 1]]
    for k in reversed(mins):
        fine = vectors_pv(craft_cmd, pts[k][0] - 1 / 12, pts[k][0] + 1 / 12, 240, body_centre(body))
        pts[k - 6:k + 7] = [p for p in pts[k - 6:k + 7] if p[0] < fine[0][0]] + fine + [p for p in pts[k - 6:k + 7] if p[0] > fine[-1][0]]
    # 10 km, or less about a small body (a fiftieth of its radius: 34 m at comet 67P), and no more than a twentieth of
    # the height above the surface, so a low pass (Dawn's 30 km over Ceres) keeps its true lowest point
    import numpy as np
    floor = min(10.0, 0.02 * radius)
    kept = thin_np(pts, lambda r: (np.minimum(floor, np.maximum(0.01, 0.05 * (r - radius))), 5e-4 * r))
    jd0 = kept[0][0]
    # about a small body, kilometres and metres per second are too coarse: store metres and millimetres per second
    unit = 1000 if radius < 50 else 1
    return {'body': body['id'], 'jd0': jd0, 'n': len(pts), 'passes': len(mins), **({'unit': unit} if unit != 1 else {}),
            't': [round(p[0] - jd0, 6) for p in kept],
            'p': [round(v * unit) for p in kept for v in p[1:4]],
            'v': [round(v * unit / 86.4) for p in kept for v in p[4:7]]}


def jd_of(day):
    d = datetime.strptime(day, '%Y-%m-%d')
    return d.toordinal() + 1721424.5


def flyby(craft_cmd, body, day):
    """The craft's path relative to the body over the days around a flyby: every 10 minutes over four days, every
    10 seconds over the two hours around closest approach, thinned like the main path but to a tolerance of 1 part in
    500 of the distance from the body. Returns the closest approach from Horizons' own positions."""
    # centred on the body, so Horizons uses the target's position from the mission's own data where it has it:
    # subtracting today's orbit for a small body or Neptune from the craft's path misses by thousands of km
    # Horizons cannot centre on every asteroid: then subtract the body's heliocentric path from the craft's
    bc = body_centre(body)
    def rel(a, b, steps):
        try: return vectors(craft_cmd, a, b, steps, bc)
        except RuntimeError:
            cs, bs = vectors(craft_cmd, a, b, steps), vectors(f"DES={body['spk']};" + ('CAP;NOFRAG;' if body['spk'].startswith('1000') else ''), a, b, steps)
            return [(p[0], p[1] - q[1], p[2] - q[2], p[3] - q[3]) for p, q in zip(cs, bs)]
    mid = jd_of(day) + 0.5
    coarse = rel(mid - 2.5, mid + 2.5, 720)
    ca = min(coarse, key=lambda p: math.hypot(*p[1:]))
    fine = rel(ca[0] - 1 / 24, ca[0] + 1 / 24, 720)
    ca = min(fine, key=lambda p: math.hypot(*p[1:]))
    pts = [p for p in coarse if p[0] < fine[0][0]] + fine + [p for p in coarse if p[0] > fine[-1][0]]
    pts = with_velocity(pts)
    # 10 s apart is still 100-200 km at a fast pass: find the nearest point on the cubic between the samples
    k = min(range(1, len(pts) - 1), key=lambda k: math.hypot(*pts[k][1:4]))
    lo, hi = pts[k - 1][0], pts[k + 1][0]
    at = lambda t: hermite(pts[k - 1], pts[k], t) if t <= pts[k][0] else hermite(pts[k], pts[k + 1], t)
    for _ in range(80):
        m1, m2 = lo + (hi - lo) / 3, hi - (hi - lo) / 3
        if math.hypot(*at(m1)) < math.hypot(*at(m2)): hi = m2
        else: lo = m1
    ca = ((lo + hi) / 2, *at((lo + hi) / 2))
    keep, i, n = [0], 0, len(pts)
    while i < n - 1:
        j = i + 1
        while j + 1 < n:
            a, b = pts[i], pts[j + 1]
            if any(math.dist(hermite(a, b, pts[k][0]), pts[k][1:4]) > max(0.02, 2e-3 * math.hypot(*pts[k][1:4])) for k in range(i + 1, j + 1)):
                break
            j += 1
        keep.append(j); i = j
    kept = [pts[k] for k in keep]
    jd0 = kept[0][0]
    return {'body': body['id'], 'ca': round(ca[0], 6), 'dist': round(math.hypot(*ca[1:]), 1), 'jd0': jd0,
            't': [round(p[0] - jd0, 6) for p in kept],
            'p': [round(v, 1) for p in kept for v in p[1:4]],
            'v': [round(v / 86.4, 1) for p in kept for v in p[4:7]]}


def refine_perihelia(hid, pts, limit=0.35 * AU):
    """Passes close to the Sun last hours, not days: around each one nearer than `limit`, replace the daily samples
    with positions every 10 minutes for three days, so the curve keeps the true nearest point and top speed."""
    r = [math.hypot(*p[1:]) for p in pts]
    mins = [k for k in range(1, len(pts) - 1) if r[k] < limit and r[k] <= r[k - 1] and r[k] <= r[k + 1]]
    for k in reversed(mins):
        a, b = pts[k][0] - 1.5, pts[k][0] + 1.5
        try: fine = vectors(hid, a, b, 432)
        except RuntimeError: continue
        pts = [p for p in pts if p[0] < a] + fine + [p for p in pts if p[0] > b]
    if mins: print(f'    {len(mins)} close passes by the Sun sampled every 10 minutes')
    return pts


def main():
    cur = json.load(open(os.path.join(HERE, 'astro-curated.json'), encoding='utf-8'))
    bodies = {b['id']: b for b in json.load(open(os.path.join(HERE, '..', 'public', 'data', 'astro.json'), encoding='utf-8'))['bodies']}
    out, orbits = [], []
    for c in cur['craft']:
        try:
            pts, name = trajectory(c)
        except Exception as e:  # noqa: BLE001
            print(f"  {c['name']}: no trajectory ({str(e)[:160]})", file=sys.stderr)
            continue
        key = re.sub(r'[^a-z0-9]', '', c['name'].split('/')[0].lower())
        if key[:5] not in re.sub(r'[^a-z0-9]', '', name.lower()):
            print(f"  {c['name']}: Horizons {c['hid']} is '{name}', skipped", file=sys.stderr)
            continue
        pts = refine_perihelia(c['hid'], pts)
        kept = thin(with_velocity(pts))
        jd0 = kept[0][0]
        q = [[round(p[1] / 100), round(p[2] / 100), round(p[3] / 100)] for p in kept]
        out.append({**{k: v for k, v in c.items() if k not in ('hid', 'flybys', 'orbits')}, 'horizons': c['hid'], 'hname': name,
                    'from': pts[0][0], 'to': pts[-1][0], 'jd0': jd0,
                    # t: days between samples; p: change in position since the last sample, in units of 100 km;
                    # v: velocity in m/s (the first t and p are from jd0 and from the Sun)
                    't': [round(kept[k][0] - (kept[k - 1][0] if k else jd0), 6) for k in range(len(kept))],
                    'p': [v for k in range(len(q)) for v in (q[k][c] - (q[k - 1][c] if k else 0) for c in range(3))],
                    'v': [round(p[4 + c] / 86.4) for p in kept for c in range(3)]})
        print(f"  {c['name']}: {len(pts)} positions -> {len(kept)} kept ({name})")
        fl = []
        for bid, day in c.get('flybys', []):
            try:
                f = flyby(c['hid'], bodies[bid], day); fl.append(f)
                print(f"    {bid}: closest {f['dist']:,.0f} km from the centre, JD {f['ca']}, {len(f['t'])} samples")
            except Exception as e:  # noqa: BLE001
                print(f"    {bid}: no flyby ({str(e)[:200]})", file=sys.stderr)
        if fl: out[-1]['flybys'] = fl
        for bid, day, *more in c.get('orbits', []):
            # [body, arrival, minutes between samples, departure]: from a month before arrival to departure or the end
            step = more[0] if more else 20
            until = more[1] if len(more) > 1 else c.get('end')
            a, b = jd_of(day) - 30, min(pts[-1][0], jd_of(until) if until else pts[-1][0])
            try:
                o = orbit_phase(c['hid'], bodies[bid], a, b, step); o['craft'] = c['id']; o['arrive'] = jd_of(day); orbits.append(o)
                print(f"    in orbit about {bid}: {o.pop('n')} positions, {o.pop('passes')} close passes refined -> {len(o['t'])} kept")
            except Exception as e:  # noqa: BLE001
                print(f"    {bid}: no orbit ({str(e)[:200]})", file=sys.stderr)
    data = {'built': TODAY.isoformat(), 'note': 'Heliocentric positions (ecliptic J2000) from JPL Horizons, sampled where needed; interpolate with the cubic Hermite through neighbouring samples and their velocities.',
            'source': {'title': 'JPL Horizons: spacecraft trajectories (VECTORS, Sun centre, ecliptic J2000)', 'url': 'https://ssd.jpl.nasa.gov/horizons/', 'retrieved': TODAY.isoformat()},
            'craft': out}
    s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(OUT, 'w', encoding='utf-8').write(s)
    print(f'{len(out)} spacecraft -> public/data/craft.json ({len(s) // 1024} KB)')
    # the paths of craft in orbit about a body are large: one file per craft, fetched only when the clock reaches it,
    # and an index of which craft orbits what, and when
    note = 'Positions (km, ecliptic J2000) and velocities (m/s) from the body, both times `unit` where given, times in days from jd0 (TDB); interpolate with the cubic Hermite.'
    odir = os.path.join(os.path.dirname(OUT), 'orbits'); os.makedirs(odir, exist_ok=True)
    index, total = [], 0
    for cid in dict.fromkeys(o['craft'] for o in orbits):
        mine = [o for o in orbits if o['craft'] == cid]
        arrive = [o.pop('arrive') for o in mine]   # in the index, not the file
        s = json.dumps({'built': TODAY.isoformat(), 'note': note, 'orbits': mine}, ensure_ascii=False, separators=(',', ':'))
        open(os.path.join(odir, f'{cid}.json'), 'w', encoding='utf-8').write(s); total += len(s)
        index += [{'craft': cid, 'body': o['body'], 'from': o['jd0'], 'to': round(o['jd0'] + o['t'][-1], 6), 'arrive': t, 'file': f'orbits/{cid}.json'} for o, t in zip(mine, arrive)]
    s = json.dumps({'built': TODAY.isoformat(), 'orbits': index}, ensure_ascii=False, separators=(',', ':'))
    open(OUT.replace('craft.json', 'craft-orbits.json'), 'w', encoding='utf-8').write(s)
    print(f'{len(orbits)} orbit paths -> public/data/orbits/ ({total // 1024} KB), index in public/data/craft-orbits.json')


if __name__ == '__main__':
    main()
