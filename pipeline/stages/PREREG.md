# Can the young stage be read from untagged photos? Rules, written before any photo was scored

2026-12-27. Twenty kinds in the prairie tool (`src/prairie/cast.ts`).

**Records.** iNaturalist, research grade and "needs ID", with a photo. Near Chicago = 40.3-43.6 N, 91.2-86.0 W, the prairie tool's box.
Where that has too few, the same latitudes from 97.0 to 80.5 W ("the band"): same day length and close to the same spring.

**Reader.** Frozen image model, first photo only, small logistic model on top, trained on photos whose stage is tagged. Four answers:
egg, young (caterpillar, larva, nymph), pupa, adult. An answer counts only above a certainty cut; the rest is "can't tell".
The cut is chosen on training observers only.

**Pass marks for the reader**

1. Photos by observers never trained on: of those called a young stage, at least 95% right; at least 80% of the true ones found. Each stage judged alone, needs 30 test photos.
2. A kind never trained on (each left out in turn, kinds with 30+ tagged young): at least 90% right, at least 70% found.
3. Untagged photos called a young stage, looked at by eye: at least 95% right, on up to 200 drawn at random (100 per stage at most). For a kind where young are rare, every photo called young is looked at, because a few mistakes among thousands of adults would swamp the true ones.

Adults outnumber young many times among untagged photos, so "right" in 1 and 2 is worked out at the share of young the untagged photos appear to have, not at the share in the test set.

If 3 fails for a stage, machine-read photos of that stage are not used, only tagged ones and ones checked by eye.

**When a stage of a kind counts as dated**

- 30 or more photos from 15 or more observers (one photo per observer per day per kind and stage).
- First and last day = the days by which 2 and 98 of 100 were taken, as in the prairie tool. Range of error from redrawing observers 1,000 times.
- "Dated" if both ends are known to within 14 days either way; "roughly dated" if only the middle day is; otherwise "too few".
- Said as "when found", never "when it exists".

**How far off the prairie tool is.** For every stage marked `worked` or `source` that becomes dated: first and last day here minus the tool's. More than 14 days at either end = the tool's date needs changing.
