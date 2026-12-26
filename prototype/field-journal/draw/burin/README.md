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

## The landscape behind the insects (`view/`, in the preview since 25 December)

`trees.py` cuts oaks out of photos, in leaf and bare. `python land.py spring` (`summer`, `autumn`, `bare`, `winter`) draws the whole view, 3300 x 1700, about 90 seconds; save it as WebP at quality 80 in `view/`.
`view.js` puts it behind the insects as one textured quad and changes the season with the date.

- The stream, the hills and the trees in leaf stand in the same places in every picture, so one season can melt into the next.
- Nearer means darker, thicker, more colour. The nearest tree stays paler than any insect.
- A veil of paper colour goes over it: 0.34 behind many insects, 0.14 behind them at night, 0.10 behind one insect.

Paths point at `/tmp/burin` and `/tmp/ref`; the cut-outs and photos are not in the repo.

## Eggs, caterpillars, pupae, winter (in the preview since 24 December, 23:45 UTC)

1. `anall.py` engraves every cut-out animal (`animals.py`, about 7 minutes). Lines run as hoops round the body and give way to the photo's own grain where that is clear.
2. `mats.py` makes the materials: black cherry leaf (outline and colour from a photo; veins and teeth drawn), milkweed, wild carrot, six dry oak leaves, bark, rotten wood, soil.
3. `pages.py out` and `pages.py out beds` lay the animals into their places. Which animal lies where comes from `draw/ink/compose.py`. `tie()` fastens swallowtail and white chrysalises: tail to the stem, wing-case side towards it, one silk loop.
4. `scene.py out beds.json` draws the winter scene.
5. `install.py` puts the pages into `young/` and adds the photographers of the setting to `credits.json` as `set`.

Rules: settings are paler than any animal; where things touch there is a tight dark edge, never a soft shadow. `164-egg` (firefly eggs) is drawn from descriptions, because no open photo of them was found.
The engraved animals, materials, photos and finished pages are in the project's shared folder, not here.

## Round close-ups (`lens.py`)

23 pictures: eggs, the bumble bee nest, two new caterpillars and the winter clusters. The first ones were traced from photos and looked it.
Now an egg is a solid of revolution: ribs, hoops and pits are worked out on its surface, and each line swells away from the light. Numbers of ribs and the kind of surface come from the species.
`python lens.py out [keys]`, then `python lens_install.py out`. `boxelder.py` gives the faded museum boxelder bug its living black and red.

## Meadow plants (`plants/`)

1. `get.py` finds photos on iNaturalist and cuts them out. It asks slowly; the site refuses fast callers. The chosen ones are in `pick.json`.
2. `eng.py` engraves the flower heads.
3. `plants.py <absolute folder> [kind...]` builds the plants, three of each: a head on a drawn stem (`plib.py`: `stem`, `blade`, `leaf`, `head`). `psh.py kind,kind 3` puts them on one sheet.

Checked against a botanist's eye: blazing star opens from the top down, compass plant leaves are cut nearly to the midrib, June grass carries spikes, little bluestem carries white tufts.
Weak spots: no toothed leaflets on golden Alexanders, dry leaves all share one shape, red osier dogwood is drawn without a photo.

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

Flower heads of the meadow plants:

| Part | Photographer | Licence | Observation |
|---|---|---|---|
| violet0 | cassi saari | CC BY-NC | 12641383 |
| violet1 | Stephanie Lyon | CC BY-NC | 415385290 |
| violet2 | quercusshumardii | CC BY-NC | 418630971 |
| shootingstar0 | Jim W | CC BY-NC | 117911782 |
| alexanders0 | François Rousseu | CC BY-NC | 316875295 |
| phlox1 | no rights reserved | CC0 | 166244936 |
| lupine0 | Sparrow | CC BY-NC | 221513577 |
| lupine1 | Yianni Laskaris | CC BY-NC | 45515663 |
| lupine2 | Peter Jennetten | CC BY-NC | 159484820 |
| spiderwort0 | Thomas Shahan | CC BY-NC | 115291997 |
| spiderwort1 | ThePrairiePreacher | CC BY-NC | 138424561 |
| spiderwort2 | srrgr16 | CC BY-NC | 27594601 |
| palecone0 | boverser | CC BY-NC | 294141536 |
| palecone1 | zancat | CC BY | 50764342 |
| palecone2 | KC Carter | CC BY-NC | 369740498 |
| milkweed0 | teammcd | CC BY-NC | 81957391 |
| milkweed1 | jackiemcbee | CC BY-NC | 28405896 |
| coneflower1 | no rights reserved | CC0 | 14294439 |
| coneflower2 | no rights reserved | CC0 | 299203115 |
| coneflower3 | Splash | CC BY-NC | 379879434 |
| bergamotP (close-up) | catlover151403 | CC BY-NC | 173626172 |
| bergamot0 | madland | CC BY-NC | 227167540 |
| bergamot2 | micahbowman | CC BY-NC | 52113336 |
| susan0 | Karla Tomsen | CC BY-NC | 122362465 |
| susan1 | tallpaultheforester | CC BY-NC | 169167540 |
| compass0 | Thomas Koffel | CC BY | 85681689 |
| compass1 | rileywoofles | CC BY-NC | 392697435 |
| compass2 | Payton Lott | CC BY-NC | 124436742 |
| blazingstar0 | kan7an | CC BY-NC | 228445264 |
| blazingstar2 | jjhepker | CC BY-NC | 29882823 |
| blazingstar1 | H. Wilson Montgomery, Jr. | CC BY-NC | 303595801 |
| goldenrod0 | gg_copen | CC BY-NC | 319089051 |
| goldenrod1 | gg_copen | CC BY-NC | 406740413 |
| goldenrod2 | ThePrairiePreacher | CC BY-NC | 16123025 |
| goldenrodN | josh_rossell | CC BY-NC | 184934556 |
| blazingstarN | aarongunnar | CC BY | 14877764 |
| aster2 | no rights reserved | CC0 | 95338911 |
| bigbluestem0 | Beth | CC BY-NC | 310910873 |
| bigbluestem2 | Aidan Campos | CC BY-NC | 57392434 |
| pods2 | pnorton | CC BY-NC | 137198737 |
| pods1 | Denys Davydov | CC BY-NC | 65696134 |
| pods3 | Jonathan Foise | CC BY-NC | 246668821 |
| seedhead0 | Sandy Wolkenberg | CC BY | 328568034 |
| seedhead2 | Ken Potter | CC BY-NC | 142266910 |
| snowhead | Sandy Wolkenberg | CC BY | 420548955 |

## The map (`view/map.webp`, shown only with `?map=new`)

`map_get.py` fetches land cover (NLCD 2021, USGS) and heights (Terrain Tiles), `map_data.py` lays them on the map's grid, `map_eng.py <name> 1.3` draws, `map_inst.py <name>.png map.webp` saves.

- Every tree stands where there is forest, pines where the forest is evergreen. Furrows are cropland, short strokes are hills, dashes are wetland. The furrows follow a made-up grid of fields, not real ones.
- Red channel: pen on land. Green: pen on water. Blue: tree crowns, each with its own shade, so autumn can colour them one by one; below .45 is a pine.
- The shader (`GROUND_FS` in `app.js`) colours the drawing: plain pencil where insects are expected, colour where they were photographed.

## The search page (`plan.py`, `dock.py`)

`dock.py` draws a prairie dock leaf from how it grows (heart-shaped foot, teeth, side veins, the net between them). `plan.py o` builds every layer of the cut-open plant at 500 px a unit, with the same names as before: root, soil, grass, stalk, insects, signs, the round close-up. The sky behind it is the meadow's landscape. The sun, the moon and the season line are drawn in `app.js` (`drawSun`, `ribbon`).

## Bark (`barks.py`)

One sheet for each tree that an insect keeps to. The pen follows the photo's own grain where that is clear, and the tree's direction (level on birch, upright on the rest) where the bark is smooth; following the photo alone gave fingerprints.
Choose a photo in soft light: hard shadows turn into holes. `homes.py` wraps the sheets round standing trunks.

| Bark | Photographer | Licence | Observation |
|---|---|---|---|
| Paper birch | vcssrawal | CC BY-NC | 40136513 |
| Hackberry | Marty Meadows | CC BY-NC | 386647567 |
| Red pine | chinn54 | CC BY-NC | 24667154 |
| Boxelder | smithhelen003 | CC BY-NC | 403708776 |
| Black locust | madison_r_nrs323 | CC BY-NC | 367882992 |
