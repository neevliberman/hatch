// Hatch in pencil and ink. Pencil: what should be out here today. Ink: what people photographed.
//
//   state.ts      what the page shows (day, spot, insect...); everything reads it, only `store.set` changes it
//   rules/        how it behaves, as plain functions with tests: dates, places, zoom, who is out, spacing
//   data/         the files, fetched a piece at a time
//   map/ meadow/  drawing        ui/  words, buttons, the season ribbon        hands.ts  fingers, mouse and wheel
//
// This file joins them: it answers taps and pinches by changing the state, and runs the drawing loop.
import './journal.css';
import { hasLife } from './art/life.ts';
import { dark, mix } from './art/pen.ts';
import { Shelf } from './art/shelf.ts';
import { CAST } from './art/species.ts';
import { drawSun } from './art/sun.ts';
import { WINTER } from './art/winter.ts';
import { Creature } from './creature/creature.ts';
import { fromSite, Journal } from './data/journal.ts';
import { TOWNS } from './data/towns.ts';
import { cameraMatrix, project } from './gl/gl.ts';
import { noiseTexture } from './gl/noise.ts';
import { type Hands, listen } from './hands.ts';
import { Kept } from './kept.ts';
import { DotLayer } from './map/dots.ts';
import { type BaseMap, Ground } from './map/ground.ts';
import { PenLines } from './map/pen.ts';
import { Sky } from './map/sky.ts';
import { stageOn } from './meadow/life.ts';
import { Outdoors } from './meadow/outdoors.ts';
import { Painter } from './meadow/painter.ts';
import { Parade } from './meadow/parade.ts';
import { Garden } from './meadow/plants.ts';
import { Scene } from './meadow/scene.ts';
import { clamp, ease, follow, lerp } from './rules/maths.ts';
import { openingAt } from './rules/opening.ts';
import { low, moonPhase, skySeed, snowOn } from './rules/outdoors.ts';
import { anyDay, busyness, COLD, dateOf, FIRST_DAY, LAST_DAY, pigment, todayIs } from './rules/season.ts';
import { between, clampToMap, homeFor, latOf, lngOf, nearest, placeName, type Point } from './rules/space.ts';
import { firstWings } from './rules/winter.ts';
import { fitDistance, FOV, isShort, type Level, phase, portraitDistance, pose, R_MEADOW, R_MIN_MAP, R_TILT, restAt, S, type Screen, unitsPerPixel, zoomFocus } from './rules/zoom.ts';
import { singersHere } from './sound/singers.ts';
import { fromLink, levelOf, makeStore, slugOf, type State, toLink } from './state.ts';
import { fillCard } from './ui/card.ts';
import { $, say } from './ui/dom.ts';
import { Ear } from './ui/ear.ts';
import { InsectLabels, TownLabels } from './ui/labels.ts';
import { openMine } from './ui/mine.ts';
import { byWeek, cssColour, Ribbon, type Season } from './ui/ribbon.ts';
import { Rings } from './ui/rings.ts';
import { closeSheet, openMissing, wireSheets } from './ui/sheets.ts';
import { setTitle } from './ui/title.ts';
import type { View } from './view.ts';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const slugs = CAST.map((s) => slugOf(s.name));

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
    Promise.race([document.fonts.load("600 15px 'Caveat'"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}),
  ]);
  const { meta } = journal;

  // ---- the page's one state ----
  const linked = fromLink(location.search, slugs);
  if (linked.spot) linked.spot = journal.landing(linked.spot.x, linked.spot.z);
  const today = todayIs();
  const kept = new Kept();
  /** The opening plays for a visitor who comes for nothing in particular; any touch ends it. */
  let intro: { t: number; back: boolean } | null = Object.keys(linked).length || still ? null : { t: 0, back: kept.home !== null };
  const store = makeStore({ day: intro && !intro.back ? FIRST_DAY : today, spot: null, insect: null, follow: null, night: false, leaf: 0, ...linked });

  // ---- drawing ----
  const noise = noiseTexture(gl);
  const shelf = new Shelf(gl, CAST);
  const sky = new Sky(gl, noise);
  const ground = new Ground(gl, noise, base, journal.cells);
  const pen = new PenLines(gl, base);
  const dots = new DotLayer(gl, CAST, meta.box);
  const painter = new Painter(gl, noise, shelf);
  const outdoors = new Outdoors(gl, noise, still);
  const scene = new Scene(CAST, { painter, garden: new Garden(gl, still), outdoors }, meta.lately, still, (s, spot) => kept.mine(CAST[s]!.i, spot, meta.near) !== undefined);
  const parade = new Parade(CAST, shelf, journal.regional, meta.days, still, meet);
  const towns = new TownLabels(base.cities);
  const names = new InsectLabels(CAST, (s) => store.set({ insect: s }));
  const rings = new Rings(journal.found, CAST, reveal);
  const creature = new Creature({
    place: (b) => ({ ...scene.onScreen(b.now.x, b.now.y, b.now.z, v), length: (b.length * S) / unitsPerPixel(screen, R) }),
    inked: (b) => scene.inked(b.s, store.get().day),
    here: (b) => scene.insects.includes(b),
    close(wheel) {
      if (wheel) ears.deaf();
      store.set({ insect: null });
    },
    tap: (x, y) => tapMeadow(x, y, true),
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
  dropCreature = () => creature.drop();

  let screen: Screen = { w: innerWidth, h: innerHeight };
  let ratio = Math.min(devicePixelRatio, 2);
  let fit = fitDistance(screen);
  let home = homeFor(screen.h > screen.w); // where the map's middle rests
  let rest = fit; // where the map's own zoom rests
  let R = linked.spot ? R_MEADOW : fit;
  let focus: Point = home;
  let waking = false;
  let playing: { to: number; speed: number } | null = null;
  let pinch: { from: number; began: Level } | null = null;
  let lent = false; // its fingers are on the living insect, not on the drawing
  let night = 0;
  let following = 0;
  let time = 0;
  let way = 0; // which way along the meadow the last step went
  let paintDay = -1;
  let changed = true;
  let v!: View;
  let everywhere: { s: number; share: (cell: number, day: number) => number } | null = null;

  /** Where the camera is heading: it follows from the level alone. */
  const goal = (): number => {
    const level = levelOf(store.get());
    if (level === 'map') return rest;
    const b = scene.find(store.get().insect);
    return b ? portraitDistance(screen, b.frame) : R_MEADOW;
  };
  /** Where the header ends: the place's name (one line or two), the count under it, and the link to the firsts. */
  const headerFoot = () => $('title').getBoundingClientRect().top + (isShort(screen) ? 4 : $('where').offsetHeight + 72);
  /** The open meadow, if it is the one asked for: while the next one loads, the last is still on screen. */
  const meadow = () => (scene.open && scene.open.spot === store.get().spot ? scene.open : null);

  // ---- messages ----
  let hush: ReturnType<typeof setTimeout>;
  const tell = (text: string) => {
    $('say').textContent = text;
    $('say').classList.add('on');
    clearTimeout(hush);
    hush = setTimeout(() => $('say').classList.remove('on'), 3600);
  };
  let invited = kept.home !== null; // someone who has been down before knows how
  const invite = (on: boolean) => {
    if (on && invited) return;
    invited ||= !on;
    $('hint').classList.toggle('on', on);
  };

  // ---- the opening ----
  /** End it, wherever it was: the map is finished and the season stands at today. */
  function arrive(): void {
    if (!intro) return;
    const { back } = intro;
    intro = null;
    delete $('key').dataset.shown;
    R = rest = fit;
    if (!back) store.set({ day: today });
    changed = true;
    invite(true);
  }
  // Any touch or key ends it, and does nothing else on the drawing: the finger meant "enough", not a place on the map.
  let skipTap = false;
  document.addEventListener(
    'pointerdown',
    (e) => {
      skipTap = intro !== null && e.target === canvas;
      arrive();
    },
    true,
  );
  document.addEventListener('keydown', arrive, true);

  addEventListener('wheel', arrive, { capture: true, passive: true });

  // ---- going places ----
  const play = (to = LAST_DAY, speed = 16) => {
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
    if (playing) pause();
  };
  const showPlaying = () => {
    $('play').classList.toggle('on', playing !== null);
    $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play the season');
  };
  const land = (x: number, z: number) => {
    const spot = journal.landing(x, z);
    if (!spot) return tell('Hatch covers seven states so far. Tap inside them.');
    invite(false);
    kept.home = spot;
    store.set({ spot, insect: null, leaf: 0 });
    record(); // at once: Back must undo it from the first moment
  };
  /** One of the three beside the map: its own map, or in winter what it is doing now. */
  function meet(s: number): void {
    invite(false);
    if (store.get().day >= COLD) tell(WINTER[CAST[s]!.name]!.say);
    else store.set({ follow: s });
  }
  /** A guess that came true: go to its page some days before the photo, and let the season run through that day. */
  let shown = -1;
  let revealing: { spot: Point; day: number; s: number; wait: number } | null = null;
  function reveal(k: number): void {
    const f = journal.found[k]!;
    shown = k;
    takeOver();
    rest = fit;
    store.set({ follow: null, insect: null, night: false, day: still ? f.day : f.day < COLD ? Math.max(FIRST_DAY, f.day - 6) : Math.max(COLD, f.day - 7) });
    land(f.spot.x, f.spot.z);
    // what was pressed to get here has gone; the way back up takes its place
    setTimeout(() => document.activeElement === document.body && $('back').focus({ preventScroll: true }), 60);
    const { spot } = store.get();
    if (still || !spot) tell(cheer(f.s));
    else revealing = { spot, day: f.day, s: f.s, wait: 1.3 };
  }
  const cheer = (s: number) => `A guess came true: ${CAST[s]!.name}`;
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
    store.set({ spot: null });
    record();
  };
  const back = () => {
    if (entry().meadow && creature.back()) return; // a second quick press is already at the map's entry, and goes there
    if (store.get().insect === null) rise();
    else store.set({ insect: null });
  };
  const walk = (step: 1 | -1) => {
    const s = store.get();
    if (!scene.open || s.insect !== null || scene.leaves < 2) return;
    pause();
    way = step;
    store.set({ leaf: (s.leaf + step + scene.leaves) % scene.leaves });
  };
  /** The insect that should have a body in three dimensions: the open one, unless it is asleep, still an egg or a caterpillar, or not
   *  built yet. */
  const embodied = () => {
    const b = scene.find(store.get().insect);
    return b && meadow() && !b.winter && b.life > 0.99 && !scene.life.young && scene.life.itself > 0.99 && creature.has(b.s) ? b : null;
  };

  // The dots, about a month at a time and only as far as the season has been played, since they are most of the download. A part that
  // fails leaves its weeks without dots and is asked for again the next time that day comes round.
  const asked = new Set<number>();
  const wantDots = (day: number): Promise<unknown> => {
    const ahead = day + 25; // about two seconds of the season playing
    const parts = meta.dots.flatMap((from, k) => ((from <= ahead && (meta.dots[k + 1] ?? 999) > day - 22) || store.get().follow !== null) && !asked.has(k) ? [k] : []);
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
  let explained = false;
  const explain = () => {
    const s = store.get();
    if (!meadow() || s.insect !== null || revealing || s.day >= COLD || scene.here.every((k) => scene.inked(k, s.day))) return;
    explained = true;
    tell('In color: photographed nearby lately. In pencil: still to be found.');
  };
  let opening: Point | null = null;
  const openMeadow = async (spot: Point) => {
    opening = spot;
    try {
      const data = await journal.meadow(spot);
      if (opening !== spot) return; // somewhere else by now
      words(); // the name's length decides where the insects may start
      scene.enter(spot, data, screen, headerFoot());
      changed = true;
      if (!explained) setTimeout(explain, 1800);
      if (store.get().day < COLD) setTimeout(() => meadow() && creature.prepare(), 1500); // once the way down is over
    } catch {
      if (opening !== spot) return;
      tell('That meadow could not load. Check your connection and tap again.');
      rise();
    }
  };
  store.watch((now, was) => {
    changed = true;
    if (now.spot !== was.spot) {
      opening = null;
      if (now.spot) void openMeadow(now.spot);
    }
    if (now.insect !== null && now.insect !== was.insect) pause();
    // most insects cannot be followed into winter: their meadow goes to sleep around them
    if (now.insect !== null && !waking && now.insect === was.insect && now.day >= COLD !== was.day >= COLD && !hasLife(CAST[now.insect]!.name)) store.set({ insect: null });
    if (now.follow !== was.follow) {
      dots.only = now.follow;
      const s = now.follow;
      if (s !== null && everywhere?.s !== s)
        journal.everywhere(s).then(
          (share) => {
            if (store.get().follow !== s) return; // another insect by now
            everywhere = { s, share };
            changed = true;
          },
          () => store.get().follow === s && tell('That map could not load. Check your connection and try again.'),
        );
    }
    if (now.night !== was.night || now.night) showSun();
    if (!now.spot && (now.day !== was.day || now.follow !== was.follow || was.spot)) void wantDots(now.day);
    if (now.insect === null && was.insect !== null && now.spot) names.focusOn = $('card').contains(document.activeElement) || document.activeElement?.id === 'creature' ? was.insect : null;
    save();
  });

  // ---- the address bar ----
  // Going down into a meadow is a step that the phone's Back button undoes, and so is going so close to an insect that it fills the screen. Each step is an entry in
  // the browser's history that knows what it is; `record` brings the two in line.
  interface Entry {
    meadow: boolean;
    /** there because of a step on this page, so going back stays on it */
    stepped: boolean;
    /** so close to an insect that it fills the screen */
    deep?: boolean;
  }
  const entry = (): Entry => (history.state as Entry | null) ?? { meadow: false, stepped: false };
  const link = () => toLink(store.get(), meta.year, slugs);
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
  addEventListener('popstate', () => {
    if (returning) {
      returning = false;
      return record();
    }
    takeOver();
    clearTimeout(saving);
    if (entry().meadow && creature.back()) return; // a second quick press is already at the map's entry, and goes there
    if (entry().deep) return stepBack(); // Forward, to a close look long since over
    const to = fromLink(location.search, slugs);
    if (to.spot) to.spot = journal.landing(to.spot.x, to.spot.z);
    else rest = fit;
    store.set({ spot: null, insect: null, follow: null, night: false, ...to });
  });
  if (!history.state) history.replaceState({ meadow: store.get().spot !== null, stepped: false } satisfies Entry, '');
  if (entry().deep) stepBack(); // reloaded close to an insect: the page starts at the whole animal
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
    const key = phase === null ? 'sun' : `moon ${Math.round(phase * 28)}`;
    if (key === sunShown) return;
    sunShown = key;
    $('sun-drawing').replaceChildren(drawSun(phase));
    $('sun').setAttribute('aria-label', s.night ? 'Bring back the day' : 'Turn to night');
  };
  /** "in 13 weeks", counted from the day shown, or "around Mar 21" once it is close. */
  const soon = (day: number) => {
    const left = day + 365 - store.get().day;
    return left > 10 ? `in ${Math.round(left / 7)} weeks` : `around ${dateOf(meta.year, day + 365)}`;
  };
  const wintering = CAST.filter((sp) => WINTER[sp.name]!.as !== 'away').length;
  const words = () => {
    const s = store.get();
    const level = levelOf(s);
    const inMeadow = level !== 'map';
    const cl = document.body.classList;
    cl.toggle('low', inMeadow);
    cl.toggle('close', level === 'portrait');
    cl.toggle('night', s.night);
    cl.toggle('one', s.follow !== null);
    say($('date'), dateOf(meta.year, s.day));
    const cold = s.day >= COLD;
    const open = meadow();
    let title: string;
    let line = '';
    if (inMeadow) {
      title = creature.deep && s.insect !== null ? CAST[s.insect]!.name : placeName(TOWNS, s.spot!.x, s.spot!.z);
      const all = scene.here.length;
      const seen = scene.here.filter((k) => scene.photosLately(k, s.day)).length;
      if (!open) line = 'Looking around...';
      else if (cold) line = `${all} wintering here. Butterflies ${soon(firstWings(CAST, open.data.seen, open.data.share, meta.days, meta.weeks))}.`;
      else if (!all) line = s.night ? 'Too early for the night shift.' : 'Quiet. Most insects are still asleep.';
      else line = all > seen ? `${seen} of ${all} photographed lately` : `All ${all} photographed lately`;
    } else if (s.follow !== null) title = CAST[s.follow]!.name;
    else {
      title = cold && !intro ? 'Asleep till spring' : 'Midwest insects';
      if (cold && !intro) line = `${wintering} insects are hiding here.`;
    }
    // while the season plays the count would be read out without end
    $('line').setAttribute('aria-live', playing || intro ? 'off' : 'polite');
    say($('line'), line);
    $('key').style.setProperty('--land', cssColour(pigment(s.day)));
    $('key').hidden = !inMeadow && cold && !intro;
    say($('hint'), cold ? 'Tap your town. See who is asleep.' : 'Tap your town. See what is flying.');
    const missing = open ? open.data.likely.length + open.data.rare.length : 0;
    $('b-firsts').hidden = !(level === 'meadow' && missing && !cold);
    say($('b-firsts'), `${missing} firsts`);
    $('more').hidden = !(level === 'meadow' && open && scene.leaves > 1);
    say($('more-n'), `${s.leaf + 1} of ${scene.leaves}`);
    $('unfollow').hidden = s.follow === null;
    $('now').hidden = Math.abs(s.day - today) < 1.5 || playing !== null || intro !== null;
    ear.refresh();
    setTitle(title); // last: what else is in the header decides how large it can be
    const card = level === 'portrait' && open !== null;
    if (card) {
      fillCard(journal, CAST, scene, kept, s.insect!, s.day);
      $('c-wake').hidden = !cold;
    }
    if (card && $('card').hidden) {
      $('card').hidden = false;
      $('card').focus({ preventScroll: true });
    }
    $('card').hidden = !card;
  };

  const ear = new Ear($<HTMLButtonElement>('b-ear'), {
    scene: () => (meadow() ? singersHere({ cast: CAST, here: scene.here, peak: scene.open!.data.peak, day: store.get().day, night }) : null),
    tell,
  });
  const ribbon = new Ribbon($<HTMLCanvasElement>('ribbon'), meta.year, today, {
    drag(day) {
      takeOver();
      store.set({ day });
    },
    nudge(days) {
      takeOver();
      store.set({ day: Math.round(store.get().day) + days });
    },
    drop: save,
  });
  const season = (s: State): Season => {
    const open = meadow();
    const one = s.insect ?? s.follow;
    const pale = s.night;
    if (one === null) return { expected: null, photos: open ? byWeek(...open.data.seen) : [...meta.weeks, 0], colour: cssColour(pigment(s.day)), pale };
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
    if (b && b.s !== insect) store.set({ insect: b.s });
    else if (!b || beside) store.set({ insect: null });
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
        if (star !== null) return meet(star);
        const p = groundAt(x, y);
        return land(p.x, p.z);
      }
      tapMeadow(x, y);
    },
    drag(dx, dy) {
      if (store.get().spot) return;
      const u = unitsPerPixel(screen, R);
      focus = clampToMap(focus.x - dx * u, focus.z - dy * u);
      if (rest === fit) rest = Math.min(fit, R * 0.999); // dragged on purpose: it need not drift home
      changed = true;
    },
    swipe: walk,
    pinchStart() {
      pinch = { from: R, began: levelOf(store.get()) };
      invite(false);
      if (!store.get().spot) pause();
    },
    pinch({ ratio: by, under, x, y }) {
      if (!pinch) return;
      let to = clamp(pinch.from * by, 0.05, fit * 1.05);
      const s = store.get();
      if (s.spot && to > R_TILT * 0.7) store.set({ spot: null });
      else if (!s.spot && to < R_TILT * 0.66) {
        const spot = journal.landing(under.x, under.z);
        if (spot) store.set({ spot });
        else to = R_TILT * 0.66;
      } else if (!s.spot && to < R_TILT * 1.6) {
        const spot = journal.landing(under.x, under.z);
        if (spot) journal.prefetch(spot);
      }
      if (to > R_TILT * 0.66 && !store.get().spot) focus = zoomFocus(focus, R, to, under, fit, home);
      if (to < R_MEADOW * 0.8 && s.spot && s.insect === null) {
        const b = scene.open && scene.under(x, y, v);
        if (b) store.set({ insect: b.s });
        else to = R_MEADOW * 0.8;
      }
      if (s.insect !== null && to > R_MEADOW * 0.95) store.set({ insect: null });
      if (s.insect !== null) to = Math.max(to, goal() * 0.6);
      R = to;
      changed = true;
    },
    pinchEnd() {
      lent = false;
      if (!pinch) return;
      const s = store.get();
      const to = restAt(levelOf(s), R, R / pinch.from, pinch.began);
      if (to === 'stay') rest = clamp(R, R_MIN_MAP, fit);
      else if (to === 'map') {
        rest = R > pinch.from ? fit : R_MIN_MAP;
        store.set({ spot: null });
      } else if (to === 'meadow') store.set({ insect: null });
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
    if (e.key === 'Escape' && store.get().spot) back();
    else if (e.key === 'ArrowRight') walk(1);
    else if (e.key === 'ArrowLeft') walk(-1);
  });
  $('play').onclick = () => {
    invite(false);
    const was = playing;
    takeOver();
    if (!was) {
      const { day } = store.get();
      if (day >= LAST_DAY - 1 || (day >= COLD && Math.abs(day - today) < 1.5)) store.set({ day: FIRST_DAY }); // out of winter, into spring
      play(LAST_DAY, store.get().spot ? 9 : 16);
    }
  };
  $('back').onclick = back;
  $('sun').onclick = () => store.set({ night: !store.get().night, leaf: 0 });
  $('prev').onclick = () => walk(-1);
  $('next').onclick = () => walk(1);
  $('c-close').onclick = () => store.set({ insect: null });
  $('c-wake').onclick = () => {
    // from its winter bed to its best day of the year here
    const { insect } = store.get();
    const open = meadow();
    if (insect === null || !open) return;
    takeOver();
    const { days, weeks } = meta;
    // grown and here, that is: in between it may be an egg again
    const grown = (d: number) => (stageOn(CAST[insect]!.name, d)?.moment.stage ?? 'adult') === 'adult';
    const worth = days.map((d) => (d < COLD && grown(d) ? open.data.share(insect, d) * weeks[Math.min(weeks.length - 1, Math.floor(d / 7))]! : 0));
    waking = true;
    store.set({ day: days[worth.indexOf(Math.max(...worth))]!, night: Boolean(CAST[insect]!.n) });
    waking = false;
    $('card').focus({ preventScroll: true });
  };
  $('c-map').onclick = () => {
    rest = fit;
    store.set({ spot: null, follow: store.get().insect });
    record();
  };
  $('unfollow').onclick = () => store.set({ follow: null });
  $('b-page').onclick = $('b-firsts').onclick = () => openMissing(journal, CAST, scene);
  $('b-mine').onclick = () => openMine(CAST, kept);
  $('c-mine').onclick = () => {
    const { insect, spot } = store.get();
    if (insect !== null && spot) kept.toggle(CAST[insect]!.i, spot, meta.near);
  };
  $('now').onclick = () => {
    takeOver();
    store.set({ day: today });
    $('ribbon').focus({ preventScroll: true }); // the button goes away
  };
  kept.watch(() => (changed = true));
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
    `The guesses use records up to ${through}. By ${until}, ${came.toLocaleString('en-US')} of ${made.toLocaleString('en-US')} had been photographed for the first time.`,
  );
  for (const el of document.querySelectorAll('.year')) el.textContent = String(meta.year);
  wireSheets({
    go: ({ x, z }) => land(x, z),
    blank() {
      // somewhere with little ink today and plenty of drawn insects still to be recorded
      const ink = new Float32Array(journal.cells.length);
      journal.inkOn(store.get().day, ink);
      const order = journal.cells.map((_, c) => ({ c, v: ink[c]! + Math.random() * 30 })).sort((a, b) => a.v - b.v);
      const { c } = order.find((o) => journal.firsts[o.c]! > 3) ?? order[0]!;
      land(journal.cells[c]!.x, journal.cells[c]!.z);
    },
  });

  // ---- the size of the screen ----
  const resize = () => {
    screen = { w: innerWidth, h: innerHeight };
    const was = fit;
    fit = fitDistance(screen);
    home = homeFor(screen.h > screen.w);
    if (rest === was || rest > fit) rest = fit;
    if (R === was) R = fit;
    sharpen();
    if (scene.open) scene.resize(screen, headerFoot());
    changed = true;
  };
  /** As many dots as `ratio` says. */
  const sharpen = () => {
    canvas.width = Math.round(screen.w * ratio);
    canvas.height = Math.round(screen.h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  addEventListener('resize', resize);

  // ---- every frame ----
  const seen = new Float32Array(journal.cells.length);
  const expected = new Float32Array(journal.cells.length);
  const refresh = () => {
    const s = store.get();
    journal.inkOn(s.day, seen);
    const fallen = 1 - ease(330, 348, s.day); // the last autumn color goes under the snow
    for (let c = 0; c < seen.length; c++) seen[c]! *= fallen;
    const all = everywhere && everywhere.s === s.follow ? everywhere.share : null;
    const top = s.follow === null ? 1 : journal.species[s.follow]!.top;
    for (let c = 0; c < expected.length; c++) expected[c] = all ? 255 * clamp((all(c, s.day) / top) ** 0.5) : 0;
    ground.paint(seen, expected);
    if (scene.open && s.spot) {
      const leaf = scene.gather(s, busyness(meta.weeks, s.day), screen, way);
      way = 0;
      if (leaf !== s.leaf) store.set({ leaf });
    }
    words();
    ribbon.draw(s.day, season(s));
    paintDay = s.day;
    changed = false;
    idle = 0; // something may look different
  };

  let idle = 0;
  let pictured = '';
  let frames = 0;
  /** `dt`: seconds, kept short so that nothing jumps on a slow frame. `clock`: seconds that really passed, for the opening and the playing
   *  season, which should take as long on a slow phone as on a fast one. */
  const frame = (dt: number, clock = dt) => {
    time += dt;
    let drawn = 1;
    if (intro) {
      const { back } = intro;
      const o = openingAt((intro.t += clock), back, today, fit, home, screen);
      drawn = o.drawn;
      R = rest = o.R;
      focus = o.focus;
      $('key').dataset.shown = String(o.key);
      store.set({ day: o.day });
      if (o.done) {
        arrive();
        drawn = 1;
        if (back && kept.home) land(kept.home.x, kept.home.z);
      }
    }
    runReveal(dt);
    if (playing) {
      const day = Math.min(playing.to, store.get().day + playing.speed * clock);
      store.set({ day });
      if (playing && day >= playing.to) {
        pause();
        if (!store.get().spot) invite(true);
      }
    }
    const s = store.get();
    const to = goal();
    if (!pinch && R !== to) {
      const far = to < 1 !== R < 1 || Math.abs(Math.log(R / to)) > 1;
      R = still ? to : Math.exp(lerp(Math.log(R), Math.log(to), follow(far ? 2.3 : 5, dt)));
      if (Math.abs(R / to - 1) < 0.001) R = to;
    }
    // the season's look need not change on every frame while it plays
    if (changed && ((!playing && !intro) || Math.abs(s.day - paintDay) > 0.15 || paintDay < 0)) refresh();
    if (scene.open && !s.spot && R > 2.4) {
      scene.leave();
      creature.drop();
    }
    const lit = Number(s.night);
    // dusk takes its time: there is a sunset to see
    if (night !== lit) {
      night = still ? lit : night + clamp(lit - night, -dt * 0.42, dt * 0.42);
      ear.refresh();
    }
    const one = Number(s.follow !== null);
    following = still || Math.abs(one - following) < 0.01 ? one : lerp(following, one, follow(4, dt));

    const p = phase(R);
    const spot = s.spot ?? scene.open?.spot ?? null;
    if (spot) focus = between(focus, spot, p.hold);
    else if (!pinch && !intro && rest === fit) focus = nearest([home], focus.x, focus.z).distance < 0.002 ? home : between(focus, home, still ? 1 : follow(3, dt));
    const b = scene.find(s.insect);
    const at = pose(R, focus, spot, b ? { ...b.now, distance: portraitDistance(screen, b.frame) } : null, screen);
    v = {
      camera: cameraMatrix(FOV, screen.w / screen.h, 0.008, 120, at), ratio, ...screen, R, tilt: p.tilt, dive: p.dive, rise: p.rise, time, day: s.day,
      night: night * p.dive, following, horizon: lerp(40, 7, p.tilt), spot: spot ?? focus, pigment: pigment(s.day),
      snow: snowOn(s.day), low: low(s.day), seed: skySeed(spot ?? focus), drawn,
    };
    // beside the map there is no hurry: a picture every third frame keeps the season running smoothly
    if (scene.open || (parade.here && ++frames % 3 === 0)) shelf.work(5, (n) => scene.needs(n) || parade.needs(n));
    if (scene.open) {
      const was = scene.life.moment;
      scene.step(dt, s.day, s.insect);
      if (scene.life.moment?.say !== was?.say) {
        changed = true;
        if (was && scene.life.moment) kept.lived = true; // from one part of its life to the next: no need to be told how
      }
    }
    const wide = !scene.open && !s.spot && s.follow === null && R > fit * (intro && screen.w > screen.h ? 0.88 : 0.8);
    const south = project(v.camera, 0, 0, 7, screen.w, screen.h).y; // where Kentucky would start
    parade.step(dt, s.day, wide, screen, south);
    names.place(scene, v, s.day, s.insect !== null);
    towns.place(v, rings.place(v, s.day, p.dive < 0.05 && R > 2 && !intro && !s.spot && s.follow === null));
    placeSun();

    const picture = [R, focus.x, focus.z, s.day, following, night, dots.size, screen.w, screen.h, ratio, drawn].join();
    idle = scene.open || picture !== pictured || (still && parade.unsettled) ? 0 : idle + 1;
    pictured = picture;
    // with only the insects beside the map moving, every other frame is enough, and spares the battery
    if (idle > 2 && (!parade.here || still || idle % 2)) return;
    if (p.tilt > 0.3) sky.draw(v);
    ground.draw(v);
    pen.draw(v);
    dots.draw(v);
    scene.draw(v, s.insect);
    creature.step(clock, embodied());
    parade.draw(painter, screen, time);
  };
  const placeSun = () => {
    const el = $('sun');
    const on = scene.grid && store.get().insect === null ? clamp(v.dive * 3 - 2) : 0;
    el.style.opacity = String(on);
    el.style.visibility = on > 0.05 ? 'visible' : 'hidden';
    if (scene.grid) el.style.translate = `${scene.grid.sun[0] - 42}px ${scene.grid.sun[1] - 42}px`;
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
  const tick = (ms: number) => {
    requestAnimationFrame(tick);
    const passed = (ms - last) / 1000 || 0;
    // a living insect comes first: the meadow behind it moves at half speed, and rests while the insect covers it
    if (creature.deep) {
      last = ms;
      creature.step(passed, embodied());
      if (changed) refresh();
      return;
    }
    if (creature.up && R === goal() && !changed && (odd = !odd)) return;
    if (!creature.up) watchPace(ms - last);
    frame(Math.min(0.05, passed), Math.min(0.25, passed));
    last = ms;
  };

  showSun();
  resize();
  dots.only = store.get().follow;
  const first = store.get();
  if (first.spot) void openMeadow(first.spot);
  if (first.follow !== null) store.set({ follow: null }), store.set({ follow: first.follow });
  await Promise.race([wantDots(store.get().day), new Promise((r) => setTimeout(r, 1200))]);
  document.body.classList.add('ready');
  setTimeout(() => $('load').remove(), 900); // faded out by now
  // while the visitor looks at the map, get the meadow's shaders and plants ready, one between frames
  const warm = () => void (scene.warm(store.get().day) && setTimeout(warm, 120));
  setTimeout(warm, intro && !intro.back ? 10000 : 600);
  if (!intro && !store.get().spot) invite(true);

  // for the browser tests and for stepping the page frame by frame
  Object.assign(window, { journal: { store, frame, scene, view: () => v, at: () => ({ lat: latOf(focus.z), lng: lngOf(focus.x) }) } });
  if (!('HOLD' in window)) requestAnimationFrame(tick);
}

// Offline, by src/sw.js, shared with the forecast map: it keeps each file this page asks for, so a place seen once opens without a signal.
if (__HATCH_SW__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

start().catch((e: unknown) => {
  console.error(e);
  const text = e instanceof Error && e.message === 'no WebGL2' ? 'This browser cannot draw the map. A newer one can.' : 'The season could not load.';
  $('load-text').textContent = text;
  $('load-again').hidden = false;
  $('load-again').onclick = () => location.reload();
});
