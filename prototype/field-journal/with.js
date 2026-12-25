// "Flies with": the open insect goes up a little and the five it is most often out with settle on the day's own plants below it.
// Which five: those whose expected season here overlaps its own the most, the commoner ones first (the same numbers as the season line).
// Ink: out on this day. Pencil: not out.
const With = {
  s: -1, k: 0, key: '', crowns: new Map(),
  // where each sits on a 395 by 528 page: x, height of the flower, plant's width, insect's width, tilt, how much the plant is veiled
  SEATS: [[68, 336, 186, 82, .25, .3], [201, 350, 180, 66, -.3, .3], [329, 332, 190, 78, -.3, .3], [132, 462, 170, 60, .35, .1], [266, 458, 170, 60, -.3, .1]],
  // these keep to the ground, dead wood or water, never a flower
  LOW: new Set(['Six-spotted Tiger Beetle', 'Bronzed Tiger Beetle', 'Black Carpenter Ant', 'Winter Ant', 'Horned Passalus', 'Reddish-brown Stag Beetle', 'American Carrion Beetle', 'White-spotted Sawyer', 'Chalk-fronted Corporal']),
  can: (s) => !!meadow && !meadow.cold && Rto < 1 && meadow.peak[s] > 0,
  word: (s) => (CAST[s].k === 'ant' || CAST[s].k === 'mantis' || CAST[s].k === 'bug' || CAST[s].k === 'hopper' ? 'Found with' : 'Flies with'),
  five(s) {
    const c = meadow.cell, curve = (o) => { const y = data.days.map((d) => (d < COLD ? share(o, c, d) : 0)), t = y.reduce((a, b) => a + b, 0); return t ? y.map((v) => v / t) : null; }, me = curve(s), n = !!CAST[s].n, kinds = {}, out = []; if (!me) return out;
    const l = CAST.map((o, i) => [i, i === s || !!o.n !== n || this.LOW.has(o.name) || meadow.peak[i] < 1 / 900 ? null : curve(i)]).filter((o) => o[1]).map(([i, y]) => [i, y.reduce((a, v, k) => a + Math.sqrt(v * me[k]), 0) ** 4 * Math.min(1, meadow.peak[i] * 60) ** .35 * (CAST[i].k === 'dragon' || CAST[i].k === 'damsel' ? .6 : 1)]);
    while (out.length < 5 && l.length) { l.sort((a, b) => b[1] * .72 ** (kinds[group(b[0])] || 0) - a[1] * .72 ** (kinds[group(a[0])] || 0)); const [i] = l.shift(); kinds[group(i)] = (kinds[group(i)] || 0) + 1; out.push(i); } return out;
  },
  show() {
    if (!close || !this.can(close.s)) return; const s = close.s, l = this.five(s); if (l.length < 3) { say('Too little is known here to say.'); return; }
    stop(); this.s = s; l.sort((a, b) => CAST[b].mm - CAST[a].mm); const big = l.slice(0, 3), low = l.slice(3); this.sat = [big[0], big[2] ?? big[1], big[1], ...low].slice(0, l.length); this.sat.forEach(artOf); this.names(); this.key = ''; $('card').classList.remove('open'); if (calm) this.k = 1; Rto = closeR(); card(close); words(); dirty = true;
  },
  shut() { if (this.s < 0) return false; this.s = -1; if (calm) this.k = 0; if (close) { Rto = closeR(); card(close); } words(); dirty = true; return true; },
  names() { const b = this.box ||= (() => { const e = document.createElement('div'); e.id = 'withs'; ($('exo') || $('tags')).after(e); return e; })(); if ($('exo') && b.previousElementSibling !== $('exo')) $('exo').after(b); b.replaceChildren(...this.sat.map((s) => { const e = document.createElement('button'); e.className = 'mark on'; e.textContent = CAST[s].name; e.onclick = () => { this.shut(); choose(s); }; return e; })); },
  /** How much further off the open insect stands, to leave them room: a long one, such as a Luna Moth with its tails, more. */
  back() { const a = close && art.get(close.s); if (!a) return .42; const [b, w] = a, lo = Math.min(b.box.y, w ? w.box.y : 9), hi = Math.max(b.box.y + b.box.h, w ? w.box.y + w.box.h : -9), x = Math.max(b.box.x + b.box.w, w ? w.box.x + w.box.w : 0); return .42 + clamp((hi - lo) / (2 * x) - .75, 0, .4); },
  say: () => 'Often out with these five.'.replace('five', ['', '', '', 'three', 'four', 'five'][With.sat.length]),
  /** The flower a plant's picture ends in: its highest solid part, and the height of the whole. */
  crown(id) {
    if (this.crowns.has(id)) return this.crowns.get(id); this.crowns.set(id, null);
    Drawn.image(`plants/${id}.webp`).then((im) => {
      const w = 84, h = Math.round(84 * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data; let y0 = 0, x0 = w / 2, foot1 = h;
      const row = (y) => { let n = 0, m = 0; for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 130) { n++; m += x; } return [n, m]; }; for (; y0 < h && row(y0)[0] < 4; y0++); let n = 0, m = 0; for (let y = y0; y < Math.min(h, y0 + 5); y++) { let b = 0, bx = 0, r = 0; for (let x = 0; x <= w; x++) if (x < w && a[(y * w + x) * 4 + 3] > 130) r++; else { if (r > b) { b = r; bx = x - r / 2; } r = 0; } n += b; m += b * bx; } if (n) x0 = m / n;
      while (foot1 > y0 && !row(foot1 - 1)[0]) foot1--; this.crowns.set(id, { im, x: x0 / w, y: (y0 + 2) / h, foot: foot1 / h }); this.key = ''; dirty = true;
    }, () => {}); return null;
  },
  /** The day's plants for the seats: the three tallest behind, two in bloom in front. */
  plants() {
    const g = [...new Set(GROWS(day))].filter((k) => !/tuft|grass|straw|shoots/.test(k) || GROWS(day).length < 6), l = g.sort((a, b) => TALL[b] - TALL[a]), bloom = l.filter((k) => !/stem|stalks|twigs|pods|seedhead/.test(k)), back = [...bloom, ...l.filter((k) => !bloom.includes(k))].slice(0, 3), front = bloom.filter((k) => !back.includes(k)).sort((a, b) => TALL[a] - TALL[b]).slice(0, 2); while (back.length < 3) back.push(back[0] || 'grass'); while (front.length < 2) front.push(bloom.at(-1) || l.at(-1) || 'grass');
    return [back[1], back[0], back[2], front[0], front[1]].map((k, n) => k + (n * 2 + 1) % 3);
  },
  veiled(im, v, id) { const key = `${id}/${v}/${night > .5}`; this.pale ||= new Map(); let c = this.pale.get(key); if (c) return c; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = night > .5 ? `rgba(52,66,118,${.5 + v})` : `rgba(246,243,226,${v})`; g.fillRect(0, 0, c.width, c.height); if (this.pale.size > 24) this.pale.clear(); this.pale.set(key, c); return c; },
  step(dt) {
    if (this.s >= 0 && (!close || close.s !== this.s || meadow?.cold || Kin.open)) { this.s = -1; if (close) card(close); words(); }
    const to = this.s >= 0 ? 1 : 0; if (this.k !== to) { this.k = clamp(this.k + (to ? dt / .9 : -dt / .5), 0, 1); dirty = true; if (close && !hands.pinch && !window.body3d?.deep) Rto = closeR(); } if (this.box) this.box.classList.toggle('on', this.k > .75 && to === 1 && !window.body3d?.deep);
    const c = this.cv ||= (() => { const e = document.createElement('canvas'); e.id = 'with'; $('tags').after(e); return e; })(), deep = window.body3d?.deep; c.style.visibility = this.k > 0 && !deep ? 'visible' : 'hidden'; if (!this.k || deep || !this.sat) return;
    const W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio, 2), ids = this.plants(), key = [W, H, foot.y | 0, day.toFixed(1), night > .5, this.k.toFixed(3), ids, this.sat.map((s) => +!!art.get(s))].join('|'); if (key === this.key) return; this.key = key;
    if (c.width !== Math.round(W * dp) || c.height !== Math.round(H * dp)) { c.width = Math.round(W * dp); c.height = Math.round(H * dp); } const g = c.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    const low = foot.y + 2, k = clamp(Math.min(W / 395, low / 528), .7, 1.25), wide = Math.min(2.1, W / 395 / k);
    this.sat.forEach((s, n) => {
      const [x0, y0, w0, size, tilt, v] = this.SEATS[n], cr = this.crown(ids[n]), up = ease(n * .07, .6 + n * .07, this.k), x = W / 2 + (x0 - 197.5) * k * wide; let y = low - (528 - y0) * k; if (!cr) return;
      // tall enough to stand on the caption, never blown up past half as big again: a low plant seats its insect lower
      const { im } = cr, need = (low + 8 - y) / ((cr.foot - cr.y) * im.height / im.width), w = Math.min(Math.max(w0 * k, need), w0 * k * 1.35), h = w * im.height / im.width; if (w < need) y = low + 8 - (cr.foot - cr.y) * h; const dy = (1 - up) * (low - y + 90 * k);
      g.drawImage(this.veiled(im, v, ids[n]), x - cr.x * w, y - cr.y * h + dy, w, h); this.seat = (this.seat || []); this.seat[n] = [x, y + dy];
    });
    this.sat.forEach((s, n) => {
      const q = this.seat?.[n], a = art.get(s), [, , , size0, tilt] = this.SEATS[n], b = this.box.children[n]; if (!q || !a) return; const size = size0 * k * clamp((CAST[s].mm / 50) ** .3, .78, 1.12), [body, wing] = a, y0 = Math.min(body.box.y, wing ? wing.box.y : 9), y1 = Math.max(body.box.y + body.box.h, wing ? wing.box.y + wing.box.h : -9), x1 = Math.max(body.box.x + body.box.w, wing ? wing.box.x + wing.box.w : 0), u = size / Math.max(y1 - y0, 2 * x1), m = (y0 + y1) / 2, hi = (y1 - y0) * u, ink = Kin.about(s), y = q[1] - hi * .24;
      const put = (p, f) => { g.save(); if (f) g.scale(-1, 1); g.drawImage((ink ? p.ink : p.pen).image, p.box.x * u, (m - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u); g.restore(); }; g.save(); g.translate(q[0], y); g.rotate(tilt); for (let r = ink ? 1 : 3; r--;) { if (wing) { put(wing); put(wing, 1); } put(body); } g.restore();
      b.style.color = ink ? '' : 'var(--soft)'; const tall = hi * Math.cos(tilt) + 2 * x1 * u * Math.abs(Math.sin(tilt)) * .8; b.style.paddingBottom = `${tall}px`; const bw = b.offsetWidth, bh = b.offsetHeight; b.style.transform = `translate(${clamp(q[0] - bw / 2, 3, W - bw - 3).toFixed(1)}px,${(y + tall / 2 - bh).toFixed(1)}px)`;
    });
  },
};
