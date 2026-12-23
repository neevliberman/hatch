"""The journal's inputs, gathered into one folder of plain files for pack.py.

  python3 pipeline/journal/inputs.py OUT --live DIR --pages PAGES.json

--live: a folder with the site's own Atlas files (ahead-YEAR.bin, dots/<row>.bin; default public/atlas). They keep at most 5,000
photos a species, so the busiest species' counts are too low until OUT/photos.npz comes from the full records.

OUT/
  photos.npz    row, lat, lng, doy: this year's photos of the drawn species (row: its line in species.json)
  expect.npz    q uint8 [species, day step, cell], days, cell_lat, cell_lng, rows: the network's expected share of insect photos,
                log scale (0 = under 1 in 100,000; share = 10 ** (q / 255 * 5 - 5))
  pages.json    the "never recorded here" predictions (at-risk species already left out)
  manifest.json year, last_day
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

import h3
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.atlas.config import OUT as ATLAS, YEAR  # noqa: E402
from pipeline.atlas.dots import unpack  # noqa: E402

DAYS = np.arange(60, 333, 8)
CAST = ROOT / "src/journal/art/species.ts"


def cast_rows(text=None):
    """The Atlas rows of the drawn species, in the order the page lists them."""
    return [int(m) for m in re.findall(r"^  \{ i: (\d+),", text or CAST.read_text(), re.M)]


def night_lines(text=None):
    """Which lines of that list fly at night (`n: 1`)."""
    return [k for k, m in enumerate(re.findall(r"^  \{ i: \d+,.*", text or CAST.read_text(), re.M)) if ", n: 1," in m]


def _inside(lng, lat, ring):
    x, y = np.asarray(ring, float).T
    x2, y2 = np.roll(x, -1), np.roll(y, -1)
    cross = ((y > lat) != (y2 > lat)) & (lng < (x2 - x) * (lat - y) / np.where(y2 == y, 1e-12, y2 - y) + x)
    return cross.sum() % 2 == 1


def in_core(lng, lat):
    for f in json.loads((ROOT / "src/data/midwest-states.json").read_text())["features"]:
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        if f["properties"]["core"] and any(_inside(lng, lat, p[0]) for p in polys):
            return True
    return False


def expect(rows, ahead_file):
    from pipeline.atlas.net_reference import NumpyAtlas

    cells = json.loads((ATLAS / "cells.json").read_text())
    ahead = np.fromfile(ahead_file, np.int8).reshape(len(cells), 365) / 4.0
    ll = np.array([h3.cell_to_latlng(c["h"]) for c in cells])
    keep = np.array([in_core(lo, la) for la, lo in ll])
    ll, dd, ahead = ll[keep], np.array([c["dd"] for c in cells])[keep], ahead[keep]
    net = NumpyAtlas()
    place = net.place_features(ll[:, 0], ll[:, 1], dd)
    share = np.stack([net.shares(place, np.full(len(ll), d, np.float32), ahead[:, d - 1])[:, rows] for d in DAYS])
    q = np.clip(np.round((np.log10(np.maximum(share, 1e-9)) + 5) / 5 * 255), 0, 255).astype(np.uint8)
    return q.transpose(2, 0, 1), ll


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out", type=Path)
    p.add_argument("--live", type=Path, default=ATLAS)
    p.add_argument("--pages", type=Path, required=True)
    p.add_argument("--year", type=int, default=YEAR)
    a = p.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    rows = cast_rows()
    parts = []
    for i in rows:
        d = unpack((a.live / f"dots/{i}.bin").read_bytes())
        parts.append(d[d.year == a.year].assign(row=i))
    col = lambda k: np.concatenate([d[k].to_numpy() for d in parts])
    np.savez_compressed(a.out / "photos.npz", **{k: col(k) for k in ("row", "lat", "lng", "doy")})
    q, ll = expect(rows, a.live / f"ahead-{a.year}.bin")
    np.savez_compressed(a.out / "expect.npz", q=q, days=DAYS, cell_lat=ll[:, 0], cell_lng=ll[:, 1], rows=rows)
    shutil.copy(a.pages, a.out / "pages.json")
    (a.out / "manifest.json").write_text(json.dumps({"year": a.year, "last_day": int(col("doy").max())}))
    print(f"{len(rows)} species, {len(ll)} cells, {len(col('doy')):,} photos")


if __name__ == "__main__":
    main()
