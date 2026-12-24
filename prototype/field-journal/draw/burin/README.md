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
