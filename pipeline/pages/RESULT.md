# Blank pages: result (22 Dec 2026)

**The idea works. The network missed my own bar for it.** Going back to the end of 2024, Hatch pencilled in 10 species
nobody had recorded on each of 9,535 US hexagons. By 27 Nov 2026, **41% of the sketches had been recorded there**, and
97% of pages had at least one hit. But the pass mark was 10% better than asking the neighbours, and the model was
**8.6% better** (95% interval 7.4 to 10.1). By the written rule that is a **fail on the page test** and passes on the
other two. Rules, committed first: [PREREG.md](PREREG.md).

| Test (2025-26, opened once) | Blank pages | Neighbours (tuned) | Bar | Pass? |
|---|---|---|---|---|
| Pages: share of 10 sketches recorded | **41.2%** | 37.9% | 1.10 x (41.7%) | **no** (1.086 x) |
| Species: finds the right hexagons, effort matched (AUC, 11,249 species) | **0.891** | 0.874 | above | yes (+0.016 to +0.017) |
| Scarce species, 5-50 hexagons (4,134) | **0.903** | 0.877 | not below | yes (+0.024 to +0.027) |

Reported, not gated:
- Against the plain 30 km vote named first in the rules (37.4%), the ratio is 1.101. The harder blend was made the
  bar before opening, so the fail stands.
- Midwest (2,194 pages): 45.4% v 43.4%. Pages with under 200 records: 40.9% v 38.7%. Most popular species: 19.5%.
  Lat/lng network, the Atlas's idea: 36.1%.
- Its confidence is a little high at the low end: said 36%, got 32%; said 45%, got 41%; said 54%, got 53%.

## Looked at afterwards (not pre-registered)
- **The gain is where conservation needs it.** Send someone to the 10 best new hexagons for a species:

| | Blank pages | Neighbours, 30 km | Neighbours x local effort | Any hexagon |
|---|---|---|---|---|
| 305 at-risk species (NatureServe G1-G3) | **8.1%** | 4.6% | 5.9% | 0.1% |
| 1,500 scarce species | **5.6%** | 2.0% | 4.6% | 0.05% |

- At-risk sketches given 20% or more came true 30% of the time (2,929 sketches).
- **The top-10 list is mostly common insects** (0.4% scarce). A good page needs two lists: "likely, easy" and "rare,
  worth a trip".

## What it can't say
- Not recorded is not absent, and recorded later is not newly arrived. This predicts records, so it leans to where
  people go. The species test matches effort in the test window; the page test and the table above do not.
- At-risk species whose locations iNaturalist blurs (to ~28 km) are left out. Show any at-risk species only coarsely.
- The file has no upload dates, so photos taken before 2025 but posted later count as known.
- One seed per network; no field check yet.

## The tougher calendar for the Living Atlas
2026 records, 725 scored species in the training states and 423 in Wisconsin and Minnesota, same scorer:

| Atlas beats... | Training states | Wisconsin + Minnesota (unseen) |
|---|---|---|
| the calendar in the gate (latitude strip x week) | 98% of species | 75% |
| a calendar that also knows the local mix | **79%** | **61%** |
| itself, told the spring was ordinary | 70% | 59% |

The Atlas's edge is real, but part of the headline 95% was a weak opponent. Weather adds a little: log-likelihood
-5.416 with the real spring against -5.447 with an ordinary one. The local calendar's best settings sat at the edge of
the grid tried (9 km, smoothing 500 and 1,000), so a stronger one may exist. In the unseen states the local calendar
learned only from neighbouring states' records, as the Atlas did. Records are iNaturalist's own file, not GBIF's
copy, so counts differ from the gate's.

## Rerun of the tidied code
The numbers above come from the first run. The code here is a cleaned-up rewrite, run again from a fresh download the
same day: pages **41.5% v 37.9% (1.095 x, interval 1.083 to 1.109)**, species 0.890 v 0.874, scarce 0.902 v 0.877. The
neighbours' scores match to the third decimal and the small shift is the neural nets' different random starts. The
verdict is the same: pages fail, the other two pass. The first run stays the result of record.

## Reproduce
About 50 minutes on 4 cores, 16 GB of memory and 25 GB of disk. Needs duckdb, h3, lightgbm, pandas, rasterio,
scikit-learn and torch.
```
python3 pipeline/pages/fetch.py                   # 14 GB download; the bucket holds only the newest month
python3 pipeline/pages/features.py 2022 2024
python3 pipeline/pages/features.py 2024 2026
python3 pipeline/pages/score.py
python3 -m pytest pipeline/pages
```
The looked-at-afterwards tables, the calibration and slice figures and the calendar check came from one-off scripts
that are not kept here.

Sources: [iNaturalist open data](https://github.com/inaturalist/inaturalist-open-data),
[WorldClim 2.1](https://worldclim.org/), [NatureServe Explorer](https://explorer.natureserve.org/) ranks.
