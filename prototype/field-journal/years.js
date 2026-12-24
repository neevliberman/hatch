// Past years: the third blank on the label, "when". Tap the date and pick a spring; the same map, meadow and season line are drawn
// again for that year, from its own weather and its own photos. There is no slider for an imagined warm spring: ten real ones, early
// and late, say more. Files: data/years.json (weather) and data/year-YYYY.json (photos), made by build_years.py, fetched when asked for.
let YEAR = 2026; const THIS = 2026;
const nowish = () => (YEAR === THIS ? Math.abs(day - TODAY) < 1.5 : Live.on && Math.abs(day - Live.today) < 1.5);
const Years = {
  w: null, own: null, warp: null,
  raw: (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer,
  get: (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }),
  open() { return this.job ||= this.get('data/years.json').then((j) => { j.now = new Int8Array(this.raw(j.now)); for (const y of Object.values(j.years)) { y.ahead = new Int8Array(this.raw(y.ahead)); y.spring -= j.spring; } return (this.w = j); }).catch((e) => { this.job = null; throw e; }); },
  /** How many days ahead of its ordinary year a cell's warmth ran, on day d. */
  ahead(a, c, d) { const T = data.days.length, f = clamp((d - data.days[0]) / 8, 0, T - 1.001), k = f | 0; return lerp(a[c * T + k], a[c * T + k + 1], f - k) / 4; },
  /** The day in the year `to` when an insect stands where it stood on day d of the year `from`. Each insect follows the warmth part of
   *  the way (0 = keeps to the calendar, 1 = to the warmth), as the network learned. Checked against the network on 2018 and 2024. */
  turn(from, to, c, d, i) { const f = this.w.follow[i], goal = d + f * this.ahead(from, c, d); let t = d; for (let k = 0; k < 6; k++) t = lerp(t, goal - f * this.ahead(to, c, t), .7); return t; },
  of: (y) => (y === THIS ? Years.w.now : y === NEXT ? (Years.plain ||= new Int8Array(Years.w.now.length)) : Years.w.years[y].ahead),
  slide(c, d, s) { return this.turn(this.warp, this.w.now, c, d, s === GUEST ? All.now.row[0] : CAST[s].i); },
  /** Redraw everything for another year. The day stays where it was. */
  set(y, got) {
    if (y === YEAR) return; const keys = ['n', 'px', 'pz', 'doy', 'sp', 'seen', 'weeks']; this.own ||= Object.fromEntries(keys.map((k) => [k, data[k]]));
    if (close) unlook(); YEAR = y; this.warp = y === THIS ? null : this.of(y); if (y !== NEXT) Live.shift = null; Object.assign(data, y === THIS ? this.own : got, { dark: null }); lit = null; Fronts.held.clear(); Fronts.spot.clear(); Fronts.key = '';
    world.drops.geometry.dispose(); world.drops.geometry = dropsOf(); if (meadow) { const r = [R, Rto]; land(at.x, at.z); [R, Rto] = r; } dirty = true;
  },
  async pick(y) {
    const box = $('when-l'); if (y === YEAR) { $('sheet').hidden = true; return; } if (y === THIS) { $('sheet').hidden = true; this.set(y); return; }
    box.setAttribute('aria-busy', 'true'); this.want = y; let j; try { j = this[y] ||= await this.get(`data/year-${y}.json`); } catch { say('No signal. Try again.'); return; } finally { box.removeAttribute('aria-busy'); } if (this.want !== y || $('sheet').hidden) return;
    const n = j.n, p = this.raw(j.photos), lng = new Uint16Array(p, 0, n), lat = new Uint16Array(p, 2 * n, n);
    this.set(y, { n, px: Float32Array.from(lng, (v) => X(-97.5 + 17 * v / 65535)), pz: Float32Array.from(lat, (v) => Z(36.5 + 13 * v / 65535)), doy: new Uint16Array(p, 4 * n, n), sp: new Uint8Array(p, 6 * n, n), seen: new Uint8Array(this.raw(j.seen)), weeks: j.weeks });
    $('sheet').hidden = true; if (day >= COLD) { day = 151; if (nightTo > .5 && !(followed >= 0 && who(followed).n)) nightTo = 0; }                                                   // asleep, one year looks like the next
  },
  /** The day an insect's first wave got here each year (or to the middle of the Midwest), or null when it has no such day. */
  waves() {
    const s = close ? close.s : followed; if (s < 0) return null; const key = [s, YEAR === THIS || 0, meadow && Rto < 1 ? at.x : kept.home].join(); if (this.had?.key === key) return this.had; const o = this.front(s); if (o.lo === undefined || !o.moves && o.hi - o.lo > 7) return null; const i = s === GUEST ? All.now.row[0] : CAST[s].i, spot = meadow && Rto < 1 ? [at.x, at.z] : kept.home && [X(kept.home[0]), Z(kept.home[1])], here = spot && Fronts.at(o, ...spot), cells = here ? [cellAt(...spot)[0]] : data.cells.map((_, c) => c).filter((c) => c % 7 === 0), base = here || o.mid;
    return this.had = { key, s, here: !!here, on: this.list().map((y) => { const l = cells.map((c) => this.turn(this.w.now, this.of(y), c, base, i)).sort((a, b) => a - b); return [y, l[l.length >> 1]]; }) };
  },
  /** This year's front, also while another year is on show, so that the sheet, the note and every year count from the same day. */
  front(s) { if (!this.warp) return Fronts.of(s); const w = this.warp, h = Fronts.held, l = Live.shift; this.warp = Live.shift = null; Fronts.held = new Map(); try { return Fronts.of(s); } finally { this.warp = w; Fronts.held = h; Live.shift = l; } },
  list: () => [THIS, ...Object.keys(Years.w.years).map(Number).sort((a, b) => b - a)],
  /** The sheet: every year on one line from early to late, so the list is also the picture. */
  async show() {
    wide('when-s'); const box = $('when-l'); box.replaceChildren(); $('when-p').textContent = ''; try { await this.open(); } catch { $('when-p').textContent = 'No signal. Try again.'; return; } if ($('when-s').hidden) return;
    const v = this.waves(), n = v && Live.when(v.s), l = v ? [...(n ? [[NEXT, n.d]] : []), ...v.on] : this.list().map((y) => [y, y === THIS ? 0 : -this.w.years[y].spring]), d = l.map((o) => o[1]), a = Math.min(...d), b = Math.max(...d), mid = [...d].sort((p, q) => p - q)[d.length >> 1];
    $('when-p').textContent = v ? `When ${who(v.s).name}’s first wave reached ${v.here ? (meadow && Rto < 1 ? 'here' : 'your place') : 'the middle of the Midwest'}, worked out from each spring’s warmth.` : 'How early or late each spring’s warmth came.';
    $('when-n').replaceChildren(Live.row()); box.replaceChildren(...l.map(([y, t]) => {
      const e = document.createElement('button'), n = document.createElement('span'), w = document.createElement('i'), m = document.createElement('b'), k = Math.round(t); e.className = y === YEAR ? 'on' : ''; if (y === YEAR) e.setAttribute('aria-current', 'true'); n.textContent = y; m.textContent = v ? dateOf(t) : !k ? (y === THIS ? 'this year' : 'the same') : `${Math.abs(k)} day${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'later' : 'earlier'}`;
      const f = (t - a) / Math.max(1, b - a); w.style.setProperty('--x', f.toFixed(3)); w.style.setProperty('--m', ((mid - a) / Math.max(1, b - a)).toFixed(3)); w.className = f > .55 ? 'r' : ''; w.append(m); e.append(n, w); e.onclick = () => this.pick(y); return e;
    }));
  },
  /** The one thing to say about the year on show. */
  note() {
    if (YEAR === THIS) return ''; if (Live.on) return Live.note(followed); const s = followed, w = this.waves(), say1 = (n, a) => (n ? `${Math.abs(n)} day${Math.abs(n) > 1 ? 's' : ''} ${n > 0 ? 'later' : 'earlier'} than ${a}` : `the same day as ${a}`);
    if (w) { const t = new Map(w.on), k = Math.round(t.get(YEAR)) - Math.round(t.get(THIS)); return `In ${YEAR} it reached ${w.here ? 'your place' : 'the middle of the Midwest'} around ${dateOf(t.get(YEAR))}, ${say1(k, 'this year')}.`; }
    if (s === GUEST) return `What was expected in ${YEAR}. Its photos are kept for this year only.`; if (s >= 0) return ''; const n = -this.w.years[YEAR].spring; return `Spring ${YEAR} came ${n ? `about ${say1(n, THIS)}` : `when ${THIS}’s did`}.${YEAR < 2020 ? ' Fewer people took photos then.' : ''}`;
  },
};
