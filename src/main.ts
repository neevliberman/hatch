import './style.css';
import { LayerRegistry } from './core/registry';
import { dayOfYear, TimeAxis, type TimeSpec } from './core/timeAxis';
import { makeIntro, type Intro } from './ui/intro';
import { createLunaLayer, modeLabel, replayTimeSpec, setLive, type LunaLayer } from './layers/lunaReplay';
import { findSpecies, SPECIES } from './species';
import { mountSpeciesPicker } from './ui/speciesPicker';
import { ATLAS_YEAR, atlasKey } from './atlas/index';
import { data, LIVE, TYPICAL, type Mode } from './layers/lunaData';
import { inSeason, liveAvailable, loadLive, type Live } from './layers/liveData';
import { createMap, type Padding, type ProbeHit } from './map/map';
import { theme } from './map/basemap';
import { mountScrubber } from './ui/scrubber';
import { mountCaveatDrawer } from './ui/caveatDrawer';
import { mountLegend, showProbe } from './ui/panels';
import { mountFinder } from './ui/finder';
import { mountWarmSlider } from './ui/warmSlider';
import { mountMarginNotes } from './ui/marginNotes';
import { loadPlace, nearLine, savePlace, type Place } from './ui/near';
import type { Due } from './core/layer';
import { cellToLatLng, latLngToCell } from 'h3-js';
import { mountKeyExplore } from './ui/keyexplore';
import { GRID_RES, nearby } from './core/grid';
import { isDark, onTheme, toggleMode } from './theme';
import { markFor } from './ui/mark';
import { shareCard } from './ui/shareCard';
import { exoEnabled, mountExo } from './ui/exoPanel';
import { chorusEnabled, mountChorus } from './ui/chorusPanel';
import { isForecast, isHexes, type HatchLayer, type SeasonProfile } from './core/layer';
import { RADAR_HEAD, RADAR_LINKS, RADAR_SPECIES, radarDay } from './radar/index';
import type { Radar, View } from './radar/radarReplay';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SEEN_KEY = 'hatch.seen.v2';

/** The days of a layer's ribbon with anything going on: hexagons between "not yet" and "over", or sightings. */
function activeDays(p: SeasonProfile): [number, number] | null {
  const n = p.seen.length;
  const top = Math.max(...p.seen, ...(p.seenOnly ?? []).flatMap((o) => o.seen)) || 1;
  const busy = (i: number) =>
    1 - (p.bands[0]?.share[i] ?? 0) - (p.bands[p.bands.length - 1]?.share[i] ?? 0) > 0.01 || p.seen[i]! > 0.03 * top;
  let a = 0;
  let b = n - 1;
  while (a < n && !busy(a)) a++;
  while (b > a && !busy(b)) b--;
  return a < n ? [a, b] : null;
}

/**
 * Each species' slider spans its own season, not one fixed April to September for all: the whole months around the
 * days its ribbon has anything in (src/ui/scrubber.ts), so a summer beetle's ribbon isn't 40% empty paper. `s` is the
 * layer's full replay range, which the ribbon's day 0 is; live mode keeps its full range.
 */
function fitSeason(layer: HatchLayer, s: TimeSpec): TimeSpec {
  const p = s.asOf ? undefined : layer.profile?.();
  const on = p && activeDays(p);
  if (!on) return s;
  const DAY = TimeAxis.DAY;
  const a = new Date(s.start + Math.max(0, on[0] - 7) * DAY);
  const b = new Date(s.start + (on[1] + 7) * DAY);
  const start = Math.max(s.start, Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1));
  const end = Math.min(s.end, Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0));
  return start === s.start && end === s.end ? s : { ...s, start, end };
}

/** A ribbon cut to the slider's range: `off` days in from the layer's full range, `n` days long. */
function cutProfile(p: SeasonProfile, off: number, n: number): SeasonProfile {
  if (!off && n === p.seen.length) return p;
  const cut = (v: number[]) => v.slice(off, off + n);
  return {
    bands: p.bands.map((b) => ({ ...b, share: cut(b.share) })),
    seen: cut(p.seen),
    seenOnly: p.seenOnly?.map((o) => ({ ...o, seen: cut(o.seen) })),
    range: p.range?.map((r) => ({ from: r.from - off, to: r.to - off })).filter((r) => r.to > 0 && r.from < n - 1),
    shift: p.shift && Math.min(p.shift.from, p.shift.to) - off >= 0 && Math.max(p.shift.from, p.shift.to) - off < n
      ? { ...p.shift, from: p.shift.from - off, to: p.shift.to - off } : undefined,
    notes: p.notes.map((k) => ({ ...k, at: k.at - off })).filter((k) => k.at >= 0 && k.at < n),
  };
}

function start() {
  const params = new URLSearchParams(location.search);
  const years = data.years.map(String);
  // Default: every year pooled by day of year (one season alone is too sparse to show the wave). ?year=2025 replays one
  // season; ?season=live (or ?year=live) asks for this year's nightly forecast, which arrives after the first paint.
  const asked = params.get('season') ?? params.get('year');
  const initialMode: Mode = asked && years.includes(asked) ? asked : TYPICAL;
  // ?date=06-10 (or 2025-06-10) puts the cursor on that calendar day; default 10 June, when the wave crosses the middle.
  const md = params.get('date')?.match(/(\d{2})-(\d{2})$/);
  const [month, day] = md ? [Number(md[1]) - 1, Number(md[2])] : [5, 10];
  // ?today=2027-01-15 fakes the clock: the off-season countdown, and whether live mode is in season or its file is late.
  const todayParam = params.get('today');
  const clock = todayParam && !Number.isNaN(Date.parse(todayParam)) ? Date.parse(todayParam) : Date.now();
  // ?at=41.88,-87.63,6.5 reopens a shared link at the same place and zoom. Anything not near the Midwest (a typo,
  // an empty part) is ignored rather than handed to the map, which would throw and stay blank.
  const midwestNums = (key: string, n: number) => {
    const nums = (params.get(key)?.split(',') ?? []).map((x) => (x.trim() === '' ? NaN : Number(x)));
    return nums.length === n && nums.every(Number.isFinite) && Math.abs(nums[0]! - 43) < 12 && Math.abs(nums[1]! + 89) < 16 ? nums : null;
  };
  const sharedAt = midwestNums('at', 3) as [number, number, number] | null;
  // ?pin=42.36,-87.83 reopens a shared link with that hexagon's card pinned, once the species' map has loaded. A link
  // gives the hexagon's centre to 2 decimals, never the spot tapped or found: a card pinned from My area tells no more
  // than its hexagon (3 km across or more). Anything malformed or far from the Midwest is ignored, as for ?at=.
  // Kept until a card is pinned or closed by hand, so a switch the link itself makes (its species loading, its live
  // season arriving) pins it again after dropping it. [lng, lat], as the map takes it.
  const pinNums = midwestNums('pin', 2);
  let askedPin: [number, number] | null = pinNums ? [pinNums[1]!, pinNums[0]!] : null;

  // Finer hexagons load when the user zooms in; when they arrive (or the level changes) redraw and re-sync the card.
  let onLunaData = () => {};
  const luna = createLunaLayer(initialMode, () => onLunaData());
  const registry = new LayerRegistry();
  registry.register(luna, fitSeason(luna, replayTimeSpec(initialMode, month, day)));
  // The species on screen. Only one is active at a time; each other species loads the first time it is picked.
  let cur: LunaLayer = luna;
  let curKey = 'luna';
  /** A ?species= link's species, until it has loaded (the address bar keeps asking for it meanwhile). */
  let speciesPending: string | null = null;
  /** A ?species= link other than luna, from the start: luna is not drawn until STAND_IN ms after the map's first frame
   * (standInUntil), and the header, key, caption and ribbon step back until its field draws; its name goes up once the
   * species list knows it. A key that names no species (a typo, luna's own) ends it at once. */
  let linkCue = false;
  let standInUntil = Infinity;
  const STAND_IN = 8000;
  /** The loading caterpillar bows out (on the first frame, or a link's species' first field). */
  const loaderOut = () => {
    const l = document.getElementById('loader');
    if (!l || l.classList.contains('done')) return;
    l.classList.add('done');
    setTimeout(() => l.remove(), 250);
  };
  /** A ?warm= link's "Warm the spring", until its Atlas species has loaded. */
  let askedWarm = Number(params.get('warm')) || 0;
  /** "Coming out near you": the line for the remembered place (set up with My area and Find, below). */
  let showNear = () => {};
  let warmed = false; // the map last drawn was warmed, so going back to "as it was" redraws the ribbon too
  const warmth = mountWarmSlider($('warm') as HTMLButtonElement, $('warm-row'), (degF) => {
    cur.setWarmth?.(degF);
    onLunaData();
    syncUrl();
  });
  const loaded = new Map<string, LunaLayer>([['luna', luna]]);
  // The Atlas species kept loaded, the one on screen among them: the least recently shown goes past this many. Each
  // keeps the days of its field worked out (up to ~7 MB when every warmth run of a season was played; ~1 MB a season
  // played once), which a slow graphics card takes seconds to work out again, so a short flip back and forth (the
  // card's "out here now", the watch list) stays instant while a long browse through the ~1,900 stays near 60 MB.
  // The few hand-built species (SPECIES) always stay.
  const ATLAS_KEPT = 8;
  const keepLoaded = (key: string) => {
    const layer = loaded.get(key);
    if (!layer) return;
    loaded.delete(key);
    loaded.set(key, layer); // most recent last
    const atlas = [...loaded.keys()].filter((k) => !SPECIES.some((e) => e.key === k));
    for (const k of atlas.slice(0, Math.max(0, atlas.length - ATLAS_KEPT))) {
      if (k === curKey) continue;
      registry.unregister(loaded.get(k)!.id);
      loaded.delete(k);
    }
  };

  const time = new TimeAxis(registry.activeTime()!, clock);
  let spec: TimeSpec | null = registry.activeTime();
  // Playback slows to 8 days/s while the active layer says its season is in full swing and runs 18 days/s otherwise.
  // Reduced motion keeps one steady speed.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  time.pace = (t) => (still.matches ? 14 : registry.activeLayers().some((l) => l.busy?.(t)) ? 8 : 18);

  let hit: ProbeHit | null = null;
  let pinned = false;
  let resetKeys = () => {}; // set once the keyboard explorer is built; a species or season switch starts it afresh
  let lastPin: [number, number] | null = null; // the last pinned spot, by any means: where the keyboard explorer starts
  // An open radar replay (src/radar/): the map belongs to it for now, so hexagons give no cards.
  let radar: Radar | null = null;
  /** What was on screen before a replay opened (its species, season, day and pinned card), put back when it closes,
   * and the link it had: while a replay is up the address bar keeps that one and names the replay, so a shared link
   * opens the same view under it. Null while no replay is up or loading. */
  let beforeRadar: { key: string; mode: Mode; day: [number, number]; warm: number; hit: ProbeHit | null; askedPin: [number, number] | null; query: string } | null = null;
  /** The header's species name (the species picker's button), to put back if a replay's species never arrived. */
  let curLabel = 'Luna moth';
  const probeEl = $('probe');
  // ?exo: a pinned card offers a sketched monarch that lives the place's real temperature on the map's date.
  const exo = exoEnabled() ? mountExo(probeEl) : null;
  // "Listen here": a pinned card offers the singing insects the Atlas expects there, played at the real temperature's tempo.
  const chorus = chorusEnabled() ? mountChorus(probeEl) : null;
  // With a mouse, the hex card sits next to the pointer, like a tooltip, so hovering visibly does something.
  // Touch screens and "My area" keep it docked above the time bar.
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  // Placing is separate from rebuilding: a pan only moves the card, so a screen reader doesn't re-read it every frame.
  const placeProbe = () => {
    // A pinned card stays on its hex as the map pans or zooms: re-project the hex rather than reuse the click point.
    const px = hover.matches && !probeEl.hidden && hit?.px ? (pinned ? (map.project(hit.lngLat) ?? hit.px) : hit.px) : undefined;
    probeEl.classList.toggle('at-pointer', !!px);
    probeEl.classList.toggle('pinned', !!px && pinned);
    // A card that follows the pointer would make a screen reader read out every hex swept over; announce it once pinned.
    probeEl.setAttribute('aria-live', px && !pinned ? 'off' : 'polite');
    // A pinned hex panned off-screen hides its card until it comes back, rather than leaving it stuck at the edge.
    probeEl.style.visibility = px && (px[0] < 0 || px[1] < 0 || px[0] > window.innerWidth || px[1] > window.innerHeight) ? 'hidden' : '';
    if (!px) return probeEl.style.removeProperty('transform');
    const { width: w, height: h } = probeEl.getBoundingClientRect();
    const x = Math.max(8, px[0] + 16 + w > window.innerWidth - 8 ? px[0] - 16 - w : px[0] + 16);
    // Its top sits a fixed step above the pointer, so pinning (which adds lines below) never moves the title.
    const y = Math.max(8, Math.min(px[1] - 28, window.innerHeight - h - 8));
    probeEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // Set once the drawer is mounted: its spot card follows the tapped hex (or My area) and the date.
  let followSpot = (_t: number) => {};
  let placeNote = () => {}; // the after-the-wave margin note, set up once the map exists
  /** The address bar, kept in step (set once its timer exists, below): a pin or a closed card changes the link. */
  let syncSoon = () => {};
  const updateProbe = () => {
    // A ?pin= link's hexagon, once the species it asked for is on screen and has a hexagon there.
    const pinCell = askedPin && !pinned && !radar && !speciesPending ? cur.cellAt(askedPin) : null;
    if (pinCell) (hit = { cell: pinCell, lngLat: askedPin! }), (pinned = true);
    // The pinned or hovered hexagon is the one on screen now: after a zoom changes the level, use that level's cell.
    if (hit && (!hit.picked || isForecast(hit.picked.layerId))) hit.cell = cur.cellAt(hit.lngLat) ?? hit.cell;
    if (pinned && hit) lastPin = hit.lngLat;
    showProbe(probeEl, registry, hit, time.cursor, pinned);
    // A pinned card's season line speaks for its place: the time bar's Midwest-wide "peak" note steps aside meanwhile,
    // and the line under the map follows the same season (warmth, zoom) as the card.
    $('app').classList.toggle('place-card', pinned && !probeEl.hidden && !!probeEl.querySelector('.probe-season'));
    showNear();
    // A pinned hexagon gets an outline (not a pinned moth dot: its own glow already marks it).
    map.setPicked(pinned && hit && (!hit.picked || isForecast(hit.picked.layerId)) ? hit.cell : null);
    placeProbe();
    followSpot(time.cursor);
    // Both ask a weather service about the place: they get the hexagon's centre, never the spot My area found.
    const cell = pinned && hit && (exo || chorus) ? cur.cellAt(hit.lngLat) : null;
    const spot = pinned && hit ? { lngLat: cell ? (cellToLatLng(cell).reverse() as [number, number]) : (hit.lngLat as [number, number]), label: hit.label } : null;
    exo?.sync(spot, time.cursor, probeEl);
    chorus?.sync(spot, time.cursor, probeEl);
    syncSoon();
  };
  /** A ?pin= the species on screen has no hexagon for, once that species has loaded: let it go, so it is neither carried
   * into every later link nor pinned out of the blue after a zoom much later. */
  const settlePin = () => {
    if (askedPin && !pinned) (askedPin = null), syncSoon();
  };
  const unpin = () => {
    askedPin = null; // closed by hand (or by a radar replay): a link's pin is done with
    if (!pinned && !hit) return;
    pinned = false;
    hit = null;
    map.setMarker(null);
    updateProbe();
  };

  // The colours' track record, beside "Colors: forecast" under the map (and in the folded key's chip on a phone on its
  // side): how many days off it was in past years it never learned from, against the usual date.
  const showRecord = () => {
    const r = cur.record?.();
    $('fc-try').hidden = !r?.firstTry;
    $('fc-record').innerHTML = r ? `, typically ${Math.round(r.days)} days off<span class="long"> (calendar guess: ${Math.round(r.calendar)})</span>` : '';
    const words = r ? `${r.firstTry ? 'experimental ' : ''}forecast, ~${Math.round(r.days)} days off` : 'forecast';
    document.documentElement.style.setProperty('--fc-words', JSON.stringify(words));
    document.documentElement.style.setProperty('--fc-chip', JSON.stringify(r?.firstTry ? 'experimental' : r ? `~${Math.round(r.days)} days off` : ''));
  };
  showRecord();
  let intro: Intro | null = null; // the first visit's opening playback (ui/intro.ts), while it runs
  const colourKey = mountLegend($('legend'), registry);
  time.subscribe(() => time.playing && !intro?.running && colourKey.autoFold());

  // Space the panels leave for the Midwest. On a short screen (a phone on its side) they can add up to more than the
  // window, which makes the map fit throw, so shrink both edges to always leave at least 80px of map.
  const phone = window.matchMedia('(max-width: 700px), (orientation: landscape) and (max-height: 500px)');
  // A phone on its side: the caveat folds into the key chip, and the About panel opens at the side.
  const slim = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
  let legendH = 0;
  const padding = (): Padding => {
    const top = $('top').getBoundingClientRect().bottom + 8;
    // On wide screens the legend and card sit in the bottom-left corner, beside the map rather than under it.
    // On a phone the legend sits under the map, so leave room for it, but not for a docked card: that comes and
    // goes with every tap, and would make the map jump each time. (The card replaces the legend while it is up.)
    // Folded to its small chip, it takes no room: the Midwest gets the height.
    const legend = $('legend').offsetHeight;
    if (legend) legendH = legend;
    const floats = $('floats');
    const solid = $('bottom').offsetHeight - floats.offsetHeight;
    const keyH = phone.matches && !$('legend').classList.contains('folded') ? legendH + parseFloat(getComputedStyle(floats).paddingBottom) : 0;
    const drawer = $('drawer');
    const open = drawer.classList.contains('open');
    // A phone's About sheet at its middle stop leaves the map above it in use: fit the Midwest above the sheet.
    // (Its target height, not its offsetHeight, which lags behind while it changes stop.)
    const sheet = open && phone.matches && !slim.matches && !drawer.classList.contains('full') ? window.innerHeight * 0.44 : 0;
    const bottom = Math.max(solid + keyH, sheet) + 8;
    const k = Math.min(1, (window.innerHeight - 80) / (top + bottom));
    // On a wide screen (or a phone on its side) the open About panel sits beside the map: fit the Midwest into what is
    // left. Otherwise, on a phone, the My area / Share stack floats on the right edge: keep the Midwest clear of it.
    const beside = open && (!phone.matches || slim.matches);
    const right = beside ? drawer.offsetWidth : phone.matches ? $('actions').offsetWidth + 8 : 0;
    // The stack sits on the key, low on a tall phone: the map may use the full width above it. Worked out from the
    // padding, not where the stack is now, so a docked card (which lifts it ~20 px) never re-fits the map.
    const dock = solid + (phone.matches ? legendH + parseFloat(getComputedStyle(floats).paddingBottom) : 0) + 8;
    const rightFrom = !beside && phone.matches && !slim.matches ? window.innerHeight - Math.max(bottom, dock) - $('actions').offsetHeight - 30 : undefined;
    return { top: Math.max(0, top * k), bottom: Math.max(0, bottom * k), right: Math.min(right, window.innerWidth / 2), rightFrom, dock: sheet ? 0 : dock };
  };
  let firstDrawn = false;
  let startIntro = () => {}; // set once the first-visit check below has run
  const map = createMap({
    container: $<HTMLDivElement>('map'),
    registry,
    time,
    padding,
    covers: () => [...document.querySelectorAll('#top > :not(#explore), #explore:focus, #legend, #probe, #recenter, #actions > *')],
    onMove: (moved) => {
      $('recenter').hidden = !moved;
      $('top').classList.toggle('over-map', moved);
    },
    // A ?species= link opens on its own species: luna is not drawn while that one loads (see map.ts standIn), for
    // STAND_IN ms at most: a link whose species hangs gets luna back (its name and caterpillar stay up meanwhile).
    standIn: () => (linkCue && cur === luna && performance.now() < standInUntil ? luna.id : null),
    // The loading caterpillar bows out as the first frame lands.
    onFirstDraw: () => {
      firstDrawn = true;
      startIntro();
      // A ?species= link's caterpillar stays, small, where the key sits, until that species' field draws.
      if (speciesPending) document.getElementById('loader')?.classList.add('small');
      else loaderOut();
      if (linkCue) armStandIn();
    },
    onView: () => {
      if (pinned) placeProbe();
      else if ($('drawer').classList.contains('open')) followSpot(time.cursor);
      placeNote();
      syncUrl(); // a shared link reopens the same place and zoom
    },
    onProbe: (h, clicked) => {
      if (radar || (linkCue && cur === luna)) return; // no cards from a stand-in
      if (clicked) {
        // Tap pins the card; tapping the same thing again (or empty space) unpins it. Hover alone never unpins.
        // The same picked object is the same thing, even when the pinned hit's cell was re-derived from its point and
        // landed on a neighbour (a point near a hex edge). A hex pinned from My area or the city menu has no picked
        // object, so the cell alone decides.
        askedPin = null; // the reader's own pick replaces a link's
        const same = pinned && h !== null && hit !== null && (hit.picked ? h.picked?.object === hit.picked.object : h.cell === hit.cell);
        pinned = h !== null && !same;
        hit = pinned ? h : null;
        map.setMarker(null); // any tap replaces the "My area" pin
        colourKey.autoFold(); // the reader has found the map: fold the key to a chip on small screens
      } else if (!pinned) hit = h;
      updateProbe();
    },
  });

  // The map is a canvas, so screen readers get the day's picture in words (read with the map, not announced each frame).
  const srSummary = $('sr-summary');
  const notes = mountMarginNotes($('app'), map, () => registry.activeLayers(), () => time.cursor, phone);
  placeNote = notes.place;
  const showEnd = notes.showEnd;
  let radarNote = () => {}; // the replay card's line on the Giant Mayfly (set with the replays, below)
  const refresh = () => {
    map.refresh();
    updateProbe();
    placeNote();
    srSummary.textContent = linkCue ? '' : cur.summary(time.cursor);
    radarNote();
  };
  time.subscribe(refresh);
  // The calendar day the reader asked for (a link's ?date=, the slider, playback), kept apart from the cursor: each
  // species' slider spans only its own season (fitSeason), so the cursor may be clamped to fit. Switching species or
  // season asks for this day again, so beetle Sep 30 -> firefly (shows Aug 31) -> back to beetle is Sep 30 again.
  const dayOf = (ms: number): [number, number] => [new Date(ms).getUTCMonth(), new Date(ms).getUTCDate()];
  let wantDay: [number, number] = [month, day];
  let fitting = false; // a switch is moving the cursor (maybe clamping it): not the reader's own pick
  time.subscribe(() => {
    if (!fitting) wantDay = dayOf(time.cursor);
  });
  /** Re-span the slider without letting a clamp overwrite wantDay. */
  const asSwitch = (change: () => void) => {
    fitting = true;
    try {
      change();
    } finally {
      fitting = false;
    }
  };
  time.onFrame(map.refresh); // in-between frames while playing: only the map moves, the card and summary keep the day
  // A season rerun with warmth lands later than the tap that asked for it: its ribbon and note follow it in.
  let onRerun = () => {};
  onLunaData = () => {
    refresh();
    onRerun();
    showCountdown(); // a year's photos landing can move its peak
    showNear(); // a live forecast arriving changes it
  };
  registry.subscribe(() => {
    const next = registry.activeTime();
    if (next && next !== spec) {
      spec = next;
      time.setSpec(next);
    }
    refresh();
  });

  // Season picker: switching keeps the cursor on the same calendar day.
  const picker = $<HTMLSelectElement>('season');
  // This year's live forecast for luna, once its file has loaded. Every species has its own (cur.live()).
  let liveFile: Live | null = null;
  // A ?season=live link opens on the default view until the file arrives: keep "season=live" in the address bar meanwhile.
  let livePending = asked === LIVE;
  // A narrow phone's closed menu shows just the season ("2024"), not its count, which would be cut off ("2024 (1,498
  // beet"); the open menu still lists the counts (style.css).
  /** The season menu's words for a mode, with the species on screen's own live forecast. */
  const label = (m: Mode) => (cur.seasons && m === TYPICAL ? 'typical year' : modeLabel(m, cur.live()));
  /** A layer's slider for a mode (live mode: from that layer's own live forecast). */
  // A tracker has no forecast after its last day, so no paler "forecast" stretch on the time bar.
  const timeFor = (l: LunaLayer, m: Mode, mo?: number, d?: number): TimeSpec => {
    if (l.timeSpec) return l.timeSpec(m, mo, d);
    const s = replayTimeSpec(m, mo, d, clock, l.live());
    return l.tracker ? { ...s, asOf: undefined } : s;
  };
  // The menu is as wide as its face (style.css, --face-ch), not its longest option, so its arrow sits by the words.
  const face = () => {
    const f = picker.value === TYPICAL ? (cur.seasons ? 'Typical' : 'All years') : label(picker.value);
    picker.style.setProperty('--face-ch', String([...f].reduce((n, c) => n + (/\d/.test(c) ? 1.15 : 0.9), 0))); // figures are wider than letters
    return (picker.parentElement!.dataset.face = f);
  };
  const fillPicker = () => {
    const keep = picker.value || initialMode;
    const live = cur.live() ? [LIVE] : [];
    // The counts are sightings (photos) of the species' own kind (cur.words.countedAs, e.g. first-wave moths), so the
    // menu says "seen", not a number of animals. "All years" goes without one so the closed menu fits a small phone.
    // A species the nightly file has no forecast for (yet): say so at the top of the list rather than drop it silently.
    picker.innerHTML = (__BASEMAP__ && liveFile && !cur.live() ? `<option disabled>${String(liveFile.season).replace(/[^\w .-]/g, '')}: not for ${cur.words.plural} yet</option>` : '') +
      (cur.seasons?.() ?? [...live, TYPICAL, ...[...years].reverse().filter((y) => !cur.tracker || cur.seasonCount(y) > 0)])
        .map((m) => `<option value="${m}">${m === LIVE ? label(LIVE) : m === TYPICAL ? (cur.seasons ? 'Typical year' : 'All years') : cur.seasons ? m : `${m} (${cur.seasonCount(m).toLocaleString()} seen)`}</option>`)
        .join('');
    picker.value = keep === LIVE && !live.length ? TYPICAL : keep;
    if (picker.selectedIndex < 0 || picker.options[picker.selectedIndex]!.disabled) picker.value = TYPICAL; // not a season this species has
    face();
    picker.title = `Season to replay (sightings of ${cur.words.countedAs} in parentheses)`;
  };
  fillPicker();
  // This season, live: "next season ... days" would contradict the map.
  const syncCountdown = () => {
    const L = cur.live();
    $('countdown').hidden = picker.value === LIVE && !!L && inSeason(L, clock);
  };
  // Live mode opens on its last day of observed weather (or the day a link asks for); the others keep the calendar day.
  const switchMode = (m: Mode, at?: [number, number]) => {
    cur.setMode(m);
    hit = null;
    pinned = false;
    resetKeys();
    map.setMarker(null);
    $('season-name').textContent = label(m);
    face();
    at ??= m === LIVE ? undefined : wantDay;
    asSwitch(() => registry.setTime(cur.id, fitSeason(cur, timeFor(cur, m, at?.[0], at?.[1]))));
    if (!at) wantDay = dayOf(time.cursor); // live opens on its own last observed day: that becomes the day asked for
    updateProbe(); // a card pinned in the old season describes that season: it went with the switch
    showCountdown(); // "Peak: about" follows the season on screen
    syncCountdown();
  };
  picker.addEventListener('change', () => ((wantLive = null), (askedPin = null), switchMode(picker.value)));
  /** A species that should open on live mode once its live forecast is attached (see setSpecies), and the day to open
   * on: a link's own date=, else none (live mode opens on that species' as-of day, however it is entered). */
  let wantLive: { key: string; at?: [number, number] } | null = null;
  const goLiveIfWanted = () => {
    if (wantLive?.key !== curKey || !cur.live() || picker.value === LIVE) return;
    const at = wantLive.at;
    wantLive = null;
    picker.value = LIVE;
    switchMode(LIVE, at);
    syncUrl();
  };
  $('season-name').textContent = modeLabel(initialMode);

  // Species picker (src/ui/speciesPicker.ts): a search box over the tree of life, the hand-built species first. Switching
  // keeps the season and the calendar day, and drops any pinned card.
  // A picker row may ask for a season too: a surprise opens on its year, at its peak that year (an early or late one's own).
  const speciesPick = mountSpeciesPicker($<HTMLButtonElement>('species'), $('species-sheet'), SPECIES, () => ATLAS_YEAR, (k, s) => void setSpecies(k, s, !!s), () => {
    // The map's day, for the tree's "out now" glow (ATLAS_YEAR's own season when the map shows it, else a typical year).
    const label = new Date(time.cursor).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return { doy: dayOfYear(time.cursor), year: picker.value === String(ATLAS_YEAR), label };
  }, {
    // The watch list's clock, and for the species on screen the saved place's season: the very Due the line under the map shows.
    now: () => clock,
    due: (k) => (k === curKey ? homeDue() : null),
  });
  // From the home page's "Search all insects". The mark goes, so that a link shared from here is the map's.
  const wanted = /^#find(?:=(.*))?$/.exec(location.hash);
  if (wanted && __BASEMAP__) {
    history.replaceState(history.state, '', location.pathname + location.search);
    $('species').click();
    const q = $<HTMLInputElement>('sp-q');
    if (wanted[1]) {
      try {
        q.value = decodeURIComponent(wanted[1]);
        q.dispatchEvent(new Event('input', { bubbles: true }));
      } catch {
        // a broken link: the list is open all the same
      }
    }
    // and the arrow goes back to where they came from
    try {
      const from = sessionStorage.getItem('hatch-from');
      if (from?.startsWith('?')) $<HTMLAnchorElement>('home').href = `./${from}`;
    } catch {
      // private browsing
    }
  }
  let asking = 0;
  const PEAK_WAIT = 3000;
  const loading = new Map<string, Promise<LunaLayer | null>>(); // the latest pick: a slow load that finishes after a newer pick must not switch to its species
  const setSpecies = async (want: string, wish?: string, atPeak = false) => {
    const ticket = ++asking;
    if (want !== speciesPending) askedPin = null; // a species the reader picked drops the card, as always
    // A pick while a link's species loads is the reader's: the link's wait ends now (luna, if picked, at once).
    if (speciesPending !== null && want !== speciesPending) (speciesPending = null), endCue();
    // A chip asks for its season's peak: not while "Warm the spring" is on (that season is no longer the year's own,
    // and has no slide to show). Its photos start loading now, alongside the species.
    atPeak &&= warmth.value === 0;
    if (atPeak && __BASEMAP__) void import('./atlas/atlas').then((m) => m.loadAtlas()).then((a) => a?.seen(0));
    const entry = (await findSpecies(want)) ?? SPECIES[0]!;
    if (ticket !== asking) return;
    // A link by a renamed Atlas species' old key (src/atlas/index.ts atlasByKey) is still this link: its season holds.
    if (speciesPending === want && entry.key !== want && entry.sci) speciesPending = entry.key;
    if (!loaded.has(entry.key)) {
      if (!entry.load) return;
      // One load per species, however many times it is picked meanwhile (a slow Atlas load, a double tap on a card).
      let pending = loading.get(entry.key);
      if (!pending) {
        const mode0 = picker.value === LIVE ? TYPICAL : picker.value;
        // Its live forecast can arrive after the layer (src/species.ts): refill the menu, and go live if that was wanted.
        pending = entry
          .load(mode0, () => onLunaData(), () => {
            if (loaded.get(entry.key) !== cur) return;
            fillPicker();
            goLiveIfWanted();
          })
          .catch(() => null)
          .then((layer) => {
            if (layer && !loaded.has(entry.key)) {
              loaded.set(entry.key, layer);
              registry.register(layer, fitSeason(layer, timeFor(layer, mode0, 5, 10)), false);
            }
            return layer;
          })
          .finally(() => loading.delete(entry.key));
        loading.set(entry.key, pending);
      }
      speciesPick.disabled = true;
      const layer = await pending;
      speciesPick.disabled = loading.size > 0; // still waiting on another species' load
      if (ticket !== asking) return; // a newer pick won
      if (!layer) return say(`Couldn\u2019t load the ${entry.label.toLowerCase()} map.`, null, { label: 'Try again', run: () => void setSpecies(want, wish, atPeak) });
    }
    if (ticket !== asking) return;
    const next = loaded.get(entry.key)!;
    // Asked to open on its peak: where its slid season peaks, in place of the calendar day (a moment's wait for its
    // photos, at most PEAK_WAIT ms: then the calendar day stays).
    if (atPeak && next.peak) {
      const m = wish && (next.seasons?.() ?? []).includes(wish) ? wish : picker.value;
      const at = await Promise.race([next.peak(m).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), PEAK_WAIT))]);
      if (ticket !== asking) return;
      if (at) wantDay = at;
    }
    if (next === cur) {
      // Already on screen: only the season it asked for, if any (and its peak).
      if (wish && wish !== picker.value && (next.seasons?.() ?? []).includes(wish)) (picker.value = wish), picker.dispatchEvent(new Event('change'));
      else if (atPeak) switchMode(picker.value);
      return;
    }
    // Live was wanted for it (picked from live mode, or a ?season=live&species= link): goes live as soon as its live
    // forecast is there, now or when the file arrives.
    const fromLink = speciesPending === entry.key && asked === LIVE;
    wantLive = picker.value === LIVE || fromLink ? { key: entry.key, at: fromLink && md ? [month, day] : undefined } : null;
    // A species with no live season (yet): switching to it from live mode goes to all years, on the same day.
    if (!next.live() && picker.value === LIVE) {
      picker.value = TYPICAL;
      $('season-name').textContent = modeLabel(TYPICAL);
      // Said only once the nightly file is in: before that, its live forecast may still be on its way.
      if (liveFile) say(`No live forecast for ${next.words.plural}.`);
    }
    hit = null;
    pinned = false;
    resetKeys();
    map.setMarker(null);
    // Keep the season if the new species has it (an Atlas species has a typical year and 2026), else all years; a
    // link's own season wins while its species loads.
    const offers = next.seasons?.() ?? [...(next.live() ? [LIVE] : []), TYPICAL, ...years];
    // (A link may name a hand-built species by its Latin key, ?species=photinus-pyralis.)
    const fromThisLink = speciesPending === entry.key || (!!entry.sci && speciesPending === atlasKey(entry.sci));
    const mode = wish && offers.includes(wish) ? wish : fromThisLink && asked && offers.includes(asked) ? asked : offers.includes(picker.value) ? picker.value : TYPICAL;
    next.setMode(mode);
    // Its id, not the layer: the closure below keeps this call's scope, which the layer loaded in it keeps through its
    // callbacks, so holding the layer would chain every species ever shown and none let go could be freed.
    const prevId = cur.id;
    cur = next;
    curKey = entry.key;
    speciesPick.show(entry.key, entry.label);
    curLabel = entry.label;
    fillPicker();
    picker.value = mode;
    if (picker.value !== mode) (picker.value = TYPICAL), cur.setMode(TYPICAL); // a tracker's year with no sightings
    $('season-name').textContent = label(picker.value);
    face();
    showMark();
    $('dots-what').textContent = cur.words.plural;
    showRecord();
    $('app').classList.toggle('tracker', !!cur.tracker);
    $('app').classList.toggle('atlas', !!cur.seasons); // an Atlas species: a model's field, no dots or forecast
    // "Warm the spring" carries over to the next Atlas species (a link's ?warm= once it has loaded).
    warmth.available = !!cur.setWarmth;
    if (cur.setWarmth && askedWarm) warmth.set(askedWarm), (askedWarm = 0);
    cur.setWarmth?.(warmth.value);
    onRerun(); // its own note (a cached run lands no new data to say it)
    showNear();
    showCountdown();
    syncCountdown();
    $('map').setAttribute('aria-label', cur.seasons ? `Midwest map: expected share of ${cur.words.sightingsOf} in insect photos` : `Midwest map: ${cur.words.sightingsOf} sightings${cur.tracker ? '' : ' over forecast hexagons'}`);
    $('explore-help').hidden = !!cur.tracker; // a tracker has no hexagons or forecast to read
    // Live mode opens on this species' own as-of day (each species' live forecast can run to its own), unless a link
    // gave a date; any other season keeps the calendar day.
    const live = picker.value === LIVE;
    const at = live ? wantLive?.at : wantDay;
    if (live) wantLive = null;
    asSwitch(() => {
      registry.setTime(cur.id, fitSeason(cur, timeFor(cur, picker.value, at?.[0], at?.[1])));
      // Old one off first, so the two never draw together for a frame.
      registry.setActive(prevId, false);
      registry.setActive(cur.id, true);
    });
    keepLoaded(entry.key); // after the switch, so letting one go never redraws a half-switched view
    if (live && !at) wantDay = dayOf(time.cursor); // its as-of day becomes the day asked for, as in switchMode
    syncUrl();
    goLiveIfWanted();
  };
  // The one-file preview has no species files next to it, so it offers luna only.
  if (!__BASEMAP__) speciesPick.button.parentElement!.hidden = true;
  // The title's sketch mark, by the species' group. On narrow phones the title steps aside and the species button names
  // the species instead (style.css): a group sketch can't tell one moth from another.
  const markImg = $('mark') as HTMLImageElement;
  let markSeq = 0;
  const showMark = () => {
    const sketch = cur.words.mark;
    const seq = ++markSeq;
    void markFor(sketch).then((url) => {
      if (seq !== markSeq) return; // the species or the theme changed meanwhile
      markImg.src = url;
    });
  };
  showMark();
  // "Out here now" on an Atlas card switches to that species.
  probeEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-species]');
    if (b?.dataset.species) void setSpecies(b.dataset.species);
  });
  let cueTimer = 0;
  const cueOn = (on: boolean) => {
    $('app').classList.toggle('linking', on);
    // The time bar and the keyboard explorer would act on a map that is not up yet.
    for (const id of ['bar', 'explore']) $(id).inert = on;
  };
  const startCue = () => {
    linkCue = true;
    cueOn(true);
    $('app').classList.add('unnamed'); // the header (still luna's) steps back too until the list names the species
    srSummary.textContent = '';
  };
  /** From the map's first frame: luna again under the cue after STAND_IN ms, if the species is still not here. */
  function armStandIn() {
    standInUntil = performance.now() + STAND_IN;
    clearTimeout(cueTimer);
    cueTimer = window.setTimeout(refresh, STAND_IN);
  }
  const nameCue = (key: string, name: string) => {
    speciesPick.show(key, name);
    $('app').classList.remove('unnamed');
  };
  const endCue = () => {
    clearTimeout(cueTimer);
    loaderOut();
    if (!linkCue) return refresh();
    linkCue = false;
    cueOn(false);
    $('app').classList.remove('unnamed');
    if (cur === luna) speciesPick.show(curKey, curLabel);
    refresh();
  };
  /** The link's species is on: its cue goes once its field (or a tracker's map) has drawn. */
  const cueUntilDrawn = () => {
    const t0 = performance.now();
    const wait = () => {
      if (!linkCue) return loaderOut();
      if (cur.tracker || performance.now() - t0 > 60000 || map.drawn().some((id) => isHexes(id) && !id.startsWith('luna-'))) return endCue();
      requestAnimationFrame(wait);
    };
    wait();
  };
  // ?species=<key> opens on that species (?species=firefly links from before the list still work).
  const askedSpecies = params.get('species');
  if (askedSpecies && askedSpecies !== 'luna') {
    speciesPending = askedSpecies;
    // The link's wait is shown for what it is from the start: no luna drawn (on a slow phone drawing it held the
    // species back by seconds, and flashed the wrong species before the right one), the page stepping back, the small
    // caterpillar up. Its name goes up once the list knows it; a key it doesn't know (a typo, an old key, luna by
    // another name) brings luna back at once, and nothing of the Atlas loads for it.
    startCue();
    void findSpecies(askedSpecies)
      .then((e) => {
        if (speciesPending === null) return;
        if (!e || e.key === 'luna' || !e.load) return endCue();
        nameCue(e.key, e.label);
      })
      .catch(() => speciesPending !== null && endCue());
    void setSpecies(askedSpecies).finally(() => {
      const mine = speciesPending !== null; // not ended by a pick meanwhile
      speciesPending = null;
      // A species that never loaded (an unknown key, a failed file) leaves luna on screen: not the card the link meant.
      // (Checked by layer, not key: a link may name a species by another key, as ?species=photinus-pyralis.) Before
      // endCue, whose redraw would pin it on luna.
      if (cur === luna) askedPin = null;
      if (mine) {
        if (cur === luna) endCue(); // it never loaded: luna, now
        else cueUntilDrawn();
      }
      updateProbe(); // and now its ?pin=
      settlePin();
    });
  }

  const setRibbon = mountScrubber($('bar'), time, () => registry.activeLayers().find((l) => l.endNote)?.endNote, showEnd);
  // The slider's track pictures the active species' season; a season or species change redraws it.
  // The registry can fire several times in one change (layer off, layer on): draw the ribbon once per frame.
  // The ribbon covers the layer's full replay range; the slider may span less of it (fitSeason).
  const ribbonNow = () => {
    const p = profileNow();
    const off = Math.round((time.start - timeFor(cur, picker.value).start) / TimeAxis.DAY);
    return p && off >= 0 ? cutProfile(p, off, time.steps + 1) : p;
  };
  let ribbonFrame = 0;
  let ribbonOf: SeasonProfile | undefined; // the profile last drawn (layers keep theirs, so a new one is news)
  const profileNow = () => registry.activeLayers().find((l) => l.profile)?.profile?.();
  const drawRibbon = () =>
    (ribbonFrame ||= requestAnimationFrame(() => {
      ribbonFrame = 0;
      ribbonOf = profileNow();
      $('app').classList.toggle('vs', !!cur.seasons && !!ribbonOf?.seenOnly); // the key line for expected vs seen
      $('app').classList.toggle('range', !!ribbonOf?.range); // ... and for the bar's band of usual years
      setRibbon(ribbonNow());
    }));
  registry.subscribe(drawRibbon);
  setRibbon(ribbonNow());
  onRerun = () => {
    if (profileNow() !== ribbonOf) drawRibbon(); // its season changed under the same view (a year's photos landing)
    if (!warmth.value && !warmed) return;
    warmed = warmth.value !== 0;
    warmth.note(cur.warmthNote?.() ?? '');
    drawRibbon();
  };
  const toggleDrawer = mountCaveatDrawer($('info-btn'), $('drawer'), registry);
  // With nothing pinned, the panel's example is the area in view (once the map has left the whole-Midwest fit).
  followSpot = (t) => {
    const view = !pinned && map.moved() && $('drawer').classList.contains('open') ? map.center(padding())?.lngLat : undefined;
    toggleDrawer.setSpot(pinned && hit ? hit.lngLat : null, t, pinned ? hit?.label : undefined, view);
  };
  // "why?" opens the About drawer at the part that says how sure the forecast is (marked data-why), and flashes it,
  // so the tap visibly lands even when the drawer is already open.
  let flashTimer = 0;
  $('why').addEventListener('click', () => {
    toggleDrawer(true, true); // the reading stop, on a phone
    const drawer = $('drawer');
    const target = drawer.querySelector<HTMLElement>('[data-why]');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // Scroll the drawer itself: scrollIntoView would also nudge the fixed page and leave a gap at the bottom.
    // The drawer's title bar sticks to its top, so land the target just below it.
    const head = drawer.querySelector<HTMLElement>('.drawer-head')?.offsetHeight ?? 0;
    const top = target ? target.getBoundingClientRect().top - drawer.getBoundingClientRect().top + drawer.scrollTop - head - 12 : 0;
    drawer.scrollTo({ top, behavior });
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true }); // a screen reader lands on the answer, not on the close button
    }
    const flash = target ?? drawer.querySelector<HTMLElement>('.cav') ?? drawer;
    flash.classList.remove('flash');
    void flash.offsetWidth; // restart the animation on a repeat tap
    flash.classList.add('flash');
    clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => flash.classList.remove('flash'), 1500);
  });

  // Keep the address bar in step with the view, so any link copied or shared reopens the same season and day.
  const viewUrl = () => {
    if (beforeRadar) {
      // A replay's map is not the reader's view: the link keeps the view under it, and names the replay.
      const q = new URLSearchParams(beforeRadar.query);
      if (radar) q.set('radar', radar.id);
      if (radar?.night()) q.set('night', '1');
      return `${location.pathname}?${q}`;
    }
    const q = new URLSearchParams(location.search);
    const d = new Date(time.cursor);
    q.set('date', `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`);
    q.delete('season');
    const sp = speciesPending ?? curKey;
    if (sp === 'luna') q.delete('species');
    else q.set('species', sp);
    if (livePending) (q.delete('year'), q.set('season', LIVE));
    else if (picker.value === TYPICAL) q.delete('year');
    else if (picker.value === LIVE) (q.delete('year'), q.set('season', LIVE));
    else q.set('year', picker.value);
    // The place and zoom, once the view has left the whole-Midwest fit (a link from the default view stays short). A radar
    // replay's link names the replay instead, which brings its own view.
    // The pinned hexagon's centre (see ?pin= above). Not a sighting tracker's dot: it has no hexagons to pin.
    const pc = pinned && hit && !radar ? cur.cellAt(hit.lngLat) : null;
    const [plat, plng] = pc ? cellToLatLng(pc) : [];
    if (pc) q.set('pin', `${plat!.toFixed(2)},${plng!.toFixed(2)}`);
    else if (!askedPin) q.delete('pin'); // a link's pin stays while its species loads
    const c = map.center(padding());
    // To 2 decimals (~1 km, a few px at the deepest zoom): a link from a view near the reader tells no more than ?pin=.
    // Only past zoom 11 (a radar replay's depth), where 1 km is a large step on screen, does it keep 3.
    const dp = c && c.zoom > 11 ? 3 : 2;
    if (map.moved() && c && !radar) q.set('at', `${c.lngLat[1].toFixed(dp)},${c.lngLat[0].toFixed(dp)},${c.zoom.toFixed(1)}`);
    else q.delete('at');
    if (radar) q.set('radar', radar.id);
    else q.delete('radar');
    if (radar?.night()) q.set('night', '1');
    else q.delete('night');
    if (warmth.value && cur.setWarmth) q.set('warm', String(warmth.value));
    else if (!askedWarm) q.delete('warm'); // a link's warmth stays while its species loads
    q.delete('noauto');
    q.delete('today');
    return `${location.pathname}?${q}`;
  };
  // Throttled, not debounced: playback updates every frame, and the address bar should still keep up.
  let urlTimer = 0;
  const syncUrl = () => {
    if (urlTimer) return;
    urlTimer = window.setTimeout(() => {
      urlTimer = 0;
      if (intro?.running) return; // the opening's passing days are not a view to link to; it syncs when it lands
      history.replaceState(null, '', viewUrl());
    }, 400);
  };
  time.subscribe(syncUrl);
  syncSoon = syncUrl;
  // A reload (the map's Redraw) or leaving must not drop the last move still waiting on the timer.
  addEventListener('pagehide', () => { intro?.finish(); clearTimeout(urlTimer); urlTimer = 0; history.replaceState(null, '', viewUrl()); });
  picker.addEventListener('change', syncUrl);

  const msg = $('action-msg');
  const finderEl = $('finder'); // held on to: the town box can sit inside the About panel for a while
  let msgTimer = 0;
  // A status line beside the button it answers (above it in the time bar, to its left in a phone's button stack), or
  // under the header when no button asked.
  // `act`: the one next step, as a small button after the words ("Try again", "Find a town").
  /** An element's box in the viewport as laid out, leaving out any `translate` it is drawn with. */
  const laidOut = (el: HTMLElement) => {
    const p = el.offsetParent;
    const r = p?.getBoundingClientRect();
    const left = (r?.left ?? 0) + (p?.clientLeft ?? 0) + el.offsetLeft;
    const top = (r?.top ?? 0) + (p?.clientTop ?? 0) + el.offsetTop;
    return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
  };
  const say = (text: string, from?: Element | null, act?: { label: string; run: () => void; focus?: HTMLElement }) => {
    msg.textContent = text;
    if (act) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'msg-act', textContent: act.label });
      b.addEventListener('click', () => {
        clearTimeout(msgTimer);
        msg.textContent = '';
        act.focus?.focus(); // the button it sat in has gone: focus goes back where the step began
        act.run();
      });
      msg.append(' ', b);
    }
    msg.classList.toggle('at', !!from);
    const b = from?.getBoundingClientRect();
    if (b?.width) {
      // Laid-out sizes and places, not drawn ones: the note and a docked card may be mid rise-in (style.css), translated a few px.
      const w = msg.offsetWidth;
      const h = msg.offsetHeight;
      const column = getComputedStyle(from!.parentElement!).flexDirection === 'column';
      const x = column ? b.left - 8 - w : b.right - w;
      // In the time bar it clears the bar's own text line too, sitting just over the paper.
      let y = column ? b.top + (b.height - h) / 2 : Math.min(b.top, from!.closest('#dock')?.getBoundingClientRect().top ?? b.top) - 6 - h;
      // A card docked in that corner keeps its lines readable: the message goes above it.
      const c = probeEl.hidden ? null : probeEl.classList.contains('at-pointer') ? probeEl.getBoundingClientRect() : laidOut(probeEl);
      if (c && !column && x < c.right && x + w > c.left && y < c.bottom && y + h > c.top) y = c.top - 6 - h;
      msg.style.left = `${Math.round(Math.max(8, x))}px`;
      msg.style.top = `${Math.round(Math.max(8, y))}px`;
    } else msg.style.left = msg.style.top = '';
    clearTimeout(msgTimer);
    // A button needs time to be reached; while keyboard focus is on it the message waits.
    const hide = () => (msgTimer = window.setTimeout(() => (msg.contains(document.activeElement) ? hide() : (msg.textContent = '')), act ? 12000 : 6000));
    hide();
  };

  $('share').addEventListener('click', async () => {
    const url = new URL(viewUrl(), location.href).href;
    try {
      const title = `Hatch: when ${cur.words.shareName} come out`;
      let files: File[] | undefined;
      try {
        if ('canShare' in navigator) {
          const d = new Date(time.cursor);
          const blob = await shareCard({
            name: cur.words.shareName, url, start: time.start, end: time.end, cursor: time.cursor,
            dateLabel: d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' }),
            mark: cur.words.mark,
          });
          const f = blob && [new File([blob], 'hatch.png', { type: 'image/png' })];
          if (f && navigator.canShare({ files: f })) files = f;
        }
      } catch {
        files = undefined;
      }
      if (navigator.share) {
        try {
          await navigator.share(files ? { title, url, files } : { title, url });
        } catch (e) {
          // Building the card can outlast the tap's permission window: retry as a plain link.
          if (files && (e as DOMException).name === 'NotAllowedError') await navigator.share({ title, url });
          else throw e;
        }
      }
      else {
        await navigator.clipboard.writeText(url);
        say('Link copied', $('share'));
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') say('Couldn\u2019t share. Copy the link from the address bar.', $('share'));
    }
  });

  // Pin the card (and the About panel's spot) on the hexagon at lat/lng, named `label`, and bring the map to it.
  // Lakeshore cities (Chicago, Milwaukee, Cleveland) can sit in a hex whose centre is in the lake, so fall back to
  // the nearest land hex within two rings.
  const showPlace = (lat: number, lng: number, label: string): 'exact' | 'nearby' | null => {
    const ring = nearby(lat, lng, 2);
    const first = { cell: latLngToCell(lat, lng, GRID_RES), lngLat: [lng, lat] as [number, number] };
    const here: ProbeHit | undefined = [first, ...ring].find((h) => cur.probe?.(h.lngLat, time.cursor));
    if (!here) return null;
    askedPin = null;
    hit = { ...here, label };
    pinned = true;
    map.setMarker(null);
    // Close enough to see the town's neighbours, and never further out than the current view. Centred on the hexagon,
    // not the spot: the view (and so a shared link's ?at=) never says where My area found the reader.
    const [clat, clng] = cellToLatLng(here.cell);
    map.focus([clng, clat], Math.max(map.fitZoom() + 1.5, map.zoom() ?? 0), padding(), true);
    updateProbe();
    return here === first ? 'exact' : 'nearby';
  };
  resetKeys = mountKeyExplore($('explore'), {
    map,
    padding,
    hasForecast: (p) => !!cur.probe?.(p, time.cursor),
    cellAt: (p) => cur.cellAt(p),
    selection: () => (pinned ? hit : null),
    lastPin: () => lastPin,
    select: (h) => ((askedPin = null), (hit = h), (pinned = true)),
    show: updateProbe,
    busy: () => !!radar,
    say: (text) => say(text),
  });
  // Find a town (needs the map's town names, so not in the one-file build). The About panel's "Find a town" opens the
  // same box inside the panel: a way to read a place's season without pointing at the map.
  if (__BASEMAP__) {
    const finder = mountFinder($('find'), $('finder'), (lat, lng, name) => {
      radar?.close(false); // a town's card replaces the radar replay; the map goes to the town, not back to the Midwest
      // On a phone, drop the About sheet to its middle stop first, so the place lands in the map above it.
      if ($('drawer').classList.contains('open') && phone.matches && !slim.matches) toggleDrawer(true);
      // On the species the replay had replaced, once it is back.
      void radarLeft.then(() => {
        if (!showPlace(lat, lng, name)) say(`No forecast for ${name}`, $('find'));
        else remember({ name, lat, lng });
      });
    }, say);
    $('drawer').addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-find]');
      if (!b) return;
      // On a phone the sheet goes to its tall stop first, so the box shows above the keyboard.
      if (phone.matches && !slim.matches) toggleDrawer(true, true);
      finder.open(b);
    });
    toggleDrawer.onLeave(finder.leave);
  } else $('find').hidden = true;

  // "Coming out near you": the last place found (My area or Find), kept in this browser, gets one line under the map
  // for the species on screen, from today. Tapping it brings the place back; the cross forgets it.
  let home = loadPlace();
  /** The species on screen's season at the remembered place. A lakeshore town's own hexagon can be water: the nearest land one within two rings speaks for it, as on the map
   * (showPlace's hexagon, so the line and that pinned card's sparkline give the same dates, or both none). */
  const homeDue = (): Due | null => {
    if (!home || !cur.due) return null;
    const at = [[home.lng, home.lat] as [number, number], ...nearby(home.lat, home.lng, 2).map((h) => h.lngLat)].find((p) => cur.cellAt(p) !== null);
    return at ? cur.due(at, clock) : null;
  };
  showNear = () => {
    const now = clock;
    const d = homeDue();
    $('near').hidden = !d;
    $('countdown').classList.toggle('by-near', !!d);
    if (d) $('near-go').textContent = nearLine(home!.name, cur.words.shareName, d, now);
  };
  const remember = (p: Place | null) => {
    home = p;
    savePlace(p);
    showNear();
  };
  $('near-go').addEventListener('click', () => {
    if (home && !showPlace(home.lat, home.lng, home.name)) say(`No forecast for ${home.name}`, $('near-go'));
  });
  $('near-x').addEventListener('click', () => (remember(null), $('locate').focus()));
  showNear();

  // "My area": one location fix (kept rounded in this browser for the line above, never sent anywhere), then the
  // forecast card for that hex, pinned.
  // Without a fix, the next step is a town by name (or, in the one-file build with no town names, a tap on the map).
  const findInstead = __BASEMAP__ ? { label: 'Find a town', run: () => $('find').click() } : undefined;
  const orTap = __BASEMAP__ ? '' : ' Tap the map instead.';
  $('locate').addEventListener('click', () => {
    if (!navigator.geolocation) return say(`This browser can\u2019t share a location.${orTap}`, $('locate'), findInstead);
    const btn = $<HTMLButtonElement>('locate');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    const done = () => {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    };
    say('Finding you…', btn);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        done();
        const at = showPlace(coords.latitude, coords.longitude, 'you');
        if (!at) {
          map.setMarker(null);
          say(`You\u2019re outside the 7 states (IL, IN, IA, MI, MN, OH, WI).${orTap}`, btn, findInstead);
          return;
        }
        map.setMarker([coords.longitude, coords.latitude]);
        remember({ name: 'you', lat: coords.latitude, lng: coords.longitude });
        // The marker is the accent brown; the pale yellow dots are moths.
        say(at === 'exact' ? 'You are the brown dot' : 'You are the brown dot (the card shows the nearest land hexagon)', btn);
      },
      (err) => (
        done(),
        err.code === err.PERMISSION_DENIED
          ? say(`Location is off for this site.${orTap}`, btn, findInstead)
          : say('Couldn\u2019t get your location.', btn, { label: 'Try again', run: () => btn.click(), focus: btn })
      ),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  });

  // Each species has its own season: the firefly's starts weeks after the luna moth's. (?today= fakes the clock.)
  function showCountdown() {
    const [short, more] = cur.countdown(clock);
    const el = $('countdown');
    if (el.firstChild?.textContent === short && el.querySelector('.more')?.textContent === more) return;
    const moreEl = document.createElement('span');
    moreEl.className = 'more';
    moreEl.textContent = more;
    el.replaceChildren(short, moreEl);
  }
  showCountdown();
  // A phone's bar has no room for it, so there it opens the About panel instead (re-added each time the panel redraws).
  // Phones hide the strip's countdown; it shows in About instead, under the opening line.
  const aboutCountdown = () => {
    // Not beside a remembered place's own line: one answer to "when?", the place's, not the Midwest's month as well.
    const text = $('countdown').hidden || $('countdown').classList.contains('by-near') ? '' : ($('countdown').textContent ?? '').trim();
    const hook = $('drawer').querySelector('.ex-hook');
    if (!text || !hook) return;
    const p = document.createElement('p');
    p.className = 'cd';
    p.textContent = text;
    hook.after(p);
  };
  registry.subscribe(aboutCountdown);
  aboutCountdown();

  // First visit: the map comes first. The About button and Play glow briefly to show where the story and the
  // replay are; the panel itself opens only when asked (or with ?caveats).
  let seen = true;
  try {
    seen = localStorage.getItem(SEEN_KEY) === '1';
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* storage blocked: skip the hint rather than repeat it every visit */
  }
  const hinted = ['info-btn', 't-play', 'why'];
  if (!seen && !params.has('noauto') && !params.has('caveats')) for (const id of hinted.slice(0, 2)) $(id).classList.add('hint');
  const clearHint = () => hinted.slice(0, 2).forEach((x) => $(x).classList.remove('hint'));
  for (const id of hinted) $(id).addEventListener('click', clearHint);
  time.subscribe(() => time.playing && !intro?.running && clearHint());
  // A first visit with a plain link opens on the season playing itself, so the forecast is seen moving before anything
  // is read. A link that asks for a view (a day, a year, a place, a species, a radar night) opens on that view instead.
  const plain = !['date', 'season', 'year', 'at', 'pin', 'species', 'radar', 'night', 'noauto', 'caveats'].some((k) => params.has(k));
  // In season the live forecast becomes the default view once its file arrives, so the opening waits for that and
  // lands on today; off-season it is set up now, before the first frame. Not if the reader has already touched something.
  let touched = false;
  const touch = (e: Event) => {
    if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return; // as intro.ts
    touched = true;
    for (const ev of ['pointerdown', 'keydown', 'wheel']) removeEventListener(ev, touch, true);
  };
  for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, touch, true);
  const openIntro = () => {
    if (seen || !plain || still.matches || document.hidden || touched || intro) return;
    const opening = (intro = makeIntro(time, time.cursor));
    opening.begin();
    // A beat for the loader to bow out, then play. A touch before then lands it on the landing day instead.
    startIntro = () => {
      startIntro = () => {};
      setTimeout(opening.start, 400);
    };
    if (firstDrawn) startIntro();
  };

  document.documentElement.style.setProperty('--bg', theme.bg);
  map.fit(padding());
  if (sharedAt) map.focus([sharedAt[1], sharedAt[0]], sharedAt[2], padding());
  $('recenter').addEventListener('click', () => map.fit(padding(), true));
  // Re-fit whenever the room for the map changes: the window, the panels (fonts arriving, a wrapped line, the
  // About panel opening beside the map) or the map itself (a late stylesheet). A view the user has panned or
  // zoomed is theirs, so it is left alone; the recenter button still fits it.
  let fitTimer = 0;
  // Not mid-drag either: a re-fit would yank the map out from under the finger.
  let dragging = false;
  $('map').addEventListener('pointerdown', () => (dragging = true));
  // Capture phase: the phone drawer swallows the taps that close it, and this must still hear them end.
  window.addEventListener('pointerup', () => (dragging = false), true);
  window.addEventListener('pointercancel', () => (dragging = false), true);
  // A change the reader made (the key folding, the About panel opening) glides; a window resize just fits.
  let glide = false;
  const refit = (smooth = false, wait = 120) => {
    clearTimeout(fitTimer);
    glide ||= smooth;
    fitTimer = window.setTimeout(() => {
      if (dragging) return refit();
      if (!map.moved()) map.fit(padding(), glide);
      else map.rebound(padding());
      glide = false;
      placeProbe();
    }, wait);
  };
  const ro = new ResizeObserver(() => refit());
  for (const id of ['map', 'top', 'bottom']) ro.observe($(id));
  // A phone on its side opens About beside the map and above the time bar (style.css), so the bar stays whole.
  new ResizeObserver(() => $('app').style.setProperty('--dock-h', `${$('dock').offsetHeight}px`)).observe($('dock'));
  // The key folding to its chip (or opening) frees or takes room. Not while a card is up, though: a card hides the
  // key, and the tap that pinned it also folds it, and the map must not slide out from under that card.
  let keySeen = false; // the observer's first call is just it starting up
  // A window resize can resize the key too: that refit is the window's, so it fits at once rather than gliding.
  let resizedAt = -1e9;
  new ResizeObserver(() => (keySeen ? hit || refit(performance.now() - resizedAt > 1000) : (keySeen = true))).observe($('legend'));
  window.addEventListener('resize', () => ((resizedAt = performance.now()), (glide = false), refit()));
  document.fonts?.ready.then(() => refit());
  // The About panel slides in beside the map (or the phone sheet changes stop) without resizing anything the observer
  // watches. Glide with it, starting as it starts. (Mid-drag, the class flips only on letting go.)
  // Only a change of stop counts: not the classes that come and go while it is dragged or scrolled.
  let drawerState = 'falsefalse';
  new MutationObserver(() => {
    const d = $('drawer').classList;
    const now = `${d.contains('open')}${d.contains('full')}`;
    if (now !== drawerState) (drawerState = now), refit(true, 0), followSpot(time.cursor);
  }).observe($('drawer'), { attributes: true, attributeFilter: ['class'] });

  // Close a pinned card: its × button, Escape, or (with a mouse) the pointer leaving the map for a panel.
  // The × goes away with the card, so hand keyboard focus to the time slider rather than drop it on the page.
  // A tap pins its card before the browser sends that tap's click, and a docked card (a phone on its side) can open
  // right under the finger: a pointer click on the card counts only if the press started on the card. Keyboard and
  // screen-reader activations (detail 0) always count.
  let pressOnCard = false;
  window.addEventListener('pointerdown', (e) => (pressOnCard = probeEl.contains(e.target as Node)), true);
  probeEl.addEventListener('click', (e) => {
    if (e.detail > 0 && !pressOnCard) return void (e.preventDefault(), e.stopPropagation());
    if (!(e.target as Element).closest('.probe-close')) return;
    unpin();
    $('t-range').focus({ preventScroll: true });
  });
  let surprising = false; // one Surprise at a time: a second S while it loads would race the first
  // Global shortcuts: / opens the species search, S picks a random insect on a random day, R recentres, ? lists them.
  // Skipped while typing, with a modifier held, or while a sheet is open.
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea, [contenteditable]')) return;
    if (e.repeat || !$('species-sheet').hidden || $('drawer').classList.contains('open')) return;
    const k = e.key.toLowerCase();
    if (radar && (k === '/' || k === 's')) return; // the replay's species stays until it closes
    if (k === '/') (e.preventDefault(), $('species').click());
    else if (k === 's' && !e.shiftKey && !surprising) {
      surprising = true;
      speciesPick.surprise().then(
        () => setTimeout(() => ((surprising = false), time.setStepIndex(Math.floor(Math.random() * (time.steps + 1)))), 1500),
        () => (surprising = false),
      );
    } else if (k === 'r') $('recenter').click();
    else if (k === '?') say('/ species · S surprise · R recenter · Space play · ←→ day');
  });
  // Capture phase, so this sees the About panel before its own Escape handler closes it: one Escape, one thing closed.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !pinned || $('drawer').classList.contains('open') || !finderEl.hidden) return;
    if ($('warm-row').contains(e.target as Node)) return; // Escape there closes the slider, not the card
    const hadFocus = probeEl.contains(document.activeElement);
    unpin();
    if (hadFocus) $('t-range').focus({ preventScroll: true });
  }, true);
  $('map').addEventListener('mouseleave', () => {
    if (!pinned && hit) (hit = null), updateProbe();
  });
  // A sighting's card is about one day; once playback moves on, it would describe a dot that has gone out.
  time.subscribe(() => {
    if (time.playing && pinned && hit?.picked && !isForecast(hit.picked.layerId)) unpin();
  });
  // Radar replays (src/radar/): a real evening when a weather radar saw insects come off the water. Its code and frames
  // load only when one is opened, from the About panel's link or a ?radar= link; not in the one-file build (no files
  // beside it). While open, its card takes the key's place and the time bar steps aside: it has its own play button.
  let radarAsking = 0;
  // Where × goes back to, carried over while one replay hands over to another (the map is at the old radar by then).
  let radarBack: View | null | undefined;
  // A pen radar: the dish's dot, two range rings and the sweep.
  const RADAR_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="10" stroke-dasharray="3 2.4"/><path d="M12 12l6.4-6.6"/></g><circle cx="12" cy="12" r="1.9" fill="currentColor"/></svg>';
  // While a replay is up, its map is the Atlas's Giant Mayfly on that calendar day (a typical year: the Atlas has no
  // 2012 to 2019 seasons), the insect these evenings are, in place of the species the reader had: its field fades in
  // under the radar whenever it arrives (the first Atlas load is slow; the radar never waits for it), and every other
  // species' hexagons stay out of sight meanwhile (map.overlayHexes). The season menu steps aside; the header names
  // it. Closing puts back what was on screen (species, season, day and pinned card).
  const sameDay = (d: [number, number]) => dayOf(time.cursor).every((v, i) => v === d[i]);
  const radarSpecies = async (id: string) => {
    const day = radarDay(id);
    if (!day) return;
    map.overlayHexes(`${RADAR_SPECIES.key}-`);
    speciesPick.show(RADAR_SPECIES.key, RADAR_SPECIES.label);
    wantDay = day;
    // The season as it usually runs, as its line says (the reader's warmth, or a link's, comes back with their view).
    askedWarm = 0;
    warmth.set(0);
    await setSpecies(RADAR_SPECIES.key, TYPICAL);
    if (radar?.id !== id) return;
    // It never came (no Atlas): the header names what is really there, over a bare map.
    if (curKey !== RADAR_SPECIES.key) return speciesPick.show(curKey, curLabel);
    if (!sameDay(day)) switchMode(picker.value, day); // it was on screen already, on another day
    radarNote();
  };
  radarNote = () => {
    if (!radar) return;
    // The share of insect photos the model expects to be Giant Mayflies on the hatch, that day (the header names it).
    const e = curKey === RADAR_SPECIES.key ? cur.expected?.(radar.at, time.cursor) : null;
    radar.note(e ? `Typical year here: ${e.oneIn ? `~${e.oneIn} photos` : 'hardly any'}` : null, e?.rough ? `${e.records} records` : undefined);
  };
  /** Settles once a closed replay has put the reader's view back. */
  let radarLeft: Promise<void> = Promise.resolve();
  const leaveRadar = () => (radarLeft = (async () => {
    const b = beforeRadar;
    beforeRadar = null;
    map.overlayHexes(null);
    if (!b) return;
    wantDay = b.day;
    askedWarm = b.warm; // applied as its species comes back (setSpecies), if that one takes warmth
    await setSpecies(b.key, b.mode);
    if (beforeRadar) return; // a replay opened again meanwhile: it took this view over
    if (askedWarm && cur.setWarmth) warmth.set(askedWarm), (askedWarm = 0); // (already on screen: setSpecies kept it)
    speciesPick.show(curKey, curLabel); // the Giant Mayfly may never have come
    if (picker.value !== b.mode && (cur.seasons?.() ?? []).includes(b.mode)) picker.value = b.mode;
    if (!sameDay(b.day) || cur.mode() !== picker.value) switchMode(picker.value, b.day);
    if (b.hit) (hit = b.hit), (pinned = true);
    else askedPin = b.askedPin;
    updateProbe();
    syncUrl();
  })());
  const openRadar = async (id: string) => {
    if (!__BASEMAP__) return;
    if ($('drawer').classList.contains('open')) toggleDrawer(false);
    if (radar?.id === id) return;
    // The view to come back to: taken once, before the first replay of a run (a switch or a reopen keeps it).
    if (!beforeRadar) {
      // (A link's species may still be loading: its own season, not the one on screen meanwhile.)
      const mode = speciesPending && asked ? asked : picker.value;
      const q = new URLSearchParams(viewUrl().split('?')[1]);
      q.delete('at'); // a replay's link brings its own view
      q.delete('year');
      q.delete('season');
      if (mode === LIVE) q.set('season', LIVE);
      else if (mode !== TYPICAL) q.set('year', mode);
      q.set('date', `${String(wantDay[0] + 1).padStart(2, '0')}-${String(wantDay[1]).padStart(2, '0')}`);
      beforeRadar = { key: speciesPending ?? curKey, mode, day: wantDay, warm: warmth.value || askedWarm, hit: pinned ? hit : null, askedPin, query: q.toString() };
    }
    // The Atlas starts loading now, alongside the replay's frames (it takes longer).
    void import('./atlas/atlas').then((m) => m.loadAtlas());
    // Switching: the open one closes where it is, and the next one takes over its way back. radar-on stays, so the
    // time bar doesn't flash up while the next one loads.
    if (radar) {
      const old = radar;
      radar = null;
      radarBack = old.before;
      old.close(false);
    }
    const ticket = ++radarAsking;
    time.pause();
    unpin();
    say('Loading the radar replay…');
    const opened = await import('./radar/radarReplay')
      .then((m) => m.openRadar(id, {
        map,
        padding,
        mount: $('floats'),
        before: radarBack,
        stale: () => ticket !== radarAsking,
        night: params.get('night') === '1',
        onNight: () => syncUrl(),
        onClose: () => {
          // Only the open one owns the page's radar state: one closed for a switch, or a late one, leaves it be.
          if (radar?.id !== id) return;
          radar = null;
          $('app').classList.remove('radar-on');
          speciesPick.button.removeAttribute('aria-disabled');
          void leaveRadar();
        },
      }))
      .catch(() => null);
    // A later click took over while this one loaded: it is that one's turn.
    if (ticket !== radarAsking) return opened?.close(false);
    const back = radarBack;
    radarBack = undefined;
    if (!opened) {
      // Nothing opened after a switch: the map is still at the old radar, so take it back.
      if (back !== undefined) {
        $('app').classList.remove('radar-on');
        if (back) map.focus(back.lngLat, back.zoom, padding(), true);
        else map.fit(padding(), true);
      }
      void leaveRadar();
      return say('Couldn\u2019t load the radar replay.', null, { label: 'Try again', run: () => void openRadar(id) });
    }
    msg.textContent = '';
    radar = opened;
    $('app').classList.add('radar-on');
    speciesPick.button.setAttribute('aria-disabled', 'true'); // a name while the replay is up, not a menu
    syncUrl();
    void radarSpecies(id);
  };
  // Its button names the replay's species but opens nothing until the replay closes.
  speciesPick.button.parentElement!.addEventListener('click', (e) => {
    if (radar) e.stopImmediatePropagation(), e.preventDefault();
  }, true);
  // The About panel's way in, under its opening lines (re-added each time the panel redraws): a short row of evenings.
  const aboutRadar = () => {
    // While a replay is up the panel is the Giant Mayfly's (no explainer, so no hook): the row goes under its title, so
    // the other evenings stay a tap away.
    const hook = $('drawer').querySelector('.ex-hook') ?? (radar ? $('drawer').querySelector('.cav > h3') : null);
    // Not without WebGL: there is no map to replay it on.
    if (!__BASEMAP__ || document.getElementById('no-webgl') || !hook || hook.parentElement!.querySelector('.ex-radar')) return;
    const links = RADAR_LINKS.map((r) => `<button type="button" class="ex-radar" data-radar="${r.id}" title="${r.title}">${RADAR_ICON}${r.label}</button>`);
    (hook.parentElement!.querySelector('.cd') ?? hook).insertAdjacentHTML('afterend',
      `<div class="ex-radars" role="group" aria-labelledby="ex-radars-h"><p id="ex-radars-h">${RADAR_HEAD}</p>${links.join('')}</div>`);
  };
  registry.subscribe(aboutRadar);
  aboutRadar();
  $('drawer').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-radar]');
    if (b) void openRadar(b.dataset.radar!);
  });
  const askedRadar = params.get('radar');
  if (askedRadar && !document.getElementById('no-webgl') && RADAR_LINKS.some((r) => r.id === askedRadar)) void openRadar(askedRadar);

  // Light or dark (src/theme.ts): the button flips it; the map's colours are then redrawn from the new palette.
  const themeBtn = $('theme-btn');
  themeBtn.addEventListener('click', toggleMode);
  onTheme(() => {
    themeBtn.setAttribute('aria-pressed', String(isDark()));
    document.documentElement.style.setProperty('--bg', theme.bg);
    map.recolor();
    showMark();
    registry.refresh(); // legend, ribbon and About panel hold colours too
    updateProbe();
    // An open radar replay baked its colours into its picture: open it again.
    if (radar) {
      const id = radar.id;
      const old = radar;
      radar = null;
      radarBack = old.before;
      old.close(false);
      void openRadar(id);
    }
  });
  themeBtn.setAttribute('aria-pressed', String(isDark()));

  refresh();
  if (!speciesPending) settlePin(); // luna's hexagons are in the page: a pin on none of them is done with now
  // For the test scripts: the app's clock, layers and map, and the Atlas (loaded on first ask).
  (window as unknown as { __hatch: unknown }).__hatch = {
    time, registry, luna, map, padding, current: () => cur,
    atlas: () => (__BASEMAP__ ? import('./atlas/atlas').then((m) => m.loadAtlas()) : Promise.resolve(null)),
  };

  // This year's nightly forecast, fetched after the first paint (none in the one-file build, or if the file is missing
  // or broken). It goes at the top of the season menu (each species finds its own part), and becomes the default during its season
  // (1 Mar - 30 Sep) when the link names no season, day or species, so shared links still open what they showed.
  // Fetched only when live mode is wanted: a link asks for it, the live season is on now (its in-season default), or
  // the reader reaches for the season menu (hover, focus, touch), so an off-season first visit never downloads it.
  const cursor0 = time.cursor;
  let liveStarted = false;
  const startLive = () => {
    if (liveStarted) return;
    liveStarted = true;
    void loadLive().then(onLive).finally(() => liveFirst && openIntro()); // in season the opening lands on live's today
  };
  const onLive = (live: Live | null) => {
    livePending = false;
    // A placeholder file (written before the pipeline's first real run) only shows when a link asks for it.
    if (!live || (live.stub && asked !== LIVE)) return syncUrl();
    setLive(live);
    liveFile = live;
    showNear(); // the live forecast replaces the typical year's dates
    fillPicker();
    if (cur !== luna || speciesPending) return syncUrl(); // the default switch is luna's first view only
    if (picker.value !== initialMode || time.cursor !== cursor0) return syncUrl(); // the user got there first: leave their choice
    const explicit = params.has('season') || params.has('year') || params.has('date') || params.has('species');
    if (asked !== LIVE && (explicit || !inSeason(live, clock))) return syncUrl();
    picker.value = LIVE;
    switchMode(LIVE, md ? [month, day] : undefined);
    syncUrl();
  };
  const liveFirst = asked === LIVE || inSeason({ season: new Date(clock).getUTCFullYear() }, clock);
  if (liveFirst) startLive();
  else if (liveAvailable()) {
    for (const ev of ['pointerenter', 'pointerdown', 'focus', 'keydown'] as const) picker.addEventListener(ev, startLive, { once: true });
  }
  if (!liveFirst) openIntro();

  // Everything above counts from the day the page opened (`clock`). An app left open on a phone wakes up days later, so
  // coming back to it on another day, after at least an hour away, starts it afresh. The address bar keeps the
  // view, except the live forecast's day: that goes to the newest one.
  let left = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return void (left = Date.now());
    const slept = left && Date.now() - left > 3_600_000 && new Date(clock).toDateString() !== new Date().toDateString();
    if (!slept || todayParam || !navigator.onLine) return;
    if (picker.value === LIVE) {
      const q = new URLSearchParams(location.search);
      q.delete('date');
      history.replaceState(null, '', `${location.pathname}?${q}`);
    }
    location.reload();
  });
}

start();

// Offline + install to home screen: only the deployed build has a dist/sw.js, and only https (not file://, artifacts).
if (__HATCH_SW__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // Keep this page for offline too (src/sw.js): in the worker at work, and in the next one if a deploy has one waiting.
    void navigator.serviceWorker.ready.then((r) => [r.active, r.waiting, r.installing].forEach((w) => w?.postMessage('forecast')));
  });
}
