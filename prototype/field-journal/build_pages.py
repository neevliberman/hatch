"""The "not recorded yet" pages for the prototype, from the data thread's predictions (any newer file in the same format drops in).

  python3 prototype/field-journal/build_pages.py blank-pages-today-midwest.json     # run build_data.py first

Writes data/pages.json: `species` [name, latin, iNaturalist taxon, row in cast.json or -1]; `pages` [lat, lng, species recorded,
likely, rare], each list flat [species, chance %, species, chance %, ...]. At-risk species are already left out of the input.
"""
import json
import sys
from pathlib import Path

import h3

HERE = Path(__file__).parent
src = json.loads(Path(sys.argv[1]).read_text())
cast = json.loads((HERE / "data/cast.json").read_text())["species"]
row = {s["taxon"]: k for k, s in enumerate(cast)} | {s["latin"]: k for k, s in enumerate(cast)}
used = sorted({i for p in src["pages"] for key in ("likely", "rare") for i, _ in p[key]})
at = {i: k for k, i in enumerate(used)}
flat = lambda l: [v for i, c in l for v in (at[i], max(1, round(c * 100)))]
species = [[common or latin, latin, taxon, row.get(taxon, row.get(latin, -1))] for taxon, latin, common, _ in (src["species"][i] for i in used)]
pages = [[*(round(v, 3) for v in h3.cell_to_latlng(p["h"])), p["inked"], flat(p["likely"]), flat(p["rare"])] for p in src["pages"]]
out = HERE / "data/pages.json"
out.write_text(json.dumps(dict(through=src["through"], species=species, pages=pages), separators=(",", ":"), ensure_ascii=False))
print(len(pages), "pages,", len(species), "species,", sum(s[3] >= 0 for s in species), "drawn,", out.stat().st_size // 1024, "KB")
