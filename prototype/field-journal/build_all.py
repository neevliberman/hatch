"""Every insect the Atlas knows, for the one map: the names to search, what "How sure?" says, and a map for each one not drawn.

  python3 prototype/field-journal/build_all.py LIVE_DIR ATLAS_DIR PROTECTED     # after build_data.py

ATLAS_DIR is public/atlas, PROTECTED is pipeline/journal/protected.json (both from the main branch).

Writes data/ (fetched only when somebody asks for an insect by name):
  all.json     one row per insect: [atlas row, name, Latin name, what it is, night?, hidden?, records, record, spread, this year, trend,
               where its photos start, iNaturalist taxon]
  maps.json    a year of maps for all of them, squeezed together. Seasons are alike, so every insect's map is a blend of the same
               RANK patterns (as a chord is a blend of a few notes): int8 patterns [day x cell, RANK], then int16 blend [insect, RANK].
               Production does not need this file: it can run the network itself (src/atlas/net.ts).
  spots-K.json this year's photos of the insects not drawn: per insect lng, lat (uint16 across the box), then day (uint16)
Insects at risk (PROTECTED) get no photos here.
"""
import base64
import json
import sys
from pathlib import Path

import h3
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.atlas.net_reference import NumpyAtlas  # noqa: E402

HERE = Path(__file__).parent
LIVE, ATLAS, PROTECTED = (Path(a) for a in sys.argv[1:4])
RANK, FLOOR, FILES, YEAR = 48, -2.0, 4, 26
BOX = dict(s=36.5, n=49.5, w=-97.5, e=-80.5)
KIND = dict(Coleoptera="beetle", Diptera="fly", Hemiptera="true bug", Hymenoptera="bee, wasp or ant", Odonata="dragonfly or damselfly",
            Orthoptera="grasshopper or cricket", Neuroptera="lacewing", Megaloptera="dobsonfly", Blattodea="cockroach or termite",
            Trichoptera="caddisfly", Psocodea="barklouse", Zygentoma="silverfish", Ephemeroptera="mayfly", Mecoptera="scorpionfly",
            Phasmida="stick insect", Mantodea="mantis", Dermaptera="earwig")
BUTTERFLY = {"Papilionidae", "Pieridae", "Nymphalidae", "Lycaenidae", "Hesperiidae", "Riodinidae"}
BY_DAY = {"Sesiidae", "Zygaenidae"}


def kind(s):
    if s["order"] == "Lepidoptera":
        return "butterfly" if s["family"] in BUTTERFLY else "moth"
    return "firefly" if s["family"] == "Lampyridae" else KIND.get(s["order"], "insect")


def title(name):  # some names come in lower case: "grape filbert gall"
    if not name or not name.islower():
        return name
    return " ".join(w[:1].upper() + w[1:] if w not in ("of", "and", "the") or k == 0 else w for k, w in enumerate(name.split()))


def text(b):
    return json.dumps(base64.b64encode(b).decode())


cast = json.loads((HERE / "data/cast.json").read_text())
species = [s for s in json.loads((ATLAS / "species.json").read_text()) if s["name"] != "(other)"]
protected = set(json.loads(PROTECTED.read_text()))
drawn = {s["i"] for s in cast["species"]}
cells = json.loads((ATLAS / "cells.json").read_text())
ll = np.array([h3.cell_to_latlng(c["h"]) for c in cells])
at = [int(np.argmin((ll[:, 0] - la) ** 2 + (ll[:, 1] - lo) ** 2)) for lo, la in cast["cells"]]
ahead = np.fromfile(LIVE / "ahead.bin", np.int8).reshape(len(cells), 365)[at] / 4.0
spread = np.frombuffer((ATLAS / "spread.bin").read_bytes()[12:], np.uint8)
seen = json.loads((ATLAS / f"seen-20{YEAR}.json").read_text())["species"]

net = NumpyAtlas(ATLAS)
place = net.place_features(ll[at, 0], ll[at, 1], np.array([cells[k]["dd"] for k in at]))
rest = [s for s in species if s["i"] not in drawn]
ids = [s["i"] for s in rest]
L = np.concatenate([np.log10(np.maximum(net.shares(place, np.full(len(at), d, np.float32), ahead[:, d - 1])[:, ids], 1e-12)) for d in cast["days"]])
peak = L.max(0)
M = np.maximum(L - peak, FLOOR)
mean = M.mean(0)
w, V = np.linalg.eigh((M - mean).T.astype(np.float64) @ (M - mean))
V = V[:, ::-1][:, :RANK]
B = (M - mean) @ V
b1, b2 = np.abs(B).max(0) / 127, np.abs(V).max(0) / 32767
qb, qv = np.round(B / b1).astype(np.int8), np.round(V / b2).astype(np.int16)
X = 10.0 ** np.minimum((qb * (b1 * b2)) @ qv.T + mean, 0)
err = np.abs(X - 10.0 ** M)
print("maps: mean error", round(float(err.mean()), 4), "of the peak; 99 in 100 within", round(float(np.quantile(err[::7], .99)), 3))

rows, size, spots, start, n = [], sum((LIVE / f"d/{i}.bin").stat().st_size for i in ids) / FILES, [b""], {}, 0
for s in species:
    i = s["i"]
    hide = s["taxon"] in protected
    if i not in drawn:
        a = np.fromfile(LIVE / f"d/{i}.bin", np.uint8)
        k = len(a) // 11
        now = a[10 * k:] == YEAR
        q = np.stack([a[8 * k:10 * k].view("<u2")[now], a[6 * k:8 * k].view("<u2")[now], a[4 * k:6 * k].view("<u2")[now]]) if not hide else np.zeros((3, 0), "<u2")
        if len(spots[-1]) > 171_537 * 6 / FILES:
            spots.append(b"")
        start[i] = [len(spots) - 1, len(spots[-1]) // 2, q.shape[1]]
        spots[-1] += q.astype("<u2").tobytes()
        n += q.shape[1]
    e = seen[i] if i < len(seen) else None
    rows.append([i, title(s["common"]) or s["name"], s["name"], kind(s), int(kind(s) in ("moth", "firefly") and s["family"] not in BY_DAY), int(hide), s["n"],
                 s.get("rec"), None if spread[i] == 255 else int(spread[i]), e, s.get("trend"), start.get(i), s["taxon"]])
# the box of the dots is the Atlas's own: the map reads it from here
from pipeline.atlas.dots import BOX as DOTS  # noqa: E402

(HERE / "data/all.json").write_text(json.dumps(dict(rows=rows, box=DOTS, rank=RANK, maps=[i for i in ids], mean=[round(float(v), 4) for v in mean],
                                                    scale=[float(f"{v:.5g}") for v in b1 * b2]), separators=(",", ":"), ensure_ascii=False))
(HERE / "data/maps.json").write_text(text(qb.tobytes() + b"\0" * (qb.size % 2) + qv.astype("<i2").tobytes()))
for k, b in enumerate(spots):
    (HERE / f"data/spots-{k}.json").write_text(text(b))
print(len(rows), "insects,", n, "photos,", len(spots), "files")
