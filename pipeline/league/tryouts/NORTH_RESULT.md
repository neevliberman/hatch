# Tryout: a local heat clock for Wisconsin and Minnesota, result (24 Dec 2026)

**Passed for insects in general. Not a fix for luna in a place it has never learned from.**
Rules: `NORTH_PLAN.md`, committed (daffe623) before the one run. The forecast is 75% heat clock, 25% calendar.

| Days off, strips 43-49 N | Calendar | **Mix** | Clock alone | Gain of the mix (95%) |
|---|---|---|---|---|
| **A. Learned there** (69 species, 681 seasons) | 6.75 | **6.18** (-8%) | 6.33 | 0.1 to 1.1 days |
| **B. Never learned there** (104 species, 784 seasons) | 8.13 | **7.17** (-12%) | 7.37 | 0.3 to 1.6 days |

Both clear the bar (5% better, interval on the right side). A's margin is thin.
A and B hold different seasons, so don't compare across rows.

## Luna (reported only; these years had been seen)

| Days off in the north | Calendar | Mix | Clock alone | Current model (P3) |
|---|---|---|---|---|
| Learned there, 7 seasons | 6.0 | 3.4 | 2.6 | 3.8 (its own scoring) |
| Never learned there, 8 seasons | 20.7 (southern dates moved north) | **9.1** | 5.6 | 7.4 |

- **Never learned there: no fix here.** At 9.1 days off, against 7.4 in the current model's own test, the recipe
  shows no gain. Luna comes about 20 days later in the far north
  than the average insect's 2 days a degree, and the calendar quarter drags the mix with it. The clock alone does
  better (5.6), but choosing it now would be picking the winner after the race.
- **Learned there:** the clock looks good, but so does the current model, which already learns from Wisconsin and
  Minnesota. The weak spot does not touch today's map.
- P3's figures come from its own tests: other record filters, other seasons, and for "never learned" a fit on Illinois,
  Indiana and Ohio only. Read them as rough neighbours of the clock's, not a head-to-head.

## What to do with it
- Nothing changes on the map in 2027 (`PREREG_2027.md`).
- For a new region: wait for a few local seasons before trusting any luna forecast there.
- Worth building: the mix (not the clock alone, whose gain could be chance) needs no curve fitting, so it could give a "this year" date to dozens of insects that today
  only have a calendar. In the south, most of its gain came in odd springs (2024: 5.3 days off against 9.3).

## Limits
Real weather to the season's end was used, so a forecast made weeks ahead will do worse. All species share the same 11
springs. The dates are of records, not of insects.
