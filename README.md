# Hatch

**When will luna moths fly near you?** Hatch is a map of the US Midwest that forecasts when the luna moth comes out each spring, built from 11 years of public sightings and daily temperatures, and checked against years it never saw. The **Living Atlas** now does the same job for about 1,900 insects at once.

**Try it: [neevliberman.github.io/hatch](https://neevliberman.github.io/hatch/)** (works on phones too).

The home page is a field journal in pencil and ink: tap your town, and see which insects should be out there today (pencil) and which people have photographed lately (ink). It lives in `index.html` and `src/journal/`. **The forecast map** described below is one tap away, at [forecast.html](https://neevliberman.github.io/hatch/forecast.html) (`src/main.ts`): the nightly forecast, all 1,945 Atlas species and the radar replays. Links made to it at its old address still open it.

**[Before you mow or burn a prairie](https://neevliberman.github.io/hatch/prairie.html)** (`prairie.html`, `src/prairie/`) is a prairie cut open, with 20 kinds of insects in it. Pick a day, and it says which of them a mower or a fire would catch, and which weeks cost least. The rule is in `rules.ts`, the dates and their sources in `cast.ts`.

TypeScript, deck.gl (WebGL) and Python. Tested in Chrome, Firefox and Safari engines and on phone sizes on every pull request.

![A season of luna moths sweeping north across the Midwest, from mid-May to mid-July](docs/media/season.gif)

*Hexagons are the forecast, dots are real moths people photographed. Spring warmth sweeps north from Illinois and Ohio to Minnesota, and the moths follow.*

**Live season (new).** From 2 March 2027 a nightly GitHub Action (`.github/workflows/live-forecast.yml`) rebuilds this season's forecast for every species (luna moth, firefly, Japanese beetle, each on its own frozen fits; one list in `pipeline/live/registry.py`) from real weather so far + a 7-day forecast + past years' weather run forward, and the map's **live** season shows it with a mark on the last day of real weather, this year's sightings and an "as of" badge that turns amber if the data goes stale. Until then the live season shows a 2026 dry run (`pipeline/live/DRYRUN_2026.md`). How it works: `pipeline/live/README.md`.

**Live scorecard.** Each night's forecast is archived and graded strip by strip once that strip's first wave is over and its sightings have settled for 14 days, against the usual calendar date (`pipeline/live/scorecard.py`). Rehearsed on 2026 with forecasts rebuilt as they would have stood each Monday morning: luna **5.6 days off on average against 8.2 for the calendar**, over 5 strips, with the far south the big miss; firefly 3.2 against 4.8 (3 strips); Japanese beetle 3.5 against 2.4, worse than the calendar (5 strips) ([SCORECARD_2026.md](pipeline/live/SCORECARD_2026.md)). The app shows it in "How sure?".

## New since the first release

- **Living Atlas: any of ~1,950 insects on the map.** One small neural network, trained on about 2.9 million iNaturalist insect photos (2015 to 2024), learns where and when each species shows up. It takes a place, a day and how far ahead of normal the spring is running, and returns the species' expected share of insect photos there. It runs in your browser on the GPU (CPU fallback). Gate, written before training ([FROZEN_ATLAS.md](pipeline/atlas/FROZEN_ATLAS.md)): **GO**. It beats each species' own calendar for 95% of species in 2025 (94% in 2026) and for about 58% in two states it never saw. Luna lands 4.5 days off against the dedicated model's 4.3, from a network that also does 1,900 other species. First computed it was a no-go by 0.3 days; a review found the code counting different records than the rule said, and both numbers are in [RESULT.md](pipeline/atlas/RESULT.md).
- **A tree of life for a picker.** Species are chosen from a radial family tree (Open Tree of Life's branching) that you can pinch, drag and tap, or from a search box. Species in season glow on the rim, and a 2026 "surprises" strip lists species showing up earlier or later than expected.
- **Expected vs seen, coming out near you, warm the spring.** Each species compares what the network expected in 2026 with what people actually photographed; one line says when it is due at the place you saved; and a ±3 °F slider reruns the species' season on a warmer or cooler spring (most seasons move about 3 to 6 days).
- **A watch list.** The star in the species sheet watches the species on the map (up to 12, kept in this browser only); a "Watching" row in the same sheet shows each with "out now" or "out in N days", from your saved place for the species on screen and from its typical Midwest season otherwise.
- **Real photo dots.** Every Atlas species gets its sightings as photo dots with the observer's credit.
- **Hatch Night.** Open a radar replay and press **Night**: the radar echo glows on a dark sky and about 18,000 simulated insects drift on that evening's wind (ERA5 at 100 m), with short tails and a wind readout. They show where the radar saw echo and which way the air went. They are not counts and not animals ([pipeline/radar](pipeline/radar/README.md)). A third replay, Quad Cities, 23 June 2012, joins La Crosse and Lake Erie.
- **Opening and trackers.** The season plays itself on a first visit. Monarch and red admiral are sightings-only migration trackers. Moths get a night-activity line from the weather ([pipeline/activity](pipeline/activity/README.md)).
- **Forecast front and honest labels.** The forecast front shows its track record and is marked experimental where it is.
- **Warming and drift.** A vs-typical-year line, plus an "Are springs warming?" card ([pipeline/league](pipeline/league/README.md)).
- **The league.** Challenger models forecast every night from the bench, sealed and dated, and take the map only between seasons by a rule written beforehand. Soil temperature and phenology-network data did not help, and that is recorded too.
- **South.** A nightly Christmas beetle forecast for the Australian spring, as a shadow track ([pipeline/south](pipeline/south/SOUTH_2026.md)).
- **Dark mode**, a live-season hex split, and a CI that now checks accessibility, cut-off text and share links across every species, in both themes.
- **Exo.** 101 insects and three caterpillars as pen-and-ink bodies in 3D. Each is checked against photos of living ones, sits where its kind sits, and has a sheet that says what is sourced and what is estimated.

![The species picker: a radial tree of life of every Atlas insect, with the Midwest forecast behind it](docs/media/atlas-tree-picker.jpg)

*The tree-of-life picker: tap a branch to zoom in, a tip to put that insect on the map.*

![Hatch Night: simulated insects drifting over the La Crosse radar echo on 20 July 2014](docs/media/hatch-night.jpg)

*Hatch Night over the La Crosse mayfly hatch, 20 July 2014: radar echo as glow, simulated insects on the evening's wind.*

![The Atlas's expected share of luna moth photos on four dates in 2025, a year it never saw: lower Midwest in May, north in June, quiet in July, a late-summer wave in August](docs/media/atlas-luna-2025.jpg)

*The Atlas's expected share of insect photos that are luna moths, 15 May to 15 Aug 2025, a year it never saw.*

## What you can do with it

- **Press play** and watch a season: the forecast wave (hexagons) and the real sightings (dots) move north together.
- **Pick a year** from 2015 to 2025, or "all years" pooled into one typical season.
- **Pick a species** from the search box or tree of life by the title (any Atlas insect; the three below also have dedicated models): the luna moth, the common eastern firefly or the Japanese beetle (an invasive beetle, so knowing when it comes out lets gardeners hand-pick the first ones instead of spraying). The firefly and the beetle are exploratory first tries with luna's model: leave-one-year-out, the beetle's forecast is 2.9 days off against 3.8 for its usual date ([pipeline/species](pipeline/species/README.md)), the firefly's 3.7 against 5.4 ([pipeline/firefly](pipeline/firefly/README.md)). Each one's data loads only when picked. The monarch and red admiral are trackers, not forecasts: where they have been seen this spring, since migrants arrive from the south rather than emerge with warmth ([pipeline/front](pipeline/front/README.md)).
- **Hover or tap a hexagon** for its forecast: when the first moths show up and the busiest days.
- **Tap a dot** to see that sighting and open the original photo on iNaturalist.
- **My area** jumps to the forecast where you are (location stays in your browser). **Share** copies (or, on phones, shares) a link to the same place, season and day.
- **Install it:** on a phone, *Share → Add to Home Screen* (iPhone) or *Install app* (Android) puts a hand-drawn moth on your home screen. After one visit it opens with no signal too.
- **Mayfly hatches on radar** (in About): replays of evenings when a National Weather Service radar saw a cloud of mayflies come off the water: the Mississippi at La Crosse, Wisconsin (20 July 2014) and western Lake Erie on the Cleveland radar (26 June 2019). Their frames load only when one is opened ([pipeline/radar](pipeline/radar/README.md)).
- **"How sure?"** is always on screen and opens the honest version: how far off the forecast is, and what it can't do yet.

| Desktop | Phone |
|---|---|
| <img src="docs/media/about-panel.png" alt="Desktop: the map with a sighting card open and the About panel explaining the model with hand-drawn sketches" width="560"> | <img src="docs/media/phone.png" alt="Phone: the whole Midwest map, legend and time controls in portrait" width="200"> |

## How the forecast works

**Picture a bank account for warmth.**

1. All winter the moth waits as a cocoon in fallen leaves.
2. From 1 March, every day warmer than 10 °C (50 °F) pays into the account. Hotter days pay more. Biologists call this unit a **degree-day**.
3. Each moth has its own savings target. When its balance reaches the target, it comes out. Half of them are out by about 210 to 220 degree-days, with a long tail of late ones.
4. An adult flies for about a week, and people log moths unevenly (more on weekends and during National Moth Week). So the map forecasts when *sightings* should happen, which is exactly what can be checked against real photos.

```mermaid
flowchart LR
  T["Daily temperature<br/>(1 km grid)"] --> B["Warmth bank account<br/>degree-days since 1 March"]
  B --> C["Lopsided curve of<br/>moth savings targets"]
  C --> F["Adults fly ~1 week"]
  E["When people log moths<br/>(weekends, Moth Week)"] --> S
  F --> S["Expected sightings<br/>per hexagon, per day"]
  S --> M["Map colors:<br/>not yet → peak → over"]
```

The curve's shape is learned from the data: the model tries many curve shapes and keeps the one that best explains the real sighting dates (maximum likelihood). A warm spring fills the account early, so moths come early, and the map shows it.

## How good is it

The test is **leave-one-year-out**: to grade the forecast for 2019, the model is fit on the other ten years only, then asked to call 2019's first moths and peak. It is like grading a student on a test they have not seen. The baseline to beat is each area's usual date.

| Way of guessing the date | Average days off (lower is better) |
|---|---|
| The usual calendar date for that area | 7.3 days |
| Hatch's first model (a quick prototype in a notebook) | about 4.0 days |
| **Hatch's current model** | **about 3.9 days** |
| A perfect forecaster, given how noisy the sightings are | about 3.0 days |

- **It cuts the usual date's error from 7.3 to about 3.9 days.** The true gain could be as small as 1 day or as large as 5 (95% confidence interval). Scored on 31 test cases, each one east-west band of the map in one year, across seven states.
- **It ties the first model on accuracy.** The gain over that model is the next point, not fewer days off.
- **It mostly fixed a bias.** An earlier version called the south about 6 days too early and the north 4 days too late. The current model is within about 4 days in every strip, mostly leaning a little late.
- **The rules were written down before scoring** ([FROZEN_P3.md](pipeline/fit/FROZEN_P3.md)), and both runs are reported, including the one that went worse. Full numbers: [pipeline/fit/RESULT.md](pipeline/fit/RESULT.md).

## What it can't do yet

- **It has never forecast a season live.** Every score above is a replay of past years using that year's real temperatures. The first true test is the 2026 season, once its temperature data is published (around mid-2027).
- **Unseen places are shaky.** The model picked in advance failed a test where it learned on Illinois, Indiana and Ohio and guessed Wisconsin and Minnesota (7.4 days off). A simpler version does pass that test (5.1 days), but it was picked after seeing the failure, so it counts as a second look, not proof.
- **Sightings are not moths.** The model sees when people photograph moths, not when moths emerge. It corrects for when people are out looking, but that correction could also soak up real changes in moth numbers.
- **Accuracy is measured for whole latitude strips**, not single hexagons. Zoomed-in hexagons (down to about 6 km) use local temperatures, but nobody has scored them one by one.
- **First wave only.** Lunas have a second summer wave in the south. It is shown as dots, not forecast.

## How it's built

```mermaid
flowchart LR
  subgraph Offline["Python pipeline (run by hand)"]
    I["iNaturalist<br/>confirmed luna sightings"] --> P["Fit the model<br/>leave-one-year-out"]
    D["Daymet<br/>daily 1 km temperatures"] --> P
    P --> J["Forecast files<br/>JSON + small binary tiles"]
  end
  subgraph Web["Static web app"]
    J --> V["TypeScript + Vite build"]
    V --> G["GitHub Pages<br/>auto-deploy on merge"]
  end
  G --> U["Browser<br/>deck.gl WebGL + H3 hexagons"]
  N["National Weather Service"] --> A["Nightly forecast archive<br/>(GitHub Actions)"]
```

- **Front end:** TypeScript, [deck.gl](https://deck.gl/) on WebGL, [H3](https://h3geo.org/) hexagons, Vite. No framework and no map tile server: state outlines are bundled, and lakes, rivers, highways, forests, woods (as little tree marks) and town names come from three small self-hosted files, so the app makes no outside requests. Scrubbing the timeline changes one number on the graphics card (a shader setting) instead of re-sending 3,000 dots, so it stays smooth on phones.
- **Model and data:** Python (NumPy, SciPy, pandas). The fitter is tested by planting known values in a fake Midwest and checking it finds them again.
- **Testing:** every pull request runs Playwright smoke tests (quick checks that the app loads and works) on phone sizes (iPhone and Android, portrait and landscape) and desktop sizes in Chromium, Firefox and WebKit. They fail on any page error, a blank map, a covered or off-screen button, or a broken keyboard path. A first-frames check films the first seconds of load and fails on a stretched or misplaced first map frame, and every pull request also gets a visual review of its screenshots ([CONTRIBUTING.md](CONTRIBUTING.md)). `npm run check` also enforces a size limit: the whole app, in one file, stays under 500 KB compressed.
- **Accessibility:** text meets WCAG 2.1 AA contrast, map marks meet 3:1, everything works by keyboard, and the map has a screen-reader summary.
- **Forecast archive:** the National Weather Service keeps no old forecasts, so a nightly job saves them now for testing future live forecasts.

More detail on the design choices (the layer plug-in contract, the single clock, why hexagons): [docs/engineering.md](docs/engineering.md).

## Run it locally

```
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + dist/
npm run build:single # one self-contained dist-single/index.html (opens with no network)
npm run check        # both builds, bundle budget and all smoke tests
npm run icons        # app icons + favicon PNGs from public/icons/hatch.svg and public/favicon.svg (both drawn by scripts/logo.mjs)
npm run og           # the link-preview card, public/og.png (a real map screenshot)
```

The Python side: `pip install -r notebooks/requirements.txt`, then see [pipeline/fit/README.md](pipeline/fit/README.md) and [pipeline/replay/README.md](pipeline/replay/README.md). [RUNBOOK.md](RUNBOOK.md) covers the screenshot tests and deploys.

## Repo layout

```
src/              the web app (core/ clock and hex grid, layers/ the luna layer and the one-generation layer, map/, ui/)
src/species.ts    the species list behind the species menu; src/species/ each species's words and sketch
pipeline/fit/     the model, its tests and the scored result
pipeline/replay/  builds the forecast files the app reads
pipeline/firefly/ the firefly's data and fit
pipeline/species/ every further species (Japanese beetle so far): one list, one fetch/fit/fine-hex recipe
pipeline/front/   migrant trackers (monarch, red admiral): sightings so far, no forecast
pipeline/basemap/ builds the map detail (lakes, rivers, highways, forests, woods) from public-domain data
pipeline/radar/   radar replays: NEXRAD scans -> public/radar/<event>/ (run by hand, needs Py-ART)
pipeline/atlas/   the Living Atlas: GBIF data, one network for ~1,950 species, gate, export to public/atlas/ (export.py, then dots.py,
                  seen.py, warm.py, spread.py: the time bar's band of usual years, from the dots)
pipeline/league/  challenger models, sealed nightly forecasts, weekly grading
pipeline/south/   Christmas beetle shadow forecast (Australia)
pipeline/activity/ moths-tonight activity line from the weather
pipeline/live/    nightly live forecast -> live/latest.json, every species in registry.py (PRISM + Open-Meteo + Daymet, frozen fits)
.github/workflows/live-forecast.yml  the nightly live job, 2 Mar-7 Oct
notebooks/        the first prototype model (Jupyter notebook)
scripts/          smoke tests, bundle budget, data build helpers
docs/             engineering notes and README media
```

## Data and credits

- **Sightings:** [iNaturalist](https://www.inaturalist.org/taxa/47916-Actias-luna) observers. Only CC0, CC BY and CC BY-NC records are shown or redistributed, so the app's data carries those observers' licenses (non-commercial terms apply). The model also learned from the dates and places of other confirmed records, which are not shipped. Photos are linked, never copied, and every shown record keeps its observation id.
- **Atlas sightings:** [GBIF](https://www.gbif.org/) downloads of iNaturalist research-grade insect records; tree of life from [Open Tree of Life](https://opentreeoflife.github.io/), its group names from [iNaturalist](https://www.inaturalist.org/); wind for Night from the [Open-Meteo](https://open-meteo.com/) ERA5 archive.
- **Temperatures:** [Daymet](https://daymet.ornl.gov/) v4 daily 1 km data, Thornton et al., ORNL DAAC.
- **State outlines, town names and populations:** US Census Bureau (outlines via [us-atlas](https://github.com/topojson/us-atlas)). Public domain.
- **Which flowers each insect visits:** [Global Biotic Interactions](https://www.globalbioticinteractions.org/), Poelen et al. 2014, which gathers records from iNaturalist, Robertson's flower visitors and others.
- **Lakes, rivers, highways, national parks and the land beyond the US:** [Natural Earth](https://www.naturalearthdata.com/). Public domain.
- **National forests:** [US Forest Service](https://data.fs.usda.gov/geodata/edw/datasets.php). Public domain.
- **Woods (deciduous and mixed forest):** [USGS National Land Cover Database 2021](https://www.mrlc.gov/). Public domain.
- **Radar replay:** NOAA NEXRAD Level II data, radar KARX (public domain), read with Py-ART. Mayfly numbers from Stepanian et al. 2020, PNAS 117(6): 2987-2992.
- **Fonts:** Instrument Serif, Atkinson Hyperlegible and Caveat, under the SIL Open Font License.

**License:** the code is [MIT](LICENSE). The data keeps its own terms above. The sighting files (`src/data/luna-replay.json`, `public/firefly-replay.json`, `public/species/*/replay.json`) mix CC0, CC BY and CC BY-NC records, so attribution and non-commercial terms apply to them. The fonts stay under the SIL Open Font License.

## Who made it

Neev Liberman, a mobile front-end engineer with a wet-lab genetics background. Hatch started as a way to put evolutionary biology, real data and an interactive map in one place.
