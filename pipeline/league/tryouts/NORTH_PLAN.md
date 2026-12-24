# Tryout: a local heat clock for Wisconsin and Minnesota (rules, 24 Dec 2026, before the test was run)

**The weak spot.** Luna's model, fitted on Illinois, Indiana and Ohio only, was 7.4 days off in Wisconsin and Minnesota,
against 6.9 for their own calendar (`pipeline/fit/RESULT.md`). The live model has learned from those states, so the map
isn't hurt today. But it means the curve can't be trusted in a place it has never learned from.

**The idea.** A kitchen timer set per place: the warmth banked by the day an insect appeared there in past years.
This year's forecast is the day this year's warmth reaches the same pile (`clock.py`, found after the fact on luna).

**Why other insects.** Luna's northern years have been looked at many times. So the test uses insects nobody has
forecast here: every species in the iNaturalist file except moths and butterflies (caterpillars blur the dates),
the firefly and the Japanese beetle, with a short season judged on the *southern* strips only.
Northern dates were counted, not read: 69 species, 109 species-strips, 681 seasons of 20 or more records, 2015-2025.

## Fixed on the southern strips (37-43 N, 152 species, 1,746 seasons)
- The forecast is 75% clock, 25% calendar. Days off: calendar 6.28, clock 5.54, this mix 5.41.
- For a place never learned from, each degree north needs 4.5% less warmth and comes 2 days later on the calendar.
  With these, 41-43 N forecast from 37-41 N: calendar 6.79, mix 6.03. (The two numbers were read off all three
  southern strips, so this practice score flatters them.)

## The test: strips 43-45 N and 45-49 N, once
`north.py test`. Each season is forecast from the other years. A miss is the average of the onset (10% of records) and
the peak (half), averaged within a species, then over species. Intervals: 95%, resampling years and species together.

- **A. Learned there.** The strip's own past seasons, for both the mix and the calendar.
- **B. Never learned there.** Both get only the southern strips.

Each passes if the mix is at least 5% better than its calendar **and** the interval of the gain is entirely on its side.

## After the test
- Luna gets the same recipe, reported but not decisive (already-seen years).
- A pass changes nothing on the map. The 2027 rules stay locked (`PREREG_2027.md`); at most the clock becomes a
  shadow, graded on 2027.
- Limits known now: real weather to the end of each season is used, so this measures the clock, not the weather
  forecast; all species share the same 11 springs; dates are of records, not of insects.
