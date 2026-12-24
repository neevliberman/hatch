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
