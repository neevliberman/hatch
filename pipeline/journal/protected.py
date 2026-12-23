"""Insects whose exact whereabouts Hatch never gives away -> protected.json, a sorted list of iNaturalist taxon ids.

On the list: every insect species NatureServe ranks G1-G3 or possibly extinct, or that is listed, proposed or under
review in the US (today.at_risk_names). A subspecies at risk puts its whole species on it.
- They are never predicted for a place.
- Their photos keep their day and their ~17 km hexagon, but not their position (photos.py).
Rerun when the rankings change: python3 pipeline/journal/protected.py    # needs pages/fetch.py's taxa.parquet
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

PATH = Path(__file__).with_name("protected.json")


def protected():
    return frozenset(json.loads(PATH.read_text()))


def main():
    import duckdb
    from pipeline.pages.config import SHARED
    from pipeline.pages.fetch import INSECTA
    from pipeline.pages.today import at_risk_names
    t = duckdb.sql(f"""SELECT id, name FROM '{SHARED}/taxa.parquet'
                       WHERE rank = 'species' AND list_contains(string_split(ancestry, '/'), '{INSECTA}')""").df()
    ids = sorted(int(i) for i in t.id[t.name.isin(at_risk_names())])
    PATH.write_text(json.dumps(ids) + "\n")
    print(f"{len(ids):,} species")


if __name__ == "__main__":
    main()
