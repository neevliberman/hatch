"""At-risk insects and the rough areas worth looking in: where-to-search-us.json, cut to the seven states, as data/rare.json.

An area is one H3 cell of resolution 4, about 45 km across. Only its middle is kept, to one decimal, so nothing finer than the
area can be drawn. Usage: python build_rare.py <where-to-search-us.json>
"""
import json
import math
import sys
from pathlib import Path

import h3

FIRST = ["Rusty-patched Bumble Bee", "Regal Fritillary", "Swamp Metalmark", "Silphium Borer Moth", "Elusive Clubtail"]
HERE = Path(__file__).parent

src = json.loads(Path(sys.argv[1]).read_text())
cells = json.loads((HERE / "data/cast.json").read_text())["cells"]            # [lng, lat] of the map's own cells
middle = [h3.cell_to_latlng(a) for a in src["areas"]]


def inside(lat, lng):
    return min(math.hypot((x - lng) * 0.75, y - lat) for x, y in cells) < 0.3


out = []
for s in src["species"]:
    areas = [[round(middle[a][1], 1), round(middle[a][0], 1), year] for a, _score, year in s["areas"] if inside(*middle[a])]
    if areas and s["name"]:
        out.append({"id": s["id"], "name": s["name"], "latin": s["latin"], "months": s["months"], "areas": areas})
out.sort(key=lambda s: (FIRST.index(s["name"]) if s["name"] in FIRST else 9, -len(s["areas"]), s["name"]))
(HERE / "data/rare.json").write_text(json.dumps({"through": src["through"], "species": out}, separators=(",", ":")))
print(len(out), "insects,", sum(len(s["areas"]) for s in out), "areas,", (HERE / "data/rare.json").stat().st_size, "bytes")
