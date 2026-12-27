# Young stages from photos: what came out (2026-12-27)

Rules were fixed first, in `PREREG.md`. Dates: `dates.json` ("chi" = near Chicago, "band" = same latitudes, 97.0 to 80.5 W).

**Checked again later the same day, confirmed identifications only** (`dates.py`; the rules above also let in photos still waiting for one). Five kinds stand on those alone: monarch, black swallowtail, tussock moth, cycnia, Isabella. The other two lean on unconfirmed photos: fritillary caterpillars drop below 30, and grasshopper nymphs fall from 271 to 70 with a start of 17 June, known to 20 days only. Young grasshoppers are hard to tell apart, so the early ones may be another kind. Both keep their worked-out dates in the prairie tool.

**Used.** The woolly bear's spring, 4 March to 31 May (524 confirmed photos near Chicago, 1 March to 15 June, one per observer per day), is now in `src/prairie/cast.ts`. No answer for mowing or burning changes on any day. Its summer start stays at 1 June: photos begin on 12 July, but the moths fly from 9 May and small caterpillars go unseen, so the later date would call June safe when it is not.

**Short answer.** Seven of the 20 kinds have a caterpillar or nymph season that photos can date. Eggs and chrysalids: only the monarch, and the black swallowtail roughly. Untagged photos add almost nothing.

| Kind | Young found (2nd to 98th of 100) | Photos | The tool says |
|---|---|---|---|
| Monarch | 1 Jun to 22 Sep | 4,826 | same, measured already |
| Black swallowtail | 31 May to 19 Oct | 2,738 | same, measured already |
| Milkweed tussock moth | 11 Jul to 15 Sep | 2,151 | same, measured already |
| Delicate cycnia | 30 Jun to 1 Oct | 67 | 25 Jun to 6 Oct, measured already |
| Isabella tiger moth | 11 Jul to 7 Dec, then 10 Jan to 29 May | 4,071 | worked out: 1 Jun to 5 Nov on plants; published: 10 Oct to 25 Apr in litter |
| Great spangled fritillary | 25 Apr to 26 Jun (band) | 34 | worked out: 15 Apr to 15 Jun |
| Differential grasshopper | 28 May to 2 Sep (band) | 271 | worked out: 1 Jun to 27 Aug |
| Viceroy (roughly) | 29 Apr to 7 Sep | 129 | same, measured already |

Monarch eggs 15 May to 27 Aug (340), chrysalids 10 Jun to 27 Oct (346; the late ones are mostly empty or dead). Swallowtail eggs roughly 19 May to 8 Sep (36); its chrysalids are found in every season but too unevenly for an end date (87).

**How far off the tool is.** Three of its worked-out young stages can now be checked. Fritillary: 10 and 11 days early. Grasshopper: 4 days late, 6 days early. Both inside the 14-day line. Isabella: outside it. Photos begin 40 days after the tool's June start, which is likely small caterpillars going unnoticed, since the moths fly from 9 May. In spring they are still found to 29 May, a month past the tool's 25 April; the tool has its cocoons in the same litter then, so its burning advice does not change. Worth moving that one date.
Stages with too few photos to date still sit mostly inside the tool's windows: viceroy chrysalis 19 of 20, viceroy eggs 6 of 9, tussock eggs 8 of 11, tailed-blue caterpillars 5 of 5, crescent caterpillars 3 of 4. Isabella cocoons do not: 11 of 25.

**What photos do not show.** Wood-nymph, Peck's skipper, tailed-blue, crescent: 0 to 5 usable young in the whole band; 13, 2, 33 and 81 tagged caterpillars on all of iNaturalist. Borer moth, both bumble bees, the three wasps, the leafhopper: none here (in stems, roots, soil, burrows or nests, or 4 mm long). Firefly: 66 tagged young, but 57 have no agreed species, and firefly larvae of several kinds look alike, so they are not used.

**The reader** (BioCLIP ViT-B/16, frozen, logistic model on 5,528 tagged photos, cut 0.8)

1. Observers never seen: eggs 90% found, 100% right; chrysalids 82%, 96%; young 85%, 87% at a 5% share. Young misses the 95% mark. Two tagged "adults" it was surest about were caterpillars wrongly tagged.
2. Kinds never seen: FAILED. Found 94% of tussock caterpillars but 6% of cycnia, 1% of grasshopper nymphs.
3. By eye, untagged photos of four common kinds: young 99 of 100 right, PASSED. Eggs about 28 of 35, chrysalids about 25 of 50, both FAILED.

So machine-read caterpillars could be used for kinds it was trained on, which already have thousands of tags. For the six butterflies that needed help it read 9,920 untagged photos. Every one it thought might be young (242) was looked at, plus 101 taken outside the adults' season: 5 caterpillars, all fritillary. 55 cycnia caterpillars were also confirmed by eye. These 60 are in the dates. The reader could have missed some, given mark 2, but the off-season check found only one.
Grasshopper nymphs, with a reader of their own: about 8 of 13 right, FAILED, not used.

**Limits.** Dates are when a stage was *found*. Small and hidden young are found late or never. The band is wider than Chicago's box east and west. By-eye checks were made by Claude from small pictures, not by an entomologist. The common kinds' untagged photos were sampled, not all read.

`dates.py` pulls the tagged records and prints the dates. The photo reader failed most of its marks and is not kept in the repository.
