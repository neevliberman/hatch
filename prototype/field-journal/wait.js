// The insects you are waiting for, on the map. They come up from the south as spring does: those still to come wait under the map in
// pencil, one on its way stands at the edge of its spread, and those that have reached you are above it in ink. The season line carries
// each at its own date. Kept in this browser only.
const Wait = {
  open: false, els: new Map(), lead: -1,
  list: () => (kept.wait ||= []).map((i) => CAST.findIndex((c) => c.i === i)).filter((s) => s >= 0),
  has: (s) => (kept.wait || []).includes(CAST[s]?.i),
  on() { return this.open && followed < 0 && Rto > 1 && !Nights.open && !Rare.open && !intro; },
  home: () => (kept.home ? [X(kept.home[0]), Z(kept.home[1])] : guess()),
  /** The days it reaches your place and is last about there, or null where it is not expected. */
  dates(s) {
    const [x, z] = this.home(), c = cellAt(x, z)[0], key = `${s}/${c}/${YEAR}/${!!Live.shift}`; this.known ||= new Map(); if (this.known.has(key)) return this.known.get(key);
    let top = 0; const y = data.days.map((d) => { const v = share(s, c, d); top = Math.max(top, v); return v; }); let v = null;
    if (top > 1e-6) { const on = data.days.filter((d, k) => y[k] > .25 * top), at1 = Fronts.reach(s, x, z); v = { at: Math.round(at1 || on[0]), to: Math.max(on.at(-1) + 8, (at1 || 0) + 14) }; }
    this.known.set(key, v); return v;
  },
  /** Where it stands on this day: here, on its way through the seven states, or still to come. */
  state(s) { const t = this.dates(s); if (!t) return 'never'; if (day >= t.at && day <= t.to && day < COLD) return 'here'; const o = Fronts.of(s); return day < t.at && o.moves && day > o.lo - .5 ? 'way' : 'far'; },
  next() { const l = this.list().map((s) => [s, this.dates(s)]).filter(([, t]) => t), up = l.filter(([, t]) => t.at >= day).sort((a, b) => a[1].at - b[1].at); return up[0] || (day >= COLD ? l.sort((a, b) => a[1].at - b[1].at)[0] : null); },
  toggle(s) {
    const i = CAST[s].i, l = (kept.wait ||= []), k = l.indexOf(i); if (k >= 0) l.splice(k, 1); else l.push(i); keep(); const t = this.dates(s); say(k >= 0 ? 'Removed from your waiting list.' : t ? `On your waiting list. Due around ${dateOf(t.at)}.` : 'On your waiting list. It is rare near you.'); if (close) card(close); words(); ribbon();
  },
  word(s) { return this.has(s) ? 'Stop waiting' : 'Wait for it'; },
  show() { arrive(); stop(); $('sheet').hidden = true; Nights.shut(); Rare.shut(); Kin.shut(); if (YEAR !== THIS && !Live.on) Years.set(THIS); followed = -1; nightTo = 0; if (Rto < 1) rise(); this.open = true; const n = this.next(); this.lead = n ? n[0] : -1; dirty = true; words(); ribbon(); },
  shut() { if (!this.open) return false; this.open = false; dirty = true; words(); ribbon(); return true; },
  note() {
    if (!this.list().length) return ['Open an insect and tap “Wait for it”.', ['Choose one', () => $('w-what').click()]];
    const n = this.next(); if (!n) return ['All of them have been here this year.']; const [s, t] = n, d = Math.round(t.at - day), name = CAST[s].name, late = day >= COLD || d < 0;
    if (!late && !d) return [`${name} is due today.`]; if (!late && d < 15) return [`${name} is due in ${d} day${d > 1 ? 's' : ''}.`]; return [`Next: ${name}, around ${dateOf(t.at)}.`, [`Go to ${dateOf(t.at)}`, () => { stop(); if (calm) { day = t.at; dirty = true; } else if (day >= COLD || day > t.at) { day = Math.max(D0, t.at - 25); dirty = true; hands.to = t.at; } else hands.to = t.at; }]];
  },
  /** Those that came since the last visit, for the first thing said on opening. */
  came(from) { return this.list().filter((s) => { const t = this.dates(s); return t && t.at > from && t.at <= TODAY; }).map((s) => CAST[s].name); },
  /** One insect drawn on a small canvas of its own, s pixels across. */
  bug(c, s, size, ink) {
    const a = artOf(s); if (!a) return false; const [b, w] = a, dp = Math.min(devicePixelRatio, 2), y0 = Math.min(b.box.y, w ? w.box.y : 9), y1 = Math.max(b.box.y + b.box.h, w ? w.box.y + w.box.h : -9), x1 = Math.max(b.box.x + b.box.w, w ? w.box.x + w.box.w : 0), u = (size - 2) * dp / Math.max(y1 - y0, 2 * x1), m = (y0 + y1) / 2; c.width = c.height = Math.round(size * dp); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    const put = (p, f) => { g.save(); g.translate(c.width / 2, c.height / 2); if (f) g.scale(-1, 1); g.drawImage((ink ? p.ink : p.pen).image, p.box.x * u, (m - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u); g.restore(); }; if (w) { put(w); put(w, 1); } put(b); return true;
  },
  step(dive1) {
    const box = this.box ||= (() => { const e = document.createElement('div'); e.id = 'waits'; $('tags').after(e); return e; })(), on = this.on() && dive1 < .05, W = innerWidth; box.classList.toggle('on', on); if (!on) return; const l = this.list(), n = this.next(); if (this.lead !== (n ? n[0] : -1)) { this.lead = n ? n[0] : -1; dirty = true; }
    const size1 = innerHeight < 700 ? 50 : 60, key = [l, day.toFixed(1), W, foot.y | 0, innerHeight, camera.position.y.toFixed(2), camera.position.x.toFixed(2), l.map((s) => +!!art.get(s)).join('')].join('|'); if (key === this.key) return; this.key = key;
    for (const [s, e] of this.els) if (!l.includes(s)) { e.remove(); this.els.delete(s); }
    const rows = { here: [], far: [], way: [] }; for (const s of l) { const w = this.state(s); rows[w === 'never' ? 'far' : w].push(s); } const by = (a, b) => (this.dates(a)?.at || 999) - (this.dates(b)?.at || 999), across = Math.max(rows.far.length > 3 || rows.here.length > 3 ? 4 : 3, Math.min(7, Math.floor(W / 128))), wide1 = Math.min(W - 8, across * 150), top = $('sun').getBoundingClientRect().bottom - 6, spots = [];
    // one row above the map and one below, of at most `across`: the latest to come, and the next. The season line has them all
    const two = (s) => (CAST[s].name.length > (across > 3 && W < 520 ? 11 : 17) ? 1 : 0), row = (l, y) => l.forEach((s, k) => spots.push([s, W / 2 + (k - (l.length - 1) / 2) * wide1 / Math.max(l.length, l.length < 3 ? 2.3 : 3), y, l.length])), tall = (l) => size1 * .5 + 19 * (2 + Math.max(0, ...l.map(two)));
    rows.here.sort(by); const gone = (s) => (this.dates(s)?.at < day && day < COLD ? 400 : 0); rows.far.sort((a, b) => gone(a) - gone(b) || by(a, b)); const low1 = rows.far.slice(0, across);
    row(rows.here.slice(-across), top + size1 * (rows.here.length > 2 ? .55 : .3)); row(low1, foot.y - tall(low1) - 3);
    // on its way: beside its line, on the side it is heading for
    for (const s of rows.way) { const o = Fronts.of(s), p = Fronts.line(o, clamp(day, o.lo, o.hi)).flat().map(([x, z]) => { v3.set(x, 0, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * innerHeight]; }).filter(([x, y]) => x > 60 && x < W - 60 && y > 130 && y < foot.y - 170), hx = [.28, .72, .5][spots.length % 3] * W, cost = ([x, y]) => Math.abs(x - hx) + spots.reduce((a, q) => a + Math.max(0, 130 - Math.hypot(q[1] - x, (q[2] - y) * 1.2)) * 6, 0); p.sort((a, b) => cost(a) - cost(b)); if (p[0]) spots.push([s, p[0][0], Math.min(...p.filter((q) => Math.abs(q[0] - p[0][0]) < 62 && q[1] > p[0][1] - 60).map((q) => q[1])) - size1 * .5 - 46, 1]); else spots.push([s, hx, foot.y - 190, 1]); }
    for (const [s, e] of this.els) if (!spots.some((q) => q[0] === s)) e.style.opacity = 0, e.style.visibility = 'hidden';
    for (const [s, x, y, m] of spots) {
      let e = this.els.get(s); if (!e) { e = document.createElement('button'); e.append(document.createElement('canvas'), Object.assign(document.createElement('span'), { textContent: CAST[s].name }), document.createElement('i')); e.onclick = () => follow(s); box.append(e); this.els.set(s, e); }
      const w = this.state(s), ink = w === 'here' || w === 'way', t = this.dates(s), k = `${ink}/${size1}`; if (e.key !== k && this.bug(e.firstChild, s, size1, ink)) e.key = k; e.className = ink ? '' : 'pencil'; e.firstChild.style.width = e.firstChild.style.height = `${size1}px`; e.lastChild.textContent = !t ? 'rare near you' : `${w === 'here' ? 'arrived' : t.at < day && day < COLD ? 'back' : 'here'} ${dateOf(t.at)}`;
      e.style.width = `${m < 3 ? 176 : m > 3 && W < 520 ? 97 : 128}px`; e.style.opacity = 1; e.style.visibility = ''; e.style.transform = `translate(${clamp(x, m > 3 && W < 520 ? 49 : 62, W - (m > 3 && W < 520 ? 49 : 62)).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${-size1 / 2}px)`;
    }
  },
  /** The season line, with an insect standing on each date. Those that crowd lean apart. */
  onLine(g, base, inkC, x) {
    const l = this.list().map((s) => [s, this.dates(s)]).filter((o) => o[1]).sort((a, b) => a[1].at - b[1].at); if (!l.length || !Drawn.small) return; const w = Math.min(30, (ribW - 20) / l.length), at1 = l.map(([, t]) => x(t.at)), p = [...at1]; for (let r = 0; r < 60; r++) for (let k = 1; k < p.length; k++) { const d = w - (p[k] - p[k - 1]); if (d > 0) { p[k] += d / 2; p[k - 1] -= d / 2; } } const lo = Math.min(0, p[0] - w / 2 - 2), hi = Math.max(0, p.at(-1) + w / 2 + 2 - ribW); 
    l.forEach(([s, t], k) => { const q = p[k] - lo - hi, n = Drawn.of[CAST[s].i]?.[2], ink = day >= t.at && day < COLD; g.strokeStyle = inkC; g.lineWidth = 1.1; g.beginPath(); g.moveTo(at1[k], base); g.lineTo(q, base - 10); g.stroke(); if (n === undefined) return; g.drawImage(Drawn.small, n % 10 * 112, (Math.floor(n / 10) + (ink ? 0 : Drawn.rows)) * 112, 112, 112, q - w / 2, base - 10 - w, w, w); });
  },
};
/** The insect the map is about: the one on the label, or the next one you are waiting for. */
const onMap = () => (followed >= 0 ? followed : Wait.on() ? Wait.lead : -1);
