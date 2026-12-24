// The one map. When it shows a single insect, its season is drawn as lines: where it has got to on this day (gold), and where it will
// be, or was, on other dates (dashed), the way a weather map draws a front. The same map takes any of the 1,945 insects the Atlas
// knows, drawn or not. Files: data/all.json, maps.json and spots-K.json, made by build_all.py, fetched when first asked for.
const GUEST = 500;                                                        // the place in line of an insect that has no drawing: one at a time

/** Every insect by name, and a map for each one without a drawing. */
const All = {
  rows: null, of: new Map(), spots: new Map(), now: null,
  open() { return this.job ||= fetch('data/all.json').then((r) => { if (!r.ok) throw new Error('all'); return r.json(); }).then((j) => { Object.assign(this, j); for (const r of j.rows) this.of.set(r[0], r); this.at = new Map(j.maps.map((i, k) => [i, k])); const drawn = new Set(CAST.map((c) => c.i)); this.rest = j.rows.filter((r) => !drawn.has(r[0])); return j; }).catch((e) => { this.job = null; throw e; }); },
  bytes: (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }).then((t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer),
  row(s) { return s === GUEST ? this.now?.row : this.of.get(CAST[s].i); },
  /** Its map for the year, mixed from the patterns all insects share: a share of its own best place and day, 0 to 1. */
  async bring(i) {
    await this.open(); this.map ||= this.bytes('data/maps.json').catch((e) => { this.map = null; throw e; }); const buf = await this.map, q = this.rank, n = data.days.length * data.cells.length, B = new Int8Array(buf, 0, n * q), V = new Int16Array(buf, n * q + (n * q) % 2, this.maps.length * q), k = this.at.get(i), w = Float32Array.from({ length: q }, (_, a) => V[k * q + a] * this.scale[a]), out = new Float32Array(n);
    for (let c = 0; c < n; c++) { let v = this.mean[k]; for (let a = 0; a < q; a++) v += B[c * q + a] * w[a]; out[c] = v < -1.9 ? 0 : 10 ** Math.min(0, v); }
    const row = this.of.get(i), [f, at, m] = row[11] || [0, 0, 0]; let doy = new Uint16Array(0), px = [], pz = [];
    if (m) try { if (!this.spots.has(f)) this.spots.set(f, this.bytes(`data/spots-${f}.json`)); const p = new Uint16Array(await this.spots.get(f), at * 2, m * 3), b = this.box; doy = p.subarray(2 * m); px = Float32Array.from(p.subarray(0, m), (v) => X(b.w + (b.e - b.w) * v / 65535)); pz = Float32Array.from(p.subarray(m, 2 * m), (v) => Z(b.s + (b.n - b.s) * v / 65535)); } catch { this.spots.delete(f); }
    this.now = { row, map: out, doy, px, pz, look: { i, name: row[1], n: row[4], f: '#8d7a5c' } }; Fronts.held.delete(GUEST); this.dots();
  },
  dots() {
    if (this.cloud) { world.remove(this.cloud); this.cloud.geometry.dispose(); } const { doy, px, pz } = this.now, n = doy.length, pos = new Float32Array(3 * n), col = new Float32Array(3 * n), inf = new Float32Array(2 * n);
    for (let k = 0; k < n; k++) { pos[3 * k] = px[k]; pos[3 * k + 2] = pz[k]; col.set([.886, .45, .12], 3 * k); inf[2 * k] = doy[k] + (k * .618) % 1; inf[2 * k + 1] = GUEST; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('inf', new THREE.BufferAttribute(inf, 2));
    this.cloud = new THREE.Points(g, world.drops.material); this.cloud.frustumCulled = false; this.cloud.renderOrder = -8; world.add(this.cloud);
  },
};
const who = (s) => (s === GUEST ? All.now.look : CAST[s]);

/** The dated lines. An insect has reached a place when it is half as common there as at the height of its first wave there. "Common" is
 *  its share of insect photos times the square root of how many are taken that week, so a lone photo in March does not count as arriving.
 *  Lines are drawn only for a front: a tilted plane explains 60% of the dates, and numbers climb to their height within 40 days. An insect
 *  that trickles in and builds up all summer, as the monarch does, has no edge to draw. Nor is a
 *  spring front that comes from the north: warmth climbs northwards, so that one only means many other insects are out in the south.
 *  Chosen on the 329 insects with 1,200 photos or more, against the day 1 in 20 of their photos had been taken in each 1.5 degree band of
 *  latitude: 180 make a front, and those are 4.6 days off (median), neither early nor late. A lower bar, a fifth, ran 9 days early. */
const Fronts = {
  held: new Map(), cv: null, spot: new Map(),
  /** The same without a nightly forecast in it. */
  plain(s) { const h = this.held, l = Live.shift; this.held = new Map(); Live.shift = null; try { return this.of(s); } finally { this.held = h; Live.shift = l; } },
  /** The day it reaches each cell, smoothed onto a fine grid: tonight's forecast where there is one (live.js), else worked out from the map. */
  of(s) {
    if (this.held.has(s)) return this.held.get(s);
    const T = data.days.length, C = data.cells.length, y = new Float32Array(T), got = [], climb = [], tops = new Float32Array(C); let wk = data.days.map((d) => { let a = 0; for (let k = -2; k < 3; k++) a += (Years.own || data).weeks[clamp((d / 7 | 0) + k, 0, 51)]; return Math.sqrt(a); }), much = (c, t) => share(s, c, data.days[t]) * wk[t];
    for (let c = 0; c < C; c++) for (let t = 0; t < T; t++) tops[c] = Math.max(tops[c], much(c, t)); top = [...tops].sort((a, b) => a - b)[Math.floor(C * .9)];
    const live = Live.shift && Live.part(s); if (live) live.median.forEach((q, c) => q && q[0] != null && got.push([c, q[0]]));
    else for (let c = 0; c < C; c++) {
      if (tops[c] < .08 * top) continue; for (let t = 0; t < T; t++) y[t] = much(c, t);
      let m = 0, mt = 0; for (let t = 0; t < T; t++) { if (y[t] > m) { m = y[t]; mt = t; } else if (m > .3 * tops[c] && y[t] < .7 * m) break; }        // its first wave
      let t = 0; while (t < mt && y[t] < .5 * m) t++; if (!t) continue; got.push([c, data.days[t - 1] + 8 * (.5 * m - y[t - 1]) / Math.max(1e-9, y[t] - y[t - 1])]); climb.push(data.days[mt] - data.days[t]);
    }
    const o = { lines: new Map(), levels: [], cells: new Map() }; this.held.set(s, o); if (got.length < 40) return o;
    this.grid ||= this.lay(); const { w, h, at } = this.grid, day1 = new Map(got), g = new Float32Array(w * h).fill(NaN);
    at.forEach((l, k) => { if (!l) return; let a = 0, b = 0, all = 0; for (const [c, v] of l) { all += v; const d = day1.get(c); if (d !== undefined) { a += v; b += v * d; } } if (a > .5 * all) g[k] = b / a; });
    const v = [...g].filter((q) => q === q).sort((a, b) => a - b); if (v.length < 60) return o; const q = (f) => v[Math.floor(f * (v.length - 1))]; Object.assign(o, { g, lo: q(.03), mid: q(.5), hi: q(.97) });
    let south = [0, 0], north = [0, 0]; g.forEach((d, k) => { if (d !== d) return; const z = this.grid.z + (k / w | 0) * this.grid.step, p = d < q(.25) ? south : d > q(.75) ? north : null; if (p) { p[0] += z; p[1]++; } }); const lean = south[0] / south[1] - north[0] / north[1]; o.from = lean > 1.2 ? 'south' : lean < -1.2 ? 'north' : '';
    o.moves = !!live || o.hi - o.lo > 7 && (o.fit = this.plane(g)) > .6 && (o.climb = climb.sort((a, b) => a - b)[climb.length >> 1]) < 40 && !(o.from === 'north' && o.lo < 180); if (!o.moves) return o; const step = [5, 7, 10, 14, 21, 30].find((n) => (o.hi - o.lo) / n < 4.2) || 45; for (let d = o.lo + ((o.hi - o.lo) % step) / 2 + (((o.hi - o.lo) % step) < 3 ? step / 2 : 0); d < o.hi; d += step) o.levels.push(Math.round(d)); return o;
  },
  /** How much of the dates a tilted plane explains, 0 to 1. */
  plane(g) {
    const { w } = this.grid, P = []; g.forEach((d, k) => { if (d === d) P.push([k % w, k / w | 0, d]); }); const n = P.length, m = [0, 1, 2].map((i) => P.reduce((a, p) => a + p[i], 0) / n), c = (i, j) => P.reduce((a, p) => a + (p[i] - m[i]) * (p[j] - m[j]), 0), xx = c(0, 0), zz = c(1, 1), xz = c(0, 1), xd = c(0, 2), zd = c(1, 2), q = xx * zz - xz * xz, a = (xd * zz - zd * xz) / q, b = (zd * xx - xd * xz) / q;
    return (a * xd + b * zd) / c(2, 2);
  },
  lay() {                                                                 // the grid, and which cells speak for each of its points
    const step = .16, x = data.cells.map((c) => c[0]), z = data.cells.map((c) => c[1]), x0 = Math.min(...x) - .3, z0 = Math.min(...z) - .3, w = Math.ceil((Math.max(...x) + .3 - x0) / step) + 1, h = Math.ceil((Math.max(...z) + .3 - z0) / step) + 1, at = new Array(w * h).fill(null);
    for (let k = 0; k < w * h; k++) { const a = x0 + (k % w) * step, b = z0 + (k / w | 0) * step, l = []; let near1 = 9; data.cells.forEach((c, i) => { const d = Math.hypot(c[0] - a, c[1] - b); near1 = Math.min(near1, d); if (d < 1.5) l.push([i, Math.exp(-d * d / .5)]); }); if (near1 < .34) at[k] = l; }
    return { x: x0, z: z0, w, h, step, at };
  },
  /** Where the smooth surface stands at this day, as strings of points. */
  line(o, day1) {
    const key = Math.round(day1 * 4) / 4; if (o.lines.has(key)) return o.lines.get(key); const { x, z, w, h, step } = this.grid, g = o.g, next = new Map(), pts = new Map(), add = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) next.set(p, [...(next.get(p) || []), q]); };
    const cut = (i, j) => { const id = i * 4 + (j === i + 1 ? 0 : j === i + w ? 1 : 2); if (!pts.has(id)) { const t = (key + .001 - g[i]) / (g[j] - g[i]), xa = i % w, za = i / w | 0, xb = j % w, zb = j / w | 0; pts.set(id, [x + step * (xa + t * (xb - xa)), z + step * (za + t * (zb - za))]); } return id; };
    for (let b = 0; b < h - 1; b++) for (let a = 0; a < w - 1; a++) { const i = b * w + a; for (const [p, q, r] of [[i, i + 1, i + w + 1], [i, i + w, i + w + 1]]) { const v = [g[p], g[q], g[r]]; if (v.some((n) => n !== n)) continue; const on = v.map((n) => n > key + .001), e = []; if (on[0] !== on[1]) e.push(cut(p, q)); if (on[1] !== on[2]) e.push(cut(q, r)); if (on[0] !== on[2]) e.push(cut(p, r)); if (e.length === 2) add(e[0], e[1]); } }
    const out = [], left = new Set(next.keys()), walk = (k) => { const l = []; while (k !== undefined) { left.delete(k); l.push(pts.get(k)); k = next.get(k).find((n) => left.has(n)); } return l; };
    for (const k of [...left].filter((k) => next.get(k).length === 1)) if (left.has(k)) out.push(walk(k)); while (left.size) { const l = walk(left.values().next().value); l.push(l[0]); out.push(l); }
    const soft = out.filter((l) => l.reduce((a, p, k) => a + (k ? Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) : 0), 0) > (l[0] === l[l.length - 1] ? 3.6 : 1.3)).map((l) => { for (let r = 0; r < 4; r++) l = l.map((p, k) => (k && k < l.length - 1 ? [(l[k - 1][0] + 2 * p[0] + l[k + 1][0]) / 4, (l[k - 1][1] + 2 * p[1] + l[k + 1][1]) / 4] : p)); return l; });
    if (o.lines.size > 60) o.lines.clear(); o.lines.set(key, soft); return soft;
  },
  /** The day it reaches a spot, or null where it is not expected. */
  reach(s, x, z) { return this.at(this.of(s), x, z); },
  at(o, x, z) { if (!o.g) return null; const G = this.grid, a = Math.round((x - G.x) / G.step), b = Math.round((z - G.z) / G.step), v = o.g[b * G.w + a]; return a >= 0 && a < G.w && v === v ? v : null; },
  draw(dive1) {
    const c = this.cv ||= $('lines'), show = followed >= 0 && Rto > 1 && dive1 < .05 && !intro && !Nights.open && !Rare.open; this.boxes = []; c.style.opacity = show ? 1 : 0; if (!show) { this.key = ''; return; }
    const o = this.of(followed), dp = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight, dark1 = nightTo > .5; if (!o.moves) { if (this.key !== 'none') c.width = c.width; this.key = 'none'; return; }
    const key = [followed, day.toFixed(2), camera.position.x.toFixed(4), camera.position.y.toFixed(4), camera.position.z.toFixed(4), W, H, dark1, foot.y | 0].join(); if (key === this.key) { this.boxes = this.had; return; } this.key = key; if (c.width !== Math.round(W * dp) || c.height !== Math.round(H * dp)) { c.width = Math.round(W * dp); c.height = Math.round(H * dp); } const g = c.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const at = ([x, z]) => { v3.set(x, 0, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }, gold = dark1 ? '#ffd682' : '#c58412', pale = dark1 ? '#e1e6fa' : '#3f3a42', halo = dark1 ? '#303a68' : '#fbf6ea', on = day > o.lo - .5 && day < o.hi + .5, all = o.levels.filter((d) => !on || Math.abs(d - day) > Math.max(2.5, (o.hi - o.lo) / 11)).map((d) => [d, false]); if (on) all.push([clamp(day, o.lo, o.hi), true]);
    const towns = (cityEls || []).filter((t) => t.k < (R > 22 ? 6 : 14)).map((t) => at([t.x, t.z]).concat(t.e.offsetWidth)), names = [];
    for (const [d, now] of all) {
      const runs = this.line(o, d).map((l) => l.map(at)), past = d < day; g.globalAlpha = now ? 1 : past || !on ? .9 : .55; g.setLineDash([]);
      for (const l of runs) { const path = () => { g.beginPath(); l.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }; if (now) { g.strokeStyle = halo; g.lineWidth = 7; g.globalAlpha = .7; path(); g.globalAlpha = 1; } g.setLineDash(now ? [] : [9, 7]); g.strokeStyle = now ? gold : pale; g.lineWidth = now ? 3.6 : 1.7; path(); g.setLineDash([]); }
      // its date sits on the line where nothing else is written; it stays where it was while that still works
      const long = runs.flat().filter((p, k, a) => p[0] > 40 && p[0] < W - 40 && p[1] > 120 && p[1] < foot.y - 24 && !(k % Math.ceil(a.length / 60))), cost = (p) => towns.reduce((v, [x, y, w]) => v + (p[0] > x - 44 && p[0] < x + w + 40 && Math.abs(p[1] - y) < 26 ? 9 : 0), 0) + names.reduce((v, n) => v + (Math.hypot((n.x - p[0]) / 1.5, n.y - p[1]) < 42 ? 7 : 0), 0) + Math.abs(p[0] - W * (now ? .5 : .32)) / W; let best = null, bc = 1e9; const id = now ? 'now' : d, was = this.spot.get(id);
      for (const p of long) { const v = cost(p) + (was ? Math.min(1.2, Math.hypot(p[0] - was[0], p[1] - was[1]) / 60) : 0); if (v < bc) { bc = v; best = p; } } if (best && bc < 7) { this.spot.set(id, best); names.push({ x: best[0], y: best[1], now, text: now ? (nowish() ? (dark1 ? 'tonight' : 'today') : dateOf(day)) : dateOf(d), alpha: now || past || !on ? 1 : .8 }); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 21px Caveat, cursive'; for (const n of names) { g.globalAlpha = 1; g.strokeStyle = halo; g.lineWidth = 7; g.strokeText(n.text, n.x, n.y); g.globalAlpha = n.alpha; g.fillStyle = n.now ? (dark1 ? gold : '#9a6206') : pale; g.fillText(n.text, n.x, n.y); } g.globalAlpha = 1;
    this.had = this.boxes = names.map((n) => [n.x - 30, n.y]);
  },
  run(s) { const o = this.of(s); arrive(); stop(); nightTo = who(s).n; day = Math.max(D0, o.lo - 5); dirty = true; play(Math.min(COLD - 2, o.hi + 6), (o.hi - o.lo + 11) / 7); },
  /** The note at the foot: [words, button, what it does]. */
  note(s) {
    const o = this.of(s); if (o.lo === undefined || !o.moves && o.hi - o.lo > 7) return null; const at = kept.home && this.reach(s, X(kept.home[0]), Z(kept.home[1])), near1 = at ? ` Near you ${day < at - 1 ? '' : 'since '}about ${dateOf(at)}.` : '', plain = o.hi - o.lo <= 7, run = () => this.run(s);
    if (day > o.lo - .5 && day < o.hi + .5) return [plain ? `Arriving everywhere this week.${near1}` : `It has reached the gold line.${near1}`, at && s !== GUEST ? 'Your place' : '', () => dive(X(kept.home[0]), Z(kept.home[1]))];
    if (day < o.lo || day >= COLD) return [`${day >= COLD ? 'Back' : 'First ones'} around ${dateOf(o.lo)}${o.from ? `, from the ${o.from}` : ''}.${at && !plain ? ` Near you about ${dateOf(at)}.` : ''}`, 'Watch it arrive', run];
    return null;
  },
};

/** "How sure?": what the map learned from, how it did when tested, and how this year went. */
async function howSure(s) {
  await All.open(); const r = All.row(s), name = who(s).name, [, , , , , hide, n, rec, spread, seen1, trend] = r, box = $('proof').lastElementChild, num = (v) => v.toLocaleString('en-US'); $('proof').firstElementChild.textContent = `How sure? ${name}`; box.replaceChildren();
  const say1 = (b, t) => { const p = document.createElement('p'), k = document.createElement('b'); k.textContent = b; p.append(k, ' ' + t); box.append(p); }, went = { 1: 'better than a plain calendar', 0: 'about as well as a plain calendar', '-1': 'worse than a plain calendar' };
  if (Live.key[CAST[s]?.i]) await Live.sure(s, box, say1); const w = Fronts.of(s); if (w.moves && !Live.part(s)) say1('The lines', 'show where the first 1 in 20 should be out. Checked against past photos of 180 insects, they are typically 5 days off.');
  say1('Learned from', `${num(n)} photos of it, 2015 to 2025, and how warm each spring was.`);
  if (rec && rec[0] !== null) say1('Tested on 2026,', `a year it had not seen: ${went[rec[0]]} (${num(rec[1])} photos).`); if (rec && rec[2] !== null) say1('Tested on Wisconsin and Minnesota,', `states it had not seen: ${went[rec[2]]} (${num(rec[3])} photos).`); if (!rec || rec[0] === null && rec[2] === null) say1('Not tested:', 'too few photos to score it fairly.');
  if (spread) say1('From year to year,', `its best days move by about ${spread} ${spread > 1 ? 'days' : 'day'} either way.`);
  if (seen1) { const [got, want, ratio, days] = seen1, a = days ? `${Math.abs(days)} days ${days > 0 ? 'early' : 'late'}` : '', b = ratio ? `${num(got)} photos where about ${num(Math.round(want))} were expected` : ''; if (want >= 20) say1('This year, to late October,', a || b ? `${[a && `it came about ${a}`, b].filter(Boolean).join(', with ')}.` : 'it came about when, and as often as, expected.'); }
  if (trend) { const [, v, lo, hi] = trend; say1('Over the years,', `Ohio’s volunteers counted ${hi < 0 ? `about ${-v}% fewer each year` : lo > 0 ? `about ${v}% more each year` : 'no clear change'}, 1996 to 2016 (Wepprich and others, 2019).`); }
  if (hide) say1('At risk:', 'its photos are left off the map to protect it.'); if (s === GUEST) { const p = document.createElement('p'), a = document.createElement('a'); a.href = `https://www.inaturalist.org/taxa/${r[12]}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Photos on iNaturalist'; p.append(a); box.append(p); }
  wide('proof');
}
/** An insect without a drawing, by name: its map, its lines, its photos. */
async function visit(i) {
  const b = $('mine-l'); b.setAttribute('aria-busy', 'true'); try { await All.bring(i); } catch { b.removeAttribute('aria-busy'); say('That map could not load. Try again.'); return; } b.removeAttribute('aria-busy');
  arrive(); $('sheet').hidden = true; if (Rare.open) Rare.shut?.(); if (Rto < 1) R = Math.max(R, .9); followed = -1; dirty = true; follow(GUEST);
}
/** Names that match, for insects that have no drawing. */
function others(q) {
  const box = $('all-l'); box.replaceChildren(); $('all-n').hidden = !!q; if (!All.rest) { $('all-n').textContent = ''; All.open().then(() => !$('mine').hidden && openWhat(), () => {}); return 0; }
  $('all-n').textContent = `${All.rest.length.toLocaleString('en-US')} more insects have a map but no drawing yet. Type a name.`; if (q.length < 2) return 0;
  const risk = new Set((Rare.list || []).map((o) => o.latin)), hit = All.rest.filter((r) => !risk.has(r[2]) && `${r[1]} ${r[2]} ${r[3]}`.toLowerCase().includes(q)).sort((a, b) => b[1].toLowerCase().startsWith(q) - a[1].toLowerCase().startsWith(q) || b[6] - a[6]);
  for (const r of hit.slice(0, 40)) { const b = document.createElement('button'), k = document.createElement('small'); b.className = 'big'; k.textContent = `${r[3][0].toUpperCase() + r[3].slice(1)}, map only`; b.append(r[1], k); b.onclick = () => visit(r[0]); box.append(b); } if (hit.length > 40) { const p = document.createElement('p'); p.textContent = `And ${hit.length - 40} more. Type more of the name.`; box.append(p); } return hit.length;
}
