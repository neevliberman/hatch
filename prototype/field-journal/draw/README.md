# Drawing an insect from a museum specimen

Makes the pictures in `../drawn/`: one WebP per species, an ink drawing above and its pencil twin below, body on the left and right wing beside it.

Think of it as an engraver's bench. The photo gives the shape and the marks; the bench redraws them with a pen.

1. `find.py` lists every openly licensed specimen photo on GBIF for a species. `picks.txt` holds the one chosen, how far to turn it, and a crop if a label is in the way.
2. `norm.py` cuts the animal out (`cut.py`), turns it head up and finds its midline.
3. `engrave.py` flattens the photo into areas of paint, shades them by the form of the body, lays bowed hatching over that and inks the outline. The better half is mirrored, so a torn or crooked side never shows.
4. `legs.py` and `leg.py` draw legs and feelers, because dried ones are folded, broken or missing.
5. `glass.py` draws clear wings from a map of their veins.
6. `specs.py` has one line per species: midline, better side, outline, legs, feelers, pins to paint out, colours that fade in a drawer.
7. `export.py out Genus_species ...` writes the picture; `pack.py out ../drawn` writes `draw.json` (boxes), `credits.json` and `small.webp` (the list's small pictures).

The animals that have a 3D body are not drawn here: `shots.cjs` photographs Exo's own flat pose, body and wings apart, and `pack3.py` puts it in the same files. So the drawing and the body are one picture and nothing jumps when one becomes the other. Run both again when Exo changes an animal's look.

What is not from the specimen, and is said so on the page under "Is it accurate?":
- the pose of legs and feelers (all);
- wings of bees and wasps (a bumble bee's veins), hover flies and the bee fly (a general plan), damselflies (a general plan);
- colours set by eye where the specimen has faded (`zones`, `to`, `deep` in `specs.py`);
- the four damselflies are painted from their field marks: no spread specimen has an open photo. The cicada is from one living animal on iNaturalist.

Not in the repository: the photos (`raw/`), the cut-out model (`isnet-general-use.onnx`) and the list of candidates (`dors.json`). A copy is in the project's shared folder, `fresh-look-2026-12/drawn-from-specimens/`.
