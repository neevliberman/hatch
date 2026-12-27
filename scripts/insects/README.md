# Insects drawn from photos of living ones

`turn.py` builds an insect from parts: an outline is swollen into a dome, lit, then hatched and inked. `kinds.py` holds one function per
species, with colors and proportions read from photos of living ones. `glass.py` has the veins of damselfly and cicada wings.

    python3 run.py o 128 98        # draws them into o/
    python3 pack.py <repo> 128 98  # into public/journal/drawn/, the lists' sheet, pictures.json and credits.json

`pack.py` keeps the wings of the dragonflies from the older museum drawings, which it reads from its folder `OLD` (the pictures,
`credits.json` and `pictures.json` as they were in commit de2c659f of `main`). Run it after `scripts/take-drawings.mjs`, which brings the older drawings back.
The photo credits (`seen`) in `credits.json` are kept by hand.

Bees, wasps and flies are flat pictures of Exo's 3D bodies, which were checked against the same kind of photos: `shots.cjs` takes them, `swarm.py`
puts them in, with the photos named in `swarm-photos.json`. `walkers.py` does the same for the ants, grasshoppers and the ladybird, which come in one piece. `asleep.py`, `hive.py` and `asleep_install.py` put the new adults into their winter beds.
These four use the older drawing bench and its folders; the paths at their tops say where.
