"""Is each butterfly falling in the Midwest? The published answer, for both maps.

Source: Leuenberger et al. 2025, "Three decades of declines restructure butterfly communities in the Midwestern United
States", PNAS (doi:10.1073/pnas.2501340122), Table S4, from the authors' own files (doi:10.5281/zenodo.15270052, MIT
License, (c) 2024 Wendy Leuenberger), copied unchanged to results/midwest/ with its license. Five programs of volunteer counts, 1992-2023.
It takes the place of the Ohio trends (1996-2016, one state) shown until December 2026.

Falling: the study is at least 97.5% sure of it, which gives the 59 species its text counts. None rose. For every other
species the counts cannot tell, and that is what the pages say: never "stable" or "fine".

trend = [source, % a year, its 95% interval low and high, 1 if falling, and the species it was counted together with, if any].

  python3 pipeline/atlas/midwest_published.py   # rewrites "trend" in public/atlas/species.json and src/journal/data/counts.json
"""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TABLE = ROOT / "pipeline/atlas/results/midwest/S4_Table_SpeciesAbundance.csv"
ATLAS = ROOT / "public/atlas/species.json"
JOURNAL = ROOT / "src/journal/data/counts.json"
CAST = ROOT / "src/journal/art/species.ts"
SOURCE = "mw"
SURE = 0.975

# The study's name -> the Atlas's (iNaturalist's), for one and the same butterfly.
SYNONYMS = {
    "Achalarus lyciades": "Cecropterus lyciades",
    "Calephelis mutica": "Calephelis muticum",
    "Carterocephalus palaemon": "Carterocephalus mandan",
    "Coenonympha tullia": "Coenonympha california",
    "Colias cesonia": "Zerene cesonia",
    "Enodia anthedon": "Lethe anthedon",
    "Lycaena dione": "Tharsalea dione",
    "Lycaena dorcas": "Tharsalea dorcas",
    "Lycaena epixanthe": "Tharsalea epixanthe",
    "Lycaena hyllus": "Tharsalea hyllus",
    "Lycaena phlaeas": "Lycaena hypophlaeas",
    "Nymphalis milberti": "Aglais milberti",
    "Nymphalis vaualbum": "Nymphalis l-album",
    "Papilio cresphontes": "Heraclides cresphontes",
    "Pieris napi": "Pieris oleracea",
    "Poanes hobomok": "Lon hobomok",
    "Poanes zabulon": "Lon zabulon",
    "Pompeius verna": "Vernia verna",
    "Pyrgus communis": "Burnsius communis",
    "Satyrium caryaevorum": "Satyrium caryaevorus",
    "Speyeria aphrodite": "Argynnis aphrodite",
    "Speyeria atlantis": "Argynnis atlantis",
    "Speyeria cybele": "Argynnis cybele",
    "Speyeria idalia": "Argynnis idalia",
    "Wallengrenia egeremet": "Polites egeremet",
}
# Counted as one, because they cannot be told apart in the field: each says so.
TOGETHER = {"Colias eurytheme/philodice": {"Colias eurytheme": "Clouded Sulphur", "Colias philodice": "Orange Sulphur"}}
# Left out on purpose: the number would stand on a row that is not the animal counted.
EXCLUDE = {
    "Celastrina ladon": "all the azures were counted as one; the Atlas has three",
    "Limenitis arthemis": "765 counted in all: the study leaves the Red-spotted Purple out",
    "Satyrodes eurydice": "the Atlas row holds both eyed browns",
    "Satyrodes appalachia": "the Atlas row holds both eyed browns",
}


def read(path: Path = TABLE) -> dict[str, list]:
    """The study's name -> [%, low, high, falling]."""
    out = {}
    with open(path, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            lo, hi = map(float, re.fullmatch(r"(-?[\d.]+) to (-?[\d.]+)%", r["95% CI"]).groups())
            falling = float(r["ProbDecline"]) >= SURE
            assert lo <= float(r["PercentTrend"]) <= hi and lo <= 0 and (hi <= 0 or not falling), r
            out[r["ScientificName"]] = [float(r["PercentTrend"]), lo, hi, int(falling)]
    return out


def match(study: dict[str, list], atlas: set[str]) -> dict[str, list]:
    """The Atlas's name -> trend, for every butterfly in both."""
    out = {}
    for name, found in study.items():
        if name in EXCLUDE:
            continue
        for ours, other in TOGETHER.get(name, {SYNONYMS.get(name, name): None}).items():
            if ours in atlas:
                assert ours not in out, f"two of the study's species on {ours}"
                out[ours] = [SOURCE, *found, *([other] if other else [])]
    return out


def main():
    species = json.loads(ATLAS.read_text())
    trends = match(read(), {s["name"] for s in species})
    for s in species:
        s.pop("trend", None)
        if s["name"] in trends:
            s["trend"] = trends[s["name"]]
    ATLAS.write_text(json.dumps(species, separators=(",", ":"), ensure_ascii=False))
    drawn = {int(i) for i in re.findall(r"\bi: (\d+), name:", CAST.read_text())}
    # the drawn ones, by their row in the Atlas: all the home page needs
    counts = {s["i"]: s["trend"][1:] for s in species if s["i"] in drawn and "trend" in s}
    JOURNAL.write_text("{\n" + ",\n".join(f'  "{i}": {json.dumps(t)}' for i, t in counts.items()) + "\n}\n")
    for where, t in (("Atlas", [s["trend"][1:] for s in species if "trend" in s]), ("home page", list(counts.values()))):
        print(f"{where}: {len(t)} butterflies, {sum(x[3] for x in t)} falling, {sum(not x[3] for x in t)} can't tell")


if __name__ == "__main__":
    main()
