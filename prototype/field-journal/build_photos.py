"""Every photo of the drawn insects, from the journal's shared inputs (build_data.py's own source stops at 5,000 a species).

  python3 prototype/field-journal/build_photos.py journal-inputs/photos.npz     # run build_data.py first, build_pages.py after

Rewrites data/photos.json, data/seen.json and the counts in data/cast.json. Protected species' photos come scattered within their
hexagon (about 17 km), so their counts near a place are close, not exact.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent / "data"
BOX = dict(s=36.5, n=49.5, w=-97.5, e=-80.5)
z = np.load(sys.argv[1])
cast = json.loads((HERE / "cast.json").read_text())
at = {s["i"]: k for k, s in enumerate(cast["species"])}
order = np.argsort(z["doy"], kind="stable")
lat, lng, doy, sp = z["lat"][order], z["lng"][order], z["doy"][order], np.array([at[i] for i in z["row"][order]])
inside = (lat >= BOX["s"]) & (lat <= BOX["n"]) & (lng >= BOX["w"]) & (lng <= BOX["e"])   # a scattered photo can land just outside the box
lat, lng, doy, sp = lat[inside], lng[inside], doy[inside], sp[inside]

# which of the likeliest 16 were photographed near each cell lately (as in build_data.py, with the shares as rounded for the page)
cells, days = np.array(cast["cells"]), cast["days"]
E = np.frombuffer(base64.b64decode(json.loads((HERE / "expect.json").read_text())), np.uint8).reshape(len(at), len(days), len(cells))
kx = 111.32 * np.cos(np.radians(cells[:, 1]))
last, seen, k0 = np.full((len(cells), len(at)), -999), np.zeros((len(days), len(cells)), np.uint8), 0
for k, d in enumerate(days):
    k1 = np.searchsorted(doy, d, side="right")
    for s in range(k0, k1, 4000):
        e = min(k1, s + 4000)
        near = ((lng[s:e] - cells[:, :1]) * kx[:, None]) ** 2 + ((lat[s:e] - cells[:, 1:]) * 110.95) ** 2 < cast["near_km"] ** 2
        c, p = np.nonzero(near)
        np.maximum.at(last, (c, sp[s:e][p]), doy[s:e][p])
    k0 = k1
    top = np.argsort(-E[:, k].T.astype(int), 1, kind="stable")[:, :16]
    seen[k] = np.round((np.take_along_axis(last, top, 1) > d - cast["lately"]).mean(1) * 255)

U = lambda v, a, b: np.round((v - a) / (b - a) * 65535).astype("<u2").tobytes()
pack = lambda name, raw: (HERE / f"{name}.json").write_text(json.dumps(base64.b64encode(raw).decode()))
pack("photos", U(lng, BOX["w"], BOX["e"]) + U(lat, BOX["s"], BOX["n"]) + doy.astype("<u2").tobytes() + sp.astype("u1").tobytes())
old = np.frombuffer(base64.b64decode(json.loads((HERE / "seen.json").read_text())), np.uint8)
pack("seen", seen.tobytes())
count = np.bincount(sp, minlength=len(at)).tolist()
cast.update(photos=len(sp), last_day=int(doy.max()), weeks=np.histogram(doy, np.arange(1, 367, 7))[0].tolist())
for s, n in zip(cast["species"], count):
    s["photos"] = n
(HERE / "cast.json").write_text(json.dumps(cast))
print(f"{len(sp):,} photos to day {doy.max()}; seen lately {old.mean() / 255:.3f} -> {seen.mean() / 255:.3f}")
