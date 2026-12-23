# Blank pages, round 2: result (23 Dec 2026)

**Fails its page bar again; better than round 1 and than the neighbours everywhere it was tried.** Rules and choices:
[PREREG_ROUND2.md](PREREG_ROUND2.md). The Europe test was opened once, after both were committed.

## Europe: pages as of 2024, graded on 1 Jan 2025 to 27 Nov 2026
9,283 pages, 13,085 species. Share of each page's ten sketches that were recorded:

| | recorded | against the neighbours (95%) |
|---|---|---|
| round 2 | 0.477 | 1.069 (1.057 to 1.083) |
| round 1 | 0.472 | 1.058 (1.047 to 1.069) |
| neighbours' vote | 0.446 | |
| most widespread species | 0.322 | |

| test | bar | result |
|---|---|---|
| pages | 1.10 x the neighbours | 1.069, **fail** |
| species (effort-matched AUC) | above the neighbours | 0.837 v 0.810 (gain 0.026 to 0.028), pass |
| scarce species, 5-50 pages | not below | 0.844 v 0.809, pass |
| better than round 1 on pages | interval above 0 | +0.005 (0.003 to 0.007), pass |

The new clues help pages, not the species test (0.8365 v 0.8363): they only re-order each page's shortlist.
The lead over the neighbours is 4% to 6% on Europe's shorter lists and 13% on the longest quarter.

## US, 2025-26: already seen in round 1, so not a clean test
Round 2 0.427, round 1 0.415, neighbours 0.379: ratio 1.127 (1.112 to 1.144). Midwest 0.470, 0.460, 0.434.
98% of pages had at least one of their ten recorded.
The chances ran a little high: sketches given 45% came true 41% of the time.

On practice years (2023-24, graded out of fold, 250 trees) it beat the neighbours in all nine parts of the US: by 7% on the southern plains, 13% in the
Midwest and over 20% in the Rockies and the Pacific Northwest.

## Again
    PAGES_REGION=europe python3 pipeline/pages/fetch.py
    PAGES_REGION=europe python3 pipeline/pages/features.py 2022 2024
    PAGES_REGION=europe python3 pipeline/pages/features.py 2024 2026
    PAGES_REGION=europe python3 pipeline/pages/round2.py bar
    PAGES_REGION=europe python3 pipeline/pages/round2.py open

## The real future, sealed
Round 2's pages for the whole US (9,526 pages, 6,544 species, records through 27 Nov 2026), `blank-pages-round2-us.json`,
to be graded with round 1's at the end of 2027 and 2028.
sha256 `4577629dfea89edff94c169371c2d6153f861204f2753fada709c242ac7a23c4`
