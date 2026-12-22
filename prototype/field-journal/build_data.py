"""Data for the pencil-and-ink prototype, from the files the live site serves (the weekly Atlas rebuild).

  python3 prototype/field-journal/build_data.py LIVE_DIR     # LIVE_DIR: ahead.bin, d/<i>.bin, copied from the live site

Writes data/:
  cast.json    the drawn species (their Atlas row, Latin name, photos this year), the cells, the days, the season curve
  expect.json  uint8 [species, day step, cell]: the network's expected share of insect photos in 2026, on a log scale
               (0 = under 1 in 100,000; share = 10 ** (q / 255 * 5 - 5))
  seen.json    uint8 [day step, cell]: of the 16 drawn species most expected there that day, the part photographed within
               NEAR km in the past LATELY days (255 = all)
  photos.json  every 2026 photo of a drawn species: uint16 lng[n], uint16 lat[n] (across the box), uint16 day[n], uint8 species[n]
"""
import base64, json
import re
import sys
from pathlib import Path

import h3
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.atlas.dots import unpack  # noqa: E402
from pipeline.atlas.net_reference import NumpyAtlas  # noqa: E402

HERE = Path(__file__).parent
LIVE = Path(sys.argv[1])
YEAR, NEAR, LATELY = 2026, 40.0, 21
DAYS = np.arange(60, 333, 8)
BOX = dict(s=36.5, n=49.5, w=-97.5, e=-80.5)

rows = [int(m) for m in re.findall(r"^  \{ i: (\d+),", (HERE / "species.js").read_text(), re.M)]
night = np.array([bool(re.search(r"\bn: 1\b", ln)) for ln in re.findall(r"^  \{ i: \d+.*$", (HERE / "species.js").read_text(), re.M)])
species = json.loads((ROOT / "public/atlas/species.json").read_text())
states = json.loads((ROOT / "src/data/midwest-states.json").read_text())["features"]
all_cells = json.loads((ROOT / "public/atlas/cells.json").read_text())
ahead = np.fromfile(LIVE / "ahead.bin", np.int8).reshape(len(all_cells), 365) / 4.0


def inside(lng, lat, ring):
    ring = np.asarray(ring)
    x, y = ring[:, 0], ring[:, 1]
    x2, y2 = np.roll(x, -1), np.roll(y, -1)
    cross = ((y > lat) != (y2 > lat)) & (lng < (x2 - x) * (lat - y) / np.where(y2 == y, 1e-12, y2 - y) + x)
    return cross.sum() % 2 == 1


def core(lng, lat):
    for f in states:
        if f["properties"]["core"]:
            g = f["geometry"]
            for poly in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]):
                if inside(lng, lat, poly[0]):
                    return True
    return False


ll = np.array([h3.cell_to_latlng(c["h"]) for c in all_cells])
keep = np.array([core(lo, la) for la, lo in ll])
ll, dd, ahead = ll[keep], np.array([c["dd"] for c in all_cells])[keep], ahead[keep]
print("cells in the seven states:", keep.sum(), "drawn species:", len(rows))

net = NumpyAtlas()
place = net.place_features(ll[:, 0], ll[:, 1], dd)
E = np.zeros((len(DAYS), len(ll), len(rows)), np.float32)
for k, d in enumerate(DAYS):
    E[k] = net.shares(place, np.full(len(ll), d, np.float32), ahead[:, d - 1])[:, rows]
q = np.clip(np.round((np.log10(np.maximum(E, 1e-9)) + 5) / 5 * 255), 0, 255).astype(np.uint8)

pts = []
for s, i in enumerate(rows):
    df = unpack((LIVE / f"d/{i}.bin").read_bytes())
    df = df[df.year == YEAR]
    pts.append(np.stack([df.lng, df.lat, df.doy, np.full(len(df), s)], 1))
count = [len(p) for p in pts]
P = np.concatenate(pts)
P = P[np.argsort(P[:, 2], kind="stable")]
print("photos:", len(P), "top:", sorted(zip(count, rows))[-3:])

# which of the likeliest 16 were photographed near each cell lately
kx = 111.32 * np.cos(np.radians(ll[:, 0]))
seen = np.zeros((len(DAYS), len(ll)), np.uint8)
last = np.full((len(ll), len(rows)), -999.0)
at = 0
for k, d in enumerate(DAYS):
    while at < len(P) and P[at, 2] <= d:
        near = ((P[at, 0] - ll[:, 1]) * kx) ** 2 + ((P[at, 1] - ll[:, 0]) * 110.95) ** 2 < NEAR ** 2
        last[near, int(P[at, 3])] = P[at, 2]
        at += 1
    top = np.argsort(-E[k], 1)[:, :16]
    seen[k] = np.round((np.take_along_axis(last, top, 1) > d - LATELY).mean(1) * 255)
print("seen lately, mean by day:", dict(zip(DAYS.tolist(), (seen.mean(1) / 255).round(2).tolist())))
for name, la, lo in [("Chicago", 41.88, -87.63), ("Madison", 43.07, -89.4), ("Fargo side", 46.6, -96.2), ("NW Iowa", 43.0, -95.5), ("Shawnee", 37.5, -88.7)]:
    c = np.argmin((ll[:, 0] - la) ** 2 + (ll[:, 1] - lo) ** 2)
    print(name, (seen[:, c] / 255 * 16).astype(int).tolist())

out = HERE / "data"
out.mkdir(exist_ok=True)
pack = lambda name, raw: (out / f"{name}.json").write_text(json.dumps(base64.b64encode(raw).decode()))  # base64 JSON: any static host serves it
pack("expect", q.transpose(2, 0, 1).tobytes())
pack("seen", seen.tobytes())
U = lambda v, a, b: np.round((v - a) / (b - a) * 65535).astype("<u2").tobytes()
pack("photos", U(P[:, 0], BOX["w"], BOX["e"]) + U(P[:, 1], BOX["s"], BOX["n"]) + P[:, 2].astype("<u2").tobytes() + P[:, 3].astype("u1").tobytes())
weeks = np.histogram(P[:, 2], np.arange(1, 367, 7))[0].tolist()
(out / "cast.json").write_text(json.dumps(dict(
    year=YEAR, near_km=NEAR, lately=LATELY, days=DAYS.tolist(), photos=len(P), last_day=int(P[:, 2].max()), weeks=weeks,
    cells=[[round(float(lo), 3), round(float(la), 3)] for la, lo in ll],
    species=[dict(i=i, latin=species[i]["name"], taxon=species[i]["taxon"], photos=count[s]) for s, i in enumerate(rows)])))
for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size // 1024, "KB")
