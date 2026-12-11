#!/usr/bin/env python3
"""Surface maps for moons and dwarf planets from the USGS Astrogeology global mosaics (public domain), reduced to
2048 x 1024 equirectangular JPEGs in public/textures/, prime meridian in the middle. Run: python3 scripts/build-maps.py [id ...]

Each mosaic (65-310 MB) is downloaded, reduced to 4096 x 2048 and cached in scripts/.maps-cache/ (so the tone can be
retuned without downloading again), then deleted. Single-band mosaics are stretched, set so their middle tone follows
the body's geometric albedo (bright Enceladus, dark Callisto), and given an approximate overall tint from colour
images; areas never imaged ("no data", 0) are filled with the median tone."""
import os, subprocess, sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.maps-cache')
OUT = os.path.join(HERE, '..', 'public', 'textures')
BASE = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'
# id, mosaic, geometric albedo (sets the middle tone of a single-band map; None keeps the mosaic's own), tint
MAPS = [
    ('io', 'Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif', None, None),
    ('europa', 'Europa_Voyager_GalileoSSI_global_mosaic_500m.tif', 0.67, (1.0, 0.95, 0.86)),
    ('ganymede', 'Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif', None, None),
    ('callisto', 'Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif', 0.20, (0.93, 0.88, 0.80)),
    ('titan', 'Titan_ISS_P19658_Mosaic_Global_4km.tif', 0.22, (1.0, 0.78, 0.45)),
    ('enceladus', 'Enceladus_Cassini_ISS_Global_Mosaic_100m_HPF.tif', 1.0, (0.97, 0.98, 1.0)),
    ('tethys', 'Tethys_Cassini_mosaic_global_293m.tif', 1.0, (0.98, 0.97, 0.95)),
    ('dione', 'Dione_Cassini_Voyager_mosaic_global_154m.tif', 1.0, (0.96, 0.95, 0.94)),
    ('rhea', 'Rhea_Cassini_Voyager_mosaic_global_417m.tif', 0.95, (0.96, 0.95, 0.93)),
    ('iapetus', 'Iapetus_Cassini_Voyager_mosaic_global_783m.tif', None, (0.97, 0.90, 0.80)),
    ('triton', 'Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif', 0.76, (1.0, 0.93, 0.90)),   # its colours lean green: brightness only
    ('pluto', 'Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', 0.52, (1.0, 0.86, 0.70)),
    ('charon', 'Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', 0.38, (0.95, 0.93, 0.92)),
    ('ceres', 'Ceres_Dawn_FC_DLR_global_20ppd_Oct2015.tif', 0.09, (0.95, 0.95, 0.95)),
    ('vesta', 'Vesta_Dawn_FC_HAMO_Mosaic_Global_74ppd.tif', 0.42, (0.97, 0.94, 0.90)),
]


FLAT_FILL = {'triton'}
# longitude at the middle of each mosaic, from its ISIS label (CenterLongitude, and UpperLeftCornerX where the map is
# not centred on it): the output is turned so the prime meridian is always in the middle, as on Earth maps, and the
# view can turn a moon's prime meridian towards its planet
MID_LON = {'europa': 180, 'ganymede': 180, 'callisto': 180, 'titan': 180, 'enceladus': 180, 'pluto': 180, 'ceres': 180}


def reduced(f):
    """The mosaic at 4096 x 2048 as floats, with a mask of where it has data; from the cache when there."""
    path = os.path.join(CACHE, f.replace('.tif', '.npz'))
    if os.path.exists(path):
        z = np.load(path); return z['a'], z['valid']
    os.makedirs(CACHE, exist_ok=True)
    src = os.path.join(CACHE, f)
    subprocess.run(['curl', '-sS', '--retry', '4', '-m', '3600', '-o', src, BASE + f], check=True)
    im = Image.open(src)
    a = np.asarray(im if im.mode in ('L', 'RGB', 'I;16', 'I;16B', 'I', 'F') else im.convert('RGB')).astype(np.float32)
    os.remove(src)
    if a.ndim == 2: a = a[..., None]
    valid = a.max(axis=2) > 0
    lo, hi = np.percentile(a[valid], [0.2, 99.8])
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    a[~valid] = np.median(a[valid], axis=0)   # filled before reducing, so no dark seam at the edge of the data
    chans = [np.asarray(Image.fromarray(a[..., k]).resize((4096, 2048), Image.BOX)) for k in range(a.shape[2])]
    small = np.stack(chans, axis=2)
    mask = np.asarray(Image.fromarray(valid.astype(np.float32)).resize((4096, 2048), Image.BOX)) > 0.5
    np.savez_compressed(path, a=small, valid=mask)
    return small, mask


def main():
    only = set(sys.argv[1:])
    for bid, f, albedo, tint in MAPS:
        if only and bid not in only: continue
        a, valid = reduced(f)
        a, valid = a.copy(), valid.copy()
        if bid in FLAT_FILL:
            # the mosaic paints the area never imaged one flat colour: count it as no data, and fill it as the others are
            flat = np.round(a.reshape(-1, a.shape[2]) * 255).astype(int)
            vals, counts = np.unique(flat, axis=0, return_counts=True)
            mode = vals[counts.argmax()] / 255
            valid &= np.abs(a - mode).max(axis=2) > 2.5 / 255
            a[~valid] = np.median(a[valid], axis=0)
        if tint and a.shape[2] == 3:
            a = (a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]   # a colour mosaic used for brightness
        if albedo is not None and a.shape[2] == 1:
            # gamma so the median tone sits where the albedo puts it: 0.25 + 0.6 x albedo, from dark Ceres to bright Enceladus
            m, target = float(np.median(a[valid])), 0.25 + 0.6 * min(albedo, 1.0)
            a = a ** (np.log(target) / np.log(max(1e-3, min(0.999, m))))
        rgb = np.repeat(a, 3, axis=2) if a.shape[2] == 1 else a
        if tint: rgb = rgb * np.array(tint, dtype=np.float32)
        rgb = np.roll(rgb, round(MID_LON.get(bid, 0) / 360 * rgb.shape[1]), axis=1)
        img = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((2048, 1024), Image.LANCZOS)
        out = os.path.join(OUT, f'{bid}.jpg')
        img.save(out, quality=84, optimize=True, progressive=True)
        print(f'{bid}: {f} -> public/textures/{bid}.jpg ({os.path.getsize(out) // 1024} KB, {(~valid).mean():.0%} never imaged)')


if __name__ == '__main__':
    main()
