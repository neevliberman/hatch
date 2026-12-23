"""Today's pages: what to look for that nobody has recorded there yet -> a JSON file for the journal.

Trained on what turned up in 2025-26, applied to every record so far. A chance means "recorded there within about two
years", judging by the last two. Two lists, because the likeliest insects are nearly all common ones:
- likely: the best bets of any kind;
- rare: the best bets among insects known from few US pages.
Protected species (journal/protected.json) are left out: a precise page could lead someone to them.
  python3 pipeline/pages/features.py 2026 2026 && python3 pipeline/pages/today.py OUT.json      # the journal's map
  python3 pipeline/pages/today.py OUT.json us                                                   # the whole US
"""
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import duckdb
import h3
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.journal.protected import protected  # noqa: E402
from pipeline.pages import model as M  # noqa: E402
from pipeline.pages.config import BOX, DATA, SHARED, TEST  # noqa: E402

NOW = 2026
MIDWEST = {"s": 36.5, "n": 49.5, "w": -97.5, "e": -80.5}
LIKELY, RARE = 12, 8
RARE_PAGES = 300          # "rare" = recorded on at most this many US pages
AT_RISK = ("G1", "G2", "G3", "GH", "GX", "T1", "T2", "T3", "TH", "TX")
NATURESERVE = "https://explorer.natureserve.org/api/data/speciesSearch"
INAT = "https://api.inaturalist.org/v1/taxa?per_page=30&id="


def fetch(url, body=None):
    headers = {"User-Agent": "hatch-pages", "Content-Type": "application/json"}
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode() if body else None, headers)
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except OSError:
            time.sleep(2 ** attempt)
    raise RuntimeError(f"kept failing: {url}")


def at_risk_names():
    """Scientific names, synonyms included, of every insect NatureServe ranks at risk or that has a US listing."""
    def page(rank, n):
        return fetch(NATURESERVE, {
            "criteriaType": "species", "textCriteria": [], "locationCriteria": [], "recordSubtypeCriteria": [],
            "statusCriteria": [{"paramType": "globalRank", "globalRank": rank}],
            "pagingOptions": {"page": n, "recordsPerPage": 100},
            "speciesTaxonomyCriteria": [{"paramType": "scientificTaxonomy", "level": "class",
                                         "scientificTaxonomy": "Insecta", "kingdom": "Animalia"}]})
    names = set()
    with ThreadPoolExecutor(4) as ex:
        for rank in ("GX", "GH", "G1", "G2", "G3", "G4", "G5"):  # G4-G5 for the listed ones, such as the monarch
            first = page(rank, 0)
            rest = ex.map(lambda n, r=rank: page(r, n), range(1, first["resultsSummary"]["totalPages"]))
            for species in (s for p in (first, *rest) for s in p["results"]):
                info = species["speciesGlobal"]
                if species["roundedGRank"].startswith(AT_RISK) or info.get("usesaCode"):
                    # a subspecies hides its whole species: the pages don't tell them apart
                    names |= {" ".join(n.split()[:2]) for n in [species["scientificName"], *(info.get("synonyms") or [])]}
    return names


def common_names(ids):
    out = {}
    for k in range(0, len(ids), 30):
        for t in fetch(INAT + ",".join(map(str, ids[k:k + 30])))["results"]:
            out[t["id"]] = t.get("preferred_common_name")
        time.sleep(1)  # iNaturalist asks for about one call a second
    return out


def main(path, area="midwest"):
    data = M.Pages(NOW)
    cells = [h3.int_to_str(int(p)) for p in data.load("page")]
    lat, lng = np.array([h3.cell_to_latlng(c) for c in cells]).T
    box = {"midwest": MIDWEST, "us": BOX}[area]
    pages = np.where((lat > box["s"]) & (lat < box["n"]) & (lng > box["w"]) & (lng < box["e"]))[0]
    chance = M.predict(M.fit(M.Pages(TEST[0])), data, pages)

    ids, found = data.load("species"), data.load("found")
    latin = duckdb.sql(f"SELECT id, name FROM '{SHARED}/taxa.parquet'").df().set_index("id").name.reindex(ids).to_numpy()
    risky = np.isin(ids, list(protected()))
    print(f"{len(pages):,} pages; {risky.sum()} protected species left out")
    chance[:, risky] = 0

    def best(row, k):
        return [int(s) for s in np.argsort(-row)[:k] if row[s] >= 0.01]
    lists = [(best(row, LIKELY), best(np.where(found <= RARE_PAGES, row, 0), RARE)) for row in chance]
    used = sorted({s for pair in lists for picks in pair for s in picks})
    names = common_names([int(ids[s]) for s in used])
    slot = {s: k for k, s in enumerate(used)}
    out = {"through": str(duckdb.sql(f"SELECT max(day) FROM '{DATA}/insects.parquet'").fetchall()[0][0]),
           "species": [[int(ids[s]), latin[s], names.get(int(ids[s])), int(found[s])] for s in used],
           "pages": [{"h": cells[i], "inked": int(round(np.expm1(data.effort[i, 2]))),
                      **{key: [[slot[s], round(float(chance[k, s]), 2)] for s in picks]
                         for key, picks in zip(("likely", "rare"), lists[k])}} for k, i in enumerate(pages)]}
    Path(path).write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
    print(f"{len(used):,} species, {Path(path).stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main(*sys.argv[1:3])
