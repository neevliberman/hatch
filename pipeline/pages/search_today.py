"""Where to search for each at-risk insect today, by area of ~45 km -> a JSON file for the design of the "search" view.

Only suggestions: areas where iNaturalist has no record of the insect (casual ones aside).
`year` is the last time another source recorded it there (0: nobody has). Areas are never split further, and the places where it is already known are not in the file.
For previews: these insects are on the protected list, so nothing here goes on the site before Neev agrees.
US areas only, because that is where the scores were tested.
  python3 pipeline/pages/search_today.py US_STATES.geojson OUT.json
"""
import json
import sys
from pathlib import Path

import h3
import numpy as np
import pandas as pd
from shapely import union_all
from shapely.geometry import Polygon, shape

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages import search as S  # noqa: E402
from pipeline.pages.search_test import HERE  # noqa: E402
from pipeline.pages.today import common_names  # noqa: E402

LEAST = 0.01             # chance below which an area isn't worth naming
SEASON = 0.05            # a month counts as its season with this share of its records


def inside_us(ids, states):
    """[areas] whether any of the area is in the lower 48."""
    outline = union_all([shape(f["geometry"]).buffer(0) for f in json.loads(Path(states).read_text())["features"]
                         if f["properties"]["name"] not in ("Alaska", "Hawaii", "Puerto Rico")])
    return np.array([Polygon([(lng, lat) for lat, lng in h3.cell_to_boundary(h3.int_to_str(int(i)))]).intersects(outline)
                     for i in ids])


def main(states, path):
    areas = S.Areas(S.CUT)
    listed = pd.read_csv(HERE / "at_risk.csv").set_index("id").sort_index()
    species = listed.index.to_numpy()
    inat = pd.read_parquet(HERE / "inat.parquet")
    inat = inat[inat.species.isin(species) & inat.quality_grade.isin(["research", "needs_id"])]
    known = areas.matrix(S.inside(inat, S.BLUR_M), species)
    chance = S.chances(areas, species)
    score = np.where(known | ~inside_us(areas.ids, states)[:, None], 0, S.likely(areas, chance))
    other = pd.read_parquet(HERE / "surveys_at_risk.parquet").rename(columns={"unc": "blur"})
    other = S.inside(other[other.dataset != S.INAT_GBIF], S.SURVEY_BLUR_M)
    last = other.assign(area=S.area_of(other.lat, other.lng)).groupby(["species", "area"]).year.max().to_dict()
    month = pd.crosstab(inat.species, pd.to_datetime(inat.observed_on, errors="coerce").dt.month)
    names = common_names([int(i) for i in species])

    used, out = {}, []
    for j, i in enumerate(species):
        picks = [a for a in np.argsort(-score[:, j])[:S.TOP] if score[a, j] >= LEAST]
        if picks:
            share = month.loc[i] / month.loc[i].sum()
            out.append({"id": int(i), "latin": listed.name[i], "name": names.get(int(i)), "rank": listed.g[i],
                        "months": [int(m) for m in share.index[share >= SEASON]],
                        "areas": [[used.setdefault(a, len(used)), round(float(score[a, j]), 2),
                                   int(last.get((i, areas.ids[a]), 0))] for a in picks]})
    data = {"through": "2026-11-27", "areas": [h3.int_to_str(int(areas.ids[a])) for a in used], "species": out}
    Path(path).write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False))
    n = sum(len(s["areas"]) for s in out)
    print(f"{len(out)} species, {len(used):,} areas, {n:,} suggestions, "
          f"{sum(y > 0 for s in out for *_, y in s['areas']):,} with an older record")


if __name__ == "__main__":
    main(*sys.argv[1:3])
