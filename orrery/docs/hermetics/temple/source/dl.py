import json,urllib.request,os
from concurrent.futures import ThreadPoolExecutor as T
H={"User-Agent":"Mozilla/5.0 (compatible; research-script/1.0)"}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90).read()
os.makedirs("tex",exist_ok=True)
def f(n):
    j=json.loads(get(f"https://api.polyhaven.com/files/{n}"))
    if "hdri" in j: open(f"tex/{n}.hdr","wb").write(get(j["hdri"]["4k"]["hdr"]["url"])); return n
    for k,o in(("Diffuse","d"),("Rough","r"),("Displacement","h")):
        open(f"tex/{n}_{o}.jpg","wb").write(get(j[k]["2k"]["jpg"]["url"]))
    return n
with T(5) as p: print(list(p.map(f,"sandstone_blocks_04 sandstone_cracks dark_rock_02 dense_sand granite_tile_03 rock_face_03 sandstone_blocks_08 qwantani_dusk_2_puresky qwantani_sunset_puresky belfast_sunset_puresky".split())))
