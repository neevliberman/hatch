# Blank pages, round 2: rules (22 Dec 2026, written before any new clue was built or any European record was read)

Round 1 beat a tuned neighbour vote by 8.6% on pages, against a bar of 10%. Its test years, US 2025-26, are now spent.

## Improving
Three teams each add clues to the same shortlist and are judged on one scoreboard, `bench.py`: US pages as of 2022,
graded on 2023-24, five-fold by map block. A clue may use only records through the cut-off, and only sources that also
cover Europe. A clue is kept if its gain interval on the scoreboard is above 0 and it still helps next to the others.
Earlier US windows (pages as of 2020, graded on 2021-22) may be used as extra training.

## The fresh test, opened once: Europe
- Box 36-60 N, 10 W-30 E; same file, page size, filters and thresholds as [PREREG.md](PREREG.md).
- Everything is learned again from Europe: nets on pages as of 2022, trees on what turned up in 2023-24. Then, unchanged,
  pages as of 31 Dec 2024 are graded on 1 Jan 2025 to 27 Nov 2026. Which clues and settings to use is fixed on US
  practice years and committed first.
- The bar is the best neighbour vote for European pages as of 2022 graded on 2023-24, out of single distances (15, 30,
  60, 120 km) and pairs of them mixed 40/60, 50/50 or 60/40, in both forms; chosen separately for the two tests.
- The referee prepares the data and keeps the 2025-26 outcomes out of the teams' sight.

## Pass (all three)
1. Page test: at least 1.10 x the neighbours, and the 95% interval of the ratio above 1.
2. Species test: above the neighbours, 95% interval above 0. Scarce species (5-50 pages): not below.
3. Better than round 1's model, trained the same way on Europe, on the page test (95% interval of the difference above 0).

Also reported: round 1's model against the bar in Europe, and US 2025-26 again, marked as already seen.

## The real future
The Midwest pages handed to the preview today (`blank-pages-today-midwest.json`, records through 27 Nov 2026) are
sealed by the hash below, to be graded on what is recorded there by the end of 2027 and 2028.
sha256 `8bc83f195faa5e6e3ef1de1550f643baeea43c2f326f6b63451a1d24906ef045`

## Final choices (22 Dec 2026, committed before any European outcome after 2024 was graded)
Practice scores: US pages as of 2022 graded on 2023-24, share of each page's ten that were recorded.

| | score |
|---|---|
| neighbours' vote (best) | 0.400 |
| round 1's model | 0.438 |
| + `clues.py`, 120 trees | 0.449 (gain 0.011, 95% 0.009 to 0.013) |
| + `clues.py`, 400 trees | 0.454 (gain 0.017, 95% 0.014 to 0.019) |

- Clues kept: taste, omens, arrivals, moving, land (25 columns). Settings are the constants in `clues.py` and `land.py`.
- 500 trees with the clues; the score is flat from 400 to 800. Everything else is round 1's.
- Left out, because they added little or nothing next to these: relatives, companions, observers' kinds, people, season, skill
  and day trips, a land-only network, 2020 pages as extra training (not finished), a ranking objective.
- `round2.py bar` picks the neighbours' vote on European practice years; `round2.py open` is run once.
- The vote to beat, chosen on European pages as of 2022: 0.6 x 30 km + 0.4 x 120 km for pages (0.4436 in practice),
  0.4 x 60 km + 0.6 x 120 km for species (0.8020), both counting presence.
