# Where to search for at-risk insects: result (23 Dec 2026)

**Passed, every part.** Rules: `PREREG_SEARCH.md`, committed (fdb82795) before the one run.
243 at-risk species had at least one area where another source has them and iNaturalist doesn't (1,923 in all).

| share of suggested areas where another source has the insect | 25 best areas | 10 best |
|---|---|---|
| **Hatch** | **7.3%** | **9.5%** |
| neighbours + visits | 6.2% | 7.3% |
| neighbours | 6.1% | 7.0% |
| visits alone | 0.4% | 0.4% |
| luck | 0.3% | 0.3% |

1. 1.17 x the best rival (bar 1.10); gain 95% interval +0.5 to +1.6 points.
2. Gain over neighbours +0.5 to +1.8 points; over visits +5.7 to +8.0.
3. Among surveyed areas only, Hatch ranks one with the species above one without 90.8% of the time, neighbours + visits
   88.8% (gain +0.5 to +3.5 points).

**Weakest spot.** For the rarest (49 G1, G2 and GH species) Hatch only ties the rival over 25 areas (7.5% v 7.7%). Over
10 it leads (11.0% v 8.0%). So a view should show about 10 areas per insect.

## A mistake in the rules, found after the run
The rules say the 2,996 areas are in the lower 48. About 400 are across the border in Canada, where the US-only surveys
can't confirm anything. The result above stands as run. Counting US areas only (after the fact): Hatch 7.6%, neighbours +
visits 6.5%, gain +0.4 to +1.7 points; 10 best 10.1% v 7.6%. Same verdict.
Also, iNaturalist records blurred beyond 30 km (0.7%) can't name an area, so they don't count as known.

## Read it as
- About 1 in 10 of the 10 best areas already has a record elsewhere. The other 9 are unknown, not empty.
- Old records count, so some of these insects may be gone from there.
- The scores order areas. They are not tested as percentages, so don't show them as such.

`search_today.py` writes today's suggestions: US areas of ~45 km, never a finer place.
