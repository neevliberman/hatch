"""The journal's data, rebuilt with every weekly Atlas run (pipeline/atlas/weekly.py calls refresh()).

This year's photos and the network's shares are gathered afresh. The predictions are remade less often (they need the
whole country's records), but they don't stand still in between: as soon as a predicted insect is photographed on its
page, it leaves the page's lists and joins the page's "found" list. So the pencil marks that came true keep score.
"""
import json
import tempfile
from pathlib import Path

import h3
import numpy as np
import pandas as pd

from pipeline.journal.photos import drawn_photos
from pipeline.pages.config import RES

PAGES = Path(__file__).with_name("pages.json")   # pages/today.py's file


def came_true(pages, photos):
    """The predictions, with what has been photographed since. `photos`: weekly.update_photos' table (day, lat, lng,
    species). A page's new "found" list holds [species, day of the first photo, the chance it had], oldest first."""
    ids = [s[0] for s in pages["species"]]
    p = photos[(photos.day > pages["through"]) & photos.species.isin(ids)]
    cell = [h3.latlng_to_cell(a, b, RES) for a, b in zip(p.lat, p.lng)]
    first = p.day.groupby([pd.Index(cell), p.species.to_numpy()]).min().to_dict() if len(p) else {}
    out = []
    for page in pages["pages"]:
        found = {i: [first[page["h"], ids[i]], chance] for part in ("likely", "rare") for i, chance in page[part]
                 if (page["h"], ids[i]) in first}
        kept = {part: [x for x in page[part] if x[0] not in found] for part in ("likely", "rare")}
        old = [x for x in page.get("found", []) if x[0] not in found]
        out.append({**page, **kept, "found": sorted(old + [[i, *f] for i, f in found.items()], key=lambda x: x[1])})
    return {**pages, "pages": out}


def score(pages):
    """(pencil marks that came true, pencil marks made)."""
    made = lambda p: {i for part in ("likely", "rare", "found") for i, *_ in p.get(part, [])}
    return sum(len(p["found"]) for p in pages["pages"]), sum(len(made(p)) for p in pages["pages"])


def refresh(raw, kept, year, last_day, species, ahead_file, out):
    """raw: every photo since the predictions were made, in any year; kept: label_photos' table of `year`'s photos within
    the seven states. Writes the page's files to `out`."""
    from pipeline.journal.inputs import DAYS, cast_rows, expect
    from pipeline.journal.pack import build
    rows = cast_rows()
    pages = came_true(json.loads(PAGES.read_text()), raw)
    q, ll = expect(rows, ahead_file)
    ph = drawn_photos(kept, {i: species[i]["taxon"] for i in rows})
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        np.savez_compressed(d / "photos.npz", **{k: ph[k].to_numpy() for k in ph})
        np.savez_compressed(d / "expect.npz", q=q, days=DAYS, cell_lat=ll[:, 0], cell_lng=ll[:, 1], rows=rows)
        (d / "pages.json").write_text(json.dumps(pages, separators=(",", ":"), ensure_ascii=False))
        (d / "manifest.json").write_text(json.dumps({"year": year, "last_day": last_day}))
        build(d, out)
    true, made = score(pages)
    print(f"journal: {len(ph):,} photos of {len(rows)} drawn insects; {true:,} of {made:,} pencil marks have come true")
