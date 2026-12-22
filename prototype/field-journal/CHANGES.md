# Changes, newest first
For whoever ports this. Function names are in app.js unless a file is given.

## 22 Dec 2026, evening: the whole year, the opening, the journal
- **The year runs 60 to 424** (`D0`, `D1`): March to the next February. `COLD` (338) is when everything is asleep; `TODAY` is the real date on that line. `share()` is 0 from `COLD` on. Days above 365 are next January and February.
- **Opening** (`opening`, `arrive`): `uDraw` draws lakes, states, then hatching from the south; the season runs to 20 June while the camera pulls back. Any touch skips it. A returning visitor gets a 2-second version, then today's date in their last meadow (`kept.home`, localStorage key `hatch`).
- **Cast on the map** (`cast`, `parade`, `meet`): three insects at their height that day stand beside the map; a tap follows that species. **Reads every species in one cell of nine at load** (`data.regional`, 148 x 35 numbers): work this out ahead of time.
- **Winter** (`Hide`, `asleep`, winter.js): each insect in its real winter form. `wakes()` weights the expected share by weekly photo volume. `firstWings()` gives the butterfly countdown.
- **Plants** (`grow`, `sprout`, plants.js): twelve drifts, each with its own calendar, so a day's step changes one drift. Plants are drawn one a frame from a queue (`sow`), because each takes about 19 ms in software.
- **Out of doors** (`outdoors`, `leafage`, `weather`): far tree line, snow, leaves, floss, fireflies. One quad and one set of points, plain shaders. `uSeed` changes the sky by place, `uSnow` lays snow, dusk is the middle of `uNight`.
- **Moon** (`drawSun`): true phase from the new moon of 18 January 2026.
- **Sound** (`listen`, sound.js `Chorus`): off until tapped.
- **Journal** (`yours`, `openMine`, `kept.mine`): "I saw one" inks an insect for this visitor only.
- **Dots** on the map are all orange now, to match the key.
- Header: `#sub` holds the count and "firsts to find" on one line; the title shrinks to fit.
- join.js: six creatures, from exo/species/index.json.

## 22 Dec 2026, afternoon: 2d815b5
- `settle()`: a pinch out always goes up a level. `grid()` and `places()`: even rows for any screen. `gather()`, `enter()`, `walk()`: swipe along the meadow.
