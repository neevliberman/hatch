// A search plan. Going closer to an at-risk area does not lead to a spot, because no spot is given. It leads to the plant the insect
// lives on, drawn cut open, with notes on what to look for. The season line moves it through the year, like everything else here.
// "I looked" keeps a search, and above all one that found nothing: no public place takes those for this moth.
// The pictures in plan/ are made by draw/young/plan.py from open photos. Facts and sources: search-plan/facts.md in the shared folder.
const SEARCH = {
  205862: {                                                                 // Silphium Borer Moth, by its iNaturalist number
    from: 135, to: 166, peak: 'May 15 to Jun 15', plant: 'prairie dock', many: [['A few', 10], ['About 50', 50], ['200 or more', 200]],
    /** How well a search goes on a day, 0 to 1: signs in spring, fading as the plant grows over them, then the moth itself. */
    good: (d) => Math.max(ease(128, 138, d) * (1 - .75 * ease(164, 172, d)) * (1 - ease(196, 208, d)), .42 * ease(243, 252, d) * (1 - ease(272, 284, d))),
    /** What the note says on a day. */
    say: (d) => (d < 60 ? '' : d < 128 ? 'Too early. The signs show from May 15 to Jun 15.' : d <= 168 ? 'Check each prairie dock for a brown leaf with crumbs at its foot.' : d < 208 ? 'Late, but worth a look. The best weeks are May 15 to Jun 15.' : d < 243 ? 'Nothing to see now. It is changing under the ground.' : d < 284 ? 'The moth is out, at night. It comes to porch lights.' : 'Nothing to see until May 15.'),
    marks: [
      { key: 'leaf', text: 'One brown leaf\nin a green plant', from: 136, to: 200, at: [-.66, .60], put: [-.62, 1.24], more: 'It hangs like a wet cloth while the rest stands green. If every leaf is brown, blame frost or drought.', photo: 286805467 },
      { key: 'crumbs', text: 'Dark crumbs\nat its foot', from: 140, to: 212, at: [-.24, -.01], put: [-.66, -.20], soil: 1, more: 'A heap of damp brown droppings at soil level. The leaf alone is not enough: look for both.', photo: 286805467 },
      { key: 'hole', text: 'And a small hole', from: 140, to: 212, at: [.60, -.33], put: [.60, -.70], soil: 1, bare: 1, more: 'No wider than a pencil lead, with crumbs spilling out. Look, but do not pull or cut.', photo: 201034201 },
      { key: 'young', text: 'The caterpillar\nis inside', from: 140, to: 186, at: [-.05, -.42], put: [-.64, -.66], soil: 1, more: 'You will not see it, and need not. Never open a stalk or dig: that kills the plant and the insect.', photo: 201034192 },
      { key: 'grub', text: 'Grown pale,\ndeep in the root', from: 186, to: 226, at: [-.05, -.42], put: [-.64, -.66], soil: 1, more: 'It has eaten its way down, and loses its stripes as it grows, to 2 inches.', photo: 391025808 },
      { key: 'pupa', text: 'A pupa\nin the soil', from: 229, to: 258, at: [.40, -.42], put: [.62, -.70], soil: 1, more: 'Turning into a moth beside the root. Please do not dig for it.', photo: 397961004 },
      { key: 'plant', text: 'Prairie dock\nin flower', from: 208, to: 246, at: [-.10, 2.06], put: [-.60, 1.86], more: 'Taller than you, on a bare stalk. A good time to learn where it grows, for next May.', taxon: 121951 },
      { key: 'moth', text: 'The moth,\nlow in the leaves', from: 246, to: 283, at: [-.50, .80], put: [-.52, 1.32], more: 'Dark brown, dusted with white, 2 inches across. Other borer moths look the same: an expert has to say.', photo: 140178085 },
      { key: 'eggs', text: 'Eggs, on or near\nthe old plant', from: 290, to: 424, at: [-.12, .30], put: [-.64, .72], more: 'Too small to find. They hatch in late spring, and mowing or fire now can kill them.' },
      { key: 'new', text: 'New leaves,\nstill whole', from: 112, to: 134, at: [-.24, .42], put: [-.62, .95], more: 'Learn the plant now: stiff, rough leaves as long as your forearm, straight up from the ground.', taxon: 121951 },
    ],
    // before you go: a bold start and the rest
    before: [['When.', 'By day, May 15 to June 15. Look again a year later.'], ['Where.', 'Prairies inside the circle that have prairie dock, compass plant, cup plant or rosinweed.'], ['Stay on marked trails,', 'and never open a stalk, dig or pull a leaf. A photo is enough.'], ['Better together.', 'Ask the site’s steward to join a volunteer day. In Cook County, Illinois, an organized search needs a free permit.'],
      ['It may be something else.', 'The giant eucosma moth bores into the same plants, mostly from July, and plugs its hole. Frost, drought and deer leave no crumbs.'], ['So the sign says “probably”.', 'Post it as “wilted leaf and crumbs, not opened”. Someone who knows the group can confirm it.'], ['The circles', 'are a computer’s guess at where it could be and has not been recorded. When such guesses were tested, about 1 in 10 already had a museum or agency record.']],
    credit: 'The leaf, caterpillar, pupa, moth, hole, flower and leaves are engraved from photos by Jeff Steele, Angus Mossman, ThePrairiePreacher, Dennis Kent and Ken Potter (CC BY-NC) and Mark Hiner (CC BY), iNaturalist. The hole is shown on a leaf stalk. The root, crumbs and soil are drawn from descriptions, and small things are drawn larger. Facts: Michigan Natural Features Inventory and Wisconsin DNR.',
  },
};
const Plan = {
  open: null, k: 0, on: 0, at: { x: 0, y: .32 }, held: false, img: null, mark: '', ask: '', n: 0, key: '',
  can: () => Rare.open && SEARCH[Rare.open.id],
  /** Every search written down for the open insect, or for one area of it. */
  logs: (k) => (kept.looked || []).filter((l) => l.id === Rare.open?.id && (k === undefined || Math.hypot(l.at[0] - Rare.open.areas[k][0], l.at[1] - Rare.open.areas[k][1]) < .01)),
  async load() {
    if (this.img) return this.img; const d = await (await fetch('plan/plan.json')).json(), n = [...Object.keys(d.layer), ...Object.keys(d.size)], im = await Promise.all(n.map((f) => Drawn.image(`plan/${f}.webp`))); this.d = d; return this.img = Object.fromEntries(n.map((f, k) => [f, im[k]]));
  },
  /** Down from the circle to the plant. */
  async show(k = Math.max(0, Rare.at)) {
    if (this.busy) return; this.busy = 1; try { await this.load(); } catch { say('No signal. Try again.'); return; } finally { this.busy = 0; } if (!Rare.open) return;
    const P = this.can(), a = Rare.open.areas[k], fresh = this.last !== `${Rare.open.id}/${k}`; this.last = `${Rare.open.id}/${k}`; this.open = P; this.k = k; this.a = a; this.mark = this.ask = ''; this.held = false; this.from = Rare.rings[k].xy || [innerWidth / 2, innerHeight / 2]; Rare.at = k; Rare.how = false; stop(); if (fresh && P.good(day) < .3) day = 153; nightTo = 0; Object.assign(this.at, this.home()); this.key = '';
    for (const e of this.tags || []) e.remove(); this.tags = P.marks.map((m) => { const e = document.createElement('button'); e.className = `mark${m.soil ? ' soil' : ''}`; e.textContent = m.text; e.onclick = () => { this.mark = this.mark === m.key ? '' : m.key; this.ask = ''; this.key = ''; tip(); }; $('marks').append(e); return e; }); dirty = true;
  },
  shut() { if (!this.open) return false; this.open = null; this.mark = this.ask = ''; this.key = ''; dirty = true; return true; },
  /** Where the eye rests on a day: on the signs, up at the flowers, or down on the moth. */
  home: () => ({ x: 0, y: .25 + 1.02 * ease(196, 210, day) * (1 - ease(238, 247, day)) + .14 * ease(238, 247, day) }),
  view() { const top = $('title').getBoundingClientRect().bottom + 4, low = foot.y - 2, u = Math.max((low - top) / 2.46, innerWidth / 6.7), z = Math.min(u, innerWidth / 1.92); return { top, low, u: Math.max(z, innerWidth / 6.7) }; },
  hold() { const { u, top, low } = this.view(), w = innerWidth / u / 2, h = (low - top) / u / 2; this.at.x = clamp(this.at.x, -3.4 + w, 3.4 - w); this.at.y = clamp(this.at.y, -1.3 + h, Math.max(.3, 2.95 - h)); },
  drag(dx, dy) { const { u } = this.view(); this.at.x -= dx / u; this.at.y += dy / u; this.held = true; this.hold(); this.key = ''; },
  note() {
    const P = this.open, m = P.marks.find((q) => q.key === this.mark), go = (f) => () => { f(); this.key = ''; tip(); }, L = this.logs(this.k).at(-1), out = (text, href) => [text, null, href], good = P.good(day) > .2, looked = ['I looked', go(() => { this.ask = 'many'; }), '', 1];
    if (this.ask === 'many') return ['How many plants did you check?', ...P.many.map(([t, n]) => [t, go(() => { this.n = n; this.ask = 'sign'; })])];
    if (this.ask === 'sign') return ['Any brown leaf with crumbs at its foot?', ['No, nothing', go(() => this.write(0)), '', 1], ['Yes', go(() => this.write(1)), '', 1]];
    if (this.ask === 'done' && L) return L.found ? ['That looks like its work. Post photos of the whole plant and of the leaf’s foot.', ['Post it on iNaturalist', null, `https://www.inaturalist.org/observations/new?${new URLSearchParams({ taxon_id: Rare.open.id, observed_on_string: L.on, description: 'Wilted leaf and crumbs at its foot. Not opened.' })}`, 1], ['Undo', go(() => this.undo())]]
      : [`Written down. ${L.n < 50 ? 'A few plants cannot rule it out, but they count.' : 'An honest nothing: now the next person can look elsewhere.'}`, ['Your searches', () => this.before(1)], ['Undo', go(() => this.undo())]];
    if (m) return [m.more, ...(m.photo ? [out('See the photo', `https://www.inaturalist.org/observations/${m.photo}`)] : m.taxon ? [out('See photos', `https://www.inaturalist.org/taxa/${m.taxon}`)] : []), ...(good ? [looked] : [])];
     return [P.say(day), good ? looked : ['See it in June', () => { stop(); this.held = false; hands.to = 153; }], ['Before you go', () => this.before()]];
  },
  write(found) { const t = new Date(Date.UTC(TODAY >= day - 1 ? 2026 : 2027, 0, Math.round(day))); (kept.looked ||= []).push({ id: Rare.open.id, at: [this.a[0], this.a[1]], day: Math.round(day), on: t.toISOString().slice(0, 10), n: this.n, found }); keep(); this.ask = 'done'; this.mark = ''; },
  undo() { const l = this.logs(this.k).at(-1); kept.looked = kept.looked.filter((q) => q !== l); keep(); this.ask = ''; },
  line: (l) => `${dateOf(l.day)}, ${Rare.town(...l.at)}: ${l.n < 50 ? 'a few' : l.n < 200 ? 'about 50' : '200 or more'} plants, ${l.found ? 'the signs' : 'nothing'}`,
  /** The page to read before setting out, and what you wrote down. */
  before(mine) {
    const P = this.open, box = $('proof').lastElementChild, add = (b, t) => { const p = document.createElement('p'), k = document.createElement('b'); k.textContent = b; p.append(k, ' ' + t); box.append(p); return p; }, L = this.logs(); $('proof').firstElementChild.textContent = mine ? 'Your searches' : 'Before you go'; box.replaceChildren();
    if (!mine) P.before.forEach((q) => add(...q)); if (!mine && L.length) add('Your searches', '');
    if (L.length) { for (const l of L) { const p = document.createElement('p'); p.textContent = this.line(l); box.append(p); } const p = document.createElement('p'), b = document.createElement('button'); p.textContent = 'We found no public place that collects searches with nothing found for this insect. Yours stay on this device. Copy them for a steward or the Illinois Natural History Survey.'; b.className = 'act'; b.textContent = 'Copy them'; b.onclick = async () => { try { await navigator.clipboard.writeText([`${Rare.open.name} (${Rare.open.latin})`, ...L.map((l) => `${l.on}, ${this.line(l)}, within about 15 miles of ${l.at[1]}, ${l.at[0]}`)].join('\n')); b.textContent = 'Copied'; } catch { b.textContent = 'Could not copy'; } }; box.append(p, b); }
    if (!mine) { const p = add('The drawing.', P.credit); p.className = 'f'; } wide('proof');
  },
  /** A tap on the drawing itself opens the nearest note. */
  touch(x, y) { const { u, top, low } = this.view(), sx = (v) => innerWidth / 2 + (v - this.at.x) * u, sy = (v) => (top + low) / 2 - (v - this.at.y) * u; let b = null, m = 64; this.open.marks.forEach((q, k) => { if (!this.tags[k].classList.contains('on')) return; const p = { hole: [.60, -.33], leaf: [-.64, .33] }[q.key] || q.at, d = Math.hypot(sx(p[0]) - x, sy(p[1]) - y); if (d < m) { m = d; b = q.key; } }); this.mark = b && b !== this.mark ? b : ''; this.ask = ''; this.key = ''; tip(); },
  /** One frame. It only redraws when something has moved. */
  step(dt) {
    const c = this.cv ||= $('plan'), was = this.on; this.on = calm ? +!!this.open : clamp(this.on + (this.open ? dt * 1.7 : -dt * 2.4)); if (!this.on && !this.open) { if (was) { c.style.visibility = $('marks').style.visibility = 'hidden'; dirty = true; } return; }
    if (!this.img) return; const e = ease(0, 1, this.on), W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio, 2);
    if (!was) { c.style.visibility = $('marks').style.visibility = ''; } if (was !== this.on || !was) { c.style.opacity = $('marks').style.opacity = ease(.12, .8, this.on).toFixed(3); c.style.transform = e < 1 ? `translate(${((this.from[0] - W / 2) * (1 - e)).toFixed(1)}px,${((this.from[1] - H / 2) * (1 - e)).toFixed(1)}px) scale(${lerp(.25, 1, e).toFixed(4)})` : ''; }
    c.style.pointerEvents = this.open ? 'auto' : 'none';
    if (this.open && !this.held) { const h = this.home(), k = calm ? 1 : 1 - Math.exp(-dt * 4); this.at.x = lerp(this.at.x, h.x, k); this.at.y = lerp(this.at.y, h.y, k); this.hold(); }
    const key = [W, H, dp, day.toFixed(1), this.at.x.toFixed(3), this.at.y.toFixed(3), night.toFixed(2), foot.y | 0, this.mark, !!this.open].join(); if (key === this.key) return; this.key = key; this.paint(c, W, H, dp);
  },
  sky(g, W, H, y0, u, dark1) {                                              // washes of the same sky and hills the meadows have
    g.fillStyle = dark1 ? '#1f2850' : '#f7ecd3'; g.fillRect(0, 0, W, H); const x0 = W / 2 - this.at.x * u * .25, hill = (f, a, b, c, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const q = (x - x0) / u; g.lineTo(x, y0 - u * (f + a * Math.sin(q * s + b) + a * .45 * Math.sin(q * s * 2.3 + b * 2))); } g.lineTo(W + 12, s < 0 ? 0 : H); if (s < 0) g.lineTo(0, 0); g.closePath(); g.fill(); };
    if (!dark1) { g.save(); g.fillStyle = '#b9cbe4'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W + 12; x += 12) { const q = (x - x0) / u; g.lineTo(x, y0 - u * (1.72 + .16 * Math.sin(q * 1.1 + 1) + .07 * Math.sin(q * 2.7))); } g.lineTo(W + 12, 0); g.closePath(); g.fill(); g.restore(); }
    hill(.98, .13, .4, dark1 ? '#29345f' : '#f2dfba', 1.15); hill(.62, .07, 2, dark1 ? '#2c3a62' : day > 285 || day < 100 ? '#e2d3ac' : '#d9dcb0', 1.7); hill(.28, .03, 4, dark1 ? '#2b3f5a' : day > 285 || day < 100 ? '#d6c293' : '#bccb93', 2.6);
  },
  paint(c, W, H, dp) {
    const g = this.g ||= c.getContext('2d'), { u, top, low } = this.view(), d = this.d, I = this.img, dark1 = night > .5, cx = W / 2, cy = (top + low) / 2, sx = (x) => cx + (x - this.at.x) * u, sy = (y) => cy - (y - this.at.y) * u; if (c.width !== Math.round(W * dp) || c.height !== Math.round(H * dp)) { c.width = Math.round(W * dp); c.height = Math.round(H * dp); }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; this.sky(g, W, H, sy(0), u, false);
    const lay = (n, a = 1, k = 1, at1 = [0, 0], flip = 1) => { if (a <= .01) return; const [x, y, w, h] = d.layer[n]; g.save(); g.globalAlpha = Math.min(1, a); g.translate(sx(at1[0]), sy(at1[1])); g.scale(k * flip, k); g.drawImage(I[n], x * u, -y * u, w * u, h * u); g.restore(); };
    const put = (n, x, y, a = 1, k = 1, t = 0) => { if (a <= .01) return; const [w, h] = d.size[n]; g.save(); g.globalAlpha = Math.min(1, a); g.translate(sx(x), sy(y)); g.rotate(t); g.scale(k, k); g.drawImage(I[n], -w * u / 2, -h * u / 2, w * u, h * u); g.restore(); };
    const D = day, dry = ease(262, 296, D), up1 = ease(98, 146, D), gone = 1 - ease(318, 350, D), old = 1 - ease(98, 126, D), tall = ease(168, 208, D), green = ease(92, 122, D) * (1 - ease(270, 300, D));
    const plant = (at1, k, a, f) => { const fall = 1 - .5 * ease(300, 345, D); if (old > 0 && D < 130) lay('stalk-dry', old * a, k * .96, at1, f); if (tall > 0) { lay('stalk', a * (1 - dry), k * (.35 + .65 * tall), at1, f); lay('stalk-dry', a * dry, k, at1, f); } if (up1 > 0) { const z = k * (.18 + .82 * up1); lay('leaves', a * (1 - dry) * Math.min(1, up1 * 4), z, at1, f); lay('leaves-dry', a * dry * gone, z * fall, at1, f); } };
    plant([-1.72, .10], .40, .42, -1); plant([1.62, .12], .46, .42, 1); plant([-2.75, .08], .52, .5, 1); plant([2.7, .06], .58, .5, -1);
    lay('ground'); const eat = ease(138, 146, D) * (1 - ease(300, 330, D)); plant([0, 0], 1, 1, 1);
    const fl = ease(203, 211, D) * (1 - ease(247, 259, D)); if (fl > 0) d.flowers.forEach(([x, y, w], k) => put('flower', x, y + .02, fl, w * 4 * (.4 + .6 * fl), k * 1.9));
    const sign = ease(134, 142, D) * (1 - ease(200, 214, D)); lay('deadstalk', sign); put('dead', -.632, .327, sign); lay('grass', green); lay('grass-dry', 1 - green);
    lay('tunnel', eat); put('crumbs', -.20, .045, ease(139, 147, D) * (1 - ease(212, 226, D))); put('young', .005, -.33, ease(139, 147, D) * (1 - ease(180, 190, D)), .95); put('grub', .005, -.33, ease(180, 190, D) * (1 - ease(222, 229, D)), .82); put('pupa', .34, -.36, ease(228, 235, D) * (1 - ease(254, 260, D)), .85); put('moth', -.42, .66, ease(243, 250, D) * (1 - ease(278, 286, D)), 1, -.5);
    const snow = snowOn(D); if (snow > .02) { g.globalAlpha = Math.min(1, snow * 1.3); g.fillStyle = '#f4f7fa'; g.beginPath(); g.moveTo(sx(-3.6), sy(-.02)); for (let x = -3.6; x <= 3.6; x += .06) g.lineTo(sx(x), sy(.05 + .035 * Math.sin(x * 2.4 + 1) + .02 * Math.sin(x * 6.1) + .012 * Math.exp(-x * x * 9))); for (let x = 3.6; x >= -3.6; x -= .06) g.lineTo(sx(x), sy(.0 + .03 * Math.sin(x * 1.3 + .4) - .02 - .012 * Math.sin(x * 9))); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,66,84,.55)'; g.lineWidth = 1.1; g.stroke(); g.globalAlpha = 1; }
    if (night > .01) { g.globalAlpha = Math.min(1, night); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#5b6aa3'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    const glass = ease(140, 147, D) * (1 - ease(200, 214, D)); if (glass > .01) { g.globalAlpha = glass; g.strokeStyle = '#f6ead2'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx(-.10), sy(.05)); g.quadraticCurveTo(sx(.16), sy(-.02), sx(.41), sy(-.18)); g.stroke(); g.beginPath(); g.arc(sx(-.115), sy(.055), u * .035, 0, 7); g.stroke(); put('lens', .60, -.33, glass, .98); }
    // the notes: words are buttons, each with a pencilled line to its thing
    this.open?.marks.forEach((m, k) => {
      const e = this.tags[k], a = ease(m.from - 1, m.from + 4, D) * (1 - ease(m.to - 4, m.to + 1, D)), on = a > .5, w = e.offsetWidth, h = e.offsetHeight, x = clamp(sx(m.put[0]), w / 2 + 10, W - w / 2 - 10), y = sy(m.put[1]), see = on && y - h / 2 > top - 6 && y + h / 2 < low + 4; e.classList.toggle('on', see); e.classList.toggle('here', this.mark === m.key); e.tabIndex = see ? 0 : -1; e.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`; if (!see || m.bare) return;
      const ax = sx(m.at[0]), ay = sy(m.at[1]), below = ay > y, bx = Math.abs(ax - x) > w / 2 + 8 && Math.abs(ay - y) < h ? x + Math.sign(ax - x) * (w / 2 + 3) : x + clamp(ax - x, -w * .3, w * .3), by = Math.abs(ax - x) > w / 2 + 8 && Math.abs(ay - y) < h ? y : y + (below ? h / 2 - 2 : -h / 2 + 3); g.globalAlpha = 1; for (const [s1, w1] of [[m.soil ? 'rgba(40,28,20,.7)' : 'rgba(251,246,234,.8)', 4.5], [m.soil || dark1 ? '#fbf3e2' : '#29262c', 1.7]]) { g.strokeStyle = s1; g.lineWidth = w1; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + (ax - bx) * .15, by + (ay - by) * .6, ax, ay); g.stroke(); }
    }); g.globalAlpha = 1;
  },
};

// hands on the drawing: one finger looks around, two apart come closer to nothing (this is as near as it gets), two together go back up
{
  const c = document.getElementById('plan'), P = new Map(); let gap = 0, far = 0, wheel1 = 0;
  c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); far = P.size > 1 ? 99 : 0; if (P.size === 2) { const [a, b] = [...P.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  c.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; far += Math.hypot(dx, dy); if (P.size > 1) { const [a, b] = [...P.values()]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < gap * .72) { P.clear(); Plan.shut(); } } else if (far > 6) Plan.drag(dx, dy); });
  const end = (e) => { if (!P.delete(e.pointerId) || far > 9 || e.type !== 'pointerup' || !Plan.open) return; Plan.touch(e.clientX, e.clientY); }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('wheel', (e) => { e.preventDefault(); wheel1 = e.timeStamp - (Plan.w0 || 0) > 300 ? e.deltaY : wheel1 + e.deltaY; Plan.w0 = e.timeStamp; if (wheel1 > (e.ctrlKey ? 12 : 90)) { wheel1 = 0; Plan.shut(); } }, { passive: false });
}
