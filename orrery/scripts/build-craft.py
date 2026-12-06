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


def main():
    cur = json.load(open(os.path.join(HERE, 'astro-curated.json'), encoding='utf-8'))
    out = []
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
        kept = thin(with_velocity(pts))
        jd0 = kept[0][0]
        q = [[round(p[1] / 100), round(p[2] / 100), round(p[3] / 100)] for p in kept]
        out.append({**{k: v for k, v in c.items() if k != 'hid'}, 'horizons': c['hid'], 'hname': name,
                    'from': pts[0][0], 'to': pts[-1][0], 'jd0': jd0,
                    # t: days between samples; p: change in position since the last sample, in units of 100 km;
                    # v: velocity in m/s (the first t and p are from jd0 and from the Sun)
                    't': [round(kept[k][0] - (kept[k - 1][0] if k else jd0), 4) for k in range(len(kept))],
                    'p': [v for k in range(len(q)) for v in (q[k][c] - (q[k - 1][c] if k else 0) for c in range(3))],
                    'v': [round(p[4 + c] / 86.4) for p in kept for c in range(3)]})
        print(f"  {c['name']}: {len(pts)} days -> {len(kept)} samples ({name})")
    data = {'built': TODAY.isoformat(), 'note': 'Heliocentric positions (ecliptic J2000) from JPL Horizons, sampled where needed; interpolate with the cubic Hermite through neighbouring samples and their velocities.',
            'source': {'title': 'JPL Horizons: spacecraft trajectories (VECTORS, Sun centre, ecliptic J2000)', 'url': 'https://ssd.jpl.nasa.gov/horizons/', 'retrieved': TODAY.isoformat()},
            'craft': out}
    s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(OUT, 'w', encoding='utf-8').write(s)
    print(f'{len(out)} spacecraft -> public/data/craft.json ({len(s) // 1024} KB)')


if __name__ == '__main__':
    main()
