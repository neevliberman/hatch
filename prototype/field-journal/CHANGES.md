# Changes, newest first
For whoever ports this. Function names are in app.js unless a file is given.

## 25 December, 05:00 UTC: family tree, waiting list, "Flies with" (PREVIEW ONLY; Neev chose all three from pictures)
- `kin.js` (`Kin`), from "Family tree" in the insect sheet and "Relatives" on a card. An oak in 27 pictures, `kin/<branch>.webp` (bare wood above, leaves below, so leaves turn and fall with the date) and `kin/kin.json` (places, names, which branch leads where). Tap or pinch to go in and out; the arrow goes back the way you came, also from an insect opened there (`Kin.again`).
- The order of the 148 insects is in `draw/burin/kin.py` with its papers. More than two twigs from one place = studies disagree or nobody has looked. `kin_check.py` compares it with the Open Tree of Life. `kin_lay.py`, `kin_make.py` (engraves, slow), `kin_pack.py`.
- `wait.js` (`Wait`), from "Wait for it" on a card and "Waiting list" in the insect sheet. Kept in `kept.wait` (Atlas numbers), in the browser only. `Wait.dates` = the day it reaches your place and the last day about there, from the same numbers as the season line. `onMap()` is the insect the map draws: the followed one, or the next one you wait for. `news()` names those that came since the last visit.
- `with.js` (`With`), "Flies with" on a card. Five insects whose expected season in this meadow overlaps the open one the most, commoner ones first, no more than a few of a kind; night insects only with night insects; ground and dead-wood insects never on a flower. They sit on the plants of the date (`With.crown` finds the flower in a plant's picture). `closeR` and the 3D body's room shrink by `With.k`: join.js `measure` has `- With.k * foot.y * .47`.
- `draw/bundle.py`: winter sleepers seven to a file, tree branches three.

## 25 December, 02:40 UTC: the engraved map (PREVIEW ONLY; Neev chose it from pictures)
- `Atlas` in app.js. `view/map.webp` is the whole map; red = pen on land, green = pen on water, blue = tree crowns, and `GROUND_FS` colours them by date and by what was photographed. `?map=old` shows the washes, which also stay for a missing file.
- From closer (R below about .45 of `Rfit`), `Atlas.near()` lays out sheets of a second drawing with twice as many lines, `view/map<column><row>.webp`: at most six in memory, faded in one by one. Borders thin out with it.
- Made by `draw/burin/map_get.py`, `map_data.py`, `map_eng.py` (`big 1.3 8192` for the finer one, 2 minutes) and `map_cut.py`. Sources are named in "How Hatch works".
- Software rendering, phone size: 326 ms a frame against 425 for the washes; close in 337 against 329. No phone measured.
- `draw/bundle.py`: four insects a file and five sleepers, to stay under the preview's 512 files.
- `draw/burin/tree.py` draws the family tree (oak). Sketches only, waiting for Neev.

## 25 December, 02:00 UTC: search page, sun, moon, season line (PREVIEW ONLY)
- Every picture in `plan/` is new and `plan.json` has new sizes; `Plan.sky` draws the meadow's landscape (`Plan.far`) instead of painted hills.
- `drawSun` engraves the sun, and the moon with its true phase, on one small canvas.
- `ribbon`: the photographed part has the colour of each date (`pigOf`, shared with the map) and strokes from the crest. `--pig` on `body` colours the key.
- Under the winter map the sleepers stand in their place (`young/*-winter`), not cut out of it.

## 25 December, 01:20 UTC: an engraved landscape for every season (PREVIEW ONLY; Neev has seen pictures, not this)
- New file `view.js`, loaded before `app.js`, and five pictures in `view/`. `View.step()` runs at the end of `place()`. To go back to the painted background: `View.on = false`, or open the page with `?background=old`.
- `View.YEAR` says which picture belongs to which day. Two pictures melt through a noise pattern; at most three are kept in memory, and a phone keeps only the strip it can show.
- When the picture covers everything, the painted ground and sky are not drawn. In software rendering a frame took 68 to 79 ms against 134 to 166 ms. No phone measured.
- Winter: the view also stands behind the cut-open scene and moves with it. An opened sleeper no longer has a see-through trunk behind it (`Beds.dim` goes to 0).
- `inkMat` has `uFoot`: grass blades in front of a plant's foot. Bark beds are a little smaller, for the names.
- Wide screens: names wrap sooner (`--cw`), so neighbours no longer touch.
- 23 round close-ups redrawn (`draw/burin/lens.py`). `credits.json` entries can have `hand`: "Drawn from its anatomy, checked against a photo".
- Eastern Boxelder Bug: living colours, `drawn/59.webp` and `drawn/small.webp`.

## 25 December, 00:50 UTC: the meadow plants engraved (PREVIEW ONLY until Neev has reacted)
28 kinds, three pictures each, made by `draw/burin/plants/`. Flower heads are engraved from open photos; stems, blades and most leaves are drawn.
- `plantOf()` loads `plants/<kind><n>.webp` and returns null until it is there; `sprout()` tries again next frame. Without a signal, `plants.js` still draws them, with a finer pen.
- A picture's box is x -.42, y -.02, w .84, h 1.06, in units of the plant's height.
- `grid()` keeps 84 px free at the foot of tall phones for a full band of flowers. `grow()` leaves more room round grasses, and only the compass plant may stand taller than 1.05.
- "How Hatch works" lists the photographers.
- `draw/bundle.py` puts the pictures into ten files by season.

## 24 December, 23:45 UTC: eggs, young, pupae and winter engraved (PREVIEW ONLY until Neev has reacted)
Neev on three trial pieces: "Yes, beautiful!". The same pen now draws all 210 young and winter pictures and the winter scene (`draw/burin/`, README there).
- A swap of files: `young/`, `beds/`. `young.json` and `beds.json` have new boxes, so take pictures and json together.
- `credits.json` entries have a new list `set`: photographers of the leaf, bark, wood or soil round the animal. "Accuracy" names them after "Setting:" (`$('c-proof').onclick`).
- `beds.js`: the trunk's top fades out instead of ending in a straight edge.

## 24 December, 19:50 UTC: a plate and its caption, plain words, one way of drawing (PREVIEW ONLY until Neev has reacted)
Neev: "All the text is very obviously ai, and the way it floats there seems pretty poor from a UI perspective", and "Some of these designs are outside the stylistic preference we decided on, for like winter insect images, cocoons".

**Where text goes.** The drawing has the screen to itself, and everything written or tapped is printed on the paper under it, like the caption of a plate.
- `#dock` is that paper: solid, with an inked upper edge. In order: what (h1) and where on the left, date, Today and play on the right; the key, the pages and "Accuracy"; one fact and at most two buttons; the season line. From 700 px wide it is one row.
- Over the drawing: only the names beside things, and three icons (back, sound, sun). Nothing written moves: `ride()` is gone and `say()` takes the fact's place for a moment. Photo counts under names are gone. A first-ever insect has a small rust ring instead of a sentence.
- `foot.y` is the caption's top edge; the map, the meadow's rows, the beds and the open insect all fit above it (`dockRoom()`, `grid()`, `Beds.clear`). `Beds.names()` leaves out a name that would run into another.
- One typeface, Instrument Serif. Caveat is gone. Four sizes: 28, 21, 19, 16 px. One solid button per screen.

**Words.** Plain facts, no similes, no sayings, no "you" where it is not needed. All 148 winter lines are at most 62 characters and the 185 life-story lines at most 66 (`winter.js`, `life.js`). Take the strings from these files as they are. The live site has the old ones.

**Drawings.** All 210 eggs, young, pupae, cocoons and sleepers, the winter scene and the prairie dock are redrawn; no photo textures are left. Places are drawn by the page's own pens, animals are cut from open photos and reduced to four flat washes under pen lines (`draw/ink/`, see draw/README.md). File names, boxes and `young.json` keep their form, so it is a swap of files. The live site still shows the old ones.

**Correction** to the entry of 10:30 below: the tree, the star list and "Flies with" are not dropped. Neev wants them rethought and joined to the map; sketches first.

## 24 December, 11:30 UTC: the nightly 2027 forecast on the one map (PREVIEW ONLY until Neev has seen it)
**Needed on the live site by 2 March 2027**: until then only forecast.html reads `live/latest.json`.
- `live.js` (new). In the live season an insect with a nightly forecast (Luna Moth, Big Dipper Firefly, Japanese Beetle) takes its lines from the file and not from the Atlas: `Fronts.of` reads `median[cell][0]`, the day its first 1 in 20 are out, which is what the lines already meant.
- **How sure**: a gold wash round the gold line, where `lo` and `hi` say the front likely stands on the day shown (`field` blue channel, `gw` in the ground shader). It is wide in March and narrows. The note gives the date and the likely range for your place.
- The pencil follows: each cell's year is slid so that its first wave falls on the forecast day (`Live.shift`, used in `share`). Dots are the file's sightings, the monarch's and red admiral's too.
- **How it scored**, misses included, is in "How sure?": one row per stretch of the map, ring = forecast, dot = what happened, bar = the likely range; then its average miss against a plain calendar's, saying so when the calendar did better (it did for the Japanese Beetle). Once your stretch is scored, the note says how far off it was. Before March the same place shows the 2026 practice (`public/live/scorecard.json`).
- **Late** (`Live.late`): not `backfill`, before 1 October, and over `stale_after_hours` since `generated`. The note then opens "No new forecast since May 17" and the last one stays. Never judge by `as_of`. After 30 September: "The season is over". The 7-day forecast is mentioned only when `forecast_through` is after `as_of`. No file or a broken one: a message, and the map stays as it was. One broken species costs only itself.
- **In production**: the live season is simply this year, so `THIS` becomes 2027 when the file's `season` does; fetch the file when one of the three is opened, not at the start; take the other insects from the weekly Atlas files (here they show an ordinary year); leave out `Live.nights`, `Live.row`'s buttons, "practice" and "end practice".
- `data/live/` holds five practice nights from the data thread (2026's weather and photos re-dated as 2027; `dress.py`). **Never put them on the live site.** Git-ignored; originals in fresh-look-2026-12/live-rehearsal/.

## 24 December, 10:30 UTC: a search plan, and past years (PREVIEW ONLY until Neev has seen them)
**A search plan** for one at-risk insect, the Silphium Borer Moth. On its map: "What to look for", or pinch into a circle. It is the same drawing one step closer: a prairie dock with the ground cut open.
- `plan.js` (new). `SEARCH[taxon]` is the insect's facts: how good each day is for looking (this is also the season line), what to say, the notes in the margin with their dates, "Before you go". `Plan` is the scene, on its own canvas (`#plan`, names in `#marks`). Another insect needs an entry in `SEARCH` and pictures.
- The scene follows the line: signs from 15 May to 15 June, fading by late July; flowers in August; the moth on September nights; eggs in winter. The view rises to the flowers by itself until somebody drags it.
- "I looked", then how many plants, then yes or nothing. Kept in the browser (`kept.looked`), with the day on the line. A circle searched in vain is hatched on the map, one with signs is ringed. "Your searches" lists them, to copy for a steward, because no public place we found takes a search that found nothing.
- Rules: areas only, no pins, no preserve names. A sign is "probably", never "found". Nothing is opened, dug or picked.
- The three-answer question about plants is the one note with more than two buttons.
- Pictures: `plan/` (460 KB, git-ignored, copy in the shared folder), made by `draw/young/plan_cut.py` then `draw/young/plan.py`. Facts and sources: fresh-look-2026-12/search-plan/facts.md.
- The at-risk list starts with insects that have a plan.

**Past years**: the third blank on the label. Tap the date (dragging it still moves the season) and pick 2016 to 2026.
- `years.js` (new). `Years.set` swaps the year's photos and ink and slides the expected map by the difference in warmth, so map, meadow and season line all follow. `YEAR`, `nowish()`; `dateOf` counts days in the year on show. "this year" comes back. Predictions, your own finds and "I saw one" belong to this year only.
- The sheet puts every year on one line, early to late: an insect's arrival at your place, or, with none chosen, the spring's warmth. This replaces the warm-spring slider: ten real springs instead of an imagined one.
- `build_years.py` makes `data/years.json` and `data/year-YYYY.json` (5 MB, git-ignored, copy in the shared folder; fetched when asked for). Sliding misses the network's own answer by 0.8% of an insect's peak in 2018 and 0.7% in 2024. **Production should run the network with each year's days ahead instead.**
- The lines use this year's weekly photo counts for every year, so that only the weather differs. Insects without a drawing have photos for this year only, and the note says so.

**The rest of the old page**: "beetle", "moth" or "wasp" typed under "Which insect?" now lists that kind, drawn ones first (`All.rows` has the kind). That is the use the tree of life had, so the tree is dropped. Dropped too: the star list (insects you have seen already come first in the list) and "Flies with" (tap your town on that day and they are all there).

## 24 December, 04:30 UTC: Exo v3.9.1, eight more in 3D (PREVIEW ONLY until Neev has seen them)
New bodies: Carolina and Green-striped Grasshoppers, Black-legged Meadow Katydid, Common True Katydid, Black Carpenter Ant, Winter Ant, and the caterpillars of the Black Swallowtail and the Isabella Tiger Moth (`'6young2'`, `'16young2'`).
- `join.js`: new `SIZE` and `LOW` rows; `fetchBody()` lets only its latest call finish (moving the season quickly could put the moth up in place of its caterpillar); `proof` reads all evidence sheets from one file, `exo/species/evidence.json`, because the preview takes 512 files at most.
- `app.js`: the Isabella Tiger Moth is called "Woolly Bear" while its caterpillar or winter stage is open (`calledNow`).
- `drawn/` (6) and `young/` (2) redone from Exo's flat pose: `draw/swap.py` and `draw/young/caterpillar3d.py` take them.
- Two changes to Exo's files, copies in the shared folder under `exo/v3/meadow-fixes-3.9/`: ants (`walker.js`) turn home sooner and set off on a curve, and a caterpillar short of room (`crawler.js`) keeps the middle of the screen. Both used to wander off the top.
- The Green-striped Grasshopper has no recent photos near Chicago, so there it stays a pencil drawing, by the usual rule.

## 24 December, 04:00 UTC, second: one map (PREVIEW ONLY until Neev has seen it)
Neev chose this redesign: the forecast is drawn on the main map, so the separate forecast page can retire.
- `fronts.js` (new). `Fronts`: the dated lines on one insect's map, gold for the day on the season line, dashed for other dates. How a line is decided, and how it was checked (typically 5 days off), is above the class. An insect whose dates make no front gets no lines, only the old note. 75 of the 148 drawn insects have lines. Two come from the north, as autumn insects do.
- `All`: every insect the Atlas knows, from the same list and search. One without a drawing is the `GUEST`: it has the map, the lines, this year's photos and "How sure?", but no meadow, and going down shows the usual meadow. `who(s)` replaces `CAST[s]` wherever the followed insect may be one.
- "How sure?" on every single-insect map: what the lines mean, photos learned from, the two tests against a plain calendar, how much its dates move, this year against expected, the Ohio trend for butterflies.
- The note says when it reaches your place. "Watch it arrive" plays only those weeks.
- Data: `build_all.py` makes `data/all.json`, `maps.json`, `spots-*.json` (git-ignored, copy in the shared folder; fetched only when asked for). Production should run the network (`src/atlas/net.ts`) instead of `maps.json`, which is within 1% of the peak on average. At-risk insects get no photo dots and no "Go there".
- Where the old page's parts went: species list, search, season, countdown, near you, How sure?, track record, Ohio trend, early or late: here. Night radar and at-risk: already here. Left out for now: single past years, the warm-spring slider, the tree of life, the star list, the twins. The old page's nightly forecasts for the luna moth, firefly and Japanese beetle are better tested than the Atlas; the port should draw those three from them.
- `#lines` canvas sits between the map and the names; names of towns give way to dates. The note may be 900 px wide on a computer.

## 24 December, 04:00 UTC: one winter to look into (PREVIEW ONLY until Neev has seen it)
Neev chose this redesign from two sketches. Instead of 13 pages of square and round beds, a winter meadow is one place cut open: a wood, a meadow and a pond, from the twigs to the deep soil, with every insect where it sleeps.
- `beds.js`: `Beds` is the scene (loading, where everyone goes, moving about), `Bed` one sleeper. In app.js: `bedtime()` instead of the rows, and small hooks in `place()`, `tagAt()`, the pointer handlers and `Young.open`. `asleep()` and the pages stay as the fallback when the pictures cannot be fetched.
- One movement, like the map's: drag, in any direction; arrow keys on a computer. You come in among the branches and sink to the ground (not with reduced motion). Opening an insect moves the scene to it, so closing it leaves you there.
- Each kind of place has fixed spots (`slots` in beds.json). The likeliest insects here get the spots nearest the middle, so gaps fall at the edges.
- `beds/` (git-ignored, copy in the shared folder): `section.webp` and `section-snow.webp` (snow comes with the date), `beds.webp` and `beds-pen.webp` (all 135 small, one sheet), `beds.json`, and `<atlas number>-bed.webp`, fetched when one is opened. First winter visit: 2.0 MB. Made by `draw/young/section.py`, `beds.py`, `atlas.py`.
- On dark ground names are light and the pencil is a white one (`uChalk`). Nothing shows hard under the label (`Beds.clear`).
- The two sleepers on the winter map are cut free too.
- From the build: "A first here", "a photo" in the map's key, "I saw one" keeps the day on the line.

## 24 December, 03:10 UTC: Exo v3.8 and three drawings redone (PREVIEW ONLY)
- Exo v3.8: insects stand 24 px above the touch point, on the round of the fingertip. A mouse at rest calls the insect too; buttons and a click on the empty meadow still work with it on.
- `drawn/165` (Carolina Grasshopper) and `drawn/39` (Chinese Mantis) are engraved with the specimen's own legs (`own` in `draw/specs.py`): all of the mantis's, the hind legs of the grasshopper. `draw/swap.py` puts single redrawn insects into `drawn/`. New `posed` in `drawn/credits.json` says which limbs are still drawn by eye. The green edge of the mantis's wings is set by eye, as it fades in a drawer.
- `young/82-winter` (Mourning Cloak in winter) comes from another photo, wings shut with the pale edge showing; new credit in `young/credits.json`.
- From the build: the opening says "Firefly season here." with no peak date, and an at-risk area gives distance and direction, not "Around". The Black Firefly never set our evening, because `bestEvening` only takes insects marked `n`.

## 24 December, 01:30 UTC: Exo v3.7, moth close-ups corrected from papers (PREVIEW ONLY)
Data only: `families.json`, `evidence.json`, `geo.json`. "Is it accurate?" has a new line, "Measured or described": the parts whose `fact` is about this insect or its genus, each with its source. Facts from wider relatives stay in the list of parts, so the sheet stays short.
Not checked: whether the flat drawings of the moths with new feelers (made from v3.6) still match the 3D pose exactly. If one jumps when it opens, redo it with `draw/shots.cjs` and `draw/pack3.py`.

## 24 December, later: a grasshopper that leaps and a caterpillar that crawls (PREVIEW ONLY until Neev has seen them)
Exo v3.6. The Differential Grasshopper leaps onto a finger; the Monarch's big caterpillar (June and August on the season line) is 3D, climbs a finger and drops off.
- `join.js`: a body can belong to a stage: `kinds`, `SIZE` and `LOW` take `'0young2'` beside `'0'`; `part` is the stage that has a body, `drawing()` hides the right picture beneath it, `wanted()` lets go when the stage changes. `body3d.proof(s, stage)`.
- `drawn/37.webp` and `young/0-young2.webp` are Exo's own flat pose (`draw/shots.cjs`, `draw/pack3.py`, `draw/young/caterpillar3d.py`).
- Three changes to Exo's files, sent to its thread: `place({ roam })` is how far a crawler may wander, in pixels, and a caterpillar with little room turns tighter and gets up facing the middle (it used to crawl under the text and out of sight); `gather()` no longer fails when its tail has already passed the finger's tip, which stopped the drawing for good.

## 24 December: the young stages and the winter beds redrawn too (PREVIEW ONLY until Neev has seen it)
Finishes the request below. 213 pictures: 78 stages of 16 insects, and the winter bed of all 135 that stay.
- `young/` (git-ignored, 17 MB, copy in the shared folder): `<atlas number>-<stage>.webp`, ink above, pencil below, about 80 KB each, fetched when needed; `young.json` boxes, `credits.json`. How they are made: `draw/README.md`, last part.
- `Young` (app.js) fetches them. `Hide.fill` and `live()` wait for the picture; the stage on show stays until the next one is here. With no picture or no signal the old pen drawing stands in. At most 20 are held on the graphics chip.
- "Is it accurate?" now works for every stage and winter bed: the photographer and licence; "Drawn from a relative" and its Latin name when no open photo of that very insect was found (61 pictures); what is estimated; that the setting is arranged and not to scale.
- "Expected out again" uses the insect's own year (`LIFE`) where there is one. It said 9 March for the mantis, because people photograph egg cases.
- `Packs` and `draw/bundle.py` are for the preview only, whose host takes 512 files; do not port them.
- Exo v3.5 is in the preview: 74 insects in 3D, new landings and takeoffs, 11 more moths (rows in `SIZE` and `LOW`).

## 23 December, late: every insect redrawn from a real one (PREVIEW ONLY until Neev has seen it)
Neev: "the drawings that aren't 3D look kind of silly". All 148 insects now have an engraved drawing; the pen kit in insects.js is only the fallback when a picture cannot be fetched.
- `drawn/` (git-ignored, 14 MB, copy in the shared folder): one WebP each, 55 to 140 KB, fetched when that insect first appears; `draw.json` boxes, `small.webp` the list's pictures, `credits.json`. How they are made: `draw/README.md`.
- 85 come from museum specimens. The 63 with a 3D body use Exo's own flat pose, so the drawing and the body are one picture (edges agree within 4 px, checked on 11; a bee's feelers 8). Make them again when Exo changes a look. `SIZE` and `LOW` in join.js are unchanged.
- `Drawn` (app.js) fetches and splits a picture; `artOf()` returns null until it is here, and the insect only then arrives (`Insect.fill`). Blocked pictures fall back to the old drawing.
- Bodies without broad wings are drawn a third larger in the meadow (hoppers, mantises, cicada a tenth).
- "Is it accurate?" now works for the 85 too: the specimen and its licence, and what is estimated. Hoppers and mantises are seen from above, not from the side.
- `art` keeps at most 34 drawings between meadows, down from 70, because each is about 3 MB.

## 23 December, night: the open insect drifted into a corner (bug, Neev's iPhone)
Open an insect in its winter bed, then drag the season until it is awake: the bed and the animal differ in size, but the camera stayed at the bed's distance, so the insect ended up small and off to one side. Small ones (lady beetle) went furthest. `gather()`: when the open insect is handed over between bed and body (`meadow.held`), `Rto = closeR()` again, unless fingers are pinching. Checked for all 16 insects with a drawn year, at seven dates each: 25 of 112 were off centre, now none.

## 23 December, evening: ten more insects in 3D, among them the first beetles (PREVIEW ONLY until Neev has seen the beetles)
- Exo v3.3: seven moths, and the ladybird, firefly and tiger beetle. `exo/beetle.js` is new and fetched only when a beetle opens. The eyed click beetle is left out: the meadow has no drawing of it.
- `join.js`: ten new rows in `SIZE` and `LOW`, measured like the others. The ladybird's and firefly's are set by eye to match the drawn body, because the drawings' long legs threw the measurement off.
- `exo/exo.js`, one change to v3.3: on a finger a beetle is drawn at .68 (`fam().plan === 'beetle'`), so it looks smaller than the finger it stands on and its feet stay near the fingertip. By eye.

## 23 December, at-risk insects: where to look (PREVIEW ONLY, do not port until Neev has seen it)
`rare.js`, `build_rare.py`, and `data/rare.json`, which is git-ignored: without it the row in "Which insect?" stays hidden.
- "Which insect?" has one new row, "At risk, worth looking for": 36 insects with a common name and at least one area in the seven states. Typing a name finds them too.
- The map goes to bare paper and circles up to ten areas in `--now`, darker for a higher rank. The season line shows its months only. The note: "At risk. Ten areas worth a look, Jul to Sep." with Next insect and How sure?.
- A circle is the whole area, about 45 km. It keeps its true size at every distance, and nobody can go down into a meadow from this view (`reach()`, `up()`). Place names are the nearest town only.
- A tap on a circle: "Around Peoria, IL. Last on record here in 2009, but not on iNaturalist." or "Not on iNaturalist here yet." Never "lives here". The score is never shown.
- Fixed on the way: city names no longer sit under a tall note (`cities()` stops at `foot.y`).

## 23 December, the opening: your own place first
Replaces the old opening (map only). No new screen and no explaining. `opening()`, `begin()`, `guess()`, `bestEvening()`, `skip()`, `arrive()`, `news()`.
- **First visit** (about 14 s, `kept.opened` unset, so everybody sees it once): the pen draws the states, the year runs from 1 March while the camera leans in, dusk falls, and the view drops into one meadow on its firefly evening. Fireflies come first, insects 1.9 s later (`b.wait`). Then the year runs on through autumn to today: "125 asleep here. Butterflies in 11 weeks."
- **Which place:** the visitor's own if they have one (`kept.home`). Otherwise the browser's time zone picks Chicago, Detroit, Indianapolis or Columbus, and Madison for any other. No location prompt, nothing sent. A guessed place (`kept.guess`) carries one button, "Not your place?", until they choose.
- **Which evening:** the day `share x weeks` is highest there for the firefly in the cast. It is what the Atlas expects, so the note says "around".
- **Later visits:** straight to their meadow in about 3 s. After three days or more away (`kept.last`), the year runs from the day they left to today, and the note says what is new: insects first photographed near there this year since then, or that everything has gone to sleep, or how many days closer spring is. It goes at the first touch.
- **Skip:** any touch, ending in the same meadow, today. Touching an insect of the firefly evening opens it on that evening instead. Reduced motion: no opening, straight to the meadow.
- "See the opening again" is at the end of "How Hatch works".
- **Fireflies:** 160 instead of 60 particles (the other weather is scaled to look the same), and their flashes no longer drift into step: phase used the same random number as the period.
- While the year runs on, insects are only changed every 30 days, so a phone is not asked to draw dozens at once.
- Fixed: city names flashed in the corner before the map was ready.

## 23 December, last: one small set of type, color and buttons
Nothing moves or behaves differently; this is how the words and controls look. Tokens are at the top of `index.html`.
- **Four text sizes** (there were about 15): `--xl` 30, `--l` 22, `--m` 19, `--s` 16. The only other size is the insect's big initial.
- **Each font has one job.** Instrument Serif (`--print`) is what is known: names, facts, places, dates, months, buttons. Caveat (`--hand`) is a note in the margin: "Tap your town", "drag to turn it", "Easy to find". Caveat is never smaller than `--m`.
- **One main action.** `.act` is a quiet filled pill with no outline; `.act.main` is solid ink. At most one is main: "I saw one", then "Post it on iNaturalist", or "See it awake" in winter. `card()` sets it.
- **`--now`** (replaces `--rust`; `#b04a1c` day, `#ffb27a` night) means only this day, or something waiting for you. The orange photo dots on the map stay: they are data.
- **A small arrow** after the insect's name and the place says "tap to change". It replaces the dashed underline, so "dashed line = blank" and "outlined pill = action" in the older rules no longer hold.
- Touch: buttons look 40 px high and take a tap over at least 44 (`::after`, and `::before` on the place).
- Map names stay 66 px from the sides (`b.label` in `cast()`). Thumbnails in "Not recorded here yet" are a proper grid again.
- `nights.js` and `join.js` use the same tokens and sizes.

## 23 December, late: moths sit on the finger like the monarch (replaces `HAND` below)
Neev: the landing did not look natural beside the monarch, which "looks like it's sitting on my finger". Facing the viewer was the wrong fix: seen head-on and from above, a moth looks as if it is diving.
- `exo.js`: on a finger a moth is now seen from the side with its weight over its feet. Kinds that rest with spread wings (`rest.flap[0] > -.2`: luna, cecropia, polyphemus, imperial) take the butterflies' `PERCH` and hold their wings `RAISED`. Kinds that fold them take `ROOF`. A family can override with `rest.hand` ([head, back]).
- `exo.js`: moths and the bee arrive with weight: the body rocks about its feet, tail down, and settles (`S.rock`). The feet do not move. Butterflies are unchanged.
- `creature.js`: `GRIP` draws a moth's six feet in so they share one fingertip.
- Estimates: both stances, `GRIP` and the raised wings are set by eye. A luna usually rests with its wings flat; raised is how we show one that has just come down.
- `exo-landing.diff` and `landing/` in `fresh-look-2026-12/exo-from-build/` are replaced, and now hold four files: `creature.js` is new.

## 23 December, night: "I saw one" counts
No new screen; it is all in the insect's own note (`card()`).
- After "I saw one": "You saw it Dec 23." and "Post your photo and it can turn to ink for everyone." Buttons: Undo, **Post it on iNaturalist**, More. For a "Never recorded here" insect: "It would be a first here."
- The button opens `https://www.inaturalist.org/observations/new?taxon_id=...&observed_on_string=YYYY-MM-DD`. Both names are read by `new` in iNaturalist's own `observations_controller.rb`. No place is sent, on purpose: we only know the meadow's middle, and the photo or the person knows better. Nothing is sent until the visitor taps.
- After the tap (`kept.mine[].sent = 1`): "Once others agree on the name, it turns to ink for everyone. Hatch looks every Monday." That is what `pipeline/atlas/weekly.py` does: research grade and an open licence only. Hatch cannot tell whether they finished posting, so the button stays as "Open the form again".
- "Which insect?" says how many of yours are "not posted yet".
- Fixed: a find made in the evening was dated tomorrow, because the day was taken in UTC (`today()`).

## 23 December, evening: what Neev saw on their iPhone
**1. Names over the note** (`cast()`, `footGap()`, `measure()`, `foot.y`). The map's insects were placed from `innerHeight - 158`, which left out the phone's bottom inset. They are now placed from the note's real top edge, measured when the foot changes size, the window does, or the note's words do. The meadow's grid takes the inset off too. Long insect names shrink a little sooner, to clear the sound button.

**2. The season line** (`ride()`, `ribbon()`, `line`, `grab`, `scrub`, `letgo`; `#at`, `#when`). The date and the play button ride above the handle; the line has the full width; months are written `Mar` to `Feb`, this month bolder.
- **Drag** (touch, from anywhere on the line, or on the date itself): relative, like a video's. The handle moves from where it is and never jumps to the finger. Gain is `clamp(.3 + 2.6 * speed in px/ms, .3, 1)`: slow is day by day, quick keeps up with the finger.
- **Tap** (under 4 px of movement, under 500 ms): glides to that day (`hands.to`). Within 12 px of the orange mark it goes to today exactly.
- **Mouse**: press and drag put the handle under the pointer, as before.
- **Arrow keys**: a day. Page Up and Page Down: a week. Unchanged.
- **"today"** sits over its own mark, steps aside for the date, and glides there. Any touch, and Play, stops a glide.
- **One insect open or followed**: the same, with that insect's own curve. Only a real drag ticks off "Drag the line to live its year".
- **Radar evening**: the same gestures over that evening, holding it still. The clock rides on the handle, there is no "today", a tap jumps instead of gliding, and an arrow key is one sweep.
- **With meadow pages**: the date and "today" stop short of `1 of 6`.
- **Phone held sideways** (760 px or wider, 560 px or lower): the date stays at the left with "today" beside it, because the note shares its row. On a desktop the note has its own row.

**3. The bee's landing, and the moths'** (engine: see `exo-landing.diff` in `fresh-look-2026-12/exo-from-build/`, against v3.2.1).
- `jointed.js`: a leg may have `grip` (where its ankle goes on a fingertip, and which way the foot then lies); `clasp()` finds the joints between. Wings fold sooner. Standing, it pumps its abdomen more, moves its antennae more, and every few seconds washes them with its forelegs, as bees do.
- `exo.js`: an animal on jointed legs comes in 15 above the finger and lets itself down. Moths used their bark-resting pose on a finger, which showed only their back; there they now use `HAND`, facing you, 8% smaller so a luna's wings stay on a phone's screen when it lands near the middle.
- `families.json`, bumblebee: `grip`, `ground`, `pose.perch`, `pose.footZ`. The grip is posed by eye, not measured.

## 23 December, later still: Exo v3.2.1, all 53 insects rechecked
- `exo/` is the v3.2.1 bundle, unpatched. `exo-over.diff` and `FLAT` are gone; `pass: false` in `index.json` still keeps an insect a drawing.
- `join.js`: `SIZE` measured again for all 53, and new `LOW`: how far below the resting point each body lies, so small butterflies no longer jump up as they wake. Both were measured with `sway` = `SIZE[0] / SIZE[i]`. Measure again if the bundle's wings change.
- **"Is it accurate?"** under More (`#c-proof`, `#proof`, `body3d.proof`): the specimen, the living photos it was checked against, what is sourced, estimated and simplified, from `evidence.json`.
- `species.js`: the flat luna is yellow-green, like the living one.

## 23 December, later: one label, what, where, when (Neev: "extremely cohesive, and not just glued together")

Every screen is a specimen label with its blanks filled in. The rules, for anything added later:
1. **Three blanks: what, where, when.** Header line 1 is the insect (`#w-what`), line 2 the place (`#w-where`), the foot is the date. Tap one to change it. There are no other menus. Changing one keeps the other two.
2. **One movement:** closer (tap, pinch in) and farther (arrow, pinch out). `back()` undoes one step at every level.
3. **One note** at the foot (`#tip`, or `#card` for an open insect): the one thing worth knowing here, with at most one or two actions.
4. Pencil is expected, ink is photographed. At night the map's ink is lamplight.
5. Day and night is the sun, always top right, and it holds across levels.
6. Two affordances: a dashed line is a blank to fill, an outlined pill is an action. No links in running text.

- `index.html`: header, foot and sheets rebuilt. Gone: `#b-find`, `#b-mine`, `#b-about`, `#unfollow`, `#hint`, `#sub`, `#c-x`, `#c-map`, `#c-name`.
- `words()` writes the label, `tip()` the note. `tip()` rebuilds its buttons only when its text key changes.
- `choose(s)` is the only way an insect is picked: on the map it is followed, in a meadow it opens. `go(x, z)` keeps an open or followed insect. `follow(s)` from a portrait keeps it on the map.
- **What** (`openWhat`): the picker and the journal are one sheet. Yours first, then what is out now, then the rest. Drawings are made only as they scroll into view.
- **Where**: whole Midwest, near me (asked on tap, used only on the phone), somewhere still in pencil, where a guess came true, towns.
- **"Near you today"** is `picks()`: in a meadow, one easy insect, one harder, one never recorded there.
- **Followed insect**: the note says where it is likeliest on that day ("Go there"), or when it is out ("See it then"). The card's More says when it is at its best here.
- **Night map**: `uNight` now applies to the map; `uOnly` -2 shows night insects only; `nightShift()` is their wash; the season line counts night insects only.
- **Night radar** (`nights.js`, new; `data/radar/*.json`, 1.4 MB, fetched the first time the map turns to night): three evenings glow on the night map. Opening one turns the label to "Mayflies, near La Crosse, WI" and the line to that evening. Play, drag and arrow work as everywhere. Replaces the radar panel and `?radar=` pages; old links can call `Nights.show`.
- Phones shorter than 770 px (Safari with its bars) get two insects on the map instead of three. Landscape and desktop put the note on the date's line.
- `join.js`: skips species with `pass: false` in `index.json`, and until that arrives the four in `FLAT`.

## 23 December: the open insect is the 3D one (Neev asked: no link to Exo)

There is no way in to find. Opening an insect lays Exo over its drawing, see-through, in the same place and at the same size, and it comes alive there with its card, season line and meadow still on screen.

- `app.js`: `handOver()` and the `hatch:creature` event are gone. New: `whereOn(b)` (an insect's place and length on the screen), `back()` (one step back), `deep()`. If a page sets `window.body3d`, `frame()` calls it each time; `tick()` runs the meadow at half speed while an insect is alive and rests it while `body3d.deep`. `words()` titles the page with the insect's name while deep. Tapping the open insect in the meadow's own canvas no longer does anything: Exo's canvas is above it.
- `join.js` is rewritten around `body3d(dt)`: fetch, in, up, down, out. `wanted()` says which insect should have a body: not an egg or caterpillar, not in winter, not without a species folder. Exo's host sits after `#tags` at z-index 0, so the card, header and dock stay on top.
- Touch: drag turns it, a tap on it or a pinch goes down to the scales, holding still calls it. Pinching out past its resting size moves the meadow's camera with the same two fingers (`onOut` calls `reach` and `settle`). A tap beside it closes it, or opens the insect tapped.
- `index.html`: `body.deep` blurs the meadow and hides the card, dock and right-hand buttons.
- The season line inks and pencils the living insect as it is dragged (`exo.S.seen = inked(b.s)`).
- A failed download leaves the drawing in place and tries again after 5 seconds. No message.
- Exo needs `mount({ over: true })`: a patch on Exo v3.1, `exo-over.diff` beside this file in the shared folder.
- "Photographed twice", not "2 times".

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
