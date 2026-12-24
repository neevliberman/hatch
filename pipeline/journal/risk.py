"""At-risk insects and the rough areas worth looking in: where-to-search-us.json (pipeline/pages/search_today.py), cut to the seven
states, as public/journal/data/rare.json.

An area is one H3 cell of resolution 4, about 45 km across. Only its middle is kept, to one decimal, so nothing finer than the area can
be drawn. The score only orders the areas and is left out.
Usage: python pipeline/journal/risk.py <where-to-search-us.json>
"""
import json
import math
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "public/journal/data"
FIRST = ["Rusty-patched Bumble Bee", "Regal Fritillary", "Swamp Metalmark", "Silphium Borer Moth", "Elusive Clubtail"]
REACH = 0.3  # degrees: an area's middle this near one of the map's own cells is inside the seven states


def cut(src, middle, cells):
    """`middle`: (lat, lng) of each area; `cells`: [(lng, lat)] of the map."""
    def inside(lat, lng):
        return min(math.hypot((x - lng) * 0.75, y - lat) for x, y in cells) < REACH

    out = []
    for s in src["species"]:
        areas = [[round(middle[a][1], 1), round(middle[a][0], 1), year] for a, _score, year in s["areas"] if inside(*middle[a])]
        if areas and s["name"]:
            out.append({"id": s["id"], "name": s["name"], "latin": s["latin"], "months": s["months"], "areas": areas})
    return sorted(out, key=lambda s: (FIRST.index(s["name"]) if s["name"] in FIRST else 9, -len(s["areas"]), s["name"]))


def main():
    import h3

    from box import unpack

    src = json.loads(Path(sys.argv[1]).read_text())
    meta, arrays = unpack((DATA / "map.bin").read_bytes())
    s, _, w = meta["box"][:3]
    cells = [(w + x / 1000, s + y / 1000) for x, y in zip(arrays["cell_x"].tolist(), arrays["cell_y"].tolist())]
    out = cut(src, [h3.cell_to_latlng(a) for a in src["areas"]], cells)
    (DATA / "rare.json").write_text(json.dumps({"through": src["through"], "species": out}, separators=(",", ":")))
    print(len(out), "insects,", sum(len(o["areas"]) for o in out), "areas")


if __name__ == "__main__":
    main()
