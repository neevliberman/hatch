# Blank pages: test rules (22 Dec 2026, written before any model was fitted or any 2025-26 outcome was looked at)

## The question
Every place is a page in a field notebook. Some insects are already inked in (someone photographed them there). Can
Hatch pencil in the ones that live there but nobody has recorded, well enough to be worth a walk?
We go back to 31 Dec 2024, pencil in every page, then open 2025-26 and count which sketches got inked.

## Data
- iNaturalist open data (`observations.csv.gz`, 27 Nov 2026 file): insects in the lower 48 (24-50 N, 125-66 W).
- "Recorded" = a research-grade record of the species (subspecies roll up), located to 10 km or better. That drops the
  records iNaturalist blurs to ~28 km to protect at-risk species, which cannot be placed on a fine hexagon.
- Places: H3 resolution 5 hexagons (~250 km2, ~17 km across).
- **Limit:** the file has no upload date, so "known by the end of 2024" means *seen* by then, even if posted later.

## The split
- **Learn and tune:** pages as of 31 Dec 2022, graded on 2023-24. **Final test, opened once:** pages as of
  31 Dec 2024, graded on 1 Jan 2025 to 27 Nov 2026. All settings, for baselines too, are chosen on the first.
- Species: recorded in >= 5 hexagons by the cut-off. Test hexagons: >= 50 research-grade insect records in the test
  window. A species-hexagon pair is a candidate only if it has no earlier record there, research-grade or "needs ID".

## Methods
- **Popular:** the most-recorded species nationwide.
- **Ask the neighbours (the honest baseline):** each species' distance-weighted share of the records nearby. Two forms
  (share of records, share of species-hexagon pairs) and the bandwidth are tuned on 2023-24; the best one is the bar.
- **Map network:** a neural net from lat/lng to shares, the same idea as today's Atlas without the season.
- **Blank pages (the candidate):** gradient-boosted trees that combine the neighbours at several distances, a network
  that reads climate, elevation and the plants recorded there, "places that share these insects also have..."
  (matrix factorisation), effort, and how fast the species is spreading.

## Scores
1. **Page test:** each hexagon's 10 most likely missing species; the share recorded there in the test window (P@10).
2. **Species test:** for each species with >= 5 new hexagons, does it rank the hexagons where it turned up above those
   where it didn't? AUC inside ten equal groups of hexagons by test-window effort, so "more people went there" can't
   win it. Averaged over species.

## Pass (all three)
- Page test: candidate >= 1.10 x the tuned neighbours, and the 95% interval of the difference is above 0 (bootstrap
  over H3 resolution-2 blocks).
- Species test: candidate above the tuned neighbours, 95% interval above 0 (bootstrap over species).
- Species test on scarce species (5-50 hexagons at the cut-off): candidate not below the neighbours.

Reported, not gated: the Midwest box alone, pages with few records, NatureServe at-risk species (G1-G3), and whether
"1 in 4" really means 1 in 4.

## Also: a tougher calendar for the Living Atlas
The Atlas's gate compared it with a calendar that knows a 2-degree latitude strip and the week, but nothing east-west.
Same scorer, 2026 records, training states: shipped Atlas against that calendar and against a **local calendar** = the
strip-week share x (the species' distance-weighted local share / its strip share), renormalised; its bandwidth and
smoothing tuned on 2025 from records through 2024. No pass mark; it says how much of the 95% was the baseline.

## Settings fixed on 2023-24, before 2025-26 was opened (22 Dec 2026)
- **The bar got harder.** The best single-distance neighbour vote is share of species-hexagon pairs at 30 km for pages
  (P@10 0.394) and at 120 km for species (AUC 0.868). A 60/40 blend (in log share) of 30 km and 120 km does better
  on pages (0.400), so the page test is passed or failed against that blend. The 30 km vote is reported too.
- **Candidate:** two neural nets on climate, elevation, plants and lat/lng (one trained on record shares, one on
  species-hexagon pairs) and the lat/lng net pick 250 species per page; boosted trees (200 rounds, 31 leaves) then
  re-order them; a logistic model scores the rest. Trained on 2023-24 outcomes, applied unchanged to pages as of 2024.
- **What failed on the way:** one set of trees over all pairs did no better than the neighbours (0.403-0.407 against
  0.409-0.414 on the same practice hexagons).
- **Practice score** (hexagons in two held-out groups): pages 0.450 v 0.415 and 0.429 v 0.390; species 0.864 v 0.850
  and 0.866 v 0.854. So the page bar (1.10 x) is expected to be close.
