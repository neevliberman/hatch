"""Records of a list of insects from everywhere but iNaturalist (museums, universities, agencies, volunteers), by GBIF.
  python3 pipeline/pages/surveys.py at_risk      # SHARED/search/at_risk.csv (id, name) -> surveys_at_risk.parquet
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages.config import SHARED  # noqa: E402
from pipeline.pages.search import INAT_GBIF  # noqa: E402

API, PAGE, MOST = "https://api.gbif.org/v1/", 300, 30_000
FILTER = "country=US&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&year=2000,2026"
COLUMNS = ["species", "lat", "lng", "year", "unc", "dataset"]


def get(path):
    for attempt in range(7):
        try:
            req = urllib.request.Request(API + path, headers={"User-Agent": "hatch-pages"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except OSError:
            time.sleep(2 ** attempt)
    raise RuntimeError(f"kept failing: {path}")


def records(row):
    match = get("species/match?class=Insecta&strict=true&rank=SPECIES&name=" + urllib.parse.quote(row["name"]))
    key = match.get("acceptedUsageKey") or match.get("usageKey")
    if not key or match.get("rank") != "SPECIES":
        return []
    base = f"occurrence/search?taxonKey={key}&{FILTER}"
    sources = [c["name"] for c in get(base + "&limit=0&facet=datasetKey&facetLimit=500")["facets"][0]["counts"]]
    sources, out = [s for s in sources if s != INAT_GBIF], []
    for k in range(0, len(sources), 40):       # the search can't exclude a source, so it names the others
        some = "".join(f"&datasetKey={s}" for s in sources[k:k + 40])
        for offset in range(0, MOST, PAGE):
            page = get(f"{base}{some}&limit={PAGE}&offset={offset}")
            out += [(row["id"], o["decimalLatitude"], o["decimalLongitude"], o.get("year"),
                     o.get("coordinateUncertaintyInMeters"), o["datasetKey"]) for o in page["results"]]
            if page["endOfRecords"]:
                break
    return out


def main(which):
    here = SHARED / "search"
    with ThreadPoolExecutor(4) as pool:
        rows = pool.map(records, pd.read_csv(here / f"{which}.csv").to_dict("records"))
        table = pd.DataFrame([r for rs in rows for r in rs], columns=COLUMNS)
    table.to_parquet(here / f"surveys_{which}.parquet")
    print(f"{len(table):,} records of {table.species.nunique()} species")


if __name__ == "__main__":
    main(sys.argv[1])
