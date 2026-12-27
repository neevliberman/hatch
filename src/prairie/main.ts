// The page: the prairie above, on paper below it the date, what you would do, and who would be caught, for every day of the year.
import { versioned } from '../core/files.ts';
import { CAST, type Kind, SOURCES } from './cast.ts';
import insects from './insects.json';
import { growth, planting } from './plants.ts';
import { type Act, best, dayOf, fate, here, type Stretch, tally, verdict } from './rules.ts';
import { Life } from './sim.ts';
import { ABOVE, BELOW, Stage } from './stage.ts';
import { advised, afterLine, agreed, askedDay, bestLine, goodWeeks, DOING, inAdvice, leaveLine, list, months, PROOF, spoken, sure, verdictLine } from './words.ts';

const picture = (path: string) => versioned(`${import.meta.env.BASE_URL}${path}.webp`);
const LEAVES: readonly (readonly [string, number, string])[] = [['none', 0, 'Leave nothing'], ['⅓', 1 / 3, 'Leave a third'], ['½', 0.5, 'Leave half'], ['⅔', 2 / 3, 'Leave two thirds'], ['¾', 0.75, 'Leave three quarters']];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, set: Partial<Record<string, string>> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) if (v !== undefined) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const app = document.getElementById('app')!;
const now = new Date();
const today = dayOf(`${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.min(now.getDate(), now.getMonth() === 1 ? 28 : 31)).padStart(2, '0')}`);
const asked = new URLSearchParams(location.search);
const ACTS: readonly Act[] = ['high', 'low', 'burn'];
const state = {
  day: askedDay(asked.get('day')) ?? 205,
  act: ACTS.find((a) => a === asked.get('act')) ?? 'high',
  leave: 2 / 3,
  chosen: CAST.find((k) => k.id === asked.get('insect'))?.id ?? null,
  run: 'before' as 'before' | 'during' | 'after',
};
/** the insects this site has: all of them, until the visitor says otherwise. Kept in this browser. */
const KEPT = 'hatch-prairie-without';
const without = new Set<string>();
try {
  for (const id of JSON.parse(localStorage.getItem(KEPT) ?? '[]') as unknown[]) if (typeof id === 'string' && id !== state.chosen) without.add(id);
} catch {
  // private browsing, or not ours: all 20
}
if (CAST.every((k) => without.has(k.id))) without.clear();
let cast = CAST.filter((k) => !without.has(k.id));

// ---- the parts of the page ----
const canvas = el('canvas', { 'aria-label': 'The prairie cut open: plants, insects and the soil under them', role: 'img' });
const lamp = el('button', { class: 'lamp', type: 'button', 'aria-pressed': 'false' });
const home = el('a', { class: 'home', href: './', 'aria-label': 'Back to Hatch' });
home.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.500 5.500C12.500 8.500 10.500 10.500 8 12c2.500 1.500 4.500 3.500 6.500 6.500"/></svg>Hatch';
try {
  const from = sessionStorage.getItem('hatch-from');
  if (from?.startsWith('?')) home.href = `./${from}`; // to the very insect or place they came from
} catch {
  // private browsing: the arrow leads to the start
}
const scene = el('div', { class: 'scene' }, canvas, home, lamp);
const date = el('p', { class: 'date' });
const earlier = el('button', { type: 'button', class: 'step', 'aria-label': 'A day earlier' }, '‹');
const later = el('button', { type: 'button', class: 'step', 'aria-label': 'A day later' }, '›');
const back = el('button', { type: 'button', class: 'today' }, 'Today');
const acts = el('div', { class: 'choice', role: 'radiogroup', 'aria-label': 'What to do' });
const leaves = el('div', { class: 'choice small', role: 'radiogroup', 'aria-label': 'How much to leave' });
const go = el('button', { type: 'button', class: 'go' });
const says = el('p', { class: 'says', 'aria-live': 'polite' });
const weeks = el('p', { class: 'weeks' });
const left = el('p', { class: 'left', 'aria-live': 'polite' });
const unmown = el('span');
const proof = el('p', { class: 'proof' });
const card = el('section', { class: 'card' });
const chart = el('canvas', { 'aria-hidden': 'true' });
const slider = el('input', { type: 'range', min: '1', max: '365', step: '1', 'aria-label': 'Day of the year' });
const names = el('div', { class: 'names' });
const year = el('div', { class: 'year' }, el('div', { class: 'plot' }, chart, names));
const key = el('p', { class: 'key' }, ...([['all', 'all its young killed'], ['some', 'some killed'], ['none', 'out of reach'], ['best', 'fewest killed'], ['told', 'guidelines']] as const).map(([c, t]) => el('span', {}, el('i', { class: `k ${c}` }), t)));
const site = el('div', { class: 'site' });
const more = el('div');
app.append(
  scene,
  el('div', { class: 'paper' },
    el('div', { class: 'desk' },
      el('h1', {}, 'Before you mow or burn a prairie'),
      el('p', { class: 'lead' }, 'Pick a day. The young circled in red would be killed.'),
      el('div', { class: 'when' }, earlier, date, later, back),
      slider, acts, says, weeks,
      el('div', { class: 'leave' }, unmown, leaves),
      left, go, proof),
    card,
    el('div', { class: 'chart' }, el('h2', {}, 'Every day of the year'), year, key,
      el('div', { class: 'more' }, more, site))),
);

const life = new Life(planting());
life.cast = cast;
let stage: Stage;
const small = () => Math.min(innerWidth, innerHeight) < 700;
const file = (name: string) => picture(`prairie/${name}${small() ? '-half' : ''}`);
const view = (day: number) => picture(`journal/view/${season(day)}${small() ? '-mid' : ''}`);
const season = (day: number) => (day < 75 || day >= 340 ? 'winter' : day < 98 || day > 305 ? 'bare' : day < 150 ? 'spring' : day < 258 ? 'summer' : 'autumn');

// ---- what changes ----
const radio = (into: HTMLElement, options: readonly (readonly [string, string, string])[], on: (v: string) => void) => {
  for (const [value, face, label] of options) {
    const b = el('button', { type: 'button', role: 'radio', 'data-v': value, 'aria-label': label }, face);
    b.addEventListener('click', () => on(value));
    into.append(b);
  }
  into.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...into.querySelectorAll('button')];
    const next = all[(all.findIndex((b) => b.getAttribute('aria-checked') === 'true') + step + all.length) % all.length]!;
    next.focus();
    next.click();
  });
};
const press = (into: HTMLElement, value: string) => {
  for (const b of into.querySelectorAll('button')) {
    const is = b.dataset.v === value;
    b.setAttribute('aria-checked', String(is));
    b.tabIndex = is ? 0 : -1;
  }
};
const ACT_FACES: Record<Act, readonly [string, string]> = { high: ['Mow at 10 in', 'Mow at 10 inches'], low: ['Mow at 4 in', 'Mow at 4 inches'], burn: ['Burn', 'Burn'] };
radio(acts, ACTS.map((a) => [a, ...ACT_FACES[a]] as const), (v) => { state.act = v as Act; again(); });
radio(leaves, LEAVES.map(([face, v, label]) => [String(v), face, label] as const), (v) => { state.leave = Number(v); again(); });

function again(): void { // a new choice: the prairie stands again
  if (state.run !== 'before') { life.set(state.day); stage?.fresh(); state.run = 'before'; }
  show();
}
let sceneDay = -1;
function setDay(day: number): void {
  state.day = Math.max(1, Math.min(365, Math.round(day)));
  state.run = 'before';
  stage?.fresh();
  if (sceneDay !== state.day) { life.set(state.day); sceneDay = state.day; }
  else if (life.front) life.set(state.day);
  void stage?.load('view', view(state.day)).catch(() => {});
  show();
}
const stretches = new Map<string, Stretch>(); // working one out looks at every day of the year
const bestNow = (): Stretch => {
  const at = `${state.act} ${[...without].join()}`;
  const known = stretches.get(at) ?? best(state.act, cast);
  stretches.set(at, known);
  return known;
};
const inBest = (day: number) => { const good = goodWeeks(bestNow(), cast); if (!good) return false; const { from, to } = good; return from <= to ? day >= from && day <= to : day >= from || day <= to; };
function show(): void {
  const { day, act, leave, run, chosen } = state;
  date.textContent = spoken(day);
  back.hidden = day === today;
  slider.value = String(day);
  slider.setAttribute('aria-valuetext', `${spoken(day)}. ${verdictLine(day, act, cast)}`);
  press(acts, act);
  for (const b of acts.querySelectorAll('button')) { // the three side by side, for this day
    const a = b.dataset.v as Act;
    const n = tally(day, a, cast).all.length;
    b.replaceChildren(ACT_FACES[a][0], el('small', {}, `${n} of ${cast.length}`, el('span', {}, ' kinds')));
    b.setAttribute('aria-label', `${ACT_FACES[a][1]}: kills all the young of ${n} of ${cast.length} kinds`);
  }
  press(leaves, String(leave));
  const verb = act === 'burn' ? 'Burn' : 'Mow';
  const part = LEAVES.find(([, v]) => v === leave)!;
  go.textContent = run === 'before' ? `${verb} ${leave ? `and leave ${part[0]}` : 'all of it'}` : run === 'during' ? (act === 'burn' ? 'Burning' : 'Mowing') : 'Start again';
  go.disabled = run === 'during';
  says.textContent = verdictLine(day, act, cast);
  unmown.textContent = act === 'burn' ? 'Leave unburned' : 'Leave unmown';
  // the result comes where the eye is, by the button
  left.classList.toggle('result', run === 'after');
  left.textContent = run === 'after' ? afterLine(day, act, leave, cast) : leaveLine(day, act, leave);
  const { text, go: to } = bestLine(act, bestNow(), cast);
  weeks.replaceChildren(text);
  if (to !== null && !inBest(day) && run === 'before') {
    const jump = el('button', { type: 'button' }, 'Show that date');
    jump.addEventListener('click', () => { setDay(to); slider.focus({ preventScroll: true }); });
    weeks.append(' ', jump);
  }
  // a study beside what was just done, where it speaks of the same thing
  const study = run !== 'after' ? null : act === 'burn' ? (leave > 0.6 ? PROOF.burn : null) : leave ? null : PROOF.mow;
  proof.replaceChildren(...(study ? [`${study.says} `, el('a', { href: study.url, target: '_blank', rel: 'noopener' }, study.who)] : []));
  if (stage) { stage.marks = run === 'before' ? act : null; stage.chosen = chosen; }
  tell();
  plot();
}

// ---- one insect ----
function tell(): void {
  const kind = CAST.find((k) => k.id === state.chosen);
  card.classList.toggle('open', !!kind);
  if (!kind) {
    const { all, some } = tally(state.day, state.act, cast);
    const rare = cast.filter((k) => k.rare && (all.includes(k) || some.includes(k)));
    card.dataset.id = '';
    card.replaceChildren(
      ...(rare.length ? [el('p', { class: 'rare' }, `Threatened in Illinois, and killed on this date: ${list(rare.map((k) => k.name))}. If ${[...new Set(rare.map((k) => (k.id === 'borer' ? 'rattlesnake master' : 'prairie dropseed')))].join(' or ')} grows on your site, find out whether ${rare.length > 1 ? 'they are' : 'it is'} there before you start. Wisconsin and Indiana have lists of their own.`)] : []),
      ...group('Lose all their young', all), ...group('Lose some', some),
      el('p', { class: 'hint' }, 'Young means eggs, caterpillars, cocoons and nests, and adults that cannot fly. Tap an insect to see why.'));
    return;
  }
  const rows = here(kind, state.day).map((s) => { const f = fate(s.place, state.act); return el('li', { class: f }, el('b', {}, { caught: 'Killed', leaves: 'Flies off', safe: 'Out of reach' }[f]), ` ${s.is.charAt(0).toUpperCase()}${s.is.slice(1)}. `, el('i', {}, sure(s))); });
  const close = el('button', { type: 'button', class: 'close', 'aria-label': 'Back to the list' }, '×');
  close.addEventListener('click', () => { const was = kind.id; choose(null); (card.querySelector<HTMLElement>(`[data-id='${was}']`) ?? names.children[cast.findIndex((k) => k.id === was)] as HTMLElement | undefined)?.focus({ preventScroll: true }); });
  const text = el('div', { class: 'text' },
    el('h2', {}, kind.name), el('p', { class: 'latin' }, kind.latin),
    el('ul', {}, ...(rows.length ? rows : [el('li', {}, `Not here on ${spoken(state.day)}.`)])),
    el('p', {}, kind.note),
    el('p', { class: 'from' }, 'From ', ...kind.sources.flatMap((s, k) => [k ? ', ' : '', el('a', { href: SOURCES[s].url, target: '_blank', rel: 'noopener' }, SOURCES[s].name)])));
  if (card.dataset.id !== kind.id) {
    card.dataset.id = kind.id;
    card.replaceChildren(portrait(kind), text, close);
  } else card.replaceChildren(card.firstElementChild!, text, close);
}
function group(title: string, kinds: readonly Kind[]): HTMLElement[] {
  if (!kinds.length) return [];
  const ul = el('div', { class: 'tags' });
  for (const k of kinds) { const b = el('button', { type: 'button', 'data-id': k.id }, k.name); b.addEventListener('click', () => choose(k.id)); ul.append(b); }
  return [el('h2', {}, title), ul];
}
function portrait(kind: Kind): HTMLElement {
  const box = el('div', { class: 'portrait' });
  if (!kind.exo) return box.classList.add('none'), box;
  box.append(el('img', { src: picture(`prairie/faces/${kind.id}`), alt: kind.name }));
  return box;
}
function choose(id: string | null): void {
  state.chosen = id;
  show();
  if (id) card.querySelector<HTMLElement>('.close')?.focus({ preventScroll: true });
  if (id && innerWidth < 1080) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

// ---- the year ----
const RED = '#a8321c';
const PALE = '#e3a88f';
/** a row's height, and where its bar is in it; on a phone the name stands over the bar */
const narrow = () => innerWidth < 1080;
const row = () => (narrow() ? { high: 38, bar: 25, thick: 10 } : { high: 17, bar: 3, thick: 11 });
const TOP = 74;
function rows(): void {
  names.replaceChildren();
  for (const k of cast) { const b = el('button', { type: 'button' }, k.name); b.addEventListener('click', () => choose(state.chosen === k.id ? null : k.id)); names.append(b); }
  drawn = '';
}
let drawn = '';
let kept: HTMLCanvasElement | null = null;
rows();
function plot(): void {
  const w = chart.parentElement!.clientWidth;
  if (!w) return;
  const sharp = Math.min(devicePixelRatio || 1, 2.5);
  const tips = advised(state.act, cast);
  const { high: ROW, bar, thick } = row();
  const tip = narrow() ? 38 : 24;
  const under = TOP + cast.length * ROW + 30;
  const h = under + tips.length * tip + 2;
  const said = [w, sharp, state.act, ROW].join();
  const X = (d: number) => Math.round(((d - 1) / 365) * w * sharp) / sharp; // on whole pixels, so blocks meet without a seam
  if (said !== drawn) {
    drawn = said;
    kept = Object.assign(document.createElement('canvas'), { width: w * sharp, height: h * sharp });
    const g = kept.getContext('2d')!;
    g.scale(sharp, sharp);
    g.font = "16px 'Instrument Serif', Georgia, serif";
    g.textBaseline = 'middle';
    // days alike are drawn as one block
    const runs = (of: (d: number) => string, block: (is: string, x: number, wide: number) => void) => {
      for (let d = 1, from = 1; d <= 365; d++) if (d === 365 || of(d + 1) !== of(d)) { block(of(d), X(from), X(d + 1) - X(from)); from = d + 1; }
    };
    // on top: how many of them are caught, whole or in part
    runs((d) => { const t = tally(d, state.act, cast); return `${t.all.length} ${t.some.length}`; }, (is, x, wide) => {
      const [a, s] = is.split(' ').map((n) => (Number(n) / cast.length) * (TOP - 20)) as [number, number];
      g.fillStyle = PALE; g.fillRect(x, TOP - 6 - a - s, wide, s);
      g.fillStyle = RED; g.fillRect(x, TOP - 6 - a, wide, a);
    });
    cast.forEach((k, j) => runs((d) => verdict(k, d, state.act), (v, x, wide) => {
      if (v === 'away') return;
      g.fillStyle = v === 'all' ? RED : v === 'some' ? PALE : '#d9d2bb';
      g.fillRect(x, TOP + j * ROW + bar, wide, thick);
    }));
    g.fillStyle = '#3d6b8c';
    runs((d) => String(inBest(d)), (is, x, wide) => { if (is === 'true') g.fillRect(x, TOP - 5, wide, 4); });
    g.fillStyle = '#29262c';
    g.fillRect(0, TOP - 6, w, 1);
    for (const m of months) {
      g.globalAlpha = 0.18;
      if (m.day > 1) g.fillRect(X(m.day), TOP - 6, 1, cast.length * ROW + 10);
      g.globalAlpha = 1;
      g.fillText(w > 520 ? m.name.slice(0, 3) : m.name.charAt(0), X(m.day) + 3, TOP + cast.length * ROW + 13);
    }
    tips.forEach((t, j) => {
      const y = under + j * tip + (narrow() ? 17 : 0);
      runs((d) => String(inAdvice(d, t.when)), (is, x, wide) => { if (is === 'true') { g.fillStyle = '#5b7a4a'; g.fillRect(x, y + 5, wide, 9); } });
    });
    names.style.top = `${TOP}px`;
    names.querySelectorAll('button').forEach((b) => (b.style.height = `${ROW}px`));
    names.querySelectorAll('.tip').forEach((e) => e.remove());
    tips.forEach((t, j) => names.append(el('a', { class: 'tip', href: t.url, target: '_blank', rel: 'noopener', title: `Advice for ${t.who.toLowerCase()}: ${t.says}`, style: `top:${under - TOP + j * tip}px` }, t.who)));
    more.replaceChildren(
      el('h2', {}, 'What the guidelines say'),
      el('p', {}, `The green bars. Each guideline is about one animal. ${agreed(state.act, cast)}`),
      el('ul', {}, ...tips.map((t) => el('li', {}, el('a', { href: t.url, target: '_blank', rel: 'noopener' }, t.who), `: ${t.says}.`))),
      el('h2', {}, 'How sure this is'),
      el('p', {}, 'Dates come from photos where there are enough of them, from published studies, or are worked out from when the adults fly. Each insect says which.'),
      el('p', {}, 'Who is killed is reasoned from where each stage lives. Nobody has measured it for these insects. A fire that skips patches, wet ground or raking all change it.'),
      el('p', {}, 'The prairie is imagined, and the insects in it are not a count. They are drawn larger than life. This is a way to think about a plan, not a permit.'));
  }
  chart.width = w * sharp;
  chart.height = h * sharp;
  chart.style.height = `${h}px`;
  const g = chart.getContext('2d')!;
  g.drawImage(kept!, 0, 0);
  g.scale(sharp, sharp);
  if (state.chosen) { const j = cast.findIndex((k) => k.id === state.chosen); g.strokeStyle = '#29262c'; g.lineWidth = 1.2; g.strokeRect(0.6, TOP + j * ROW + 1, w - 1.2, ROW - 2); }
  g.fillStyle = '#29262c';
  const x = Math.min(w - 2, X(state.day));
  if (narrow()) { // the names stand over the bars there: the line keeps off them
    g.fillRect(x - 0.75, 8, 1.5, TOP - 12);
    cast.forEach((_, j) => g.fillRect(x - 0.75, TOP + j * ROW + bar - 3, 1.5, thick + 6));
  } else g.fillRect(x - 0.75, 8, 1.5, under - 34);
  g.beginPath(); g.arc(x, 8, 7, 0, 7); g.fill();
  names.querySelectorAll('button').forEach((b, j) => { b.className = `${verdict(cast[j]!, state.day, state.act)}${cast[j]!.id === state.chosen ? ' on' : ''}`; });
}
slider.addEventListener('input', () => setDay(Number(slider.value)));
earlier.addEventListener('click', () => setDay(state.day === 1 ? 365 : state.day - 1));
later.addEventListener('click', () => setDay(state.day === 365 ? 1 : state.day + 1));
back.addEventListener('click', () => setDay(today));
{ // drag anywhere on the chart; a tap on a row opens that insect
  const box = chart.parentElement!;
  let from: { x: number; y: number; moved: boolean; name: boolean } | null = null;
  const to = (e: PointerEvent) => { const r = box.getBoundingClientRect(); setDay(1 + ((e.clientX - r.left) / r.width) * 365); };
  box.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY, moved: false, name: !!(e.target as Element).closest('button, a') }; });
  box.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [dx, dy] = [Math.abs(e.clientX - from.x), Math.abs(e.clientY - from.y)];
    if (!from.moved && dx > 4 && dx > dy) { from.moved = true; box.setPointerCapture(e.pointerId); }
    if (from.moved) to(e);
  });
  const end = (e: PointerEvent) => { if (from && !from.moved && !from.name && e.type === 'pointerup') to(e); from = null; };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}

// ---- the insects of this site ----
{
  const say = el('summary');
  const count = () => { say.textContent = cast.length === CAST.length ? 'Choose the insects your site has' : `Your site: ${cast.length} of ${CAST.length} insects`; };
  const ticks = CAST.map((k) => {
    const box = el('input', { type: 'checkbox' });
    box.checked = !without.has(k.id);
    box.addEventListener('change', () => {
      if (box.checked) without.delete(k.id); else without.add(k.id);
      try { localStorage.setItem(KEPT, JSON.stringify([...without])); } catch { /* private browsing: for this visit only */ }
      cast = CAST.filter((q) => !without.has(q.id));
      if (state.chosen && without.has(state.chosen)) state.chosen = null;
      count();
      one();
      rows();
      settle();
    });
    return el('label', {}, box, k.name);
  });
  const note = el('p', { hidden: '' }, 'One insect has to stay.');
  const one = () => { // the last one cannot go
    note.hidden = cast.length > 1;
    for (const box of site.querySelectorAll('input')) box.disabled = cast.length === 1 && box.checked;
  };
  count();
  site.append(el('h2', {}, 'Does this fit your site?'), el('p', {}, 'The dates fit northern Illinois, southern Wisconsin and northwest Indiana. Farther north or south they shift.'), el('details', {}, say, el('div', { class: 'ticks' }, ...ticks), note));
  one();
}
function settle(): void { // the scene again, with the insects that are left
  life.cast = cast;
  life.set(state.day);
  stage?.fresh();
  state.run = 'before';
  show();
}

// ---- mow, burn, start again ----
go.addEventListener('click', () => {
  if (state.run === 'after') { life.set(state.day); stage.fresh(); state.run = 'before'; return show(); }
  if (life.front) life.set(state.day);
  stage.fresh();
  state.run = 'during';
  life.begin(state.act, state.leave);
  if (stage.view.wide < 470) stage.left = 0;
  if (scene.getBoundingClientRect().top < -20) scene.scrollIntoView({ behavior: 'smooth' });
  show();
});
function light(): void {
  lamp.setAttribute('aria-pressed', String(life.night));
  lamp.setAttribute('aria-label', life.night ? 'Make it day' : 'Make it night');
  lamp.innerHTML = life.night
    ? '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="6.5"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.800 6.800l2.800 2.800M22.400 22.400l2.800 2.800M25.200 6.800l-2.800 2.800M9.600 22.400l-2.800 2.800"/></svg>'
    : '<svg viewBox="0 0 32 32"><path d="M20.500 4.500a12 12 0 1 0 7 17.200A10.500 10.500 0 0 1 20.500 4.500z"/></svg>';
}
lamp.addEventListener('click', () => { life.night = !life.night; light(); });

// ---- the scene ----
{ // on a phone the prairie is wider than the screen: drag it sideways
  let from: { x: number; left: number; moved: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => { from = { x: e.clientX, left: stage.left, moved: false }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!from) { if (e.pointerType === 'mouse') canvas.style.cursor = stage?.touched(e.offsetX, e.offsetY) ? 'pointer' : ''; return; }
    if (Math.abs(e.clientX - from.x) > 6 && !from.moved) { from.moved = true; canvas.setPointerCapture(e.pointerId); }
    if (from.moved) { stage.left = from.left - (e.clientX - from.x) / stage.view.px; stage.resize(); }
  });
  const end = (e: PointerEvent) => { if (from && !from.moved && e.type === 'pointerup') choose(stage.touched(e.offsetX, e.offsetY)); from = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = 0;
let seen = true;
new IntersectionObserver(([e]) => (seen = e!.isIntersecting)).observe(canvas);
function frame(ms: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  if (!seen || document.hidden || (window as { held?: boolean }).held) return void (count = 0);
  tick(dt);
  keepUp(ms);
}
/** Where frames come slower than 30 a second for a while, draw less finely: a phone that cannot keep up shows it in the plants' finest lines and nowhere else. */
let [count, since] = [0, 0];
function keepUp(ms: number): void {
  if (!count) since = ms;
  if (count++ < 6 || ms - since < 1500) return;
  const each = (ms - since) / (count - 1);
  count = 0;
  if (each > 34 && stage.fine > 0.4) { stage.fine *= 0.75; stage.resize(); }
}
function tick(dt: number): void {
  life.step(calm.matches && state.run !== 'during' ? dt * 0.12 : dt);
  if (state.run === 'during' && life.front && stage.view.wide < 470) { stage.left = life.front.x - stage.view.wide * 0.6; stage.resize(); }
  stage.draw(dt);
  if (state.run === 'during' && stage.finished) { state.run = 'after'; show(); }
}

async function start(): Promise<void> {
  setDay(state.day);
  addEventListener('resize', () => { stage?.resize(); plot(); });
  void document.fonts.ready.then(() => { drawn = ''; plot(); });
  const plain = (why: string, e: unknown) => { // the words and the chart do without the picture
    scene.classList.add('failed');
    scene.append(el('p', {}, why));
    lamp.hidden = go.hidden = true;
    console.warn(e);
    if (state.chosen) choose(state.chosen);
  };
  try {
    stage = new Stage(canvas, life);
  } catch (e) {
    return plain('The picture needs WebGL 2, which this browser does not have. Everything below works without it.', e);
  }
  stage.insectsHigh = (insects.size as [number, number])[1];
  light();
  setDay(state.day);
  stage.resize();
  if (stage.view.wide < 470) { stage.left = 150; stage.resize(); }
  // what this day shows comes first, the plants of other seasons after it
  const states = new Set<string>(life.plants.map((p) => growth(p.kind, state.day).state));
  const first = (['soil', 'ground', 'insects', 'young', 'green', 'bloom', 'dry'] as const).filter((s) => !['green', 'bloom', 'dry'].includes(s) || states.has(s) || (s === 'dry' && state.day < 166));
  try {
    await Promise.all([
    stage.load('view', view(state.day)),
    ...first.map((s) => stage.load(s, file(s))),
    ]);
  } catch (e) {
    return plain('The picture did not load. Everything below works without it. Reload to try again.', e);
  }
  scene.classList.add('ready');
  for (const s of ['green', 'bloom', 'dry'] as const) if (!first.includes(s)) void stage.load(s, file(s)).catch(() => {});
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload()); // a phone took the picture's memory while the page was away
  requestAnimationFrame(frame);
  if (state.chosen) choose(state.chosen);
}
Object.assign(window, { prairie: { state, life, get stage() { return stage; }, setDay, tick, choose, show, ABOVE, BELOW, DOING } });
void start();
// offline too, once it has been open (src/sw.js)
if (__HATCH_SW__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
