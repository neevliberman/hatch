"""Past years for the map: the "When?" blank. Each year is its own weather and its own photos, 2016 to 2025.

  python3 prototype/field-journal/build_years.py LIVE_DIR DAYMET_DIR      # after build_data.py and build_all.py

DAYMET_DIR keeps one file per map cell (<row in cells.json>.csv: daily high and low, 2015 to 2025, from Daymet v4 by ORNL DAAC),
fetched here when missing. Writes data/:
  years.json     how far each year's warmth ran ahead of an ordinary year, by cell and day, and how strongly each insect follows
                 warmth. The page slides 2026's map along by the difference (checked below against the network itself), so a year
                 costs 26 KB and not 4 MB. Production can run the network instead (src/atlas/net.ts).
  year-YYYY.json that year's photos of the drawn insects, and its ink; the same layouts as photos.json and seen.json
"""
import base64
import json
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import h3
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "notebooks"))
from hatch_p1.degree_days import accumulate  # noqa: E402
from pipeline.atlas.data import days_ahead  # noqa: E402
from pipeline.atlas.dots import unpack  # noqa: E402
from pipeline.atlas.net_reference import NumpyAtlas  # noqa: E402

HERE = Path(__file__).parent
LIVE, DAYMET = Path(sys.argv[1]), Path(sys.argv[2])
FIRST, LAST, SHOWN, NEAR, LATELY = 2015, 2025, 2016, 40.0, 21
BOX = dict(s=36.5, n=49.5, w=-97.5, e=-80.5)
URL = "https://daymet.ornl.gov/single-pixel/api/data?lat={:.4f}&lon={:.4f}&vars=tmax,tmin&years=" + ",".join(map(str, range(FIRST, LAST + 1)))

cast = json.loads((HERE / "data/cast.json").read_text())
cells = json.loads((ROOT / "public/atlas/cells.json").read_text())
ll = np.array([h3.cell_to_latlng(c["h"]) for c in cells])
at = [int(np.argmin((ll[:, 0] - la) ** 2 + (ll[:, 1] - lo) ** 2)) for lo, la in cast["cells"]]
rows, days = [s["i"] for s in cast["species"]], np.array(cast["days"])


def weather(k):
    f = DAYMET / f"{k}.csv"
    for _ in range(5):
        if f.exists():
            break
        try:
            f.write_bytes(urllib.request.urlopen(URL.format(*ll[k]), timeout=60).read())
        except urllib.error.HTTPError as e:
            if e.code == 400:  # open water: no weather there
                return None
            time.sleep(3)
        except OSError:
            time.sleep(3)
    text = f.read_text().splitlines()
    a = np.array([[float(v) for v in ln.split(",")] for ln in text if ln[:2] == "20"])
    return a[:, 2].reshape(-1, 365), a[:, 3].reshape(-1, 365)


DAYMET.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(6) as ex:
    got = list(ex.map(weather, at))
assert all(g is not None for g in got), "a cell over open water: borrow its neighbour, as build_warmth.py does"
dd = accumulate(np.stack([g[1] for g in got]), np.stack([g[0] for g in got]), 10.0)      # [cell, year, day]
D = np.stack([days_ahead(dd[c].mean(0), dd[c]) for c in range(len(at))])                 # days ahead of its own ordinary year
now = np.fromfile(LIVE / "ahead.bin", np.int8).reshape(len(cells), 365)[at] / 4.0

net = NumpyAtlas()
follow = (net.mix * net.lambdas[:, None]).sum(0)                                         # 0 keeps to the calendar, 1 to the warmth
place = net.place_features(ll[at, 0], ll[at, 1], np.array([cells[k]["dd"] for k in at]))


def run(ahead):
    return np.stack([net.shares(place, np.full(len(at), d, np.float32), ahead[:, d - 1].astype(np.float32))[:, rows] for d in days])


def slide(E, a, b, f):
    """What the page does: the share on day d of a year `a` ahead is this year's on the day its own clock says the same."""
    out = np.zeros_like(E)
    full = np.arange(1, 366)
    lg = np.log(np.maximum(E, 1e-9))
    for c in range(E.shape[1]):
        for s in range(E.shape[2]):
            clock = np.maximum.accumulate(full + f[s] * b[c] + full * 1e-4)
            t = np.interp(days + f[s] * a[c][days - 1], clock, full)
            out[:, c, s] = np.exp(np.interp(t, days, lg[:, c, s]))
    return out


E26 = run(now)
top = E26.max((0, 1))
for y in (2018, 2024):                                                                    # the coldest April, and a warm spring
    true, some = run(D[:, y - FIRST]), slice(None, None, 7)
    guess = slide(E26[:, some], D[some, y - FIRST], now[some], follow[rows])
    e, e0 = np.abs(guess - true[:, some]) / top, np.abs(E26[:, some] - true[:, some]) / top
    on = (true[:, some] / top) > .05
    print(y, "sliding misses by", round(float(e[on].mean()), 3), "of each insect's peak; leaving 2026 as it is, by", round(float(e0[on].mean()), 3))

u = lambda v, a, b: np.round((v - a) / (b - a) * 65535).astype("<u2").tobytes()
pack = lambda b: base64.b64encode(b).decode()
out = dict(first=SHOWN, now=pack(np.round(now[:, days - 1] * 4).astype(np.int8).tobytes()), follow=[round(float(v), 2) for v in follow], years={})
june = now[:, 151]
print(2026, "on June 1:", round(float(np.median(june)), 1), "days ahead")
kx, order = 111.32 * np.cos(np.radians(ll[at, 0])), None
dots = [unpack((LIVE / f"d/{i}.bin").read_bytes()) for i in rows]
for y in range(SHOWN, LAST + 1):
    a = D[:, y - FIRST]
    P = np.concatenate([np.stack([g.lng, g.lat, g.doy, np.full(len(g), s)], 1) for s, df in enumerate(dots) for g in [df[df.year == y]]])
    P = P[np.argsort(P[:, 2], kind="stable")]
    E = run(a)
    seen, last, n = np.zeros((len(days), len(at)), np.uint8), np.full((len(at), len(rows)), -999.0), 0
    for k, d in enumerate(days):
        while n < len(P) and P[n, 2] <= d:
            near = ((P[n, 0] - ll[at, 1]) * kx) ** 2 + ((P[n, 1] - ll[at, 0]) * 110.95) ** 2 < NEAR ** 2
            last[near, int(P[n, 3])] = P[n, 2]
            n += 1
        best = np.argsort(-E[k], 1)[:, :16]
        seen[k] = np.round((np.take_along_axis(last, best, 1) > d - LATELY).mean(1) * 255)
    spring = [round(float(np.median(a[:, d]))) for d in (120, 151)]
    out["years"][y] = dict(ahead=pack(np.round(a[:, days - 1] * 4).clip(-127, 127).astype(np.int8).tobytes()), spring=round(float(np.median(a[:, 105:166]))), photos=len(P))
    (HERE / f"data/year-{y}.json").write_text(json.dumps(dict(
        n=len(P), weeks=np.histogram(P[:, 2], np.arange(1, 367, 7))[0].tolist(), seen=pack(seen.tobytes()),
        photos=pack(u(P[:, 0], BOX["w"], BOX["e"]) + u(P[:, 1], BOX["s"], BOX["n"]) + P[:, 2].astype("<u2").tobytes() + P[:, 3].astype("u1").tobytes())), separators=(",", ":")))
    print(y, len(P), "photos; May 1 and June 1:", spring, "days ahead; mid April to mid June:", out["years"][y]["spring"])
out["spring"] = round(float(np.median(now[:, 105:166])))
(HERE / "data/years.json").write_text(json.dumps(out, separators=(",", ":")))
