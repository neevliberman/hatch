// Hatch in pencil and ink. Pencil: what should be out here today. Ink: what people photographed.
//
// The page is one label under a drawing: what, where, when. Every screen is that label filled in; changing one of the three is the only way to go
// anywhere, and leaves the other two as they were. Tapping something drawn is the same as writing it on the label. In is a tap or a
// pinch, out is the arrow or a pinch, one step at a time. The sun turns any screen to night.
//
//   state.ts      what the page shows (day, spot, insect...); everything reads it, only `store.set` changes it
//   rules/        how it behaves, as plain functions with tests: dates, places, zoom, who is out, spacing
//   data/         the files, fetched a piece at a time
//   map/ meadow/  drawing        ui/  words, buttons, the season line        hands.ts  fingers, mouse and wheel
//   ui/tree.ts, ui/guide.ts      two drawings that cover everything: the family tree, and how to search for one insect
//
// This file joins them: it answers taps and pinches by changing the state, and runs the drawing loop.
import './journal.css';
import { hasLife, lifeAt } from './art/life.ts';
import { dark, mix } from './art/pen.ts';
import { pictureOf, shapeOf } from './art/pictures.ts';
import { fetched } from './art/studio.ts';
import { Shelf } from './art/shelf.ts';
import { CAST, type Species } from './art/species.ts';
import { drawSun } from './art/sun.ts';
import { WINTER } from './art/winter.ts';
import { Creature } from './creature/creature.ts';
import { canReplay, clockOf, EVENINGS, hoursOf } from './data/evenings.ts';
import { fromSite, Journal, type Meadow } from './data/journal.ts';
import { guideTo } from './data/guide.ts';
import type { Country } from './data/needs.ts';
import { Nightly, type Scorecard } from './data/nightly.ts';
import { atRisk, HOW_SURE, isInSeason, sayAreas } from './data/risk.ts';
import { TOWNS } from './data/towns.ts';
import { cameraMatrix } from './gl/gl.ts';
import { noiseTexture } from './gl/noise.ts';
import { type Hands, listen } from './hands.ts';
import { Kept } from './kept.ts';
import { DotLayer } from './map/dots.ts';
import { type BaseMap, Ground } from './map/ground.ts';
import { type Air, sayAir, Weather } from './data/weather.ts';
import { type Night, Nights } from './map/nights.ts';
import { PenLines } from './map/pen.ts';
import { Sheets } from './map/sheets.ts';
import { Sky } from './map/sky.ts';
import { bestHere } from './meadow/best.ts';
import { Beds } from './meadow/beds.ts';
import type { Insect } from './meadow/insect.ts';
import { Landscape } from './meadow/landscape.ts';
import { YOUNG } from './meadow/life.ts';
import { Outdoors } from './meadow/outdoors.ts';
import { Painter } from './meadow/painter.ts';
import { Parade } from './meadow/parade.ts';
import { Perch } from './meadow/perch.ts';
import { Garden } from './meadow/plants.ts';
import { Scene } from './meadow/scene.ts';
import { lay } from './rules/fronts.ts';
import { answer, type Around, FEW, firstNeed, inUse, looksOn, meals, needsOf, useOn } from './rules/needs.ts';
import { matesOf, matesTitle } from './rules/mates.ts';
import { darkness, isMorning, keepYear, sunHeight } from './rules/hour.ts';
import { clamp, ease, follow, lerp } from './rules/maths.ts';
import { bestDay, isOut } from './rules/meadow.ts';
import { leanIn, news, type Plan, runOn, stay, townOf } from './rules/opening.ts';
import { low, moonPhase, skySeed, snowOn } from './rules/outdoors.ts';
import { anyDay, busyness, COLD, dateOf, dayFromIso, FIRST_DAY, LAST_DAY, pigment, todayIs, isoOf } from './rules/season.ts';
import { between, clampToMap, latOf, lngOf, nearest, placeName, type Point, xOf, zOf } from './rules/space.ts';
import { nextUp } from './rules/waiting.ts';
import { calledOn, firstWings } from './rules/winter.ts';
import { nearIn } from './rules/beds.ts';
import { captionRoom, fitDistance, FOV, homeOn, type Level, phase, portraitDistance, pose, R_MEADOW, R_MIN_MAP, R_TILT, restAt, roomForMates, S, type Screen, unitsPerPixel, zoomFocus } from './rules/zoom.ts';
import { singersHere } from './sound/singers.ts';
import { fromLink, levelOf, makeStore, PLAIN, slugOf, type State, toLink } from './state.ts';
import { Areas } from './ui/areas.ts';
import { fillCard } from './ui/card.ts';
import { $, say, TAP } from './ui/dom.ts';
import { Ear } from './ui/ear.ts';
import type { SearchGuide } from './ui/guide.ts';
import { sayWhatWasFound, searchesOf } from './ui/searches.ts';
import { InsectLabels, PlantLabels, TownLabels } from './ui/labels.ts';
import { setLabel } from './ui/label.ts';
import { Lines, type Shown } from './ui/lines.ts';
import { Mates } from './ui/mates.ts';
import { openDrawn, openProof } from './ui/proof.ts';
import { Sundial } from './ui/sundial.ts';
import { byWeek, cssColour, Ribbon, type Season } from './ui/ribbon.ts';
import { Glows, Rings } from './ui/rings.ts';
import { closeSheet, openMissing, wireSheets } from './ui/sheets.ts';
import { type Act, setTip, type Tip } from './ui/tip.ts';
import type { Tree } from './ui/tree.ts';
import { Fronts, sayWaiting, type Waited, Waits } from './ui/waits.ts';
import { openWhat } from './ui/what.ts';
import type { View } from './view.ts';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const slugs = CAST.map((s) => slugOf(s.name));
/** Closer than this, the way down to a meadow is as good as over. */
const DOWN = 0.42;
/** The color of the map's ink by night, 0-1. */
const LAMP = [0.765, 0.604, 0.298] as const;

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  // The graphics card can be taken away (a phone that slept). The link holds the whole state, so starting again loses nothing.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    canvas.addEventListener('webglcontextrestored', () => location.reload());
  });
  // Leaving: hand the graphics memory back at once. The browser may keep the page for its Back button, pictures and all, and a phone
  // has room for few of those. If it is brought back, it starts again from its link.
  let left = false;
  let dropCreature = () => {};
  addEventListener('pagehide', () => {
    left = true;
    dropCreature();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  });
  addEventListener('pageshow', () => left && location.reload());
  const [journal, base] = await Promise.all([
    Journal.open(fromSite),
    fromSite('base.json').then((b) => JSON.parse(new TextDecoder().decode(b)) as BaseMap),
    Promise.race([document.fonts.load("16px 'Instrument Serif'"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}),
  ]);
  const { meta } = journal;
  keepYear(meta.year);

  // ---- the page's one state ----
  const linked = fromLink(location.search, slugs);
  if (linked.spot) linked.spot = journal.landing(linked.spot.x, linked.spot.z);
  const today = todayIs();
  const kept = new Kept();
  /** The opening, for a visitor who comes for nothing in particular; any touch ends it. `run`: the day the year started running on to
   *  today, down in the meadow. */
  let intro: (Plan & { t: number; down: boolean; run: number | null }) | null = null;
  /** The day of the last visit, until the note has said what is new. */
  let since: number | null = null;
  const plain = !Object.keys(linked).length;
  const store = makeStore({ ...PLAIN, day: today, spot: null, leaf: 0, ...linked });

  // ---- drawing ----
  const noise = noiseTexture(gl);
  const shelf = new Shelf(gl, CAST);
  const sky = new Sky(gl, noise);
  const ground = new Ground(gl, noise, base, journal.cells);
  const sheets = new Sheets(gl, still);
  const pen = new PenLines(gl, base);
  const dots = new DotLayer(gl, CAST, meta.box);
  const nights = new Nights(gl, noise);
  const painter = new Painter(gl, noise, shelf);
  const outdoors = new Outdoors(gl, still);
  const landscape = new Landscape(gl, noise, still);
  const beds = new Beds(gl, CAST, still);
  const scene = new Scene(CAST, { painter, garden: new Garden(gl, still), perch: new Perch(gl), outdoors, land: landscape, beds }, meta.lately, still, (s, spot) => kept.mine(CAST[s]!.i, spot, meta.near) !== undefined, () => (changed = true));
  const parade = new Parade(CAST, shelf, journal.regional, meta.days, still, trail);
  const towns = new TownLabels(base.cities);
  const names = new InsectLabels(CAST, (s) => store.set({ insect: s }));
  const plantNames = new PlantLabels();
  const rings = new Rings(journal.found, CAST, reveal);
  const areas = new Areas(TOWNS, () => {
    how = false;
    changed = true;
  });
  const glows = new Glows((n) => watchEvening(n));
  let nightly: Nightly | null = null;
  let score: Scorecard | null = null;
  /** This year's forecast, asked for by the first insect that has one; from March to October there is something in it. */
  let asking: Promise<Nightly | null> | null = null;
  const tonight = (): Promise<Nightly | null> => {
    const now = new Date();
    if (now.getMonth() < 2 || now.getMonth() > 9) return Promise.resolve(null);
    const get = async (name: string): Promise<unknown> => {
      const r = await fetch(`live/${name}.json`, { cache: 'no-cache', signal: AbortSignal.timeout?.(8000) });
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    };
    return (asking ??= get('latest').then(
      (file) => {
        const f = new Nightly(file, journal.cells.length);
        if (!f.speaks(now)) return null;
        void get('scorecard').then((card) => (score = card as Scorecard)).catch(() => {});
        return (nightly = f);
      },
    ).catch(() => (asking = null))); // average dates will do, and the next insect asks again
  };
  const fronts = new Fronts(CAST, journal, lay(journal.cells), tonight, () => (changed = true));
  const lines = new Lines(fronts.grid);
  const waits = new Waits(CAST, fronts, (day) => dateOf(meta.year, day), trail);
  const mates = new Mates(CAST, still, (s) => {
    store.set({ mates: false });
    choose(s);
  });
  let tree: Tree | null = null; // both fetched when first wanted
  let guide: SearchGuide | null = null;
  const creature = new Creature({
    place: (b, look) => ({ ...scene.onScreen(b.now.x, b.now.y, b.now.z, v), length: ((look === 'itself' ? b.length : b.frame * YOUNG) * S) / unitsPerPixel(screen, R) }),
    inked: (b) => scene.inked(b.s, store.get().day),
    under: (b, look) => (look === 'itself' && !store.get().mates ? scene.siteOf(b, store.get().day, v) : null),
    plant: () => scene.shown,
    doing: (b) => (scene.life.look ?? 'itself') === 'itself' ? scene.doing(b, store.get().day) : null,
    here: (b) => scene.insects.includes(b),
    close(wheel) {
      if (wheel) ears.deaf();
      store.set({ insect: null });
    },
    tap: (x, y) => tapMeadow(x, y, true),
    hint: () => (changed = true),
    company: () => mates.near,
    pinchOut(share, x, y, done) {
      if (!pinch) {
        hands.pinchStart();
        lent = true;
      }
      hands.pinch({ ratio: 1 / share, under: groundAt(x, y), x, y });
      if (done) hands.pinchEnd();
    },
    letGo: () => lent && hands.pinchEnd(),
    dived,
  });
  scene.flat = (b) => b.winter || !creature.has(b.s, 'itself');
  dropCreature = () => creature.drop();

  const size = (): Screen => ({ w: innerWidth, h: innerHeight, gap: parseFloat(getComputedStyle($('dock')).paddingBottom) - 6 });
  let screen = size();
  let ratio = Math.min(devicePixelRatio, 2);
  let foot = screen.h - captionRoom(screen); // where the caption starts, from the top of the screen
  let fit = fitDistance(screen);
  let home = homeOn(screen); // where the map's middle rests
  let rest = fit; // where the map's own zoom rests
  let R = linked.spot ? R_MEADOW : fit;
  let focus: Point = home;
  let waking = false;
  let playing: { to: number; speed: number } | null = null;
  let pinch: { from: number; x: number; y: number; began: Level; follow: number | null; under: Point | null } | null = null;
  let anchor: Point | null = null; // the ground that stays in place while the map springs back to its closest
  let lent = false; // its fingers are on the living insect, not on the drawing
  let night = 0;
  let [gold, mist, rain, cloud] = [0, 0, 0, 0]; // the light and the weather of the hour (view.ts)
  let closing: Insect | null = null; // the insect one looks at, or last looked at
  let stands = 0; // the open insect stands tall on its perch (creature.standing)
  let airNow: () => Air | null = () => null;
  let showHour = (): void => {};
  let running = false; // the evening on the label runs by itself
  let aim: Point | null = null; // where the map is moving to, for that evening
  let following = 0;
  let time = 0;
  let way = 0; // which way along the meadow the last step went
  let paintDay = -1;
  let changed = true;
  let held = 0; // until when the paper must not change: a finger is on one of its buttons, which would move away from under it
  let v!: View;

  /** Where the camera is heading: it follows from the level alone. */
  const goal = (): number => {
    const level = levelOf(store.get());
    if (level === 'map') return rest;
    const b = scene.find(store.get().insect);
    return b ? portrait(b) : meadowR();
  };
  /** Where the camera rests in a meadow. */
  const meadowR = () => R_MEADOW * (scene.wintry ? nearIn(screen) : 1);
  const portrait = (b: Insect) => portraitDistance(screen, b.frame, mates.near && roomForMates(shapeOf(b.sp.i)) * ease(0, 1, mates.near));
  /** Where the icons over the drawing start, pixels. */
  const icons = () => $('sun').getBoundingClientRect().top;
  /** The open meadow, if it is the one asked for: while the next one loads, the last is still on screen. */
  const meadow = () => (scene.open && scene.open.spot === store.get().spot ? scene.open : null);
  /** The evening on the label, once it is here. */
  const evening = (): Night | null => nights.find(store.get().evening);

  // ---- messages ----
  let hush: ReturnType<typeof setTimeout>;
  /** A passing message takes the place of the fact in the caption for a moment. */
  const tell = (text: string) => {
    clearTimeout(hush);
    $('say').textContent = text;
    $('dock').classList.toggle('saying', text !== '');
    if (text) hush = setTimeout(tell, 3600, '');
  };

  // ---- the opening ----
  /** The evening a first visit stops at: the height of firefly season there or, where none are expected, of its likeliest night insect. */
  const eveningAt = (place: Pick<Meadow, 'share'>): Pick<Plan, 'best' | 'fire'> => {
    const height = (fits: (sp: Species) => boolean) => {
      let [best, most] = [0, 0];
      CAST.forEach((sp, s) => {
        const day = fits(sp) && bestHere(journal, CAST, place, s);
        if (day && place.share(s, day) > most) [best, most] = [day, place.share(s, day)];
      });
      return best;
    };
    const fire = height((sp) => Boolean(sp.n) && sp.name.includes('Firefly'));
    return { best: fire || height((sp) => Boolean(sp.n)) || 196, fire: fire > 0 };
  };
  /** The visitor's own place; until they have been somewhere, a town in their time zone. */
  const ownPlace = (): { at: Point; guessed: boolean } => {
    const own = kept.home && journal.landing(kept.home.x, kept.home.z);
    if (own) return { at: own, guessed: kept.guessed };
    const town = TOWNS.find(([name]) => name === townOf(Intl.DateTimeFormat().resolvedOptions().timeZone))!;
    return { at: journal.landing(xOf(town[1]), zOf(town[2]))!, guessed: true };
  };
  /** Decide where the visitor starts, and which opening plays. `again`: they asked for the full one. */
  function setOut(again = false): void {
    const away = kept.visit();
    const back = away !== null && !again;
    if (back && away >= 3 && new Date() < new Date(meta.year + 1, 2, 1)) since = Math.max(FIRST_DAY, today - away);
    const { at, guessed } = ownPlace();
    if (still) return land(at.x, at.z, null, guessed);
    const plan = (intro = { back, at, guessed, from: since ?? today, ...eveningAt({ share: journal.regional }), t: 0, down: false, run: null });
    store.set({ day: back ? plan.from : FIRST_DAY });
    // better known once the place itself is here, if that is in time
    journal.meadow(at).then((place) => intro === plan && !plan.down && !leanIn(plan.t, plan).going && Object.assign(plan, eveningAt(place)), () => {});
  }
  /** One step of it. `clock`: the seconds that really passed. Answers how far the pen has got. */
  function openOn(clock: number): number {
    const v = intro!;
    v.t += clock;
    if (!v.down) {
      const o = leanIn(v.t, v);
      R = rest = fit * lerp(1, 0.66, o.closer);
      focus = between(home, v.at, o.closer * 0.75);
      store.set({ day: o.day });
      if (o.done) {
        rest = fit;
        v.down = true;
        v.t = 0;
        land(v.at.x, v.at.z, null, v.guessed);
        store.set({ night: !v.back });
      }
      return o.drawn;
    }
    if (!store.get().spot) arrive(); // back up already
    else if (store.get().insect !== null) {
      // an insect of that evening: the evening stays
      intro = null;
      changed = true;
      save();
    } else if (v.run !== null) {
      const o = runOn(v.t, v.run, today);
      store.set({ day: o.day });
      if (o.done) arrive();
    } else if (!meadow() || R > DOWN) v.t = 0;
    else if (v.t === clock) changed = true; // down: the note may say so
    else if (v.t > stay(v)) {
      v.t = 0;
      v.run = store.get().day;
      if (!v.back) scene.dismiss(); // the land goes through the seasons by itself, and today's insects come at the end
      store.set({ night: false });
    }
    return 1;
  }
  /** End it, wherever it was: today, by day, on the finished map or in the meadow. */
  function arrive(): void {
    if (!intro) return;
    const { down } = intro;
    intro = null;
    if (!down) {
      R = rest = fit;
      focus = home;
    }
    store.set({ day: today, night: false });
    showHour(); // the sun can be dragged now
    changed = true;
    save();
  }
  /** Enough of it: straight to where it was going. */
  function skip(): void {
    const v = intro;
    arrive();
    if (v && !v.down) land(v.at.x, v.at.z, null, v.guessed);
  }
  // Any touch or key ends it, and does nothing else on the drawing: the finger meant "enough". But an insect of the evening opens.
  let skipTap = false;
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary) skipTap = false; // a second finger belongs to the same touch
      if (!intro) {
        if (since !== null) changed = true;
        since = null;
        return;
      }
      const drawing = e.target === canvas;
      if (intro.down && intro.run === null && (drawing ? scene.under(e.clientX, e.clientY, v) : $('tags').contains(e.target as Node))) return;
      skipTap = drawing;
      if (drawing) skip();
      else arrive();
    },
    true,
  );
  document.addEventListener('pointerup', () => setTimeout(() => (skipTap = false))); // after that tap itself
  document.addEventListener(
    'keydown',
    (e) => {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      if (!intro) {
        if (since !== null) changed = true;
        since = null;
      } else if (e.target === document.body && e.key !== 'Tab') skip();
      else arrive();
    },
    true,
  );
  $('dock').addEventListener('pointerdown', (e) => (held = (e.target as Element).closest('button, a') ? performance.now() + 800 : 0));
  document.addEventListener('pointerup', () => (held = Math.min(held, performance.now() + 60))); // its click comes a little later
  document.addEventListener('pointercancel', () => (held = 0));
  document.addEventListener('click', () => (held = 0), true);
  // a screen reader presses buttons without a finger or a key
  document.addEventListener('click', (e) => e.target !== canvas && !$('tags').contains(e.target as Node) && arrive(), true);
  addEventListener(
    'wheel',
    () => {
      if (!intro) return;
      skip();
      ears.deaf(); // the rest of this turn is not a zoom
    },
    { capture: true, passive: true },
  );

  // ---- going places ----
  const play = (to = LAST_DAY, speed = 16) => {
    gliding = null;
    playing = { to, speed };
    showPlaying();
  };
  const pause = () => {
    playing = null;
    showPlaying();
    save();
  };
  /** The visitor takes the season into their own hands: whatever was moving it stops. */
  const takeOver = () => {
    revealing = null;
    gliding = null;
    if (playing) pause();
  };
  /** The season runs to a day by itself, in half a second. */
  let gliding: number | null = null;
  const glide = (day: number) => {
    takeOver();
    if (still) store.set({ day });
    else gliding = day;
  };
  const showPlaying = () => {
    const one = store.get().evening !== null;
    const on = one ? running : playing !== null;
    $('play').classList.toggle('on', on);
    $('play').setAttribute('aria-label', on ? 'Pause' : one ? 'Play the evening' : 'Play the season');
  };
  /** The insect that comes along to another place; not into a meadow that is about what it needs, where it has its own part. */
  const onLabel = (): number | null => {
    const { insect, follow, needs } = store.get();
    return needs === null ? (insect ?? follow) : null;
  };
  let sought: number | null = null; // to be found in the meadow that is on its way
  /** Go to a place. The insect on the label stays on it, unless another is named. */
  const land = (x: number, z: number, insect = onLabel(), guessed = false) => {
    const spot = journal.landing(x, z);
    if (!spot) return tell('Hatch covers seven Midwest states.');
    kept.home = spot;
    kept.guessed = guessed;
    sought = insect;
    if (store.get().spot) R = Math.max(R, 0.9); // from one meadow to the next: up a little, and down
    store.set({ spot, insect, leaf: 0, tree: null, mates: false });
    record(); // at once: Back must undo it from the first moment
  };
  /** One insect's own map. */
  function trail(s: number): void {
    takeOver();
    rest = fit;
    if (document.activeElement?.classList.contains('beside')) $('w-what').focus({ preventScroll: true }); // the name just pressed goes away
    if (s === store.get().follow) wantMap(s); // asked for again: perhaps it failed before
    store.set({ follow: s, tree: null, ...(store.get().day < COLD ? { night: Boolean(CAST[s]!.n) } : {}) });
  }
  let everywhere: { s: number; share: (cell: number, day: number) => number } | null = null;
  /** Fetch the insect's map, unless it is the one on show. */
  const wantMap = (s: number) => {
    if (everywhere?.s === s) return;
    fronts.load(s).then(
      ({ share }) => {
        if (store.get().follow !== s) return; // another insect by now
        everywhere = { s, share };
        changed = true;
      },
      () => store.get().follow === s && tell('That map did not load. Check your connection and choose it again.'),
    );
  };
  // ---- "Could it live here?" ----
  /** where the plants of the insect on the label were photographed, once it is asked for */
  let country: { s: number; map: Country } | null = null;
  let table: { spot: Point; s: number; near: Around } | null = null; // the same around the open meadow
  let fromCard = false; // it was asked in this meadow, so the arrow leads back to the insect
  const wantCountry = (s: number): void => {
    if (country?.s === s) return;
    const n = needsOf(CAST[s]!.i)!;
    journal.needs(s, n).then(
      (map) => {
        if (store.get().needs !== s) return;
        const { one, two } = map.pictures();
        ground.lay(map.across, one, two, n.plants.map((p) => p.colour));
        country = { s, map };
        changed = true;
      },
      () => {
        if (store.get().needs !== s) return;
        store.set({ needs: null });
        tell('That did not load. Check your connection and try again.');
      },
    );
  };
  /** What was photographed around this meadow, for the insect it is about. */
  const aroundHere = (): Around | null => {
    const { needs: s, spot } = store.get();
    if (s === null || !spot || country?.s !== s) return null;
    if (table?.spot !== spot || table.s !== s) table = { spot, s, near: country.map.around(spot) };
    return table.near;
  };
  /** Show what an insect needs, here or across the map. */
  const askNeeds = (s: number): void => {
    takeOver();
    fromCard = store.get().spot !== null && store.get().needs === null; // a second time, from the Monarch in its own meadow, the arrow goes up
    const n = needsOf(CAST[s]!.i)!;
    const { day } = store.get();
    store.set({ needs: s, insect: null, night: false, hour: null, mates: false, ...(inUse(n, day).length ? {} : { day: n.plants[0]!.nectar[0] + 24 }) });
  };

  /** Find an insect in this meadow. If it is not out on this day, the season goes to its best day here. */
  const seek = (s: number) => {
    const open = meadow();
    takeOver();
    if (!open) {
      // still on its way: openMeadow finishes this
      sought = s;
      return store.set({ insect: s });
    }
    const { day } = store.get();
    const sp = CAST[s]!;
    const peak = open.data.peak[s]!;
    if (day < COLD ? isOut({ s, now: open.data.share(s, day), peak }) : WINTER[sp.name]!.as !== 'away' && peak > 1 / 900) store.set({ insect: s, ...(day < COLD ? { night: Boolean(sp.n) } : {}) });
    else if (atBest(s)) tell(`Moved to ${dateOf(meta.year, store.get().day)}, its peak here.`);
    else {
      store.set({ insect: null });
      tell(`${sp.name} is not expected here.`);
    }
  };
  /** An insect on its best day of the year here. False: it is not expected here on any. */
  const atBest = (s: number): boolean => {
    const open = meadow();
    const day = open && bestHere(journal, CAST, open.data, s);
    if (!day) return false;
    waking = true;
    store.set({ day, night: Boolean(CAST[s]!.n), insect: s });
    waking = false;
    return true;
  };
  /** Write an insect on the label: here if we are in a meadow, across the seven states if we are on the map. null: every insect. */
  const choose = (s: number | null) => {
    if ($<HTMLDialogElement>('sheet').open) closeSheet();
    if (store.get().tree !== null) store.set({ tree: null });
    if (store.get().spot) {
      if (s === null) store.set({ insect: null, needs: null });
      else seek(s);
    } else if (s === null) store.set({ follow: null, needs: null, evening: null, risk: null, waiting: false });
    else trail(s);
  };
  /** Circle the areas worth searching for an at-risk insect, in its season. */
  const search = (k: number) => {
    if ($<HTMLDialogElement>('sheet').open) closeSheet();
    takeOver();
    const o = atRisk()[k]!;
    rest = fit;
    store.set({ ...PLAIN, spot: null, risk: k });
    record();
    if (isInSeason(o, store.get().day)) return;
    const g = guideTo(o.id);
    if (g) return glide(g.best);
    const from = Array.from({ length: COLD - FIRST_DAY }, (_, d) => FIRST_DAY + d).find((d) => isInSeason(o, d));
    if (from) glide(from + 14);
  };
  /** Where the day shown would be written down as: that day, or today if it is still to come. */
  const dayShown = (): Date => {
    const on = new Date();
    on.setDate(on.getDate() - Math.max(0, Math.round(todayIs() - store.get().day)));
    return on;
  };
  /** Down from a circle to the plant to look at there: how to search. */
  const openGuide = async (k: number) => {
    const { risk } = store.get();
    if (risk === null) return;
    const o = atRisk()[risk]!;
    const g = guideTo(o.id);
    if (!g) return;
    try {
      if (!guide) {
        const { SearchGuide } = await import('./ui/guide.ts');
        guide ??= new SearchGuide(kept, {
          still,
          leave: () => store.set({ guide: null, night: false }),
          glide,
          changed: () => (changed = true),
          date: () => {
            const on = dayShown();
            return `${on.getFullYear()}-${String(on.getMonth() + 1).padStart(2, '0')}-${String(on.getDate()).padStart(2, '0')}`;
          },
          say: (iso) => dateOf(Number(iso.slice(0, 4)), dayFromIso(iso)!),
          town: (lng, lat) => placeName(TOWNS, xOf(lng), zOf(lat)),
        });
      }
      await guide.ready(o.id);
    } catch {
      return tell('The search guide did not load. Check your connection.');
    }
    if (store.get().risk !== risk || store.get().guide !== null) return;
    takeOver();
    areas.told = k;
    guide.show(o, k, areas.at(k));
    store.set({ guide: k, ...(g.good(store.get().day) < 0.3 ? { day: g.best } : {}) });
  };
  /** The family tree: the whole of it, or the branch insect `s` sits on, or the one a link names. */
  const openTree = async (s: number | null, key?: string) => {
    if ($<HTMLDialogElement>('sheet').open) closeSheet();
    try {
      if (!tree) {
        const { Tree } = await import('./ui/tree.ts');
        tree ??= new Tree(CAST, { about, pick: choose, moved: () => store.set({ tree: tree!.open }), tell, still });
      }
    } catch {
      store.set({ tree: null });
      return tell('The family tree did not load. Check your connection.');
    }
    arrive();
    takeOver();
    if (key === undefined) tree.show(s);
    else if (store.get().tree === key) tree.sync(tree.has(key) ? key : 'root');
    changed = true;
  };
  /** The insects the visitor waits for, on the map. */
  const openWaiting = () => {
    if ($<HTMLDialogElement>('sheet').open) closeSheet();
    arrive();
    takeOver();
    rest = fit;
    store.set({ ...PLAIN, spot: null, waiting: true });
    record();
  };
  const toggleWait = (s: number) => {
    const { i } = CAST[s]!;
    const yes = !kept.awaited.includes(i);
    kept.wait(i, yes);
    const due = fronts.due(s, ownPlace().at);
    tell(!yes ? 'Removed from your waiting list.' : due ? `On your waiting list. Due around ${dateOf(meta.year, due.at)}.` : due === null ? 'On your waiting list. It is rare near you.' : 'On your waiting list.');
  };
  const waited = (): Waited[] => {
    const { at } = ownPlace();
    return kept.awaited.flatMap((i) => {
      const s = CAST.findIndex((sp) => sp.i === i);
      return s < 0 ? [] : [{ s, due: fronts.due(s, at) }];
    });
  };
  /** The insect the map is about: the one on the label, or the next one waited for. */
  const onMap = (): number | null => {
    const s = store.get();
    return s.follow ?? (s.waiting ? (nextUp(waited().map((o) => ({ s: o.s, due: o.due ?? null })), s.day)?.s ?? null) : null);
  };
  const tops = CAST.map((_, s) => Math.max(...meta.days.map((d) => journal.regional(s, d)), 1e-9));
  /** Is it out on this day: in this meadow, or anywhere in the seven states? */
  const about = (s: number): boolean => {
    const { day } = store.get();
    if (day >= COLD) return false;
    const open = meadow();
    return open ? open.data.share(s, day) > 0.12 * Math.max(open.data.peak[s]!, 1e-6) : journal.regional(s, day) > 0.12 * tops[s]!;
  };
  /** The insects the open one is most often out with, if enough is known here. */
  const company = (s: number): number[] => {
    const open = meadow();
    return open && open.data.peak[s]! > 0 ? matesOf(CAST, s, meta.days, open.data.share, open.data.peak) : [];
  };
  const watchEvening = (n: Night) => {
    takeOver();
    store.set({ evening: n.evening.id, follow: null, night: true });
    $('play').focus({ preventScroll: true }); // what was pressed to get here has gone
  };
  /** A guess that came true: go to its page some days before the photo, and let the season run through that day. */
  let shown = -1;
  let revealing: { spot: Point; day: number; s: number; wait: number } | null = null;
  function reveal(k: number): void {
    const f = journal.found[k]!;
    shown = k;
    takeOver();
    rest = fit;
    store.set({ ...PLAIN, day: still ? f.day : f.day < COLD ? Math.max(FIRST_DAY, f.day - 6) : Math.max(COLD, f.day - 7) });
    land(f.spot.x, f.spot.z, null);
    // what was pressed to get here has gone; the way back up takes its place
    setTimeout(() => document.activeElement === document.body && $('back').focus({ preventScroll: true }), 60);
    const { spot } = store.get();
    if (still || !spot) tell(cheer(f.s));
    else revealing = { spot, day: f.day, s: f.s, wait: 1.3 };
  }
  const cheer = (s: number) => `First record here: ${CAST[s]!.name}, as predicted.`;
  const runReveal = (dt: number) => {
    const v = revealing;
    if (!v) return;
    const s = store.get();
    if (s.spot !== v.spot || s.insect !== null) revealing = null; // the visitor went elsewhere
    else if (v.wait > 0) {
      // once the meadow has settled
      if (meadow() && R < 0.5) v.wait -= dt;
      if (v.wait <= 0) play(v.day < COLD ? Math.min(COLD - 0.5, v.day + 1) : Math.min(LAST_DAY, v.day + 1), 2.4);
    } else if (s.day >= v.day) {
      tell(cheer(v.s));
      revealing = null;
    } else if (!playing) revealing = null;
  };
  const rise = () => {
    rest = fit;
    store.set({ spot: null, follow: store.get().needs });
    record();
  };
  const back = () => {
    const s = store.get();
    if (s.tree !== null && tree) {
      const from = tree.back();
      return from === null ? undefined : choose(from);
    }
    if (entry().meadow && creature.back()) return; // a second quick press is already at the map's entry, and goes there
    if (s.mates) store.set({ mates: false });
    else if (tree?.again(s.insect ?? s.follow)) store.set({ insect: null, follow: null });
    else if (s.insect !== null) store.set({ insect: null });
    else if (s.needs !== null && (fromCard || !s.spot)) store.set({ needs: null, ...(s.spot ? { insect: s.needs } : {}) });
    else if (s.spot) rise();
    else if (s.guide !== null) store.set({ guide: null, night: false });
    else store.set({ evening: null, follow: null, risk: null, waiting: false });
  };
  /** One step in or out by the keyboard, as fingers would do it. */
  const closer = (step: 1 | -1) => {
    const s = store.get();
    if (s.insect !== null) return; // the living insect listens for itself
    if (s.tree !== null || s.guide !== null || s.spot) return void (step < 0 && !$('back').hidden && back());
    arrive();
    aim ??= rest < fit * 0.98 ? focus : null;
    if (step < 0) rest = rest * 1.6 > fit * 0.98 ? fit : rest * 1.6;
    else if (rest > R_MIN_MAP * 1.05) rest = Math.max(R_MIN_MAP, rest / 1.6);
    else if (s.risk === null) land(focus.x, focus.z);
    if (rest === fit) aim = null;
    changed = true;
  };
  const walk = (step: 1 | -1) => {
    const s = store.get();
    if (!scene.open || s.insect !== null || scene.leaves < 2) return;
    pause();
    way = step;
    store.set({ leaf: (s.leaf + step + scene.leaves) % scene.leaves });
  };
  /** The insect that should have a body in three dimensions: the open one, unless it is asleep, or that stage of its life is not built
   *  yet. */
  const embodied = () => {
    const b = scene.find(store.get().insect);
    const { look, itself, settled } = scene.life;
    return b && meadow() && !b.winter && !b.absent && b.life > 0.99 && (look ? settled : itself > 0.99) && creature.has(b.s, look ?? 'itself') ? b : null;
  };

  // The dots, about a month at a time and only as far as the season has been played, since they are most of the download. A part that
  // fails leaves its weeks without dots and is asked for again the next time that day comes round.
  const asked = new Set<number>();
  const wantDots = (day: number): Promise<unknown> => {
    const ahead = day + 25; // about two seconds of the season playing
    const parts = meta.dots.flatMap((from, k) => ((from <= ahead && (meta.dots[k + 1] ?? 999) > day - 22) || store.get().follow !== null || store.get().tree !== null) && !asked.has(k) ? [k] : []);
    return Promise.all(
      parts.map(async (k) => {
        asked.add(k);
        try {
          dots.add(await journal.dots(k));
          changed = true;
        } catch {
          asked.delete(k);
        }
      }),
    );
  };

  // ---- when the state changes ----
  let opening: Point | null = null;
  const openMeadow = async (spot: Point) => {
    opening = spot;
    try {
      const data = await journal.meadow(spot);
      if (opening !== spot) return; // somewhere else by now
      scene.enter(spot, data, screen, icons());
      scene.hush = intro && !intro.back ? 1.9 : 0; // fireflies first
      changed = true;
      if (sought !== null && sought === store.get().insect) seek(sought);
      sought = null;
      if (store.get().day < COLD) setTimeout(() => meadow() && !intro && creature.prepare(), 1500); // once the way down is over
    } catch {
      if (opening !== spot) return;
      tell('That place did not load. Check your connection and try again.');
      const { insect } = store.get();
      rise();
      if (insect !== null) store.set({ follow: insect });
    }
  };
  /** Put the evening on the label at its beginning, once it is here. */
  const begin = () => {
    const n = evening();
    if (!n) return;
    n.k = n.sweeps.start;
    running = !still;
    aim = { x: n.spot.x, z: n.spot.z + (screen.h > screen.w ? 0.5 : 0.25) }; // clear of the note at the foot
    changed = true;
    showPlaying();
  };
  /** What the map needs after dark, fetched the first time it is. */
  const nightfall = async () => {
    journal.dark().then(() => (changed = true), () => {}); // without it the night map stays in pencil
    const asked = store.get().evening;
    await nights.ask(asked, () => {
      changed = true;
      if (store.get().evening === nights.list.at(-1)!.evening.id) begin();
    });
    if (store.get().evening === null || evening()) return;
    store.set({ evening: null });
    tell(canReplay() ? 'That night did not load. Check your connection and try again.' : 'This browser is too old to show the radar.');
  };
  store.watch((now, was) => {
    changed = true;
    if (now.spot !== was.spot) {
      opening = null;
      if (now.spot) void openMeadow(now.spot);
    }
    if (now.insect !== null && now.insect !== was.insect) pause();
    if (now.insect !== null || was.insect !== null) kept.met = true; // `was`: it came with the link
    // most insects cannot be followed into winter: their meadow goes to sleep around them
    if (now.insect !== null && !waking && now.insect === was.insect && now.day >= COLD !== was.day >= COLD && !hasLife(CAST[now.insect]!.name)) store.set({ insect: null });
    if (now.follow !== was.follow && now.follow !== null) wantMap(now.follow);
    if (now.tree !== was.tree) {
      if (tree) tree.sync(now.tree);
      else if (now.tree !== null) void openTree(null, now.tree);
    }
    if (now.guide === null && was.guide !== null) guide?.hide();
    if (now.insect !== was.insect || !now.mates || now.day >= COLD) mates.hide();
    if (now.mates && (!was.mates || now.insect !== was.insect || now.day >= COLD)) {
      const list = now.day < COLD ? company(now.insect!) : [];
      if (list.length > 2) mates.show(list);
      else store.set({ mates: false });
    }
    const [over, wasOver] = [now, was].map((s) => s.tree !== null || s.guide !== null);
    if (over && !wasOver) stepOver();
    else if (wasOver && !over && entry().over) stepBack();
    if (now.night !== was.night || now.night) showSun();
    if (now.insect !== was.insect) more = false;
    if (now.follow !== was.follow) how = false;
    if (now.insect !== null && now.insect !== was.insect) {
      const bed = scene.find(now.insect)?.bed;
      if (bed) beds.go(bed.x, bed.y);
    }
    dots.dark = now.night;
    if (now.night && !now.spot && !intro && now.guide === null && (!was.night || was.spot)) void nightfall();
    if (now.needs !== null && now.needs !== was.needs) wantCountry(now.needs);
    if (now.risk !== was.risk) {
      how = false;
      areas.show(now.risk === null ? null : atRisk()[now.risk]!);
    }
    if (now.evening !== was.evening) {
      how = false;
      rest = now.evening === null ? fit : Math.max(R_MIN_MAP, 5.4);
      if (now.evening !== null) begin();
      else aim = null;
      showPlaying();
    }
    if (!now.spot && (now.day !== was.day || now.follow !== was.follow || now.waiting !== was.waiting || now.tree !== was.tree || was.spot)) void wantDots(now.day);
    if (now.insect === null && was.insect !== null && now.spot && now.tree === null) names.focusOn = $('card').contains(document.activeElement) || document.activeElement?.id === 'creature' ? was.insect : null;
    save();
  });

  // ---- the address bar ----
  // Going down into a meadow is a step that the phone's Back button undoes, and so is going so close to an insect that it fills the screen,
  // or opening a drawing that covers everything. Each step is an entry in the browser's history that knows what it is; `record` brings the
  // two in line.
  interface Entry {
    meadow: boolean;
    /** there because of a step on this page, so going back stays on it */
    stepped: boolean;
    /** so close to an insect that it fills the screen */
    deep?: boolean;
    /** the family tree or a search guide covers everything */
    over?: boolean;
  }
  const entry = (): Entry => (history.state as Entry | null) ?? { meadow: false, stepped: false };
  const link = () => toLink(intro ? { ...store.get(), day: today, night: false } : store.get(), meta.year, slugs);
  let saving: ReturnType<typeof setTimeout>;
  let returning = false;
  const save = () => {
    clearTimeout(saving);
    saving = setTimeout(record, 400);
  };
  function record(): void {
    clearTimeout(saving);
    if (returning) return;
    if (pinch) return save(); // not settled yet
    const at = entry();
    const down = store.get().spot !== null;
    if (down && !at.meadow) history.pushState({ meadow: true, stepped: true } satisfies Entry, '', link());
    else if (!down && at.meadow && at.stepped) stepBack();
    else if (at.meadow !== down || (!playing && !intro && link() !== location.search)) history.replaceState({ ...at, meadow: down }, '', link());
  }
  /** Back up by our own button: the same as the phone's, so its next press does not repeat it. */
  function stepBack(): void {
    returning = true;
    history.back();
  }
  function stepOver(): void {
    if (left || entry().over) return; // a link to the tree, reloaded
    const step = { meadow: store.get().spot !== null, stepped: true, over: true } satisfies Entry;
    if (entry().deep) history.replaceState(step, '', link());
    else history.pushState(step, '', link());
  }
  addEventListener('popstate', () => {
    if (returning) {
      returning = false;
      return record();
    }
    arrive();
    takeOver();
    clearTimeout(saving);
    if ($<HTMLDialogElement>('sheet').open) {
      closeSheet(); // it was about the page we are leaving
      // over an insect that fills the screen, the sheet is the step that Back undoes
      if (creature.deep && entry().meadow && !entry().deep) return history.pushState({ meadow: true, stepped: true, deep: true } satisfies Entry, '', link());
    }
    const { tree: branch, guide: area } = store.get();
    if (branch !== null || area !== null) {
      // one branch back, or out of it
      if (branch === null || !tree?.deeper) store.set({ tree: null, guide: null, ...(area === null ? {} : { night: false }) });
      else {
        tree.back();
        stepOver();
      }
      return;
    }
    if (entry().meadow && creature.back()) return; // a second quick press is already at the map's entry, and goes there
    if (entry().deep || entry().over) return stepBack(); // Forward, to something long since closed
    const to = fromLink(location.search, slugs);
    if (to.spot) to.spot = journal.landing(to.spot.x, to.spot.z);
    else rest = fit;
    store.set({ ...PLAIN, spot: null, ...to });
  });
  if (!history.state) history.replaceState({ meadow: store.get().spot !== null, stepped: false } satisfies Entry, '');
  if (entry().deep || (entry().over && !linked.tree)) stepBack(); // reloaded close to an insect: the page starts at the whole animal
  function dived(deep: boolean): void {
    document.body.classList.toggle('deep', deep);
    if (left) return;
    changed = true;
    if (deep) {
      takeOver();
      record();
      history.pushState({ meadow: true, stepped: true, deep: true } satisfies Entry, '', link());
    } else {
      if (entry().deep) stepBack();
      if (store.get().insect !== null && document.activeElement === document.body) setTimeout(() => document.activeElement === document.body && $('card').focus({ preventScroll: true }), 400); // it lost it when it was hidden
    }
  }

  // ---- words ----
  let sunShown = '';
  /** The sun, or the moon as it stands that night. */
  const showSun = () => {
    const s = store.get();
    const phase = s.night ? moonPhase(meta.year, s.day) : null;
    const key = `${phase === null ? 'sun' : `moon ${Math.round(phase * 28)}`} ${s.spot && s.insect === null && s.day < COLD ? 'moves' : ''}`;
    if (key === sunShown) return;
    sunShown = key;
    $('sun-drawing').replaceChildren(drawSun(phase));
    $('sun').setAttribute('aria-label', `${s.night ? 'Bring back the day' : 'Turn to night'}${s.spot && s.insect === null && s.day < COLD ? '. The left and right arrow keys move it by half an hour.' : ''}`);
  };
  /** "in 13 weeks", counted from the day shown, or "around Mar 21" once it is close. */
  const soon = (day: number) => {
    const left = day + 365 - store.get().day;
    return left > 10 ? `in ${Math.round(left / 7)} weeks` : `around ${dateOf(meta.year, day + 365)}`;
  };
  const wintering = CAST.filter((sp) => WINTER[sp.name]!.as !== 'away').length;
  let how = false; // how the radar sees it, below the evening's note
  let more = false; // everything on the card
  const words = () => {
    const s = store.get();
    const level = levelOf(s);
    const inMeadow = level !== 'map';
    const one = EVENINGS.find((e) => e.id === s.evening);
    const cold = s.day >= COLD;
    const open = meadow();
    const n = s.needs === null ? null : needsOf(CAST[s.needs]!.i);
    const cl = document.body.classList;
    const held = document.activeElement;
    cl.toggle('low', inMeadow);
    cl.toggle('close', level === 'portrait');
    cl.toggle('night', s.night);
    cl.toggle('one', s.follow !== null && !n);
    cl.toggle('evening', one !== undefined);
    document.documentElement.style.setProperty('--land', cssColour(s.night ? LAMP : pigment(s.day)));
    cl.toggle('over', s.tree !== null || s.guide !== null);
    $('back').hidden = !(inMeadow || s.follow !== null || one || s.risk !== null || s.waiting || s.tree !== null);

    // the key is part of the label: how much of what is expected has been photographed
    const inked = scene.here.filter((k) => scene.inked(k, s.day)).length;
    const branch = s.tree !== null ? tree?.branch : null;
    const out = branch ? tree!.out : 0;
    const ringed = cold && !inMeadow && s.tree === null && s.follow === null && !s.night && journal.found.some((f) => f.by(s.day)); // in winter the rings are the map's only marks
    $('key').hidden = n ? true : branch ? false : s.tree !== null || s.waiting || intro !== null || level === 'portrait' || one !== undefined || s.risk !== null || (inMeadow ? cold || !open || !scene.here.length : cold && !ringed);
    $('k-ring').hidden = !ringed;
    for (const id of ['k-expected', 'k-photographed']) $(id).parentElement!.hidden = ringed;
    say($('k-expected'), branch ? `${branch.all.length - out} not out` : inMeadow ? `${scene.here.length - inked} expected` : 'expected');
    $('k-dot').hidden = branch !== null || inMeadow || s.follow !== null || s.night || ringed;
    say($('k-photographed'), branch ? `${out} out` : inMeadow ? `${inked} seen nearby` : s.follow !== null ? 'photos' : 'seen nearby');

    const played = evening();
    say($('date'), !one ? dateOf(meta.year, s.day) : played ? clockOf(one, played.sweeps, played.k) : String(one.year));
    $('now').hidden = Math.abs(s.day - today) < 1.5 || playing !== null || intro !== null || one !== undefined;
    $('more').hidden = !(!intro && level === 'meadow' && s.tree === null && open && scene.leaves > 1);
    say($('more-n'), `${s.leaf + 1} of ${scene.leaves}`);
    ear.refresh();
    const waiting = kept.awaited.length;
    const what = branch ? branch.name : s.waiting ? (waiting ? `Waiting for ${waiting}` : 'Waiting list') : one ? 'Mayflies' : s.risk !== null ? atRisk()[s.risk]!.name : s.insect !== null ? calledOn(CAST[s.insect]!.name, s.day) : n ? `${inMeadow ? 'Could a' : 'Where could a'} ${CAST[s.needs!]!.name} live${inMeadow ? ' here' : ''}?` : (s.follow ?? s.needs) !== null ? CAST[(s.follow ?? s.needs)!]!.name : s.night ? 'Night insects' : 'All insects';
    const credit = creature.deep && creature.credit;
    setLabel(what, credit ? `Drawn from ${credit}` : one ? `near ${one.near}` : s.guide !== null && guide ? guide.where : s.spot ? placeName(TOWNS, s.spot.x, s.spot.z) : s.waiting ? placeName(TOWNS, ownPlace().at.x, ownPlace().at.z) : 'Midwest');
    say($('w-where-does'), credit ? '. Show the sources' : '. Change the place');

    $('tip').setAttribute('aria-live', playing ? 'off' : 'polite'); // while the season plays it would be read out without end
    setTip(tip(s));
    const card = level === 'portrait' && open !== null;
    if (card) {
      const k = s.insect!;
      const title = s.day < COLD && scene.life.moment?.stage !== 'egg' && company(k).length > 2 ? matesTitle(CAST[k]!) : '';
      fillCard(journal, CAST, scene, kept, k, s.day, { more, hint: creature.hint, mates: s.mates ? mates.say : null, matesTitle: title, out: about(k), asked: n !== null });
    }
    if (card && $('card').hidden) {
      $('card').hidden = false;
      $('card').focus({ preventScroll: true });
    }
    $('card').hidden = !card;
    // what the keyboard was on may have gone: it goes on from the insect, or from the label
    if (held instanceof HTMLElement && held !== document.body && !held.getClientRects().length) $(card ? 'card' : 'w-what').focus({ preventScroll: true });
  };
  /** Those waited for that are due since the last visit. */
  const dueSince = (from: number): string => {
    const l = waited().filter(({ due }) => due && due.at > from && due.at <= today);
    if (!l.length) return '';
    return `${l.length > 2 ? `${l.length} of your waiting list` : l.map(({ s }) => CAST[s]!.name).join(' and ')} ${l.length > 1 ? 'are' : 'is'} due here by now.`;
  };
  /** What it needs on this day, and which of that is missing. */
  const needed = (k: number, s: State): Tip => {
    const n = needsOf(CAST[k]!.i)!;
    const { name } = CAST[k]!;
    if (country?.s !== k) return { text: 'Loading' };
    if (!inUse(n, s.day).length) {
      const first = firstNeed(n);
      return { head: `Not on ${dateOf(meta.year, s.day)}.`, text: lifeAt(name, s.day)?.say ?? 'It is not here then.', acts: [{ text: `Go to ${dateOf(meta.year, first)}`, main: true, go: () => glide(first) }] };
    }
    const near = aroundHere();
    const rows = meals(n, s.day).map(({ of, plants }) => ({
      of: of[0]!.toUpperCase() + of.slice(1),
      items: plants.map((p) => ({ name: n.plants[p]!.name, ...(near ? { have: near.plants[p]! > 0 } : { colour: cssColour(n.plants[p]!.colour) }) })),
    }));
    if (!near) {
      const { at } = ownPlace();
      return {
        text: `Dots: where its plants were photographed. ${TAP} a place.`,
        rows: [...rows.slice(0, -1), { of: 'Seen', items: [{ name, colour: 'var(--photo)' }] }, ...rows.slice(-1)],
        acts: [{ text: `Check ${placeName(TOWNS, at.x, at.z)}`, main: true, go: () => land(at.x, at.z) }],
      };
    }
    const said = answer(n, s.day, near)!;
    return {
      head: said.head,
      text: said.why,
      rows: near.looked < FEW && !near.plants.some(Boolean) ? [] : rows,
      acts: [{ text: 'Try another place', main: true, go: rise }],
    };
  };
  /** The season of the insect on the map: when it arrives, and what to do about it. */
  const followed = (k: number, day: number): Tip | null => {
    const asks: Act[] = needsOf(CAST[k]!.i) ? [{ text: 'Where could it live?', go: () => askNeeds(k) }] : [];
    const wait: Act = { text: kept.awaited.includes(CAST[k]!.i) ? 'Stop waiting' : 'Wait for it', go: () => toggleWait(k) };
    const { at, guessed } = ownPlace();
    const due = fronts.due(k, at);
    const offer = kept.awaited.includes(CAST[k]!.i) || !(due && day >= due.at && day <= due.to) ? [...asks, wait] : asks;
    const known = fronts.of(k);
    const front = known?.front;
    if (nightly && known?.forecast) {
      const turn = () => {
        how = !how;
        changed = true;
      };
      const place = guessed ? 'the Chicago area' : 'your area';
      const from = guessed ? { x: xOf(-87.65), z: zOf(41.85) } : at;
      const now = new Date();
      const e = known.forecast.part.cells[nearest(journal.cells, from.x, from.z).index]!;
      if (how) return { text: nightly.sayHow(CAST[k]!.i, score, known.front !== null && known.front.moves && day > known.front.lo - 0.5 && day < known.front.hi + 0.5), acts: [{ text: 'Less', go: turn }] };
      return { text: nightly.say(e, place, today, now), acts: [{ text: 'How sure?', go: turn }, ...offer] };
    }
    const date = (d: number) => dateOf(meta.year, d);
    if (front && (front.moves || front.hi - front.lo <= 7)) {
      const yours = guessed || !due ? '' : ` Your area: ${date(due.at)}.`;
      if (day > front.lo - 0.5 && day < front.hi + 0.5) {
        const there: Act[] = yours ? [{ text: 'Your area', go: () => land(at.x, at.z) }] : [];
        return { text: `${front.moves ? 'Arriving at the gold line.' : 'Arriving everywhere this week.'}${yours}`, acts: [...there, ...offer] };
      }
      if (day < front.lo || day >= COLD) {
        const run = () => {
          takeOver();
          store.set({ day: Math.max(FIRST_DAY, front.lo - 5), night: Boolean(CAST[k]!.n) });
          play(Math.min(COLD - 2, front.hi + 6), (front.hi - front.lo + 11) / 7);
        };
        return { text: `Arrives from ${date(front.lo)}${front.from ? `, from the ${front.from}` : ''}.${front.moves ? yours : ''}`, acts: [{ text: 'Play', go: run }, ...offer] };
      }
    }
    // its peak anywhere is often a wood nobody lives near: if it is out where the visitor is, that is the answer
    const { x, z } = guessed ? { x: xOf(-87.65), z: zOf(41.85) } : at;
    if (isOut({ s: k, now: everywhere!.share(nearest(journal.cells, x, z).index, day), peak: journal.species[k]!.top }))
      return { text: `Out in ${guessed ? 'the Chicago area' : 'your area'} now.`, acts: [{ text: 'Go there', go: () => land(x, z) }, ...offer] };
    let most = 0;
    let best = 0;
    for (let c = 0; c < journal.cells.length; c++) {
      const v = everywhere!.share(c, day);
      if (v > most) [most, best] = [v, c];
    }
    const cell = journal.cells[best]!;
    if (isOut({ s: k, now: most, peak: journal.species[k]!.top })) return { text: `Most likely ${placeName(TOWNS, cell.x, cell.z)}.`, acts: [{ text: 'Go there', go: () => land(cell.x, cell.z) }, ...offer] };
    const peak = bestDay((d) => journal.regional(k, d), meta.days, meta.weeks);
    const go = (): void => {
      takeOver();
      store.set({ day: peak, night: Boolean(CAST[k]!.n) });
    };
    return { text: `Not out on this date. Peaks around ${date(peak)}.`, acts: [{ text: 'Go to peak', go }, ...offer] };
  };
  /** The one thing worth knowing on this screen. */
  const tip = (s: State): Tip | null => {
    if (intro) {
      if (leanIn(intro.t, intro).hint && !intro.down) return { text: `See which insects are near you, on any day. ${TAP} to skip.` };
      if (!intro.down || intro.back || intro.run !== null || R > DOWN) return null;
      return { text: `${dateOf(meta.year, s.day)}, ${intro.fire ? 'firefly season' : 'evening'}` };
    }
    if (s.tree !== null) return tree?.open ? tree.note() : { text: 'Loading' };
    if (s.guide !== null && guide) return guide.note(s.day);
    if (s.insect !== null) return null;
    if (s.needs !== null) return needed(s.needs, s);
    const cold = s.day >= COLD;
    if (s.waiting) {
      if (!kept.awaited.length) return { text: 'Choose an insect, and see when it is due near you.', acts: [{ text: 'Choose one', go: () => $('w-what').click() }] };
      const { text, to } = sayWaiting(waited(), s.day, CAST, (d) => dateOf(meta.year, d));
      return { text, acts: to === undefined ? [] : [{ text: `Go to ${dateOf(meta.year, to)}`, go: () => glide(to) }] };
    }
    const one = EVENINGS.find((e) => e.id === s.evening);
    const turn = (): void => {
      how = !how;
      changed = true;
    };
    if (one) {
      const radar = `${one.site} weather radar, NOAA. Mayflies are declining on ${one.fewer} (Stepanian et al., PNAS 2020).`;
      return { text: how ? `${one.say} ${radar}` : one.say, acts: [{ text: how ? 'Less' : 'More', go: turn }] };
    }
    if (s.spot) {
      const open = meadow();
      const { here } = scene;
      if (!open) return { text: 'Loading' };
      const spring = `First butterflies ${soon(firstWings(CAST, open.data.seen, open.data.share, meta.days, meta.weeks))}.`;
      const guess = kept.guessed && kept.home !== null && Math.hypot(kept.home.x - open.spot.x, kept.home.z - open.spot.z) < 0.02;
      // The first thing to do here is to say where you are; the next, to open an insect. Until then the page asks for nothing else.
      const acts: Act[] = guess ? [{ text: 'Choose your town', main: true, go: () => $('w-where').click() }] : [];
      const fresh =
        since !== null && Math.abs(s.day - today) < 1.5
          ? dueSince(since) || news({ names: CAST.map((sp) => sp.name), seen: open.data.seen, from: since, today, cold: COLD, year: meta.year, spring })
          : '';
      if (fresh) return { text: fresh, acts };
      if (guess && here.length) return { text: 'Which insects are near you?', acts };
      if (cold) return { text: here.length ? `${here.length} species overwinter here. ${!kept.met ? `${TAP} one to see it up close.` : scene.wintry && !beds.moved ? 'Drag to look around.' : spring}` : 'Loading', acts };
      if (!here.length) return { text: s.hour !== null ? 'Few insects are awake at this hour.' : s.night ? 'No night insects yet.' : 'Few insects are out yet.', acts };
      if (!kept.met) return { text: `${TAP} an insect to see it up close.`, acts };
      const k = scene.pick(s.day);
      return { acts, ...(k === null ? {} : { pick: { why: 'Never recorded here', name: CAST[k]!.name, go: () => seek(k) } }) };
    }
    if (s.follow !== null) {
      return everywhere?.s === s.follow ? followed(s.follow, s.day) : null; // on its way
    }
    if (s.risk !== null) {
      if (how) return { text: HOW_SURE, acts: [{ text: 'Less', go: turn }] };
      const o = atRisk()[s.risk]!;
      const next: Act = { text: 'Next', go: () => search((s.risk! + 1) % atRisk().length) };
      areas.mark((k) => {
        const all = searchesOf(kept, o.id, o.areas[k]!);
        return all.some((l) => l.found) ? 'seen' : all.length ? 'looked' : null;
      });
      const last = areas.told === null ? undefined : searchesOf(kept, o.id, o.areas[areas.told]!).at(-1);
      const text = last ? sayWhatWasFound(last, dateOf(meta.year, dayFromIso(last.on)!)) : sayAreas(o, TOWNS, areas.told);
      if (!guideTo(o.id)) return { text, acts: [next, { text: 'Accuracy', go: turn }] };
      return { text, acts: [{ text: 'Search guide', main: true, go: () => void openGuide(areas.told ?? 0) }, next] };
    }
    if (s.night && nights.list.length) return { text: `${TAP} a mayfly night to replay it.` };
    if (cold) return { text: `${wintering} species overwinter here. ${TAP} a place.` };
    return kept.home && !kept.guessed ? null : { text: `${TAP} a place to see what is out.` };
  };

  const ear = new Ear($<HTMLButtonElement>('b-ear'), {
    scene: () => (meadow() ? singersHere({ cast: CAST, here: scene.here, peak: scene.open!.data.peak, day: store.get().day, night }) : null),
    tell,
  });
  /** The evening stands where the visitor holds it. */
  const hold = (n: Night, k: number) => {
    n.k = clamp(k, 0, n.last);
    running = false;
    changed = true;
    showPlaying();
  };
  function nudge(days: number): void {
    takeOver();
    const n = evening();
    if (n) return hold(n, Math.round(clamp(n.k, 0, n.last)) + (Math.abs(days) > 99 ? days : Math.sign(days)));
    if (store.get().evening !== null) return; // on its way
    store.set({ day: Math.round(store.get().day) + days });
  }
  const ribbon = new Ribbon($<HTMLCanvasElement>('ribbon'), meta.year, today, {
    grab() {
      takeOver();
      const n = evening();
      if (n) hold(n, n.k);
      changed = true; // the handle grows
      return n ? clamp(n.k / n.last) : (store.get().day - FIRST_DAY) / (LAST_DAY - FIRST_DAY);
    },
    tap(share) {
      const n = evening();
      if (n) hold(n, share * n.last);
      else if (store.get().evening === null) glide(Math.round(lerp(FIRST_DAY, LAST_DAY, share)));
    },
    drag(share) {
      const n = evening();
      if (n) hold(n, share * n.last);
      else if (store.get().evening === null) store.set({ day: Math.round(lerp(FIRST_DAY, LAST_DAY, share)) }); // whole days: what the date says
    },
    nudge,
    drop() {
      changed = true;
      save();
    },
  });
  const season = (s: State): Season => {
    const open = meadow();
    const one = s.insect ?? s.follow ?? s.needs;
    const pale = s.night;
    if (s.risk !== null) {
      const o = atRisk()[s.risk]!;
      const g = guideTo(o.id); // for the others only the months are known
      const worth = (d: number) => (g ? g.good(d) : Number(isInSeason(o, d)));
      return { expected: Array.from({ length: 182 }, (_, k): [number, number] => [FIRST_DAY + 2 * k, worth(FIRST_DAY + 2 * k)]), photos: [], colour: '#000000', pale };
    }
    if (s.waiting) {
      const marks = waited().flatMap(({ s: k, due }) => (due ? [{ sp: CAST[k]!, at: due.at, ink: s.day >= due.at && s.day < COLD }] : []));
      return { expected: [[FIRST_DAY, 0], [LAST_DAY, 0]], photos: [], colour: null, pale, marks };
    }
    if (s.tree !== null) {
      const all = tree?.branch?.all ?? [];
      const photos = new Float32Array(53);
      if (!open) for (const k of all) dots.weeks(k).forEach((n, w) => (photos[w]! += n));
      return { expected: null, photos: open ? byWeek(...all.map((k) => open.data.seen[k]!)) : photos, colour: null, pale };
    }
    if (one === null) {
      // by night, the year of the insects of the night
      const weeks = pale ? (journal.weeksDark ?? []) : meta.weeks;
      const photos = open ? byWeek(...open.data.seen.filter((_, k) => !pale || CAST[k]!.n)) : [...weeks, 0];
      return { expected: null, photos, colour: pale ? cssColour(LAMP) : null, pale };
    }
    const f = CAST[one]!.f;
    const colour = dark(f) < 0.16 ? mix(f, '#a89a7a', 0.5) : f;
    if (open) return { expected: [...meta.days.map((d): [number, number] => [d, open.data.share(one, d)]), [COLD, 0], [LAST_DAY, 0]], photos: byWeek(open.data.seen[one]!), colour, pale };
    return {
      expected: [...meta.days.map((d): [number, number] => [d, journal.regional(one, d)]), [COLD, 0], [LAST_DAY, 0]],
      photos: dots.weeks(one),
      colour,
      pale,
    };
  };

  // ---- hands ----
  const groundAt = (x: number, y: number): Point => {
    // the map is seen from straight above, or nearly: enough for a finger
    const u = unitsPerPixel(screen, R);
    return { x: focus.x + (x - screen.w / 2) * u, z: focus.z + (y - screen.h / 2) * u };
  };
  /** A tap in the meadow. `beside`: it is known to have missed the open insect. */
  function tapMeadow(x: number, y: number, beside = false): void {
    const b = scene.open && scene.under(x, y, v);
    const { insect } = store.get();
    if (insect === null) b && store.set({ insect: b.s });
    else if (b?.s !== insect || beside) store.set({ insect: null }); // its neighbors are out of sight: nobody meant one of them
  }
  const hands: Hands = {
    touch(x, y) {
      const p = groundAt(x, y);
      const spot = levelOf(store.get()) === 'map' ? journal.landing(p.x, p.z) : null;
      if (spot) journal.prefetch(spot);
    },
    tap(x, y) {
      if (skipTap) return;
      const s = store.get();
      if (levelOf(s) === 'map') {
        const star = parade.under(x, y);
        if (star !== null) return trail(star);
        if (s.risk !== null) return areas.tap(x, y);
        const p = groundAt(x, y);
        // by night, anywhere on what a radar saw
        const n = s.night && s.evening === null && s.follow === null && nights.list.find((o) => Math.hypot(o.radar.x - p.x, o.radar.z - p.z) < 0.62);
        if (n) return watchEvening(n);
        return land(p.x, p.z);
      }
      tapMeadow(x, y);
    },
    drag(dx, dy, dt) {
      if (store.get().spot) {
        if (scene.wintry && store.get().insect === null && R < 1) {
          beds.drag(dx, dy, dt);
          changed = true; // the note need not say so any more
        }
        return;
      }
      const u = unitsPerPixel(screen, R);
      focus = clampToMap(focus.x - dx * u, focus.z - dy * u);
      aim = anchor = null;
      if (rest === fit) rest = Math.min(fit, R * 0.999); // dragged on purpose: it need not drift home
      changed = true;
    },
    drop: (rested) => beds.drop(rested),
    swipe: walk,
    pinchStart() {
      if (skipTap) return; // its first finger only ended the opening
      arrive();
      pinch = { from: R, x: 0, y: 0, began: levelOf(store.get()), follow: store.get().follow, under: null };
      aim = anchor = null;
      if (!store.get().spot) pause();
    },
    pinch({ ratio: by, under, x, y }) {
      if (!pinch) return;
      Object.assign(pinch, { under, x, y });
      let to = clamp(pinch.from * by, 0.05, fit * 1.05);
      const s = store.get();
      if (s.spot && to > R_TILT * 0.7) store.set({ spot: null, follow: s.needs ?? pinch.follow });
      else if (!s.spot && to < R_TILT * 0.66) {
        const spot = s.risk === null ? journal.landing(under.x, under.z) : null; // no nearer than an area
        if (spot) {
          sought = onLabel(); // the insect on the label comes along
          store.set({ spot, insect: sought });
        } else {
          to = R_TILT * 0.66;
          if (s.risk !== null && s.guide === null) void openGuide(areas.nearest(x, y).k); // closer than an area there is only the plant
        }
      } else if (!s.spot && to < R_TILT * 1.6) {
        const spot = journal.landing(under.x, under.z);
        if (spot) journal.prefetch(spot);
      }
      if (to > R_TILT * 0.66 && !store.get().spot) focus = zoomFocus(focus, R, to, under, fit, home);
      if (to < meadowR() * 0.8 && s.spot && s.insect === null && scene.open) {
        const b = scene.under(x, y, v);
        if (b) store.set({ insect: b.s });
        else to = meadowR() * 0.8;
      }
      if (s.insect !== null && to > meadowR() * 0.95) store.set({ insect: null });
      if (s.insect !== null) to = Math.max(to, goal() * 0.6);
      R = to;
      changed = true;
    },
    pinchEnd() {
      lent = false;
      if (!pinch) return;
      const s = store.get();
      const { under } = pinch;
      let to = restAt(levelOf(s), R, R / pinch.from, pinch.began);
      if (to === 'meadow' && !s.spot) {
        const spot = under && s.risk === null && journal.landing(under.x, under.z);
        if (spot) {
          sought = onLabel(); // the insect on the label comes along
          store.set({ spot, insect: sought });
        } else {
          to = 'stay';
          if (s.risk !== null && s.guide === null) void openGuide(areas.nearest(pinch.x, pinch.y).k);
        }
      }
      if (to === 'stay') {
        rest = clamp(R, R_MIN_MAP, fit);
        anchor = R < rest ? under : null;
        if (s.evening !== null && R / pinch.from > 1.25) store.set({ evening: null }); // out of the evening, to the whole night
      }
      else if (to === 'map') {
        rest = R > pinch.from ? fit : R_MIN_MAP;
        store.set({ spot: null, follow: s.needs });
      } else if (to === 'meadow' && s.spot) store.set({ insect: null });
      pinch = null;
      changed = true;
      const { spot } = store.get();
      if (spot) kept.home = spot;
      record();
    },
  };
  const ears = listen(canvas, groundAt, hands);
  addEventListener('keydown', (e) => {
    if ($<HTMLDialogElement>('sheet').open || e.altKey || e.ctrlKey || e.metaKey) return;
    const arrow = /^Arrow(Left|Right|Up|Down)$/.exec(e.key)?.[1];
    if (e.key === 'Escape' && !$('back').hidden) back();
    else if (arrow && store.get().tree !== null) nudge(arrow === 'Left' || arrow === 'Down' ? -1 : 1);
    else if (arrow && store.get().guide !== null) guide?.drag({ Left: 90, Right: -90 }[arrow] ?? 0, { Up: 90, Down: -90 }[arrow] ?? 0);
    else if (scene.wintry && store.get().insect === null && e.key.startsWith('Arrow')) {
      beds.nudge(e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0);
      changed = true;
    } else if (e.key === '+' || e.key === '=') closer(1);
    else if (e.key === '-' || e.key === '_') closer(-1);
    else if (arrow && !store.get().spot && document.activeElement?.getAttribute('role') !== 'slider') {
      const by = 110 * unitsPerPixel(screen, R);
      const from = aim ?? focus;
      const to = clampToMap(from.x + by * ({ Left: -1, Right: 1 }[arrow] ?? 0), from.z + by * ({ Up: -1, Down: 1 }[arrow] ?? 0));
      if (rest < fit * 0.98) [aim, anchor] = [to, null];
    } else if (e.key === 'ArrowRight') walk(1);
    else if (e.key === 'ArrowLeft') walk(-1);
  });
  $('play').onclick = () => {
    if (store.get().evening !== null) {
      running = !running;
      return showPlaying();
    }
    const was = playing;
    takeOver();
    if (!was) {
      const { day } = store.get();
      if (day >= LAST_DAY - 1 || (day >= COLD && Math.abs(day - today) < 1.5)) store.set({ day: FIRST_DAY }); // out of winter, into spring
      play(LAST_DAY, store.get().spot ? 9 : 16);
    }
  };
  $('back').onclick = back;
  const turn = () => {
    const { night: was, day, insect, follow: one, tree: branch, guide: area } = store.get();
    if (branch !== null || area !== null) return store.set({ night: !was }); // the same drawing in the dark
    // an insect of the other half of the day leaves the label
    const stays = (s: number | null) => (s !== null && (day >= COLD || Boolean(CAST[s]!.n) !== was) ? s : null);
    store.set({ night: !was, hour: null, leaf: 0, insect: stays(insect), follow: stays(one), evening: null, risk: null, needs: null, mates: false });
  };
  const sundial = new Sundial(turn, (hour) => {
    takeOver();
    kept.sunned = true;
    store.set({ hour, leaf: 0 });
  });
  const weather = new Weather(meta.year, () => {
    showHour();
    changed = true;
  });
  airNow = () => {
    const { spot, day, hour } = store.get();
    return spot && hour !== null ? weather.at(spot, day, hour) : null;
  };
  showHour = () => {
    const { spot, day, insect, tree: branch, mates, hour, night: dark } = store.get();
    const air = airNow();
    sundial.show({ air: air ? sayAir(air) : '', on: spot !== null && !mates && branch === null && !intro && day < COLD, hour, night: dark, fresh: !kept.sunned && insect === null });
  };
  addEventListener('resize', showHour);
  store.watch(showHour);
  showHour();
  $('prev').onclick = () => walk(-1);
  $('next').onclick = () => walk(1);
  $('c-wake').onclick = () => {
    // from its winter bed to its best day of the year here
    const { insect } = store.get();
    if (insect === null) return;
    takeOver();
    atBest(insect);
    $('card').focus({ preventScroll: true });
  };
  $('c-more').onclick = () => {
    more = !more;
    changed = true;
  };
  $('c-with').onclick = () => {
    more = false;
    store.set({ mates: true });
  };
  $('c-needs').onclick = () => {
    const { insect } = store.get();
    if (insect !== null) askNeeds(insect);
  };
  $('c-wait').onclick = () => {
    const { insect } = store.get();
    if (insect !== null) toggleWait(insect);
  };
  $('c-on').onclick = () => glide(Number($('c-on').dataset.day)); // and the ink runs into the drawing
  $('c-kin').onclick = () => void openTree(store.get().insect);
  $('kin').onclick = () => void openTree(null);
  $('wait').onclick = openWaiting;
  const sources = () => {
    const b = scene.find(store.get().insect);
    if (!b) return;
    const look = scene.life.look ?? b.look;
    const body = creature.sheetOf(b.s, look);
    const picture = pictureOf(b.sp.i, look);
    if (body) void openProof(body.name, b.sp.i, body.folder);
    else if (picture) void openDrawn(b.sp.name, b.sp.i, picture, look !== 'itself');
  };
  $('c-proof').onclick = sources;
  $('b-page').onclick = $('firsts').onclick = () => openMissing(journal, CAST, scene, choose);
  $('every').onclick = () => choose(null);
  const comeBack = () => {
    try {
      sessionStorage.setItem('hatch-from', location.search);
    } catch {
      // private browsing: the arrow leads to the start
    }
  };
  // the prairie too comes back to this place
  for (const a of ['mow', 'c-prairie']) $(a).addEventListener('click', comeBack);
  // the forecast map goes on from here: what was typed, the insect and the day; and its arrow comes back to this very place
  $('atlas').onclick = () => {
    const { insect, follow, day } = store.get();
    const k = insect ?? follow;
    const typed = $<HTMLInputElement>('w').value.trim();
    const q = k === null || typed ? '' : `?species=${journal.species[k]!.latin.toLowerCase().replaceAll(' ', '-')}&date=${isoOf(meta.year, day).slice(5)}`;
    $<HTMLAnchorElement>('atlas').href = `forecast.html${q}#find${typed ? `=${encodeURIComponent(typed)}` : ''}`;
    comeBack();
  };
  $('w-what').onclick = () => {
    takeOver();
    const s = store.get();
    const open = meadow();
    const cold = s.day >= COLD;
    const week = Math.floor(s.day / 7);
    openWhat(journal, CAST, kept, {
      cold,
      one: s.insect !== null || s.follow !== null || s.needs !== null || s.evening !== null || s.risk !== null || s.tree !== null,
      waiting: s.waiting,
      search,
      firsts: open !== null && !cold && open.data.likely.length + open.data.rare.length > 0,
      out(k) {
        if (cold) return 0;
        const now = open ? open.data.share(k, s.day) : journal.regional(k, s.day);
        if (open && !isOut({ s: k, now, peak: open.data.peak[k]! })) return 0;
        return now * (s.night && !CAST[k]!.n ? 0.01 : 1); // by night, those of the night first
      },
      inked: (k) => (open ? scene.inked(k, s.day) : cold ? journal.species[k]!.photos > 0 : dots.weeks(k).subarray(Math.max(0, week - 2), week + 1).some((n) => n > 0)),
    }, (k) => {
      if (!s.waiting || kept.awaited.includes(CAST[k]!.i)) return choose(k);
      closeSheet(); // chosen for the list
      toggleWait(k);
    });
  };
  $('c-mine').onclick = () => {
    const { insect, spot } = store.get();
    if (insect === null || !spot) return;
    kept.toggle(CAST[insect]!.i, spot, meta.near, dayShown());
  };
  $('c-inat').addEventListener('click', () => {
    const { insect, spot } = store.get();
    // once the form is open: a link that changes under the finger may not be followed
    if (insect !== null && spot) setTimeout(() => kept.send(CAST[insect]!.i, spot, meta.near), 600);
  });
  $('now').onclick = () => {
    glide(today);
    $('ribbon').focus({ preventScroll: true }); // the button goes away
  };
  kept.watch(() => (changed = true));
  $('again').hidden = still;
  $('again').onclick = () => {
    closeSheet();
    takeOver();
    store.set({ ...PLAIN, spot: null });
    record();
    scene.leave();
    creature.drop();
    R = rest = fit;
    focus = home;
    night = 0;
    since = null;
    setOut(true);
  };
  $('hits').hidden = !journal.found.length;
  $('hits').onclick = () => {
    closeSheet();
    reveal((shown + 1) % journal.found.length);
  };
  const [came, made] = meta.score;
  // the day the score is up to: the last photo of the year on show, or a find made since
  const until = anyDay(meta.year, Math.max(meta.last_day, ...meta.found.map((f) => f[4]))).date;
  const through = new Date(`${meta.pages_through}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  say(
    $('about-score'),
    `Predictions use records through ${through}. By ${until}, ${came.toLocaleString('en-US')} of ${made.toLocaleString('en-US')} had come true.`,
  );
  for (const el of document.querySelectorAll('.year')) el.textContent = String(meta.year);
  wireSheets({
    go({ x, z }) {
      if (!journal.landing(x, z)) return false;
      land(x, z);
      return true;
    },
    whole: () => !store.get().spot && store.get().evening === null && store.get().risk === null && !store.get().waiting,
    all() {
      const s = store.get();
      if (!s.spot) return store.set({ evening: null, risk: null, waiting: false });
      rest = fit;
      store.set({ spot: null, follow: s.insect }); // the insect on the label stays on it
      record();
    },
    blank() {
      // somewhere with little ink today and plenty of drawn insects still to be recorded
      const ink = new Float32Array(journal.cells.length);
      journal.inkOn(store.get().day, false, ink);
      const order = journal.cells.map((_, c) => ({ c, v: ink[c]! + Math.random() * 30 })).sort((a, b) => a.v - b.v);
      const { c } = order.find((o) => journal.firsts[o.c]! > 3) ?? order[0]!;
      land(journal.cells[c]!.x, journal.cells[c]!.z);
    },
  });  // so close that only its name and its sources are left on the label, the second line opens those
  const places = $('w-where').onclick!;
  $('w-where').onclick = function (e) {
    if (creature.deep) sources();
    else places.call($('w-where'), e);
  };


  // ---- the size of the screen ----
  const resize = () => {
    screen = size();
    beds.resize(screen, foot);
    const was = fit;
    fit = fitDistance(screen);
    home = homeOn(screen);
    if (rest === was || rest > fit) rest = fit;
    if (R === was) R = fit;
    sharpen();
    if (scene.open) scene.resize(screen, icons());
    changed = true;
  };
  /** A canvas that changes size is black until it is drawn again. */
  let wiped = false;
  /** As many dots as `ratio` says. */
  const sharpen = () => {
    wiped = true;
    canvas.width = Math.round(screen.w * ratio);
    canvas.height = Math.round(screen.h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  addEventListener('resize', resize);
  new ResizeObserver(() => {
    foot = $('dock').getBoundingClientRect().top;
    beds.resize(screen, foot);
    changed = true;
  }).observe($('dock'), { box: 'border-box' });

  // ---- every frame ----
  /** The dated lines on the map now. */
  const front = (): Shown | null => {
    const s = store.get().needs === null ? onMap() : null;
    const front = s === null ? null : fronts.of(s)?.front;
    if (!front || s === null) return null;
    const { day, night: dark, follow: one } = store.get();
    const due = one === null ? fronts.due(s, ownPlace().at) : null;
    const { forecast } = fronts.of(s)!;
    const range = forecast && one !== null ? { range: [forecast.first, forecast.last] } : {};
    return { ...range, front, dates: one === null ? (due ? [due.at] : []) : null, day, now: Math.abs(day - today) < 1.5 ? (dark ? 'tonight' : 'today') : dateOf(meta.year, day), dateOf: (d) => dateOf(meta.year, d) };
  };
  const seen = new Float32Array(journal.cells.length);
  const expected = new Float32Array(journal.cells.length);
  const refresh = () => {
    if (performance.now() < held) return; // `changed` stays, so it is not forgotten
    const s = store.get();
    journal.inkOn(s.day, s.night, seen);
    const fallen = 1 - ease(330, 348, s.day); // the last autumn color goes under the snow
    for (let c = 0; c < seen.length; c++) seen[c]! *= fallen;
    const one = onMap();
    dots.only = one;
    if (one !== null && one === s.follow && everywhere?.s !== one) {
      const share = fronts.of(one)?.share; // its map came on a later try
      if (share) everywhere = { s: one, share };
    }
    const all = one === null ? null : everywhere?.s === one ? everywhere.share : (s.waiting && fronts.of(one)?.share) || null;
    const top = one === null ? 1 : journal.species[one]!.top;
    for (let c = 0; c < expected.length; c++) expected[c] = all ? 255 * clamp((all(c, s.day) / top) ** 0.5) : 0;
    ground.paint(seen, expected);
    const n = s.needs === null ? null : needsOf(CAST[s.needs]!.i)!;
    if (n) ground.use = useOn(n, s.day);
    const near = aroundHere();
    scene.table = n && s.spot ? inUse(n, s.day).map((k) => ({ kind: n.plants[k]!.kind, looks: looksOn(n.plants[k]!, s.day), has: near !== null && near.plants[k]! > 0 })) : null;
    if (intro && intro.run !== null) scene.tend(s, screen);
    else if (scene.open && s.spot) {
      const leaf = scene.gather(s, busyness(meta.weeks, s.day), screen, way, airNow());
      way = 0;
      if (leaf !== s.leaf) store.set({ leaf });
    }
    words();
    drawLine();
    paintDay = s.day;
    changed = false;
    idle = 0; // something may look different
  };

  /** The season line, or the evening's. */
  const drawLine = () => {
    const s = store.get();
    const n = evening();
    if (!n) return ribbon.draw(s.day, season(s));
    ribbon.drawEvening({ amounts: n.sweeps.amounts, k: n.k, hours: hoursOf(n.evening, n.sweeps), clock: clockOf(n.evening, n.sweeps, n.k) });
  };

  let idle = 0;
  let clockAt = -1;
  let pictured = '';
  let frames = 0;
  /** `dt`: seconds, kept short so that nothing jumps on a slow frame. `clock`: seconds that really passed, for the opening and the playing
   *  season, which should take as long on a slow phone as on a fast one. */
  const frame = (dt: number, clock = dt) => {
    time += dt;
    let drawn = 1;
    if (intro) drawn = openOn(clock);
    runReveal(dt);
    if (gliding !== null) {
      const day = lerp(store.get().day, gliding, follow(9, dt));
      const there = Math.abs(day - gliding) < 0.4;
      store.set({ day: there ? gliding : day });
      if (there) {
        gliding = null;
        save();
      }
    }
    if (playing) {
      const day = Math.min(playing.to, store.get().day + playing.speed * clock);
      store.set({ day });
      if (playing && day >= playing.to) pause();
    }
    const s = store.get();
    const to = goal();
    if (!pinch && R !== to) {
      const was = R;
      const far = to < 1 !== R < 1 || Math.abs(Math.log(R / to)) > 1;
      R = still ? to : Math.exp(lerp(Math.log(R), Math.log(to), follow(far ? 2.3 : 5, dt)));
      if (Math.abs(R / to - 1) < 0.001) R = to;
      if (anchor && !s.spot) focus = between(anchor, focus, R / was);
      if (R === to || s.spot) anchor = null;
    }
    // the season's look need not change on every frame while it plays
    const runs = playing || (intro && (!intro.down || intro.run !== null));
    scene.passing(intro !== null);
    if (changed && (!runs || Math.abs(s.day - paintDay) > 0.15 || paintDay < 0)) refresh();
    if (scene.open && !s.spot && R > 2.4) {
      scene.leave();
      creature.drop();
    }
    const sun = s.hour !== null && s.spot ? sunHeight(s.hour, s.day, s.spot) : null;
    const lit = sun !== null ? darkness(sun) : Number(s.night || (intro !== null && !intro.down && leanIn(intro.t, intro).dusk));
    // dusk takes its time: there is a sunset to see
    if (night !== lit) {
      night = still ? lit : night + clamp(lit - night, -dt * (sun === null ? 0.42 : 1.6), dt * (sun === null ? 0.42 : 1.6));
      ear.refresh();
    }
    const near = (a: number, b: number) => (still || Math.abs(a - b) < 0.004 ? b : lerp(a, b, follow(5, dt)));
    gold = near(gold, sun === null ? 0 : ease(-7, 1, sun) * (1 - ease(6, 26, sun)));
    mist = near(mist, sun === null || !isMorning(s.hour!, s.day, s.spot!) ? 0 : ease(-9, 1, sun) * (1 - ease(7, 19, sun)));
    const air = sun === null ? null : airNow();
    rain = near(rain, air ? ease(0.05, 5, air.rain) ** 0.6 : 0);
    cloud = near(cloud, air ? Math.max(ease(0.35, 1, air.cloud), ease(0.05, 0.6, air.rain)) : 0);
    const one = Number(s.follow !== null || s.evening !== null || s.risk !== null || (s.waiting && dots.only !== null));
    following = still || Math.abs(one - following) < 0.01 ? one : lerp(following, one, follow(4, dt));

    const p = phase(R);
    const spot = s.spot ?? scene.open?.spot ?? null;
    if (spot) focus = between(focus, spot, p.hold);
    else if (aim && !pinch) focus = between(focus, aim, still ? 1 : follow(3, dt));
    else if (!pinch && !intro && rest === fit) focus = nearest([home], focus.x, focus.z).distance < 0.002 ? home : between(focus, home, still ? 1 : follow(3, dt));
    const b = scene.find(s.insect) ?? (closing && scene.open && scene.find(closing.s) === closing ? closing : null); // one just closed is left behind, not dropped
    closing = b;
    stands = near(stands, creature.standing * (1 - mates.near));
    const at = pose(R, focus, spot, b ? { ...b.aim, distance: portrait(b), high: ease(0, 1, mates.near) - 1.8 * stands } : null, screen, scene.open && { ...beds.at, pull: beds.pull });
    v = {
      camera: cameraMatrix(FOV, screen.w / screen.h, 0.008, 120, at), ratio, ...screen, foot, R, tilt: p.tilt, dive: p.dive, rise: p.rise, focus, time, day: s.day,
      night, gold: gold * (1 - 0.85 * cloud), mist: mist * (1 - rain), rain, cloud, side: s.hour !== null && s.spot && isMorning(s.hour, s.day, s.spot) ? -1 : 1, following, horizon: lerp(40, 7, p.tilt), spot: spot ?? focus, pigment: pigment(s.day),
      snow: snowOn(s.day), low: low(s.day), seed: skySeed(spot ?? focus), drawn,
    };
    // beside the map there is no hurry: a picture every third frame keeps the season running smoothly
    if (scene.open || (parade.here && ++frames % 3 === 0)) shelf.work(5, (n) => scene.needs(n) || parade.needs(n));
    if (scene.open) {
      const was = scene.life.moment;
      scene.heading = gliding;
      scene.step(dt, v, s.insect);
      if (scene.life.moment?.say !== was?.say) {
        changed = true;
        if (was && scene.life.moment) kept.lived = true; // from one part of its life to the next: no need to be told how
      }
    }
    const above = !s.spot && !intro && p.dive < 0.05 && R > 2; // the map's own marks
    const wide = !scene.open && !s.spot && s.follow === null && s.evening === null && s.risk === null && !s.waiting && s.tree === null && R > fit * 0.8;
    const south = screen.h / 2 + (7 - home.z) / unitsPerPixel(screen, fit); // where Kentucky starts, with the map at rest
    parade.step(dt, s.day, s.night, wide, screen, south, foot);
    const wants = Number(s.needs !== null && country?.s === s.needs);
    ground.need = still || Math.abs(wants - ground.need) < 0.01 ? wants : lerp(ground.need, wants, follow(4, dt));
    names.place(scene, v, s.day, s.insect !== null);
    const beside = s.insect === null ? aroundHere() : null;
    plantNames.place(scene, v, beside && new Map(needsOf(CAST[s.needs!]!.i)!.plants.map((o, k) => [o.kind, { name: o.name[0]!.toUpperCase() + o.name.slice(1), photos: beside.plants[k]! }])));
    const marks = rings.place(v, s.day, above && s.follow === null && s.risk === null && !s.waiting && !s.night);
    if (s.risk !== null) areas.place(v);
    const waiting = waits.place(v, s.waiting ? waited() : [], s.waiting && above && s.tree === null, $('sun').getBoundingClientRect().bottom);
    marks.push(...waiting, ...lines.draw(v, above && s.risk === null && s.evening === null ? front() : null, [...waiting, ...towns.taken]));
    marks.push(...glows.place(v, nights.list, above && s.follow === null && s.evening === null && night > 0.6));
    marks.push(...parade.taken());
    towns.place(v, marks, s.night && s.evening === null, foot);
    const n = evening();
    const others = s.follow === null && above;
    if (n || others) nights.step(dt, n, running, still);
    if (n && Math.round(n.k * 4) !== clockAt) {
      clockAt = Math.round(n.k * 4);
      say($('date'), clockOf(n.evening, n.sweeps, n.k));
      drawLine();
    }

    const under = { w: screen.w, h: screen.h, foot, day: s.day, night };
    if (mates.step(dt, { ...under, deep: creature.deep }, about)) changed = true;
    tree?.step(dt, under);
    guide?.step(dt, { ...under, top: icons() });
    if (tree?.covers || guide?.covers) {
      idle = 0; // the drawing behind it rests
      return;
    }
    sheets.step(clock, v, fit, intro !== null);
    const picture = [R, focus.x, focus.z, s.day, following, ground.need, night, dots.size, nights.list.length, running ? 0 : n?.k, screen.w, screen.h, ratio, drawn].join();
    idle = scene.open || sheets.busy || dots.busy || picture !== pictured || (still && parade.unsettled) ? 0 : idle + 1;
    pictured = picture;
    // with only the insects beside the map moving, or the radar's evenings, every other frame is enough, and spares the battery
    const lively = still ? running && n !== null : parade.here || (n ? running : others && night > 0 && nights.list.length > 0);
    if (idle > 2 && (!lively || idle % 2)) return;
    if (landscape.covers) {
      gl.disable(gl.BLEND); // nothing of the ground or the sky shows
    } else {
      if (p.tilt > 0.3) sky.draw(v);
      ground.draw(v, sheets);
    }
    pen.draw(v);
    if (s.evening === null && s.risk === null) dots.draw(v, dt);
    else dots.rest();
    if (s.follow === null) nights.draw(v, n); // on one insect's map it would look like that insect
    scene.taken = creature.holds;
    scene.draw(v, s.insect, ease(0, 1, mates.near), creature.turn, creature.stance);
    creature.step(clock, embodied(), scene.life.look ?? 'itself');
    parade.draw(painter, screen, time, night);
  };
  // a phone that cannot keep up gets a softer picture, not a jerky one
  let pace = 16;
  const watchPace = (ms: number) => {
    if (idle > 2 || ms > 200) return;
    pace = pace * 0.95 + ms * 0.05;
    if (pace < 27 || ratio <= 1) return;
    ratio = Math.max(1, ratio - 0.35);
    pace = 16;
    sharpen();
  };
  let last = 0;
  let odd = false;
  /** One late frame must not make the picture jump, so a step is short; but where every frame is late, short steps would be slow motion. */
  let usual = 0;
  const tick = (ms: number) => {
    requestAnimationFrame(tick);
    const passed = (ms - last) / 1000 || 0;
    // a living insect comes first: the meadow behind it moves at half speed, and rests while the insect covers it and one does not go round it
    if (creature.deep && !wiped && !(creature.turning && (odd = !odd))) {
      last = ms;
      creature.step(passed, embodied(), scene.life.look ?? 'itself');
      if (changed) refresh();
      return;
    }
    if (creature.up && R === goal() && !changed && !creature.turning && !wiped && (odd = !odd)) return;
    if (!creature.up) watchPace(ms - last);
    const real = Math.min(0.25, passed);
    wiped = false;
    frame(Math.min(real, Math.max(0.05, usual)), real);
    usual = lerp(usual, real, 0.2);
    last = ms;
  };

  showSun();
  showPlaying();
  resize();
  const first = store.get();
  if (plain) setOut();
  else if (first.spot) void openMeadow(first.spot);
  if (first.follow !== null) wantMap(first.follow);
  if (first.needs !== null) needsOf(CAST[first.needs]!.i) ? wantCountry(first.needs) : store.set({ needs: null });
  if (first.tree !== null) void openTree(null, first.tree);
  dots.dark = first.night;
  if (first.evening !== null) rest = R = Math.max(R_MIN_MAP, 5.4);
  if (first.night && !first.spot) void nightfall();
  // the opening starts on bare paper: its first photographs have until the pen is done
  const photographs = wantDots(store.get().day);
  if (!intro) await Promise.race([photographs, new Promise((r) => setTimeout(r, 1200))]);
  document.body.classList.add('ready');
  setTimeout(() => $('load').remove(), 900); // faded out by now
  // while the visitor looks at the map, get the meadow's shaders and plants ready, one between frames
  const warm = () => void (scene.warm(store.get().day) && setTimeout(warm, 60));
  setTimeout(warm, intro ? 200 : 600);

  // for the browser tests and for stepping the page frame by frame
  Object.assign(window, { journal: { store, frame, scene, creature, view: () => v, cells: () => journal.cells.map((c) => ({ lat: latOf(c.z), lng: lngOf(c.x) })), at: () => ({ lat: latOf(focus.z), lng: lngOf(focus.x) }) } });
  if (!('HOLD' in window)) requestAnimationFrame(tick);
}

// Offline, by src/sw.js, shared with the forecast map: it keeps each file this page asks for, so a place seen once opens without a signal.
if (__HATCH_SW__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  // On a first visit it starts late. It is told what was fetched before, so that one visit is enough: once it is there, when what was
  // on its way has come, and on leaving.
  if (!navigator.serviceWorker.controller) {
    const tell = () => {
      const early = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => /\/(journal|assets)\//.test(u));
      navigator.serviceWorker.controller?.postMessage([...new Set([...early, ...fetched])]);
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => (tell(), setTimeout(tell, 8000)), { once: true });
    addEventListener('visibilitychange', () => document.hidden && tell());
  }
}

start().catch((e: unknown) => {
  console.error(e);
  const text = e instanceof Error && e.message === 'no WebGL2' ? 'This browser cannot draw the map. A newer one can.' : 'The season could not load.';
  $('load-text').textContent = text;
  $('load-again').hidden = false;
  $('load-again').onclick = () => location.reload();
});
