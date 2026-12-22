"""Shared constants for blank pages. The test's rules live in PREREG.md; these mirror them."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARED = ROOT / "notebooks/data/pages"  # git-ignored: downloads that serve every region

# One region per process: PAGES_REGION=europe python3 pipeline/pages/features.py ...
REGIONS = {"us": {"s": 24.0, "n": 50.0, "w": -125.0, "e": -66.0},
           "europe": {"s": 36.0, "n": 60.0, "w": -10.0, "e": 30.0}}
REGION = os.environ.get("PAGES_REGION", "us")
BOX = REGIONS[REGION]
DATA = SHARED / REGION
RES = 5                 # H3 resolution of a page (~250 km2, ~17 km across)
MAX_BLUR_M = 10_000     # iNaturalist blurs at-risk species to ~28 km; those can't be placed on a page
MIN_PAGES = 5           # pages a species needs by the cut-off
MIN_TEST_RECORDS = 50   # research-grade insect records a page needs in the test window
SHORTLIST = 250         # species per page the trees re-order

TUNE = (2022, 2024)     # pages as of the end of the first year, graded through the second
TEST = (2024, 2026)

# Every feature is a [page, species] matrix, saved as log(value) in float16 ("near" as log(1 + km)).
BANDWIDTHS_KM = (15, 30, 60, 120)
NEIGHBOURS = [f"{form}{km}" for km in BANDWIDTHS_KM for form in ("rec", "occ")]
FEATURES = NEIGHBOURS + ["near", "cf", "mapnet", "envnet", "envocc"]


def folder(cut):
    d = DATA / f"asof{cut}"
    d.mkdir(parents=True, exist_ok=True)
    return d
