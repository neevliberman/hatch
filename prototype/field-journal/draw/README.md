# Drawing an insect from a museum specimen

Makes the pictures in `../drawn/`: one WebP per species, an ink drawing above and its pencil twin below, body on the left and right wing beside it.

Think of it as an engraver's bench. The photo gives the shape and the marks; the bench redraws them with a pen.

1. `find.py` lists every openly licensed specimen photo on GBIF for a species. `picks.txt` holds the one chosen, how far to turn it, and a crop if a label is in the way.
2. `norm.py` cuts the animal out (`cut.py`), turns it head up and finds its midline.
3. `engrave.py` flattens the photo into areas of paint, shades them by the form of the body, lays bowed hatching over that and inks the outline. The better half is mirrored, so a torn or crooked side never shows.
4. `legs.py` and `leg.py` draw legs and feelers, because dried ones are folded, broken or missing.
5. `glass.py` draws clear wings from a map of their veins.
6. `specs.py` has one line per species: midline, better side, outline, legs, feelers, pins to paint out, colours that fade in a drawer.
   `own` keeps the specimen's own legs where they are good (`raw` when they reach past the cut-out); prefer it to drawn legs.
7. `export.py out Genus_species ...` writes the picture; `pack.py out ../drawn` writes `draw.json` (boxes), `credits.json` and `small.webp` (the list's small pictures).

The animals that have a 3D body are not drawn here: `shots.cjs` photographs Exo's own flat pose, body and wings apart, and `pack3.py` puts it in the same files. So the drawing and the body are one picture and nothing jumps when one becomes the other. Run both again when Exo changes an animal's look.

What is not from the specimen, and is said so on the page under "Is it accurate?":
- the pose of legs and feelers (all);
- wings of bees and wasps (a bumble bee's veins), hover flies and the bee fly (a general plan), damselflies (a general plan);
- colours set by eye where the specimen has faded (`zones`, `to`, `deep` in `specs.py`);
- the four damselflies are painted from their field marks: no spread specimen has an open photo. The cicada is from one living animal on iNaturalist.

Not in the repository: the photos (`raw/`), the cut-out model (`isnet-general-use.onnx`) and the list of candidates (`dors.json`). A copy is in the project's shared folder, `fresh-look-2026-12/drawn-from-specimens/`.

## Eggs, caterpillars, chrysalises and winter beds (draw/young/)
Like the insects, but from open photos of living ones on iNaturalist, set in a drawn place. Run from draw/young/, with numpy, opencv, scipy, pillow and onnxruntime.
1. `python q2.py sheet.jpg 'Papilio glaucus:pupa' ...` shows ten open photos of a stage in a row. Choose by eye and write the choice in `picks.py`.
2. `python cuts.py 0 1 [keys]` cuts the animal out (`cut/<key>.npz`). `python cs.py sheet.jpg` shows all of them. Mistakes are usually cured by `at` (where to look) or another photo.
3. `scenes.py` says which animal lies where. `places.py` draws the places: soil, bark, litter, wood and pond, with textures from photos too. `python young.py out 0 1 [keys]` engraves and puts them together, about 5 seconds each.
4. `python fs.py out sheet.jpg` to look at them, then `python credits.py out ../../young`. It compares each photo's species with the insect's (`lat.json`) and marks it as a relative when they differ.

## The winter scene (draw/young/, for beds.js)
Run from a folder that holds `big/` and `cut/`: `beds.py out 0 1` cuts every winter bed free of its slab, `section.py out` draws the scene and says where the places to sleep are, `atlas.py beds section ../../beds` puts them on one sheet. Copy the pictures of the first two into `beds/` as well.

## The second hand: draw/ink/ (24 December, replaces the looks of the two sections above)
The choice of photos, the cut-outs (`cut/`) and `scenes.py` are still used; places and engraving are new. The scripts expect to lie in `/tmp/ink`, `pen2.py` and draw/young/ in `/tmp/young`.
1. `bash all.sh`: `compose.py plan` lists the places needed, `run.js` draws them in a browser with the app's own pens (`grounds.js`, `lib.js`), `compose.py draw` lays the animals on them. About 6 minutes for all.
2. `pen2.py ink()` turns a cut-out into a drawing: the photo's light is taken out, `washes()` leaves four flat steps of tone, never too dark for the pen, then hatching along the form and a bold outline. Blue casts are held back, because pale grubs and grey nymphs turned blue. Exceptions for single animals: `LOOK` in `sprites.py`.
3. `bash sv.sh` draws the winter scene (`scene.js`, `section.js`), `plant_run.js` then `plant.py` the prairie dock.
4. `bash install.sh` puts everything into the app and makes the packs.

