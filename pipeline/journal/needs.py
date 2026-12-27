"""What one insect needs, and where it has been photographed: public/journal/data/needs/<row>.bin, for "Could it live here?".

Counts of confirmed iNaturalist records on a grid of about 2 km that lies exactly under the page's map (rules/sheets.ts MAP): all vascular
plants, which say how much anyone has looked; each plant the insect lives on; and the insect. Records that are vaguer than 1 km are left
out, and with them every one that iNaturalist blurs to protect a species.

A square with no milkweed photo is not a square without milkweed. The page says "not photographed", and how many plant photos there were.

Usage: python pipeline/journal/needs.py <folder for the big files>     (reads 14 GB from iNaturalist's open data, about 5 minutes)
"""
import gzip
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.journal.box import pack  # noqa: E402

DATA = ROOT / "public/journal/data/needs"
OPEN = "https://inaturalist-open-data.s3.amazonaws.com/"
MAP, ACROSS = 14.6, 810  # map units, squares: 0.018 of a degree of latitude, 2 km
KX, LNG0, LAT0 = np.cos(np.radians(43.2)), -89, 43  # rules/space.ts
BOX = (36.5, 49.5, -97.5, -80.5)
VAGUE = 1000  # metres
PLANTS = 211194  # vascular plants
# the insect's line in the cast: its taxon, and the plants in the order of rules/needs.ts
WHO = {0: (48662, {"milkweed": 47906, "coneflower": 48628, "blazingstar": 48690, "goldenrod": 48678, "aster": 56112})}


def taxa(folder):
    """Which group each taxon belongs to: a plant of the list, any other plant, or the insect."""
    wanted = {t: f"{row}.{k}" for row, (_, plants) in WHO.items() for k, t in enumerate(plants.values())}
    wanted |= {insect: f"{row}.x" for row, (insect, _) in WHO.items()}
    path = folder / "taxa.csv.gz"
    if not path.exists():
        subprocess.run(["curl", "-sSfo", path, OPEN + path.name], check=True)
    with gzip.open(path, "rt") as f, open(folder / "groups.tsv", "w") as out:
        next(f)
        for line in f:
            taxon, ancestry = line.split("\t", 2)[:2]
            line_of = [int(t) for t in f"{ancestry}/{taxon}".split("/") if t]
            group = next((wanted[t] for t in line_of if t in wanted), "p" if PLANTS in line_of else None)
            if group:
                out.write(f"{taxon}\t{group}\n")


def records(folder):
    s, n, w, e = BOX
    rule = f"""BEGIN{{FS=OFS="\\t";while((getline l < "{folder}/groups.tsv")>0){{split(l,a,"\\t");g[a[1]]=a[2]}}}}
$7=="research"&&$3>={s}&&$3<={n}&&$4>={w}&&$4<={e}&&($6 in g)&&$5!=""&&$5<={VAGUE}{{print g[$6],$3,$4,$8}}"""
    (folder / "cut.awk").write_text(rule)
    get = f"set -o pipefail; curl -sSf {OPEN}observations.csv.gz | gzip -dc | mawk -f {folder}/cut.awk > {folder}/records.tsv"
    subprocess.run(["bash", "-c", get], check=True)


def squares(lat, lng):
    x = np.floor(((lng - LNG0) * KX / MAP + 0.5) * ACROSS).astype(int)
    y = np.floor(((LAT0 - lat) / MAP + 0.5) * ACROSS).astype(int)
    on = (x >= 0) & (x < ACROSS) & (y >= 0) & (y < ACROSS)
    return np.where(on, y * ACROSS + x, -1)


def build(group, lat, lng, row):
    """The file for one insect, from every record's group and place."""
    at = squares(lat, lng)
    count = lambda some: np.bincount(at[some & (at >= 0)], minlength=ACROSS * ACROSS)
    names = list(WHO[row][1])
    each = [count(group == f"{row}.{k}") for k in range(len(names))]
    insect = count(group == f"{row}.x")
    plants = count(~np.char.endswith(group, "x"))
    full = np.flatnonzero(plants + insect)
    small = lambda a, most=255: np.minimum(a[full], most)
    return pack(
        {"across": ACROSS, "plants": names},
        rows=("u16", np.bincount(full // ACROSS, minlength=ACROSS)),
        cols=("d16", full % ACROSS),
        looked=("u16", small(plants, 65535)),
        insect=("u8", small(insect)),
        **{name: ("u8", small(a)) for name, a in zip(names, each)},
    )


def main():
    import pandas as pd

    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    if not (folder / "records.tsv").exists():
        taxa(folder)
        records(folder)
    r = pd.read_csv(folder / "records.tsv", sep="\t", header=None, usecols=[0, 1, 2], names=["group", "lat", "lng"], dtype={"group": str})
    DATA.mkdir(exist_ok=True)
    for row in WHO:
        raw = build(r.group.to_numpy().astype(str), r.lat.to_numpy(), r.lng.to_numpy(), row)
        (DATA / f"{row}.bin").write_bytes(raw)
        print(row, len(raw), "bytes,", len(gzip.compress(raw)), "on the way")


if __name__ == "__main__":
    main()
