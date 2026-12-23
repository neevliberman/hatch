"""Cut the journal's data into small files, so a phone downloads only the part it is looking at.

  python3 pipeline/journal/pack.py INPUTS [OUT]      # INPUTS: the folder inputs.py writes; OUT: public/journal/data

OUT/ (all in box.py's format)
  map.bin             the species, cells and days, and per day and cell how much of what is expected was photographed lately
  dots/<k>.bin        the photos as dots on the map, about a month each, so the season starts playing before all are here
  species/<s>.bin     one insect's expected share, every day and cell: "follow this insect"
  cell/<c>.bin        one cell (about 45 km across): every species' expected share, day by day
  place/<y>_<x>.bin   half a degree square of meadows: every photo near enough to count from anywhere inside it, and the pages of
                      insects never recorded there
A meadow needs one cell file and one place file.

Distances are the page's own (src/journal/rules/space.ts): degrees of latitude, with longitude squeezed by one fixed factor.
"""
import json
import shutil
import sys
from datetime import date
from pathlib import Path

import h3
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.journal.box import pack  # noqa: E402

KX = float(np.cos(np.radians(43.2)))     # space.ts KX
BOX = dict(s=36.5, n=49.5, w=-97.5, e=-80.5)
NEAR_KM, LATELY, TOP = 40.0, 21, 16
NEAR = NEAR_KM / 111                     # in degrees of latitude
SIDE = 0.5                               # a place file's side, degrees
REACH = 0.55                             # the page lets you land this far from a cell's centre
PAGE_REACH = 0.03 ** 0.5                 # and shows a page this far away
MAP_CAP = 5_000                          # dots of one species on the map (the counts in place/ are never capped)
EDGES = [60, 98, 126, 147, 168, 189, 210, 238, 259, 280, 367]  # the dots files' first days: three weeks or so each


def dist2(lat, lng, lat0, lng0):
    return (lat - lat0) ** 2 + ((lng - lng0) * KX) ** 2


def seen_lately(q, days, cell_lat, cell_lng, sp, lat, lng, doy):
    """[day, cell] 0-255: of the TOP species most expected there that day, the part photographed within NEAR in the past LATELY days."""
    S, T, C = q.shape
    order = np.argsort(doy, kind="stable")
    last, at, out = np.full((C, S), -999.0), 0, np.zeros((T, C), np.uint8)
    for t, d in enumerate(days):
        while at < len(order) and doy[order[at]] <= d:
            k = order[at]
            last[dist2(lat[k], lng[k], cell_lat, cell_lng) < NEAR ** 2, sp[k]] = doy[k]
            at += 1
        top = np.argsort(-q[:, t].T.astype(int), 1, kind="stable")[:, :TOP]
        out[t] = np.round((np.take_along_axis(last, top, 1) > d - LATELY).mean(1) * 255)
    return out


def grid(v, a, b, top):
    return np.clip(np.round((v - a) / (b - a) * top), 0, top).astype(int)


def dots(sp, lat, lng, doy):
    """Yields (first day, bytes). Positions on a 4096 grid (about 400 m, finer than a pixel at the closest map view)."""
    keep = np.zeros(len(sp), bool)
    for s in np.unique(sp):
        k = np.flatnonzero(sp == s)
        keep[k if len(k) <= MAP_CAP else np.random.default_rng(int(s)).choice(k, MAP_CAP, replace=False)] = True
    y, x = grid(lat, BOX["s"], BOX["n"], 4095), grid(lng, BOX["w"], BOX["e"], 4095)
    for a, b in zip(EDGES, EDGES[1:]):
        k = np.flatnonzero(keep & (doy >= a) & (doy < b))
        k = k[np.lexsort((x[k], y[k], doy[k]))]
        yield a, pack({"from": a, "to": b}, day=("d16", doy[k]), y=("d16", y[k]), x=("u16", x[k]), sp=("u8", sp[k]))


def place(j, i, species, cell_lat, cell_lng, sp, lat, lng, doy, pages):
    """One square's file, or None where nobody can land."""
    s, w = BOX["s"] + j * SIDE, BOX["w"] + i * SIDE
    # how far each thing is from the nearest point of the square
    off = lambda la, lo: np.sqrt(dist2(la, lo, np.clip(la, s, s + SIDE), np.clip(lo, w, w + SIDE)))
    d = off(cell_lat, cell_lng)
    if not len(d) or d.min() > REACH:
        return None
    k = np.flatnonzero(off(lat, lng) < NEAR + 0.01)
    # 8 bits a side: steps of about 500 m, against a 40 km circle
    pad_y, pad_x = NEAR + 0.02, (NEAR + 0.02) / KX
    box = [s - pad_y, s + SIDE + pad_y, w - pad_x, w + SIDE + pad_x]
    y, x = grid(lat[k], box[0], box[1], 255), grid(lng[k], box[2], box[3], 255)
    o = np.lexsort((x, y, doy[k], sp[k]))
    mine = [p for p in pages if off(p[0], p[1]) <= PAGE_REACH]
    return pack({"box": [round(v, 6) for v in box], "pages": mine},
                count=("u32", np.bincount(sp[k], minlength=species)),
                day=("d16", doy[k][o]), y=("u8", y[o]), x=("u8", x[o]))


def regional(q):
    """[species, day], stored like the shares themselves: each one's expected share averaged over the seven states. It picks the insects
    that stand beside the map, so the page need not download every species to know who is at its height."""
    share = np.where(q < 1, 0, 10 ** (q / 255 * 5 - 5)).mean(2)
    return np.clip(np.round((np.log10(np.maximum(share, 1e-5)) + 5) / 5 * 255), 0, 255)


def came_true(pages, year, line, where):
    """The drawn insects' predictions that came true, oldest first: [lat, lng, line in the cast, chance in 100, day], and how many of how
    many. Days run on past the new year, as the page counts them."""
    day = lambda iso: (date.fromisoformat(iso) - date(year, 1, 1)).days + 1
    out = [[*w, line(i), max(1, round(c * 100)), day(d)] for p, w in zip(pages, where) for i, d, c in p.get("found", []) if line(i) >= 0]
    made = sum(line(i) >= 0 for p in pages for part in ("likely", "rare", "found") for i, *_ in p.get(part, []))
    return sorted(out, key=lambda f: f[4]), [len(out), made]


def check(pages, rows, atlas, ph, protected):
    """Refuse inputs that would put a wrong or a private thing on the map."""
    named = {pages["species"][i][0] for p in pages["pages"] for part in ("likely", "rare", "found") for i, *_ in p.get(part, [])}
    if bad := named & set(protected):
        raise ValueError(f"protected species predicted for a place: {sorted(bad)}")
    if missing := [r for r in rows if not 0 <= r < len(atlas)]:
        raise ValueError(f"species rows not in the atlas: {missing}")
    if unknown := set(np.unique(ph["row"]).tolist()) - set(rows):
        raise ValueError(f"photos of species that are not drawn: {sorted(unknown)}")
    if not len(ph["row"]) or not all(np.isfinite(ph[k]).all() for k in ("lat", "lng")) or not ((ph["doy"] >= 1) & (ph["doy"] <= 366)).all():
        raise ValueError("photos are empty, or some have no place or no day")


def build(src, out):
    """Write the page's data files to the folder `out` from the four inputs in the folder `src`. Raises on bad input, before anything is replaced."""
    src, out = Path(src), Path(out)
    e, ph = np.load(src / "expect.npz"), np.load(src / "photos.npz")
    q, days, cell_lat, cell_lng, rows = e["q"], e["days"], e["cell_lat"], e["cell_lng"], e["rows"].tolist()
    pages, man = json.loads((src / "pages.json").read_text()), json.loads((src / "manifest.json").read_text())
    atlas = json.loads((ROOT / "public/atlas/species.json").read_text())
    check(pages, rows, atlas, ph, json.loads((Path(__file__).parent / "protected.json").read_text()))
    sp = np.array([rows.index(r) for r in np.unique(ph["row"])], int)[np.unique(ph["row"], return_inverse=True)[1]]
    lat, lng, doy = ph["lat"], ph["lng"], ph["doy"].astype(int)

    # pages: only the species some page names, each with its line in the drawn cast (-1: not drawn)
    drawn = {atlas[r]["taxon"]: s for s, r in enumerate(rows)}
    named = {}
    flat = lambda l: [v for i, c in l for v in (named.setdefault(i, len(named)), max(1, round(c * 100)))]
    where = [[round(v, 3) for v in h3.cell_to_latlng(p["h"])] for p in pages["pages"]]
    found, score = came_true(pages["pages"], man["year"], lambda i: drawn.get(pages["species"][i][0], -1), where)
    plist = [[*w, p["inked"], flat(p["likely"]), flat(p["rare"])] for p, w in zip(pages["pages"], where)]
    others = [[c or l, l, t, drawn.get(t, -1)] for t, l, c, _ in (pages["species"][i] for i in named)]
    page_at = np.array([p[:2] for p in plist]).reshape(-1, 2)
    firsts = []
    for la, lo in zip(cell_lat, cell_lng):
        d = dist2(page_at[:, 0], page_at[:, 1], la, lo) if len(plist) else np.array([9.0])
        p = plist[int(d.argmin())] if d.min() < PAGE_REACH ** 2 else None
        firsts.append(sum(others[i][3] >= 0 for i in p[3][::2] + p[4][::2]) if p else 0)

    if out.exists():
        for name in ("dots", "species", "cell", "place"):
            shutil.rmtree(out / name, ignore_errors=True)
    for name in ("dots", "species", "cell", "place"):
        (out / name).mkdir(parents=True, exist_ok=True)
    count = np.bincount(sp, minlength=len(rows))
    parts = dict(dots(sp, lat, lng, doy))
    for k, b in enumerate(parts.values()):
        (out / f"dots/{k}.bin").write_bytes(b)
    for s in range(len(rows)):
        (out / f"species/{s}.bin").write_bytes(pack({}, share=("d8", q[s])))
    for c in range(len(cell_lat)):
        (out / f"cell/{c}.bin").write_bytes(pack({}, share=("d8", q[:, :, c])))
    squares = []
    for j in range(round((BOX["n"] - BOX["s"]) / SIDE)):
        for i in range(round((BOX["e"] - BOX["w"]) / SIDE)):
            b = place(j, i, len(rows), cell_lat, cell_lng, sp, lat, lng, doy, plist)
            if b:
                (out / f"place/{j}_{i}.bin").write_bytes(b)
                squares.append(f"{j}_{i}")
    meta = {
        "year": man["year"], "last_day": man["last_day"], "near": round(NEAR, 5), "lately": LATELY, "days": days.tolist(),
        "photos": int(len(sp)), "weeks": np.histogram(doy, np.arange(1, 367, 7))[0].tolist(), "dots": list(parts),
        "box": [BOX["s"], BOX["n"], BOX["w"], BOX["e"]], "side": SIDE, "squares": squares,
        "species": [[r, atlas[r]["name"], atlas[r]["taxon"], int(c), int(t)] for r, c, t in zip(rows, count, q.reshape(len(rows), -1).max(1))],
        "others": others, "pages_through": pages["through"], "found": found, "score": score,
    }
    step = 1 / 1000
    (out / "map.bin").write_bytes(pack(
        meta, seen=("d8", seen_lately(q, days, cell_lat, cell_lng, sp, lat, lng, doy)), firsts=("u8", firsts), regional=("d8", regional(q)),
        cell_y=("u16", np.round((cell_lat - BOX["s"]) / step)), cell_x=("u16", np.round((cell_lng - BOX["w"]) / step))))


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else ROOT / "public/journal/data")
