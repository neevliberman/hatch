# Where to search for at-risk insects: rules (23 Dec 2026, written before the test was run)

**Question.** For an insect at risk, can Hatch name areas where it lives but iNaturalist doesn't have it yet?

**Why this data.** US photos from 2025-26 can't be used: round 1 already looked at at-risk species there, and Europe's
test is spent. So the answers come from sources Hatch has never learned from: museum, university, agency and volunteer
records on GBIF, iNaturalist's own left out. They were downloaded and counted (52,171 records of 286 species), and not
compared with any prediction. sha256 of the sealed file
`51c269e63dba9000346c11cd8fab3365fe0de281bc13492b73e3c015f2390280`

## Setup
- Species: the 339 the model knows (5 or more US pages) that NatureServe ranks G1, G2, G3 or GH as a full species.
- Areas: H3 resolution 4, about 45 km across, holding at least one page the model scores (2,996 in the lower 48).
- Known: any iNaturalist record there, unconfirmed and blurred ones included. Known areas are never suggested or counted.
- Found: a non-iNaturalist record there from 2000-2026, placed to within 10 km or with no stated accuracy.
- Hatch's score: the chance that at least one page in the area gets the species, from round 2's model as of 27 Nov 2026.

## Choices, made on 392 practice species that are not at risk
Matched to the at-risk ones by order and by how widespread they are. Models trained on top of the score did no better,
so it is used as is.

| practice, 25 best areas per species | another source has it there |
|---|---|
| Hatch | 4.8% |
| neighbours within ~60 km + 0.5 x log(recent visits), the best rival | 4.2% |
| neighbours alone | 3.3% |
| visits alone | 0.6% |

## Pass (all)
Averaged over at-risk species with at least one area to find; 95% intervals by resampling species.
1. In each species' 25 best areas, Hatch's share is at least 1.10 x that of neighbours + visits, interval of the gain
   above 0.
2. The gain over neighbours alone, and over visits alone, is above 0 in the same way.
3. Counting only areas where another source has recorded any of these insects, Hatch ranks areas with the species above
   areas without it more often than neighbours + visits do (AUC), interval above 0.

Also reported: the 10 best areas, G1-G2 species alone, and pure luck. Run once: `search_test.py at_risk`.

## What a pass would and wouldn't mean
- The records are where people surveyed. An area with no record is unknown, not empty, so the shares are floors.
- Some records are 20 years old; the insect may have gone since.
- This tests where a species is recorded by others, not whether someone who goes will see it.
- Nothing finer than an area is ever shown. Nothing goes on the live site before Neev has seen it.
