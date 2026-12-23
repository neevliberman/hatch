# Changes, newest first
For whoever ports this. Function names are in app.js unless a file is given.

## 23 Dec 2026, later: 53 creatures
- **join.js** takes Exo v3 (`fresh-look-2026-12/exo/v3/exo-v3.tgz`): 39 butterflies, 13 moths, a bumble bee. `SIZE` was measured for all 53, so the drawing and the 3D animal line up. `before` carries December into January. `enter()` returning false means someone left. The credit reads "Drawn from ...", since not all come from one museum.
- "Pick it up" is hidden for sleeping insects, as for eggs and caterpillars.
- **"See it awake"** (`awake`, `#c-wake`) on every winter card goes to that insect's best day here, at night for night fliers. `meadow.woken` keeps a place for it on quiet days.

## 23 Dec 2026: predictions that came true, every photo
- **Data**: `build_photos.py` (new) packs every photo of the drawn insects (203,331, to 20 Dec) in place of the 5,000 a species; `build_pages.py` takes the round 2 predictions and the photos, and writes `found` and `made`. Loading size in `load()` changed.
- **A guess comes true** (`page.found`, `unseen`): an insect predicted for a page and photographed there after 27 November is pencil before the day of the photo and ink from it, tagged "first here, Dec 19". It stands in front in its meadow; its card gives the date and the odds.
- `reveal(k)`, `revealing`: from "See a guess come true" in Find, or a ring on the map (`ringed`), the season runs through that day. City names give way to rings.
- About states the score: 5 of 16,649 in three and a half winter weeks. **Fixed text: update it with the data.**
- Say "guesses use records up to 27 November", not "pencilled in November": they were computed on 22 and 23 December from those records.

## 22 Dec 2026, night: one insect's whole year
- **Life of an insect** (`live`, `lived`, `stages`, `shown`; life.js `LIFE`, `lifeAt`, `drawStage`): open one of 16 species and move the season; the portrait becomes its egg, caterpillar, chrysalis or adult of that date. It stays as you found it until the season moves. 78 stages, each drawn on first need. Dates are typical for northern Illinois and Wisconsin, not computed per place, and About says so.
- `gather()` keeps the open insect when the season turns to winter or back (`meadow.held`). `BARE` swaps the snowy winter picture once the snow has gone. "Pick it up" is hidden while the insect is not an adult (`body.young`).
- `#c-life` ("Drag the season to live its year.") shows until the visitor has done it once (`kept.lived`).
- **Opening** runs the whole year in 9.5 s and stops on today (`stopAt`), then invites a tap (`invite`). The key arrives item by item.
- "back to Dec 22" returns to today. "photographed lately" replaces "inked". "More firsts here" moved from the header to the card.
- In winter the map has no dots and says how many insects are hiding.
- `unlook()` redraws the season line, which used to keep the last insect's colour.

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
