# Young stages from photos: what came out (2026-12-27)

Rules were fixed first, in `PREREG.md`. They let in photos still waiting for a confirmed identification. A second look the same day showed that two kinds rested on those, so **the numbers below use confirmed identifications only**; `dates.py` prints them.

**Short answer.** Photos can date the caterpillars of five of the 20 kinds. Eggs and chrysalids: the monarch, and the black swallowtail roughly. Untagged photos add almost nothing.

| Kind | Young found near Chicago (2nd to 98th of 100) | Photos | The tool says |
|---|---|---|---|
| Monarch | 1 Jun to 22 Sep | 4,825 | same |
| Black swallowtail | 31 May to 19 Oct | 2,738 | same |
| Milkweed tussock moth | 11 Jul to 15 Sep | 2,142 | same |
| Delicate cycnia | 25 Jun to 4 Oct | 44 | 25 Jun to 6 Oct |
| Isabella tiger moth | in every week of the year, fewest in mid-June | 4,034 | no caterpillars from 26 April to 31 May |
| Viceroy (roughly: the last day could be out by 43 days) | 29 Apr to 5 Sep | 66 | 29 Apr to 7 Sep |

Monarch eggs 15 May to 27 Aug (337); chrysalids 10 Jun to 27 Oct (345), the late ones mostly empty or dead. Swallowtail eggs roughly 19 May to 8 Sep (36). Its chrysalids turn up in every season, too unevenly for an end date (87).

**Changed in the prairie tool.** The woolly bear now has a row for 26 April to 31 May: 109 photos show it out all through those weeks. Its first and last days there are those of the rows on either side, not measured ends, because broods overlap and any cut of the year would make its own ends. No answer for mowing or burning changes on any day. The summer row still starts on 1 June: photos pick up only in July, but the moths fly from 9 May and small caterpillars go unseen, so a later start would call June safe when it is not.

**Not changed.**

- Differential grasshopper: with unconfirmed photos and the same latitudes from Nebraska to Ohio, 28 May to 2 Sep (271), close to the tool's 1 Jun to 27 Aug. Confirmed ones give 70, from 17 June, with the start uncertain by 20 days. Young grasshoppers are hard to tell apart, so the early ones may be another kind.
- Great spangled fritillary: 34 in the same wide area, 25 Apr to 26 Jun, after wrong tags were taken out and five caterpillars found by eye were added. Only 20 are confirmed. The tool has 15 Apr to 15 Jun.
- Both stay marked as worked out. The wide-area photos do not contradict them.

**What photos do not show.** Wood-nymph, Peck's skipper, tailed-blue, crescent: 0 to 5 usable young in the wide area; 13, 2, 33 and 81 tagged caterpillars on all of iNaturalist. Borer moth, both bumble bees, the three wasps, the leafhopper: none here (in stems, roots, soil, burrows or nests, or 4 mm long). Firefly: 66 tagged young, but 57 have no agreed species, so they are not used.

**The photo reader** (BioCLIP ViT-B/16, frozen, a logistic model on 5,528 tagged photos, cut 0.8)

1. Observers never seen: eggs 90% found, 100% right; chrysalids 82%, 96%; young 85%, 87% if one photo in 20 is of young. Young missed the 95% mark. Two tagged "adults" it was surest about were caterpillars wrongly tagged.
2. Kinds never seen: FAILED. It found 94% of tussock caterpillars but 6% of cycnia's and 1% of grasshopper nymphs.
3. By eye, untagged photos of four common kinds: young 99 of 100 right, PASSED. Eggs about 28 of 35 and chrysalids about 25 of 50, both FAILED.

For the six butterflies that needed help it read 9,920 untagged photos. The 242 it thought might be young were all looked at, plus 101 of those taken outside the adults' season: 5 caterpillars, all fritillary. Given mark 2 it could have missed some, but the off-season look found only one. None of its readings are in the table or the tool, and it is not kept in the repository.

**Limits.** Dates are when a stage was *found*. Small and hidden young are found late or never. The by-eye checks were made by Claude from small pictures, not by an entomologist.
