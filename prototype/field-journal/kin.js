// The family tree: an oak in the meadow whose forks are the insects' own. The whole tree shows the big groups; a tap comes closer to one
// branch, and a tap on an insect opens it. Ink: out on this day. Pencil: not out. Insects that share a fork are closest relatives; where
// studies disagree, more than two branches leave from one place.
// The order is in draw/burin/kin.py with its sources; draw/burin/kin_lay.py lays the branches out, kin_make.py engraves them, kin_pack.py puts them into kin/.
const Kin = {
  open: null, on: 0, path: [], from: -1, move: null, pics: new Map(), tint: new Map(), key: '',
  async load() { if (this.d) return this.d; const d = await (await fetch('kin/kin.json')).json(); this.row = new Map(CAST.map((c, s) => [c.i, s])); for (const n of Object.values(d)) { n.all = n.all.map((i) => this.row.get(i)); for (const t of n.tips) t.s = this.row.get(t.i); } return this.d = d; },
  /** The smallest branch an insect sits on. */
  home(s) { return Object.keys(this.d).find((k) => this.d[k].tips.some((t) => !t.key && t.s === s)); },
  /** Two layers for each branch: the bare wood, and its leaves. */
  pic(k) { const had = this.pics.get(k); if (had !== undefined) return had; this.pics.set(k, null); Drawn.image(`kin/${k}.webp`).then((im) => { this.pics.set(k, im); this.key = ''; }, () => { this.pics.delete(k); if (this.open === k) say('No signal. Try again.'); }); return null; },
  /** Come to the whole tree, or to the branch of one insect. */
  async show(s = -1) {
    if (this.busy) return; this.busy = 1; try { await this.load(); } catch { say('No signal. Try again.'); return; } finally { this.busy = 0; }
    arrive(); stop(); $('sheet').hidden = true; Nights.shut(); Rare.shut(); if (close) unlook(); this.from = s; this.path = []; this.go(s >= 0 ? this.home(s) : 'root', null); dirty = true; words(); ribbon();
  },
  go(k, at1, out) {
    const was = this.open; this.open = k; if (was && at1 && !calm) this.move = { t: 0, was, at: at1, out }; else this.move = null; this.key = ''; this.pic(k); for (const t of this.d[k].tips) artOf(t.s);
    const box = this.box ||= (() => { const c = document.createElement('div'); c.id = 'kins'; this.cv.after(c); return c; })(); box.replaceChildren(...this.d[k].tips.map((t) => { const e = document.createElement('button'); e.className = 'mark on'; e.textContent = t.name; if (t.name.length > 23) e.style.maxWidth = '162px'; e.classList.toggle('here', !t.key && t.s === this.from); e.onclick = () => this.pick(t); return e; })); this.tags = [...box.children]; dirty = true;
  },
  pick(t) {
    if (this.move) return; if (t.key) { this.path.push(this.open); this.go(t.key, [t.x, t.y]); words(); ribbon(); return; }
    const s = t.s, had = [s, this.open, this.path, this.from]; this.shut(); choose(s); this.had = had;
  },
  /** From an insect opened here, the arrow comes back to its branch. */
  again() { const h = this.had; this.had = null; if (!h || h[0] !== (close ? close.s : Rto > 1 ? followed : -1)) return false; if (close) unlook(); else followed = -1; arrive(); stop(); [, , this.path, this.from] = h; this.go(h[1], null); dirty = true; words(); ribbon(); return true; },
  up: (k) => Kin.d[k].up,
  spot(k) { const t = this.d[this.up(k)].tips.find((t) => t.key === k); return [t.x, t.y]; },
  /** One branch further out, as a pinch does it. */
  wider() { const k = this.open, p = this.up(k); if (!p) return this.shut(1); if (this.path.at(-1) === p) this.path.pop(); else this.path.push(k); this.go(p, this.spot(k), true); words(); ribbon(); },
  /** The arrow goes back the way you came. */
  back() { if (!this.open) return false; const p = this.path.pop(); if (!p) this.shut(1); else { const k = this.open, out = this.up(k) === p; this.go(p, out ? this.spot(k) : this.up(p) === k ? this.spot(p) : null, out); } words(); ribbon(); return true; },
  shut(again) { if (!this.open) return false; const s = this.from; this.open = this.move = null; this.key = ''; dirty = true; ribbon(); if (again && s >= 0) choose(s); return true; },
  /** Is it about on this day: in this meadow, or anywhere in the seven states. */
  about(s) {
    if (day >= COLD) return false; if (Rto < 1 && meadow) return share(s, meadow.cell, day) / Math.max(1e-6, meadow.peak[s]) > .12;
    const y = data.regional[s], f = clamp((day - data.days[0]) / 8, 0, data.days.length - 1.001), k = f | 0; return lerp(y[k], y[k + 1], f - k) > .12 * (this.top ||= data.regional.map((l) => Math.max(...l)))[s];
  },
  /** How many of a branch are out. */
  count() { const l = this.d[this.open].all; return l.filter((s) => this.about(s)).length; },
  note() { const p = this.up(this.open); return p ? ['Closest relatives share a fork.', [p === 'root' ? 'Whole tree' : this.d[p].name, () => this.wider()]] : ['Lower branches split off earlier.']; },
  /** Its place on the screen: the foot of the drawing stands on the caption. */
  view() { const W = innerWidth, low = foot.y + 1, k = Math.max(.6, Math.min(W / 395, low / 552)); return { W, low, k, x: W / 2 - 197.5 * k, y: low - 560 * k }; },
  touch(x, y) { const v = this.view(), px = (x - v.x) / v.k, py = (y - v.y) / v.k; let b = null, m = 52; for (const t of this.d[this.open].tips) { const d = Math.hypot(t.x - px, t.y - py); if (d < m) { m = d; b = t; } } if (b) this.pick(b); },
  step(dt) {
    const c = this.cv ||= (() => { const e = document.createElement('canvas'); e.id = 'kin'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'The family tree of the insects, drawn as an oak'); $('marks').after(e); this.hands(e); return e; })(), was = this.on;
    this.on = calm ? +!!this.open : clamp(this.on + (this.open ? dt * 2.4 : -dt * 3)); if (was !== this.on) c.style.opacity = this.on.toFixed(3); c.style.visibility = this.on ? 'visible' : 'hidden'; c.style.pointerEvents = this.open ? 'auto' : 'none'; if (this.box) { this.box.style.visibility = this.open ? 'visible' : 'hidden'; this.box.style.opacity = this.open ? (this.on * (this.move ? ease(.7, 1, this.move.t) : 1)).toFixed(3) : 0; } if (!this.open) return;
    if (this.move && this.pic(this.open) && (this.move.t += dt * 1.9) >= 1) { this.move = null; this.key = ''; }
    const W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio, 2), key = [W, H, dp, day.toFixed(1), night.toFixed(2), foot.y | 0, this.open, this.move?.t, this.d[this.open].tips.map((t) => +!!art.get(t.s)).join('')].join(); if (key === this.key) return; this.key = key; this.paint(c, W, H, dp);
  },
  /** The leaves of this week: green, then russet, drawn once for each step of colour. */
  leaves(k, im) {
    const red = Math.round(8 * ease(264, 296, day)), id = `${k}/${red}`; let c = this.tint.get(id); if (c) return c; c = document.createElement('canvas'); c.width = im.width; c.height = im.height / 2; const g = c.getContext('2d'); g.drawImage(im, 0, c.height, c.width, c.height, 0, 0, c.width, c.height);
    if (red) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = red / 8 * .30; g.fillStyle = '#d0661f'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'multiply'; g.globalAlpha = red / 8; g.fillStyle = '#ffc489'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(im, 0, c.height, c.width, c.height, 0, 0, c.width, c.height); }
    if (this.tint.size > 3) this.tint.delete(this.tint.keys().next().value); this.tint.set(id, c); return c;
  },
  bug(g, t, ink) {
    const a = art.get(t.s); if (!a) return; const [body, wing] = a, u = t.u, put = (p, f) => { g.save(); if (f) g.scale(-1, 1); g.drawImage((ink ? p.ink : p.pen).image, p.box.x * u, (t.m - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u); g.restore(); };
    g.save(); g.translate(t.x, t.y); for (let r = ink ? 1 : 2; r--;) { if (wing) { put(wing); put(wing, 1); } put(body); } g.restore();   // pencil goes over twice, or it is lost among the leaves
  },
  paint(c, W, H, dp) {
    const g = this.g ||= c.getContext('2d'), v = this.view(), m = this.move, e = m ? ease(0, 1, m.t) : 1, lf = ease(116, 138, day) * (1 - ease(306, 330, day)); if (c.width !== Math.round(W * dp) || c.height !== Math.round(H * dp)) { c.width = Math.round(W * dp); c.height = Math.round(H * dp); }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.fillStyle = '#f8f2e6'; g.fillRect(0, 0, W, H);
    { const [p, q, k] = View.at(day), s = Math.max(v.low * 1.06 / 1100, W / View.W * 1.05), x = W / 2 - View.X * s, y = v.low - 1100 * s; for (const [n, a] of [[p, k < 1 ? 1 : 0], [q, k]]) { const b = a > 0 && Plan.far(n); if (b) { g.globalAlpha = a; g.drawImage(b, x, y, View.W * s, 1100 * s); } } g.globalAlpha = .5; g.fillStyle = '#f8f2e6'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // coming closer, the branch grows out of the place that was tapped; going out, it shrinks back into it
    const one = (k, a, z, at1) => { const n = this.d[k], im = this.pic(k); if (a <= .01) return; g.save(); g.globalAlpha = a; g.translate(v.x, v.y); g.scale(v.k, v.k); if (at1) { g.translate(at1[0], at1[1]); g.scale(z, z); g.translate(-at1[2], -at1[3]); }
      if (im) { const h = im.height / 2; g.drawImage(im, 0, 0, im.width, h, 0, 0, 395, 560); if (lf > .01) { g.globalAlpha = a * lf; g.drawImage(this.leaves(k, im), 0, 0, 395, 560); g.globalAlpha = a; } if (night > .01) { g.restore(); g.save(); } }
      g.restore(); return n; };
    const lay = m ? (m.out ? [[m.was, 1 - ease(.25, .8, e), lerp(1, .22, e), 0], [this.open, ease(.15, .75, e), lerp(3.4, 1, e), 1]] : [[m.was, 1 - ease(.25, .8, e), lerp(1, 3.4, e), 1], [this.open, ease(.2, .8, e), lerp(.22, 1, e), 0]]) : [[this.open, 1, 1, -1]];
    // big: the wider tree, which swells about the tapped place itself; small: the branch, whose foot sits on that place until it fills the page
    const pose = lay.map(([k, a, z, big]) => { if (big < 0) return [k, a, 1, null]; const f = (z - (big ? 3.4 : .22)) / (1 - (big ? 3.4 : .22)), [x, y] = m.at; return [k, a, z, big ? [lerp(197, x, f), lerp(330, y, f), x, y] : [lerp(x, 197, f), lerp(y, 330, f), 197, 330]]; });
    for (const p of pose) one(...p); if (night > .01) { g.globalAlpha = Math.min(1, night); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#5b6aa3'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    for (const [k, a, z, at1] of pose) { if (a <= .01) continue; g.save(); g.translate(v.x, v.y); g.scale(v.k, v.k); if (at1) { g.translate(at1[0], at1[1]); g.scale(z, z); g.translate(-at1[2], -at1[3]); } for (const t of this.d[k].tips) { const ink = t.key ? this.d[t.key].all.some((s) => this.about(s)) : this.about(t.s); g.globalAlpha = a; this.bug(g, t, ink); } g.restore(); }
    this.d[this.open].tips.forEach((t, i) => { const b = this.tags[i], ink = t.key ? this.d[t.key].all.some((s) => this.about(s)) : this.about(t.s), w = b.offsetWidth; b.style.color = ink ? '' : 'var(--soft)'; const x = clamp(v.x + t.x * v.k, w / 2 + 3, W - w / 2 - 3); b.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(v.y + t.ny * v.k - 5).toFixed(1)}px)`; });
  },
  hands(c) {
    const P = new Map(); let gap = 0, far = 0, turn = 0, t0 = 0, mid = null; const near = (x, y) => { const v = this.view(), px = (x - v.x) / v.k, py = (y - v.y) / v.k, l = this.d[this.open].tips.map((t) => [Math.hypot(t.x - px, t.y - py), t]).sort((a, b) => a[0] - b[0])[0]; if (l[0] < 130) this.pick(l[1]); };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); far = P.size > 1 ? 99 : 0; if (P.size === 2) { const [a, b] = [...P.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } });
    c.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; far += Math.hypot(e.clientX - p[0], e.clientY - p[1]); p[0] = e.clientX; p[1] = e.clientY; if (P.size < 2 || !this.open || this.move) return; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < gap * .72) { P.clear(); this.wider(); } else if (d > gap * 1.4) { P.clear(); near(...mid); } });
    const end = (e) => { if (!P.delete(e.pointerId) || far > 9 || e.type !== 'pointerup' || !this.open) return; this.touch(e.clientX, e.clientY); }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.move || !this.open) return; turn = e.timeStamp - t0 > 300 ? e.deltaY : turn + e.deltaY; t0 = e.timeStamp; const lim = e.ctrlKey ? 12 : 90; if (turn > lim) { turn = 0; this.wider(); } else if (turn < -lim) { turn = 0; near(e.clientX, e.clientY); } }, { passive: false });
  },
};
