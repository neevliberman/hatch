# The burin

Draws a plant, cocoon or chrysalis the way the 3D insects are drawn: separate pen strokes over a crisp wash.

1. Start from a sharp, open photo and cut the subject out (`mask.py`, `mask2.py`).
2. `trace.cpp` lays evenly spaced strokes that follow a direction field: leaf veins, silk fibres, or hoops round a body. Build: `g++ -O3 -march=native trace.cpp -o trace`.
3. `burin.py` swells each stroke where the subject is dark, so the detail is in the lines. No drawn outline except a thin one, firm on the shadow side.
4. The wash is the photo's own colour, simplified.

| Picture | Script |
|---|---|
| Leaves | `leaf.py` |
| Red oak branch | `branch.py` |
| Cecropia cocoon | `solid.py coc`, then `coctrim.py` |
| Monarch chrysalis and its stem | `plate.py` (parts in `pupa.py`) |

Smooth subjects need their parts traced by hand (seams, wing, gold band). Following the photo alone gave even rings that looked like thread on a spool.
Keep lines about 1.5 px apart at the size shown on the phone, whatever the drawing's scale.
A stroke set from one photo should not be used twice side by side.

## The landscape behind the insects (trial, not in the app yet)

`trees.py` cuts oaks out of photos, in leaf and bare. `python land.py summer` (or `winter`) draws the whole view, 3300 x 1700, about 90 seconds; save it as WebP at quality 80.
`land-trial.js` puts it behind the insects in the running prototype as one textured quad, replacing the old sky, ground and treeline.

- Nearer means darker, thicker, more colour. The nearest tree stays paler than any insect.
- A veil of paper colour goes over it: 0.34 behind many insects, 0.14 behind them at night, 0.10 behind one insect.
- On the software renderer one frame took 85 ms against 279 ms for the old sky and ground. Not measured on a phone.
- Still to do when it is built in: spring and autumn colours, the change to snow, and names that overlap on wide screens.

Paths point at `/tmp/burin` and `/tmp/ref`; the cut-outs and photos are not in the repo.

## Eggs, caterpillars, pupae, winter (in the preview since 24 December, 23:45 UTC)

1. `anall.py` engraves every cut-out animal (`animals.py`, about 7 minutes). Lines run as hoops round the body and give way to the photo's own grain where that is clear.
2. `mats.py` makes the materials: black cherry leaf (outline and colour from a photo; veins and teeth drawn), milkweed, wild carrot, six dry oak leaves, bark, rotten wood, soil.
3. `pages.py out` and `pages.py out beds` lay the animals into their places. Which animal lies where comes from `draw/ink/compose.py`. `tie()` fastens swallowtail and white chrysalises: tail to the stem, wing-case side towards it, one silk loop.
4. `scene.py out beds.json` draws the winter scene.
5. `install.py` puts the pages into `young/` and adds the photographers of the setting to `credits.json` as `set`.

Rules: settings are paler than any animal; where things touch there is a tight dark edge, never a soft shadow. `164-egg` (firefly eggs) is drawn from descriptions, because no open photo of them was found.
The engraved animals, materials, photos and finished pages are in the project's shared folder, not here.

## Photos (iNaturalist)

| Subject | Photographer | Licence | Observation |
|---|---|---|---|
| Monarch chrysalis | see observation | CC0 | 15459148 |
| Cecropia cocoon | Guy Lemelin | CC BY-NC | 146563613 |
| Red oak leaves | Matthew StClair | CC BY-NC | 320656169 |
| Red oak leaves | look_wide | CC BY-NC | 381004933 |
| Red oak acorns | Christina Rollo | CC BY-NC | 408286029 |
| Red oak buds and bark | kjsytsma | CC BY-NC | 319593719 |
| Oaks in leaf | John Boldt | CC BY-NC | 50613169 |
| Oaks in leaf | see observation | no rights reserved | 84915391 |
| Oaks in leaf | Matt Tomlinson | CC BY-NC | 66839615 |
| Oaks in leaf | gj | CC BY-NC | 309120296 |
| Bare oak | Connor Johanson | CC BY-NC | 194144264 |
| Bare oaks | John Boldt | CC BY-NC | 36442724 |
| Bare oaks | Eric Koberle | CC BY-NC | 105567532 |
| Black cherry leaf | Erin | CC BY-NC | 173029427 |
| Milkweed leaf | bunnywitch8 | CC BY-NC | 48498526 |
| Bark, torn leaf | Jeff Skrentny | CC BY-NC | 9948478 |
| Dry leaves | Rajan Rao | CC BY | 417267479 |
| Dry leaves | daniellegreen | CC BY-NC | 70480739 |
| Dry leaves | Matthew Thompson | CC BY-NC | 64270447 |
| Wild carrot | memotto | CC BY-NC | 293020892 |
