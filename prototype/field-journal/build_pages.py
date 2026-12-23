"""The "not recorded yet" pages for the prototype, from the data thread's predictions (any newer file in the same format drops in).

  python3 prototype/field-journal/build_pages.py blank-pages-round2-midwest.json journal-inputs/photos.npz     # run build_data.py first

Writes data/pages.json: `species` [name, latin, iNaturalist taxon, row in cast.json or -1]; `pages` [lat, lng, species recorded,
likely, rare], each list flat [species, chance %, species, chance %, ...]. `found`: drawn insects from those lists photographed
on their page after the records the predictions were made from: [lat, lng, row in cast.json, chance %, day of the year], and `made`:
how many drawn predictions there were. At-risk species are already left out of the input.
"""
import json
import sys
from datetime import date
from pathlib import Path

import h3
import numpy as np

HERE = Path(__file__).parent
src = json.loads(Path(sys.argv[1]).read_text())
cast = json.loads((HERE / "data/cast.json").read_text())["species"]
row = {s["taxon"]: k for k, s in enumerate(cast)} | {s["latin"]: k for k, s in enumerate(cast)}
z = np.load(sys.argv[2])
through, by_row, first = date.fromisoformat(src["through"]), {s["i"]: k for k, s in enumerate(cast)}, {}
late = z["doy"] > through.timetuple().tm_yday                             # the photos are all from the year the predictions were made
for la, lo, i, d in zip(z["lat"][late], z["lng"][late], z["row"][late], z["doy"][late]):
    at_page = h3.latlng_to_cell(la, lo, 5), by_row[int(i)]
    first[at_page] = min(first.get(at_page, 999), int(d))
drawn = lambda i: row.get(src["species"][i][0], row.get(src["species"][i][1], -1))
found, made = [], 0
for p in src["pages"]:
    for key in ("likely", "rare"):
        made += sum(drawn(i) >= 0 for i, _ in p[key])
        hits = [(i, c) for i, c in p[key] if (p["h"], drawn(i)) in first]
        found += [[*(round(v, 3) for v in h3.cell_to_latlng(p["h"])), drawn(i), round(c * 100), first[p["h"], drawn(i)]] for i, c in hits]
        p[key] = [x for x in p[key] if tuple(x) not in hits]
used = sorted({i for p in src["pages"] for key in ("likely", "rare") for i, _ in p[key]})
at = {i: k for k, i in enumerate(used)}
flat = lambda l: [v for i, c in l for v in (at[i], max(1, round(c * 100)))]
species = [[common or latin, latin, taxon, row.get(taxon, row.get(latin, -1))] for taxon, latin, common, _ in (src["species"][i] for i in used)]
pages = [[*(round(v, 3) for v in h3.cell_to_latlng(p["h"])), p["inked"], flat(p["likely"]), flat(p["rare"])] for p in src["pages"]]
out = HERE / "data/pages.json"
out.write_text(json.dumps(dict(through=src["through"], made=made, found=sorted(found, key=lambda f: -f[4]), species=species, pages=pages), separators=(",", ":"), ensure_ascii=False))
print(len(pages), "pages,", len(species), "species,", sum(s[3] >= 0 for s in species), "drawn,", out.stat().st_size // 1024, "KB;", len(found), "of", made, "drawn predictions came true")
