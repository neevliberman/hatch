// The meadow's plants, engraved like the insects: clear flat colour, and fine strokes that run the way the leaf or petal grows. Scenery: they follow the season of a northern
// Illinois and southern Wisconsin prairie, but carry no data. Units: the ground is y = 0, the plant's top about y = 1, and
// x runs from -.42 to .42. Every seed is another plant: another height, lean, number of heads, some in bud, some spent.
const { PLANTS, TALL, GROWS, drawPlant, drawTuft } = (() => {
const { PI, sin, cos, min, max, abs, sqrt, hypot, atan2, round } = Math;
const INK = '#2a2523', BOX = { x: -.42, y: -.02, w: .84, h: 1.06 };

/** A smooth line through points, as many short steps (closed: back to the start). */
function trace(pts, closed, k = 5) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[max(0, min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k, u = t * t, v = u * t, f = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * v); out.push([f(0), f(1)]); }
  }
  out.push(at(closed ? 0 : n - 1)); return out;
}
/** How wide a leaf or petal is, from its base (0) to its tip (1). */
const FORM = {
  lance: (t) => sin(PI * t ** .72) ** .9,
  ovate: (t) => sin(PI * t ** .55) ** .85,
  blunt: (t) => (1 - abs(2 * t - 1) ** 3.2) ** .55,
  blade: (t) => min(1, .55 + t * 3) * (1 - t) ** .55,
  spoon: (t) => (t < .66 ? .3 + .7 * sin(PI / 2 * t / .66) : sqrt(max(0, 1 - ((t - .66) / .34) ** 2))),
  ray: (t) => (t < .8 ? .45 + .55 * sin(PI / 2 * t / .8) : sqrt(max(0, 1 - ((t - .8) / .2) ** 2 * .8))),
};

/** The Pen, with a hand that presses and lifts, lets some outlines break, and never lays the wash quite on the line. */
class Brush extends Pen {
  constructor(seed, nib) { super(BOX, 760, true, seed, nib); delete this.ink; }
  u(a, b) { return a + this.r() * (b - a); }
  n(a, b) { return Math.floor(this.u(a, b + 1)); }
  pick(l) { return l[Math.floor(this.r() * l.length)]; }
  odds(a) { return this.r() < a; }
  /** A pen stroke: thick and thin along its length; `lift` tapers the far end; about one in seven breaks. */
  ink(pts, w = 1, { c = INK, a = .88, closed = false, gap = .15, lift = .75 } = {}) {
    const q = trace(pts, closed), n = q.length - 1, g = this.g, f = this.u(3, 8), h = this.r() * 6, half = .0033 * w * this.nib;
    const g0 = this.odds(gap) ? this.u(.12, .72) : 2, g1 = g0 + this.u(.07, .16), L = [], R = [];
    const flush = () => { if (L.length > 1) { g.beginPath(); g.moveTo(...L[0]); for (const p of L) g.lineTo(...p); for (let k = R.length - 1; k >= 0; k--) g.lineTo(...R[k]); g.closePath(); g.fill(); } L.length = R.length = 0; };
    g.fillStyle = rgba(c, a);
    for (let k = 0; k <= n; k++) {
      const t = k / n; if (t > g0 && t < g1) { flush(); continue; }
      const [x0, y0] = q[max(0, k - 1)], [x1, y1] = q[min(n, k + 1)], l = hypot(x1 - x0, y1 - y0) || 1;
      const m = half * (closed ? 1 + .5 * sin(t * f + h) : (1.15 - lift * t) * (1 + .3 * sin(t * f * 1.6 + h))), nx = -(y1 - y0) / l * m, ny = (x1 - x0) / l * m;
      L.push([q[k][0] + nx, q[k][1] + ny]); R.push([q[k][0] - nx, q[k][1] - ny]);
    }
    flush();
  }
  /** Clear colour in a shape given by its points, a little lighter where the light falls (upper left). */
  tint(path, pts, c, a = .84) {
    const g = this.g; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y] of pts) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    const v = this.j(.09), k = v > 0 ? mix(c, '#fff3c4', v) : mix(c, '#3f5a78', -v), f = g.createLinearGradient(x0, y1, x1, y0); a = min(1, a * 1.16);
    f.addColorStop(0, rgba(mix(k, '#fffaf0', .16), a)); f.addColorStop(.5, rgba(k, a)); f.addColorStop(1, rgba(mix(k, '#2a2036', .10), a)); g.fillStyle = f; g.fill(path);
  }
  /** The burin: strokes along a leaf, from its base (t = 0) out. L, R and mid are its edges and midrib, face the side in shadow. Dense and
      thick in the shadow and at the base, thin and broken off towards the light. */
  grave(mid, L, R, wide, dark, c, { cross = false } = {}) {
    const g = this.g, N = L.length - 1, sep = .0052 * (1 + .5 * (this.nib - .42)), pen = mix(c, '#1c1620', .74); if (N < 2 || wide < sep * .9) return;
    const at = (s, t, u) => { const f = min(N - .001, t * N), i = Math.floor(f), q = f - i, E = s > 0 ? R : L, m = (k) => mid[i][k] + (mid[i + 1][k] - mid[i][k]) * q, e = (k) => E[i][k] + (E[i + 1][k] - E[i][k]) * q; return [m(0) + (e(0) - m(0)) * u, m(1) + (e(1) - m(1)) * u]; };
    const line = (P, w) => { g.beginPath(); for (let k = 0; k < P.length - 1; k++) { const t = k / (P.length - 1), [ax, ay] = P[k], [bx, by] = P[k + 1], l = hypot(bx - ax, by - ay) || 1, W = (q) => w * (.25 + 1.5 * sin(PI * min(1, .12 + q * .88)) ** .8) / 2, n = [-(by - ay) / l, (bx - ax) / l], a = W(t), b = W(t + 1 / (P.length - 1)); g.moveTo(ax + n[0] * a, ay + n[1] * a); g.lineTo(bx + n[0] * b, by + n[1] * b); g.lineTo(bx - n[0] * b, by - n[1] * b); g.lineTo(ax - n[0] * a, ay - n[1] * a); } g.fill(); };
    g.fillStyle = rgba(pen, .86);
    for (const s of [-1, 1]) {
      const D = s === dark ? 1 : .42;
      if (cross) {                                                            // a broad leaf: strokes leave the midrib like its side veins
        let l = 0; for (let k = 1; k <= N; k++) l += hypot(mid[k][0] - mid[k - 1][0], mid[k][1] - mid[k - 1][1]);
        const n = round(l / sep / 1.25), run = min(.34, wide / l * .8); for (let k = 1; k < n; k++) { const t = k / n * .97, e = D * this.u(.75, 1) + (1 - D) * this.u(.25, .5); line([0, .33, .66, 1].map((u) => at(s, min(1, t + run * u * e), .03 + .95 * u * e)), sep * (.16 + .42 * D) * this.u(.8, 1.2)); }
      } else {
        const n = max(1, round(wide / sep)); for (let k = 0; k < n; k++) { const u = (k + .5) / n, d = D * (.45 + .55 * u), t0 = this.u(0, .10), t1 = min(1, t0 + (.34 + .62 * d) * this.u(.8, 1.1)); line([0, .25, .5, .75, 1].map((q) => at(s, t0 + (t1 - t0) * q, u)), sep * (.16 + .40 * d)); if (d > .5 && t1 < .8) line([0, .5, 1].map((q) => at(s, t1 + .06 + (.98 - t1 - .06) * q, u)), sep * .3 * d); }
      }
    }
  }
  /** One shape in front of what is already there: rubbed clear, washed, outlined. */
  form(pts, c, w = 1, { a = .84, line = INK, la = .9, gap = .04, clear = true, up } = {}) {
    const o = smooth(pts), g = this.g;
    if (clear) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(o); g.restore(); }
    this.tint(o, pts, c, a, up); if (w) this.ink(pts, w, { c: line, a: la, closed: true, gap }); return o;
  }
  /** A leaf, blade or petal: base, direction, length, half-width; `bend` curls it on the way; returns where it went. */
  leaf(x, y, dir, len, wide, c, { form = 'lance', bend = 0, rib = .7, veins = 0, w = 1, line = INK, la, a, teeth = 0, shade = .2, gap, clear } = {}) {
    const N = max(5, min(9, round(len * 26))), mid = [], L = [], R = [], F = FORM[form], face = cos(dir) >= 0 ? 1 : -1;
    for (let k = 0, px = x, py = y; k <= N; k++) {
      const t = k / N, d = dir + bend * t, m = wide * F(t) * (teeth ? 1 + (k % 2 ? teeth : -teeth) : 1) * (k === 0 ? .5 : 1);
      if (k) { px += cos(d) * len / N; py += sin(d) * len / N; }
      mid.push([px, py]); if (k === N) break; L.push([px - sin(d) * m, py + cos(d) * m]); R.push([px + sin(d) * m, py - cos(d) * m]);
    }
    const end = mid[N], pts = [...L, end, ...R.reverse()]; this.form(pts, c, w, { line, la, a, gap, clear });
    if (shade) this.grave(mid.slice(0, N), L, R.slice().reverse(), wide, face > 0 ? 1 : -1, c, { cross: !!veins });
    if (rib) this.ink(mid.slice(0, N), rib, { c: line, a: .7, gap: .25 });
    if (veins) for (let k = 1; k <= veins; k++) for (const s of [L, R.slice().reverse()]) { const t = k / (veins + 1) * .86, i = t * N, i0 = Math.floor(i), m = mid[i0], e = s[min(N - 1, i0 + 2)]; this.ink([m, [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2 + .002], [m[0] + (e[0] - m[0]) * .86, m[1] + (e[1] - m[1]) * .86]], .42, { c: line, a: .55, gap: 0 }); }
    return { mid, end };
  }
  /** A stem from the ground (or from a point): P(t) is a place on it, A(t) its direction there. */
  stem(x0, lean, h, c, w = .011, { y0 = 0, bow = this.j(.03), pow = 1.5, line = 1.25, draw = true } = {}) {
    const P = (t) => [x0 + lean * t ** pow + bow * sin(PI * t), y0 + h * t], A = (t) => { const [a, b] = P(max(0, t - .02)), [e, f] = P(min(1, t + .02)); return atan2(f - b, e - a); };
    const T = [0, .2, .4, .6, .8, 1], side = (s) => T.map((t) => { const [x, y] = P(t), m = w * (1 - .45 * t) * s; return [x + m, y]; });
    if (draw) { const l = side(-1), r = side(1), pts = [...l, ...r.slice().reverse()]; this.form(pts, c, 0, { up: true }); this.ink(r, line, { gap: .12, lift: .5 }); if (w > .006) this.ink(l, line * .6, { a: .7, gap: .5, lift: .4 }); }
    return { P, A, h, w };
  }
  /** Colour with no edge at all, let go into wet paper. */
  mist(x, y, rx, ry, c, a) { const g = this.g; g.save(); g.translate(x, y); g.scale(rx, ry); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, rgba(c, a)); f.addColorStop(.55, rgba(c, a * .6)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); }
  /** A dab with a thin edge, for florets, buds and seeds too small for the full treatment. */
  dab(path, c, a = .9, lw = .5, line = INK, la = .65) { const g = this.g; g.fillStyle = rgba(c, a); g.fill(path); if (lw) { g.strokeStyle = rgba(line, la); g.lineWidth = .0095 * lw * this.nib * this.u(.6, 1.35); g.stroke(path); } }
  flick(x, y, dir, len, c, w = .6, a = .8, bend = 0) { const g = this.g; g.strokeStyle = rgba(c, a); g.lineWidth = .0095 * w * this.nib; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(dir) * len * .55, y + sin(dir) * len * .55, x + cos(dir + bend) * len, y + sin(dir + bend) * len); g.stroke(); }
  /** A few blades and a stain at the foot of a plant, so that no stem ends on bare paper. */
  foot(greens = GREEN, n = 9, wide = .13, high = .15) {
    this.mist(0, .012, wide * 1.7, .045, mix(greens[0], '#8a7348', .45), .5);
    for (let k = 0; k < n; k++) { const x = this.j(wide), d = PI / 2 - x * 3.2 + this.j(.35); this.leaf(x, -.004, d, high * this.u(.5, 1.15), .0055, this.pick(greens), { form: 'blade', bend: -x * 3 + this.j(.5), rib: 0, w: .75, shade: 0, clear: false }); }
  }
}
const GREEN = ['#8fb060', '#7ea355', '#a9bf6c', '#6d9455'], SPRING = ['#a8c766', '#bcd07a', '#8fb95c', '#c9d58a'], TAN = ['#d9bd82', '#c7a566', '#e6d3a4', '#b8925a'];
const COPPER = ['#c4743c', '#a9542f', '#d99a5a', '#8f4a34', '#e0b47a'];

/** Grass: n blades from a tight foot; those behind go first, thin and pale. */
function blades(p, n, colours, { spread = .1, fan = 1.6, lo = .5, hi = .95, w = .0085, droop = 1.1, a, lw = .85, cx = 0 } = {}) {
  for (let k = 0; k < n; k++) {
    const x = p.j(spread), f = k / n, d = PI / 2 - x / spread * fan * .32 + p.j(.16), len = p.u(lo, hi) * (1 - .25 * abs(x) / spread), s = cos(d) >= 0 ? -1 : 1;
    p.leaf(cx + x, -.006, d, len, w * p.u(.7, 1.25), p.pick(colours), { form: 'blade', bend: s * p.u(.15, 1) * droop, rib: f > .5 && p.odds(.5) ? .4 : 0, w: lw * (.65 + .5 * f), shade: f > .4 ? .16 : 0, a: a ?? .72 + .14 * f, clear: f > .35 });
  }
}
/** A daisy head seen a little from above. droop 0: rays lie flat; 1: they hang. tilt leans the whole head. */
function daisy(p, x, y, r, { n = 13, rays, droop = .3, wide = .2, squash = .5, tilt = 0, form = 'ray', line = INK, w = .8, streak = 1, miss = 0, front = true } = {}, cone) {
  const ray = (a) => {
    if (p.odds(miss)) return; const c = cos(a), s = sin(a) * squash, l = r * p.u(.86, 1.1), ex = c * l, ey = s * l - droop * r * (.55 + .4 * abs(c)), dir = atan2(ey + droop * r * .75 * abs(c), ex), len = hypot(ex, ey), fwd = 1 - .28 * abs(sin(a)) * (1 - droop);
    const turn = droop * 1.15 * (c >= 0 ? -1 : 1) * abs(c) ** .5, e = p.leaf(x + c * r * .16, y + s * r * .2, dir + tilt - turn * .1, len * fwd, r * wide * p.u(.85, 1.15), p.pick(rays), { form, bend: turn + p.j(.15), rib: 0, w, line, shade: .1 });
    for (let k = 0; k < streak; k++) p.ink(e.mid.slice(1, -1 - k), .38, { c: line, a: .5, gap: 0 });
  };
  const all = Array.from({ length: n }, (_, k) => (k + p.j(.28)) / n * 2 * PI);
  all.filter((a) => sin(a) >= 0 || !front).sort((a, b) => abs(cos(b)) - abs(cos(a))).forEach(ray); if (front && droop < .5) { all.filter((a) => sin(a) < 0).forEach(ray); cone(); } else { cone(true); all.filter((a) => sin(a) < 0 && front).forEach(ray); cone(false); }
}
/** The spiny cone of a coneflower. */
function cone(p, x, y, rx, ry, c, tips, n = 44) {
  const o = [[x - rx, y - ry * .1], [x - rx * .82, y + ry * .55], [x - rx * .35, y + ry], [x + rx * .35, y + ry * 1.02], [x + rx * .85, y + ry * .5], [x + rx, y - ry * .12], [x + rx * .55, y - ry * .5], [x - rx * .55, y - ry * .5]];
  p.form(o, c, 1.1, { gap: .05, up: true });
  for (let k = 0; k < n; k++) { const m = sqrt((k + .5) / n), a = k * 2.4, px = x + cos(a) * rx * m * .92, py = y + ry * .22 + sin(a) * ry * .72 * m, d = atan2(py - y + ry * .7, px - x); p.flick(px, py, d, rx * .3, k % 3 ? tips : mix(c, '#1b1010', .62), k % 3 ? .95 : .8, .9); }
}
const pair = (p, s, t, len, wide, c, o = {}, up = .5) => { const [x, y] = s.P(t); for (const k of p.odds(.5) ? [-1, 1] : [1, -1]) { const l = len * p.u(.88, 1.1), d = up + p.j(.14); p.leaf(x, y + p.j(.004), k > 0 ? d : PI - d, l, wide, c, { bend: -k * p.u(.15, .7), ...o }); } };

// ---- March and April ----
const SPRING_ = {
  // last year's grass, pressed flat by snow
  straw(p) {
    p.mist(0, .06, .4, .13, '#d3b67c', .5);
    for (let k = 0; k < 44; k++) {
      const s = p.odds(.62) ? 1 : -1, f = k / 44, x = p.j(.22) - s * .08, d = p.u(.12, .75) * (1 - .25 * f), l = p.u(.2, .46) * (x * s > .1 ? .6 : 1);
      p.leaf(x, p.u(-.005, .06) * (1 - f), s > 0 ? d : PI - d, l, .0085, p.pick(TAN), { form: 'blade', bend: -s * p.u(.5, 1.5), rib: 0, w: .6 + .35 * f, shade: .1, a: .72 });
    }
    for (let k = p.n(2, 4); k--;) {                                          // stalks that stayed up, and one that snapped
      const x = p.j(.13), h = p.u(.45, 1), t = p.j(.26), broke = p.odds(.45), q = p.stem(x, t, h * (broke ? .55 : 1), '#b99a63', .008), [ex, ey] = q.P(1);
      if (broke) { const s = t > 0 ? 1 : -1; p.ink([[ex, ey], [ex + s * .1, ey - .02], [ex + s * .2, ey - .13]], 1.6, { c: '#7a5f3c' }); }
      else for (let m = 0; m < 7; m++) { const [a, b] = q.P(.72 + m * .045); p.flick(a, b, q.A(.9) + (m % 2 ? .6 : -.6), .055, '#8a6a42', 1.1, .8, m % 2 ? -.3 : .3); }
    }
  },
  // the first green through the straw
  shoots(p) {
    p.mist(0, .05, .34, .12, '#c9ac72', .45);
    for (let k = 0; k < 16; k++) { const s = k % 2 ? 1 : -1, d = p.u(.1, .7); p.leaf(p.j(.18), .01, s > 0 ? d : PI - d, p.u(.18, .36), .009, p.pick(TAN), { form: 'blade', bend: -s * p.u(.4, 1.2), rib: 0, w: .6, shade: 0, a: .66 }); }
    const n = p.n(2, 4); for (let m = 0; m < n; m++) blades(p, p.n(7, 11), SPRING, { cx: (m - (n - 1) / 2) * .17 + p.j(.04), spread: .055, fan: 1.3, lo: .3, hi: m === 1 ? .98 : .72, w: .0135, droop: .7 });
    if (p.odds(.6)) { const x = p.j(.2), y = .3 + p.r() * .2, t = p.stem(x, p.j(.05), y, '#a9804c', .011), [a, b] = t.P(1); for (let k = 0; k < 3; k++) p.leaf(a, b - k * .06, PI / 2 + (k - 1) * .5, .13, .022, k % 2 ? '#b98a78' : '#9fae68', { bend: (1 - k) * .4, shade: .1 }); }   // a red-tinged forb unrolling
  },
  // bird's-foot violet
  violet(p) {
    p.foot(SPRING, 7, .2, .24);
    const leaf = (x, d, l) => { const st = p.leaf(x, 0, d, l, .008, '#94b464', { form: 'blade', rib: 0, bend: p.j(.3), shade: 0 }), [ex, ey] = st.mid[st.mid.length - 2]; const m = p.n(5, 7); for (let k = 0; k < m; k++) p.leaf(ex, ey, d + (k - (m - 1) / 2) * .42, p.u(.12, .17), .0135, p.pick(['#8cb05c', '#7ba556', '#a2bf6a']), { form: 'lance', bend: (k - (m - 1) / 2) * -.12, rib: .5, w: .9 }); };
    const L = p.n(6, 8); for (let k = 0; k < L; k++) { const f = (k + .5) / L; leaf((f - .5) * .1, PI * (.9 - .8 * f) + p.j(.1), p.u(.22, .4)); }
    const n = p.n(3, 6); for (let k = 0; k < n; k++) {
      const f = n > 1 ? k / (n - 1) - .5 : 0, h = p.u(.56, .9), q = p.stem(f * .08, f * .5 + p.j(.04), h, '#a9b872', .0085, { pow: 1.2 }), [x, y] = q.P(1), s = f + p.j(.2) >= 0 ? 1 : -1;
      if (p.odds(.18)) { p.leaf(x, y, -PI / 2 + s * .5, .09, .02, '#8a72b8', { rib: 0 }); p.leaf(x, y + .005, -PI / 2 + s * .4, .05, .013, '#8fb060', { rib: 0 }); continue; }
      p.ink([[x, y], [x + s * .015, y + .025], [x + s * .03, y + .012]], 1.6, { c: '#6d7a48' });
      const cx = x + s * .03, cy = y, C = ['#a48fd8', '#8f7ac9', '#b7a5e2'], R = p.u(.085, .105);
      for (const a of [PI / 2 + .42, PI / 2 - .42]) p.leaf(cx, cy, a, R * 1.08, R * .4, p.pick(['#8a74c4', '#7a63b8', '#9c86d2']), { form: 'spoon', rib: 0 });
      for (const a of [PI + .12, -.12]) p.leaf(cx, cy, a, R, R * .36, p.pick(C), { form: 'spoon', rib: .4 });
      const e = p.leaf(cx, cy, -PI / 2 + p.j(.15), R * 1.12, R * .5, p.pick(C), { form: 'spoon', rib: 0 }); for (const d of [-.25, 0, .25]) p.flick(cx, cy - .008, -PI / 2 + d, R * .55, '#4d3a86', .7);
      p.dab(ell(cx, cy - .004, .014, .02), '#eaa02e', 1, .7);
    }
  },
};

// ---- May and June ----
const MAY = {
  grass(p) { p.mist(0, .02, .22, .06, '#9aa65e', .5); blades(p, p.n(26, 34), GREEN, { spread: .12, lo: .42, hi: 1.02, w: .0095 }); if (p.odds(.55)) for (let k = p.n(1, 3); k--;) seedStalk(p, p.j(.06), p.j(.3), p.u(.78, .97)); },
  shootingstar(p) {
    p.foot(GREEN, 6, .18, .16);
    const L = p.n(6, 8), S = p.odds(.35) ? 2 : 1; for (let k = 0; k < L; k++) { const f = (k + .5) / L, d = PI * (.93 - .86 * f); if (abs(f - .5) < .12 && S > 1) continue; p.leaf((f - .5) * .07, 0, d, p.u(.27, .36) * (1 - .15 * sin(d)), .043, p.pick(['#94b866', '#86ad5e', '#a8c477']), { form: 'spoon', bend: (d > PI / 2 ? 1 : -1) * p.u(.1, .45), veins: 3, w: 1.05 }); }
    for (let m = 0; m < S; m++) {
      const q = p.stem(S > 1 ? (m - .5) * .04 : 0, S > 1 ? (m - .5) * .32 : p.j(.12), p.u(.76, .86) - m * .14, '#b08f74', .0095), [x, y] = q.P(1), n = p.n(6, 10) - m * 2;
      const at = Array.from({ length: n }, (_, k) => (n > 1 ? k / (n - 1) * 2 - 1 : 0)).sort((a, b) => abs(a) - abs(b));
      for (const f of at) {
        const s = f >= 0 ? 1 : -1, w = abs(f) * .19 + .022, up = .13 * (1 - .75 * f * f) + p.j(.015), ex = x + s * w, bud = p.odds(.16), ey = y + up - .06 - abs(f) * .06;
        p.ink([[x, y], [x + s * w * .45, y + up * .95], [x + s * w * .88, y + up * .75], [ex, ey]], 1.3, { c: '#7c5a48', lift: .3, gap: 0 });
        if (bud) { p.leaf(ex, ey, -PI / 2, .055, .014, '#d99ab8', { form: 'ovate', rib: 0 }); continue; }
        const lean = s * (.12 + abs(f) * .35), dn = -PI / 2 + lean * .7;                  // petals swept up and back, the beak pointing down
        for (const a of [-.75, .75, -.38, .38, 0]) p.leaf(ex, ey, PI / 2 + a + lean * .5 + p.j(.08), p.u(.075, .09), .0135, p.pick(['#dc8fb6', '#e8b0c8', '#cf7aa8', '#f0cbd8']), { form: 'lance', bend: -a * .5, rib: 0, w: .8, line: '#5a2a44' });
        p.dab(ell(ex, ey + .003, .0155, .009), '#f4e6b4', 1, .7); p.leaf(ex, ey, dn, .05, .0105, '#e8b83a', { form: 'ovate', rib: 0, w: .8 }); p.flick(ex + cos(dn) * .02, ey + sin(dn) * .02, dn, .036, '#6a2c3a', 1.7);
      }
      p.dab(ell(x, y, .014, .01), '#8f9a5c', 1, .6);
    }
  },
  alexanders(p) {
    p.foot(GREEN, 7, .16, .2); const C = ['#7da653', '#8fb35e', '#6b9650'];
    const leaflet = (x, y, d, l) => { for (const a of [-.75, .75, 0]) p.leaf(x, y, d + a, l * (a ? .82 : 1), l * .24, p.pick(C), { form: 'ovate', teeth: .13, veins: 2, bend: p.j(.3), rib: .55 }); };
    for (const s of [-1, 1]) { const a = p.u(.12, .22), h = p.u(.2, .32); p.ink([[0, 0], [s * a * .6, h * .7], [s * a, h]], 1.7, { c: '#5f7a3c' }); leaflet(s * a, h, PI / 2 - s * .75, .15); }
    const S = p.n(1, 3); for (let m = 0; m < S; m++) {
      const f = S > 1 ? m / (S - 1) - .5 : 0, q = p.stem(f * .06, f * .34 + p.j(.05), p.u(.7, .84) - abs(f) * .1, '#93aa5c', .011), [x, y] = q.P(1);
      for (const [t, s] of [[p.u(.42, .5), m % 2 ? 1 : -1], [p.u(.64, .72), m % 2 ? -1 : 1]]) { const [a, b] = q.P(t), e = [a + s * .05, b + .04]; p.ink([[a, b], e], 1.3, { c: '#5f7a3c' }); leaflet(...e, PI / 2 - s * .9, .115 - (t > .6 ? .025 : 0)); }
      const heads = [[x, y, .115 + p.j(.015)]]; if (p.odds(.65)) { const s = p.pick([-1, 1]), [a, b] = q.P(.72); heads.push([a + s * .12, b + .11, .062]); p.ink([[a, b], [a + s * .07, b + .05], [a + s * .12, b + .11]], 1.4, { c: '#6f8a44' }); }
      for (const [hx, hy, R] of heads) {                                       // a flat umbel of small umbels
        const n = round(R * 110) + 2, spots = []; for (let k = 0; k < n; k++) { const u = (k + .5) / n * 2 - 1; spots.push([hx + u * R, hy + R * .62 + (k % 2 ? .02 : -.006) - u * u * R * .24]); }
        for (const [a, b] of spots) p.ink([[hx, hy], [(hx + a) / 2 + (a - hx) * .14, (hy + b) / 2 - .006], [a, b - .008]], .85, { c: '#6b8440', gap: 0 });
        p.mist(hx, hy + R * .6, R * 1.15, R * .32, '#f0cf3f', .55);
        for (const [a, b] of spots) for (let k = 0; k < 9; k++) { const u = k * 2.4, v = sqrt(k / 9) * .0215; p.dab(ell(a + cos(u) * v, b + sin(u) * v * .62, .0062, .0056), p.pick(['#f3cf3a', '#e8b828', '#f8e06a', '#d9a524']), .95, .42, '#5d4a14', .6); }
      }
    }
  },
  phlox(p) {
    p.foot(GREEN, 7, .15, .17); const S = p.n(2, 4);
    for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, h = p.u(.66, .86) - abs(f) * .12, q = p.stem(f * .08, f * .4 + p.j(.04), h, '#94a862', .008), [x, y] = q.P(1); for (const t of [.16, .32, .48, .63, .78]) pair(p, q, t, .15 - t * .07, .0125, p.pick(GREEN), { form: 'lance', rib: .5 }, .75);
      const C = p.pick([['#e08fc0', '#d078b0', '#eba9d0'], ['#c98ad2', '#b878c6', '#dba8e0'], ['#ecb4d2', '#e39cc4', '#f4cfe0']]), n = p.n(6, 10), R = .078;
      for (let k = 0; k < 4; k++) { const a = PI / 2 + (k - 1.5) * .55; p.ink([[x, y], [x + cos(a) * .035, y + sin(a) * .05]], 1.1, { c: '#7a6a50', gap: 0 }); }
      for (let k = 0; k < 3; k++) { const a = PI / 2 + (k - 1) * .7 + p.j(.2); p.leaf(x + cos(a) * R * .7, y + .05 + sin(a) * R * .75, a, .045, .0085, mix(C[1], '#8a3a78', .3), { form: 'lance', rib: 0, w: .7 }); }   // twisted buds
      for (let k = n - 1; k >= 0; k--) {
        const a = k * 2.4 + m, v = sqrt((k + .3) / n) * R, cx = x + cos(a) * v * 1.25, cy = y + .05 + sin(a) * v * .8, r = p.u(.031, .038), sq = p.u(.68, .95), t0 = p.r() * 6;
        for (let i = 0; i < 5; i++) { const b = t0 + i * 1.2566; p.leaf(cx, cy, atan2(sin(b) * sq, cos(b)), r * (sq + (1 - sq) * abs(cos(b))), r * .37, p.pick(C), { form: 'spoon', rib: 0, w: .7, shade: 0, line: '#4d2444' }); }
        p.dab(ell(cx, cy, .0055, .005), '#8c2f78', .95, .4);
      }
    }
  },
  lupine(p) {
    p.foot(GREEN, 6, .16, .16);
    const palm = (x, y, d, l) => { const n = p.n(7, 9); for (let k = 0; k < n; k++) { const a = (k + .5) / n * 5.2 - 2.6; p.leaf(x, y, d + a, l * (1 - .22 * abs(a) / 2.6), l * .13, p.pick(['#83aa6c', '#74a068', '#98b97a']), { form: 'spoon', rib: .5, w: .85, bend: -a * .1 }); } p.dab(ell(x, y, .006, .006), '#c9d49a', 1, .5); };
    const S = p.n(1, 3), stems = []; for (const [s, h, a] of [[-1, .2, .23], [1, .28, .22], [-1, .42, .17], [1, .47, .13]]) { const k = p.u(.85, 1.12), e = [s * a * k, h * k]; p.ink([[0, .02], [e[0] * .5, e[1] * .62], e], 1.5, { c: '#64804a' }); stems.push([e, s]); }
    for (let m = 0; m < S; m++) {
      const f = S > 1 ? m / (S - 1) - .5 : 0, h = p.u(.84, .99) - abs(f) * .22, q = p.stem(f * .05, f * .36 + p.j(.04), h, '#8fa56a', .011), t0 = .5, N = 11;
      for (let k = 0; k < N; k++) {
        const u = k / (N - 1), [x, y] = q.P(t0 + (1 - t0) * u), r = .058 * (1 - u) ** .6 + .012, bud = u > .72, spent = u < .1 && p.odds(.5);
        for (const a of bud ? [-1, 1, 0] : [-1, 1, -.55, .55, 0]) {
          const px = x + a * r, py = y - abs(a) * .006 + p.j(.004), s = a < 0 ? -1 : 1, c = p.pick(['#6f7fd0', '#8a8edb', '#7a68c4', '#a19be0']);
          if (bud) { p.leaf(x, y, PI / 2 - a * 1, .026 * (1.4 - u), .0065, mix(c, '#9ab07a', .3), { form: 'ovate', rib: 0, w: .6, shade: 0 }); continue; }
          if (spent) { p.leaf(px * .6 + x * .4, py, a >= 0 ? .7 : PI - .7, .05, .008, '#a9bb74', { rib: 0, w: .7 }); continue; }
          p.form([[px - .013, py + .002], [px - .011, py + .021], [px + .001, py + .027], [px + .013, py + .02], [px + .013, py + .001], [px, py - .002]], mix(c, '#ffffff', a ? .12 : .3), .7, { line: '#2e2a58' });
          p.form([[px - .013 * s, py + .006], [px + .004 * s, py + .011], [px + .017 * s, py + .001], [px + .011 * s, py - .012], [px - .007 * s, py - .01]], c, .7, { line: '#2e2a58' });
        }
      }
    }
    for (const [e, s] of stems) palm(...e, PI / 2 - s * .7, .125);
  },
  spiderwort(p) {
    p.foot(GREEN, 6, .13, .17); const C = ['#7fa57c', '#8fb27e', '#6f9877'], S = p.n(2, 4), tops = [];
    for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1; p.leaf(p.j(.04), 0, PI / 2 - s * p.u(.2, .75), p.u(.4, .62), .0135, p.pick(C), { form: 'blade', bend: -s * p.u(.5, 1.6), rib: .6 }); }
    for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, q = p.stem(f * .06, f * .42 + p.j(.03), p.u(.68, .9) - abs(f) * .12, '#8dab70', .0105); tops.push(q);
      for (const t of [.3, .55]) { const [x, y] = q.P(t), s = (m + (t > .4)) % 2 ? 1 : -1; p.leaf(x, y, PI / 2 - s * .55, p.u(.26, .34), .012, p.pick(C), { form: 'blade', bend: -s * p.u(1.1, 1.9), rib: .6 }); p.dab(ell(x, y, .012, .008), '#a9b27a', 1, .7); }
    }
    for (const q of tops) {
      const [x, y] = q.P(1); for (const s of [-1, 1]) p.leaf(x, y, s > 0 ? .5 : PI - .5, p.u(.14, .2), .0105, p.pick(C), { form: 'blade', bend: -s * p.u(.7, 1.4), rib: .6 });
      for (let k = p.n(4, 7); k--;) { const a = p.j(1.3), l = p.u(.045, .075), ex = x + sin(a) * l, ey = y + .012 - abs(a) * .035; p.ink([[x, y], [x + sin(a) * l * .6, y + .024], [ex, ey]], .9, { c: '#7b6a78', gap: 0 }); p.leaf(ex, ey, -PI / 2 + a * .3, .03, .0095, p.pick(['#a7a878', '#93789a', '#8fa56a']), { form: 'ovate', rib: 0, w: .8 }); }
      const n = p.n(1, 3); for (let k = 0; k < n; k++) {
        const cx = x + (k - (n - 1) / 2) * .085 + p.j(.008), cy = y + .058 + (k % 2 ? .035 : 0) + p.j(.008), r = p.u(.05, .06), t0 = PI / 2 + p.j(.5); p.ink([[x, y], [cx, cy]], 1, { c: '#7b6a78', gap: 0 });
        for (let i = 0; i < 3; i++) p.leaf(cx, cy, t0 + i * 2.094, r, r * .56, p.pick(['#7484dc', '#8a7fdc', '#6a76cf', '#9a96e6']), { form: 'spoon', rib: .4, w: .95, line: '#2c2a5c' });
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, l = .016; p.flick(cx, cy, a, l, '#4a3f98', .7); p.dab(ell(cx + cos(a) * l, cy + sin(a) * l, .0048, .0036), '#f6cf3c', 1, .45); }
      }
    }
  },
  palecone(p) {
    p.foot(GREEN, 7, .13, .15); for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1; p.leaf(p.j(.03), 0, PI / 2 - s * p.u(.2, .8), p.u(.26, .42), .019, p.pick(['#83a55e', '#7a9c5a', '#97b36c']), { form: 'lance', bend: -s * p.u(.1, .7), veins: 0, rib: .8 }); }
    const S = p.n(1, 3), H = p.u(.84, .93); for (let m = 0; m < S; m++) {
      const f = S > 1 ? m / (S - 1) - .5 : 0, h = H - m * p.u(.07, .16), q = p.stem(f * .05, f * .5 + p.j(.07), h, '#93a565', .0085, { bow: p.j(.04) }), [x, y] = q.P(1), s = f < 0 ? -1 : 1;
      for (const t of [.2, .34]) { const [a, b] = q.P(t), k = (t > .3 ? 1 : -1) * s; p.leaf(a, b, PI / 2 - k * .5, .2 - t * .2, .012, '#86a660', { bend: -k * .4 }); }
      if (m === S - 1 && S > 1 && p.odds(.45)) { for (let k = 0; k < 9; k++) p.leaf(x, y, PI / 2 + (k - 4) * .28, .045, .006, k % 2 ? '#a9bb78' : '#d9a7bd', { form: 'lance', rib: 0, w: .7 }); cone(p, x, y + .008, .03, .02, '#8f9a5a', '#5c5a34', 20); continue; }
      const r = p.u(.14, .165); daisy(p, x, y, r, { n: p.n(13, 17), rays: ['#dba3c6', '#cf8fba', '#e6bcd4', '#c583b0'], droop: 1.02, wide: .075, squash: .34, w: .8, line: '#4a2440', form: 'ray' }, () => cone(p, x, y + .012, .045, .043, '#8a4630', '#d98a44'));
    }
  },
  milkweed(p) {
    p.foot(GREEN, 8, .13, .15); const S = p.odds(.3) ? 2 : 1, C = ['#8fb072', '#80a468', '#9dba7e', '#74996a'];
    for (let m = S - 1; m >= 0; m--) {
      const k0 = m ? .68 : 1, side = p.pick([-1, 1]), q = p.stem(m ? side * .09 : 0, m ? side * .17 : p.j(.07), p.u(.82, .9) * k0, '#a3b07c', .0165 * (m ? .8 : 1), { line: 1.4 });
      const N = m ? 5 : p.n(6, 7), T = Array.from({ length: N }, (_, k) => .13 + .83 * (k / (N - 1)) ** .95), glob = [];
      T.forEach((t, k) => { const u = k / (N - 1), l = (.205 - .13 * max(0, u - .35) / .65) * (k ? 1 : .8) * (m ? .72 : 1); pair(p, q, t, l, l * .27, p.pick(C), { form: 'blunt', veins: 4, rib: 1, w: 1.15, shade: .17 }, .28 + .6 * u); if (k >= N - 4 && k < N) glob.push([t, k]); });
      const n = m ? 1 : p.n(3, 5), use = glob.slice(-4), list = []; for (let k = 0; k < n; k++) { const [t] = use[k === 0 ? use.length - 1 : max(0, use.length - 1 - Math.ceil(k / 2))]; list.push([t, k === 0 ? 0 : k % 2 ? side : -side, k]); }
      for (const [t, s, k] of list.reverse()) {                               // globes on stalks from the upper leaf joints, tipping over with their weight
        const [x, y] = q.P(t), R = (k === 0 ? .058 : p.u(.06, .072) * (1 - (k > 2 ? .12 : 0))) * (m ? .85 : 1), cx = x + s * (R + .04) + (k ? 0 : p.j(.025)), cy = y + (k === 0 ? .058 : p.u(.0, .025) - (k > 2 ? .02 : 0)), bud = k === 0 && p.odds(.55);
        p.ink([[x, y], [x + s * .025 + (k ? 0 : (cx - x) * .4), y + .045], [cx - s * R * .25, cy + (k ? R * .3 : 0)]], 1.8, { c: '#7c8a58', gap: 0, lift: .3 });
        if (bud) { for (let i = 0; i < 20; i++) { const a = i * 2.4, v = sqrt((19.5 - i) / 20) * R * .72; p.dab(ell(cx + cos(a) * v, cy + sin(a) * v * .8, .0105, .0095), p.pick(['#b9b887', '#c9a0a0', '#a9b47c']), .95, .7, '#4a3a34', .8); } continue; }
        umbel(p, cx, cy, R);
      }
    }
  },
};
/** One globe of common milkweed: small crowned flowers, those at the rim hanging back. */
function umbel(p, x, y, R) {
  const g = p.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .9; g.fill(ell(x, y, R * .86, R * .8)); g.restore();
  p.mist(x, y, R * 1.25, R * 1.15, '#c78fb2', .8); const n = 26, C = ['#d79fc0', '#c987b0', '#e4b8cf', '#b97ba6', '#ecccd9'];
  for (let k = n - 1; k >= 0; k--) {
    const a = k * 2.4 + .4, v = sqrt((k + .4) / n), fx = x + cos(a) * v * R, fy = y + sin(a) * v * R * .93, r = R * .235, t = p.r() * 6, c = mix(p.pick(C), '#8a5a8a', max(0, -sin(a) * v) * .35), star = [];
    if (v > .55) p.flick(x + cos(a) * R * .45, y + sin(a) * R * .42, a, R * v * .5, '#8a7a5a', .6, .7);
    for (let i = 0; i < 10; i++) { const b = t + i * .628, q = i % 2 ? r * .55 : r; star.push([fx + cos(b) * q, fy + sin(b) * q]); }
    p.dab(smooth(star), c, .95, .62, '#4d2a42', .75); p.dab(ell(fx, fy, r * .34, r * .3), '#f6e3ea', .9, .35, '#4d2a42', .6);
  }
}
/** A flowering stalk of early grass. */
function seedStalk(p, x, lean, h) { const q = p.stem(x, lean, h, '#a9b46c', .0045, { line: .9 }); for (let k = 0; k < 11; k++) { const t = .72 + k * .027, [a, b] = q.P(t), s = k % 2 ? 1 : -1, d = q.A(t) - s * .5; p.leaf(a, b, d, .035, .0055, p.pick(['#bdb878', '#a7ad68', '#c9b98a']), { rib: 0, w: .55, shade: 0 }); } }

// ---- July and August ----
const JULY = {
  coneflower(p) {
    p.foot(GREEN, 7, .13, .15); const C = ['#7fa356', '#6f974f', '#92b264'], S = p.n(2, 4), H = p.u(.84, .92);
    for (const s of [-1, 1]) p.leaf(s * .01, .02, PI / 2 - s * p.u(.75, 1), p.u(.24, .3), .052, p.pick(C), { form: 'ovate', veins: 4, teeth: .06, bend: -s * p.u(.2, .6) });
    for (let m = S - 1; m >= 0; m--) {
      const s = m % 2 ? 1 : -1, w = m ? (m + 1 >> 1) : 0, h = m ? H - p.u(.1, .2) * w : H, q = p.stem(m ? s * .02 : 0, m ? s * p.u(.18, .24) * (w > 1 ? .55 : 1) : p.j(.05), h, '#8ea060', .0105), [x, y] = q.P(1);
      for (const [t, l] of m ? [[.42, .15]] : [[.25, .23], [.42, .19], [.6, .13]]) { const k = m ? s : t > .3 && t < .5 ? 1 : -1, [a, b] = q.P(t); p.leaf(a, b, PI / 2 - k * p.u(.65, .95), l, l * .21, p.pick(C), { form: 'ovate', veins: 3, bend: -k * p.u(.3, .8), teeth: .05 }); }
      const young = m === S - 1 && p.odds(.5); if (young) { for (let k = 0; k < 11; k++) p.leaf(x, y, PI * (.06 + .88 * k / 10), .055, .0095, k % 2 ? '#c9c98a' : '#dba0b8', { form: 'lance', rib: 0, w: .7 }); cone(p, x, y + .012, .036, .026, '#7f9450', '#c9733a', 26); continue; }
      const r = p.u(.125, .145) * (m ? .9 : 1); daisy(p, x, y, r, { n: p.n(12, 15), rays: ['#d27aae', '#c4649e', '#e093c0', '#b95894'], droop: p.u(.4, .62), wide: .15, squash: .45, w: .95, line: '#4a1c3c', streak: 1, tilt: 0 }, () => cone(p, x, y + .012, .05, .042, '#a9502a', '#f0a03c', 50));
    }
  },
  bergamot(p) {
    p.foot(GREEN, 7, .13, .15); const C = ['#86a56c', '#7a9c64', '#98b27c'], S = p.n(1, 2), H = p.u(.83, .91);
    const mop = (x, y, r, age) => {                                          // a shaggy head: pale bracts, a ring of curved two-lipped tubes
      for (const a of [.35, PI - .35, -.2, PI + .2]) p.leaf(x, y - .012, a, r * .8, r * .17, p.pick(['#b9c49a', '#cdb8cc', '#a3b583']), { bend: a > PI / 2 || a < 0 && cos(a) < 0 ? .5 : -.5, rib: .4, w: .8 });
      p.form([[x - r * .36, y], [x - r * .2, y + r * .32], [x + r * .2, y + r * .34], [x + r * .36, y], [x, y - r * .2]], age ? '#8f7a62' : '#a7a07c', .9, {});
      const n = age === 2 ? 0 : 24; for (let k = 0; k < n; k++) {
        const f = ((k * 7) % n + .5) / n, a = PI * (1.12 - 1.24 * f) + p.j(.08), s = cos(a) >= 0 ? 1 : -1, l = r * p.u(.72, 1.08), bx = x + cos(a) * r * .25, by = y + .008 + sin(a) * r * .22, e = p.leaf(bx, by, a + s * .22, l, r * .066, p.pick(['#c39be0', '#b088d4', '#d6b4ea', '#a678c8']), { form: 'ray', bend: -s * p.u(.3, .9), rib: 0, w: .72, shade: 0, line: '#4a2c62' }), [ex, ey] = e.end, d = a - s * .5;
        p.flick(ex, ey, d - .5, r * .18, '#7a4f9c', .8); p.flick(ex, ey, d + .5, r * .22, '#7a4f9c', .8);
      }
      if (n) for (let k = 0; k < 7; k++) p.dab(ell(x + p.j(r * .22), y + r * .12 + p.j(r * .12), .005, .005), '#8a6a9a', .9, .4); else for (let k = 0; k < 16; k++) p.dab(ell(x + p.j(r * .28), y + r * .08 + p.j(r * .18), .0055, .0055), '#8a745c', .9, .55);
    };
    for (let m = S - 1; m >= 0; m--) {
      const s = p.pick([-1, 1]), q = p.stem(m ? s * .06 : 0, m ? s * .2 : p.j(.05), H * (m ? .8 : 1), '#93a06a', .009), heads = [[...q.P(1), .094]];
      for (const [t, l] of [[.2, .16], [.34, .155], [.48, .14]]) pair(p, q, t, l, l * .17, p.pick(C), { form: 'ovate', veins: 2, teeth: .04 }, .5);
      if (!m) for (const [t, k] of [[.6, 1], [.6, -1], [.76, s]]) { if (p.odds(.2)) continue; const [a, b] = q.P(t), l = p.u(.14, .19), e = [a + k * l * .95, b + l * (t > .7 ? .75 : 1.05)]; p.ink([[a, b], [a + k * l * .6, b + l * .4], e], 1.6, { c: '#5f7046', lift: .3 }); const u = [a + k * l * .6, b + l * .42]; p.leaf(...u, k > 0 ? .1 : PI - .1, .075, .012, p.pick(C), { bend: -k * .5 }); heads.push([...e, .076]); }
      pair(p, q, .76, .09, .017, p.pick(C), {}, .55); for (const [x, y, r] of heads.reverse()) mop(x, y, r, p.odds(.16) ? 2 : 0);
    }
  },
  susan(p) {
    p.foot(GREEN, 7, .15, .18); const C = ['#89a85c', '#7a9c54', '#9ab56a'], S = p.n(3, 5), H = p.u(.84, .92); for (let k = 0; k < 5; k++) { const s = k % 2 ? 1 : -1; p.leaf(p.j(.05), 0, PI / 2 - s * p.u(.4, 1.05), p.u(.2, .3), .03, p.pick(C), { form: 'spoon', veins: 2, bend: -s * p.u(0, .5) }); }
    const o = Array.from({ length: S }, (_, k) => k / (S - 1) - .5).sort((a, b) => abs(b) - abs(a)); o.forEach((f, m) => {
      const h = H - abs(f) * p.u(.25, .5) - p.r() * .06, q = p.stem(f * .1, f * .56 + p.j(.03), h, '#8fa060', .0095), [x, y] = q.P(1); for (const t of [.22, .4, .58]) { const [a, b] = q.P(t), s = (m + round(t * 5)) % 2 ? 1 : -1; p.leaf(a, b, PI / 2 - s * .7, .15 - t * .1, .018, p.pick(C), { bend: -s * .4 }); }
      for (let k = 0; k < 14; k++) { const [a, b] = q.P(.3 + k * .048), s = k % 2 ? 1 : -1; p.flick(a + s * .006, b, s > 0 ? .3 : PI - .3, .011, '#6a6a44', .5, .7); }
      if (m === 0 && p.odds(.55)) { for (let k = 0; k < 9; k++) p.leaf(x, y, PI * (.02 + .96 * k / 8), .046, .009, k % 2 ? '#9ab56a' : '#e9c04a', { rib: 0, w: .7 }); p.dab(ell(x, y + .012, .02, .015), '#4a3024', 1, .9); return; }
      const r = p.u(.1, .118), t = p.j(.25), up = p.odds(.35);
      daisy(p, x, y, r, { n: p.n(12, 15), rays: ['#f2bd2e', '#e8a920', '#f7cf52', '#dd9a1c'], droop: p.u(.1, .3), wide: .165, squash: up ? .82 : .52, tilt: 0, w: .9, line: '#5a3a10' }, () => cone(p, x, y + (up ? 0 : .012), .032, up ? .027 : .026, '#47291f', '#8a5a34', 26));
    });
  },
  compass(p) {
    p.foot(GREEN, 6, .13, .11); const C = ['#7fa05e', '#6f9355', '#92ae6c'];
    const cut = (x, y, d, l, bend) => {                                      // the great leaf, cut nearly to the rib, standing edge-on north and south
      const N = 7, rib = p.leaf(x, y, d, l, .0075, '#a9b878', { form: 'blade', bend, rib: 0, shade: 0 }).mid, at = (t) => { const i = t * (rib.length - 1), a = Math.floor(i), f = i - a, q = rib[min(rib.length - 1, a + 1)]; return [rib[a][0] + (q[0] - rib[a][0]) * f, rib[a][1] + (q[1] - rib[a][1]) * f]; };
      const c = p.pick(C); for (let k = 0; k < N; k++) { const t = .2 + .68 * k / (N - 1), [a, b] = at(t), dd = d + bend * t, w = l * .27 * sin(PI * (.2 + .72 * t)); for (const s of [-1, 1]) p.leaf(a, b, dd + s * .95 + p.j(.12), w * p.u(.8, 1.15), w * .16, c, { form: 'lance', bend: -s * .35, rib: .45, w: .8 }); } p.leaf(...at(.86), d + bend * .9, l * .17, l * .025, c, { rib: .5, w: .8 });
    };
    for (const [s, l] of [[-1, .42], [1, .38], [-1, .33], [1, .3]].slice(0, p.n(3, 4))) cut(s * .015, 0, PI / 2 - s * p.u(.2, .8), l * p.u(.9, 1.1), -s * p.u(.1, .6));
    const q = p.stem(0, p.j(.14), p.u(.9, .97), '#8f9c5e', .0135, { line: 1.5 }); { const [a, b] = q.P(.34), s = p.pick([-1, 1]); cut(a, b, PI / 2 - s * .7, .19, -s * .4); }
    const n = p.n(5, 8), H = []; for (let k = 0; k < n; k++) { const t = .5 + .5 * k / (n - 1), s = k % 2 ? 1 : -1, [a, b] = q.P(t), top = k === n - 1, l = top ? 0 : p.u(.05, .085); H.push([a + s * l, b + (top ? .004 : .03), t, s, a, b]); }
    H.forEach(([x, y, t, s, a, b], k) => {
      if (k < n - 1) { p.ink([[a, b], [a + (x - a) * .6, b + .008], [x, y]], 1.7, { c: '#5c6a3c', lift: .2, gap: 0 }); p.leaf(a, b, s > 0 ? -.2 : PI + .2, .07, .015, p.pick(C), { form: 'ovate', bend: -s * .4 }); }
      if (t > .9 && k > n - 3 && p.odds(.7) || p.odds(.12)) { for (let i = 0; i < 7; i++) p.leaf(x, y, PI * (.05 + .9 * i / 6), .036, .0105, i % 2 ? '#93a860' : '#a9ba74', { form: 'ovate', rib: 0, w: .8 }); return; }
      const r = p.u(.082, .1); for (const i of [-.9, 0, .9]) p.leaf(x, y, PI * 1.5 + i, .032, .011, '#8ba35c', { form: 'ovate', rib: 0, w: .7 });
      daisy(p, x, y, r, { n: p.n(12, 16), rays: ['#f4cd3e', '#ebb92c', '#f9de6c'], droop: p.u(.05, .35), wide: .125, squash: p.u(.5, .85), w: .8, line: '#5c4410' }, () => { const o = ell(x, y + .004, .024, .018); p.dab(o, '#a98a2c', 1, .9); for (let i = 0; i < 14; i++) p.dab(ell(x + cos(i * 2.4) * sqrt(i / 14) * .019, y + .004 + sin(i * 2.4) * sqrt(i / 14) * .013, .0035, .003), i % 2 ? '#6a4c1c' : '#e0b43c', 1, 0); });
    });
  },
  blazingstar(p) {
    p.foot(GREEN, 9, .13, .2); const S = p.n(1, 3), H = p.u(.9, .99);
    for (let m = S - 1; m >= 0; m--) {
      const s = m % 2 ? 1 : -1, h = m ? H - p.u(.1, .22) * m : H, q = p.stem(m ? s * .045 : 0, m ? s * p.u(.14, .24) : p.j(.07), h, '#93a062', .0095), t0 = .47, open = p.u(.2, .6);
      for (let k = 0; k < 24; k++) { const t = .03 + k * .0185, [x, y] = q.P(t), i = k % 2 ? 1 : -1; p.leaf(x, y, PI / 2 - i * p.u(.5, .95), .2 * (1 - t * 1.45) + .02, .0052, p.pick(GREEN), { form: 'blade', bend: -i * p.u(.2, .9), rib: 0, w: .75, shade: 0 }); }
      const N = 26; for (let k = 0; k < N; k++) {                               // the wand opens from the top down
        const u = k / (N - 1), t = t0 + (1 - t0) * u, [x, y] = q.P(t), full = u > open, r = (full ? .031 : .02) * (1 - .35 * max(0, u - .8) / .2) * (.75 + .25 * min(1, u * 5));
        for (const i of [-1, 1, .15]) {
          const px = x + i * r * (full ? .62 : .75), py = y + p.j(.006);
          if (!full) { p.dab(ell(px, py, r * .42, r * .5, -i * .4), p.pick(['#a9a878', '#b88aa8', '#98a86c', '#a8709c']), .95, .65, '#4a2c44'); continue; }
          p.dab(ell(px, py, r * .5, r * .4), p.pick(['#b06ac0', '#9c58b0', '#c484d0']), .85, .3, '#4a1c58', .5);
          for (let j = 0; j < 7; j++) { const a = (i < -.5 ? PI : i > .5 ? 0 : PI / 2) + p.j(1.35); p.flick(px, py, a, r * p.u(.65, 1.05), p.pick(['#c06cc8', '#a452b4', '#d79ae0', '#7c3a90']), p.u(.7, 1.3), .9, p.j(.9)); }
        }
      }
    }
  },
  bigbluestem(p) {
    p.mist(0, .015, .24, .05, '#93a062', .5); blades(p, 20, ['#86a878', '#7a9c6c', '#98ac70', '#a98a70'], { spread: .1, lo: .3, hi: .62, w: .009, droop: 1.4 });
    const S = p.n(4, 7); for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, h = p.u(.76, .92) - abs(f) * .12, q = p.stem(f * .12, f * .5 + p.j(.05), h, p.pick(['#a8745c', '#9a8060', '#8f7a78']), .0058, { line: 1.2, pow: 1.8 }), [x, y] = q.P(1), d = q.A(1);
      for (const t of [.3, .5, .68]) { const [a, b] = q.P(t), s = p.pick([-1, 1]); p.dab(ell(a, b, .0068, .005), '#7a4a4a', 1, .5); p.leaf(a, b, PI / 2 - s * .4, p.u(.16, .26) * (1.2 - t), .0065, p.pick(['#8ba676', '#a99a6c', '#b0806a']), { form: 'blade', bend: -s * p.u(.8, 2), rib: .4, w: .8 }); }
      const n = p.pick([3, 3, 3, 4, 2]); for (let k = 0; k < n; k++) {         // the turkey's foot
        const a = d + (k - (n - 1) / 2) * p.u(.36, .5), l = p.u(.105, .145), bx = x + cos(a) * .008, by = y + sin(a) * .008, bend = (k - (n - 1) / 2) * -.25, pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [bx + cos(a + bend * t) * l * t, by + sin(a + bend * t) * l * t]; });
        p.ink(pts, 1.6, { c: '#6a3444', lift: .4, gap: 0 }); pts.slice(1).forEach(([u, v], i) => { for (const s of [-1, 1]) { p.leaf(u - cos(a) * .012, v - sin(a) * .012, a + s * .36, .026, .0046, p.pick(['#a05a68', '#8a4a5e', '#b87a78', '#7c5068']), { rib: 0, w: .55, shade: 0, clear: false }); if (p.odds(.45)) p.dab(ell(u + s * .008, v - .006, .0022, .0045), '#e8b04a', 1, .25); } });
      }
    }
  },
};

// ---- September to November ----
const plume = (p, q, t0, C, { reach = .2, n = 12, side = 1, dry = false } = {}) => {     // a goldenrod's top: branches that arch and carry their flowers on the upper side
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1), t = t0 + (1 - t0) * u, [x, y] = q.P(t), s = u > .93 ? side : k % 2 ? 1 : -1, l = reach * (1 - u) ** .75 * p.u(.82, 1.12) + .035, up = u > .93 ? 1.1 : .75, pts = Array.from({ length: 6 }, (_, i) => { const v = i / 5; return [x + s * l * v, y + l * up * (v - .82 * v * v)]; });
    if (!dry) { const w = [...pts.map(([a, b], i) => [a, b + .012 + .012 * sin(i / 5 * PI)]), ...pts.slice().reverse().map(([a, b]) => [a, b - .006])]; p.tint(smooth(w), w, C[0], .6); }
    p.ink(pts, .9, { c: dry ? '#6a5238' : '#6c7238', gap: 0 });
    const m = round(l * 95) + 3; for (let i = 0; i < m; i++) { const v = (i + .8) / m, j = v * 5, a = min(4, Math.floor(j)), f = j - a, bx = pts[a][0] + (pts[a + 1][0] - pts[a][0]) * f, by = pts[a][1] + (pts[a + 1][1] - pts[a][1]) * f, r = .0098 * (1.1 - .45 * v), h = p.u(.004, .014); if (dry) { for (let z = 0; z < 4; z++) p.flick(bx, by, PI / 2 + p.j(1.3), .017, p.pick(C), .8, .9); p.dab(ell(bx, by + .004, .0045, .0045), C[1], .8, .4); } else { p.dab(ell(bx, by + h, r, r * .95), p.pick(C), .95, .42, '#6a4c10', .55); if (i % 2) for (let z = -1; z < 2; z++) p.flick(bx, by + h + r * .4, PI / 2 + z * .7, r * .95, '#c98e18', .55, .8); } }
  }
};
const FALL = {
  goldenrod(p) {
    p.foot(GREEN, 8, .14, .17); const C = ['#7f9c56', '#8ea65e', '#6f8f50', '#a0ab62'], S = p.n(1, 3), H = p.u(.88, .98);
    for (let m = S - 1; m >= 0; m--) {
      const s = m % 2 ? 1 : -1, h = m ? H - p.u(.12, .24) * m : H, lean = m ? s * p.u(.14, .22) : p.j(.09), q = p.stem(m ? s * .04 : 0, lean, h, '#94934f', .0098), t0 = p.u(.6, .68);
      for (let k = 0; k < 20; k++) { const t = .05 + k * (t0 - .02) / 20, [x, y] = q.P(t), i = k % 2 ? 1 : -1, l = .155 * sin(PI * (.25 + .6 * t / t0)) * (m ? .8 : 1); p.leaf(x, y, PI / 2 - i * p.u(.75, 1.15), l, l * .1, t < .15 && p.odds(.6) ? '#b89a5a' : p.pick(C), { bend: -i * p.u(.2, .8), rib: .55, w: .85 }); }
      const bud = p.odds(.14); plume(p, q, t0, bud ? ['#c9c45c', '#b3b458', '#d9d078'] : ['#efc43a', '#e2a924', '#f7d968', '#d6981c'], { reach: p.u(.15, .2) * (m ? .72 : 1), n: m ? 11 : 15, side: lean >= 0 ? 1 : -1 });
    }
  },
  aster(p) {
    p.foot(GREEN, 7, .14, .17); const C = ['#7c9a5c', '#8ba464', '#6d8d56'], S = p.n(2, 3), H = p.u(.84, .93), heads = [], K = p.pick([['#9a72c8', '#845cb6', '#ae8cd6'], ['#8a5fbe', '#7550ac', '#a27cd0'], ['#b878bc', '#a463ae', '#cc98cc']]);
    for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, h = H - abs(f) * p.u(.05, .25), q = p.stem(f * .07, f * .36 + p.j(.04), h, '#8f8456', .0095);
      for (let k = 0; k < 15; k++) { const t = .06 + k * .042, [x, y] = q.P(t), i = k % 2 ? 1 : -1; p.leaf(x, y, PI / 2 - i * p.u(.6, 1), .115 - t * .06, .0125, t < .16 ? '#b89a5e' : p.pick(C), { form: 'lance', bend: -i * p.u(.1, .7), rib: .5, w: .85 }); }
      heads.push([...q.P(1), 1]); const B = p.n(4, 6); for (let k = 0; k < B; k++) { const t = .52 + .4 * k / B, [x, y] = q.P(t), i = (k + m) % 2 ? 1 : -1, l = p.u(.1, .19) * (1.25 - t * .6), e = [x + i * l * .85, y + l * p.u(.7, 1.05)]; if (abs(e[0]) > .35) continue; p.ink([[x, y], [x + i * l * .5, y + l * .32], e], 1.3, { c: '#64603c', lift: .4 }); p.leaf(x + i * l * .5, y + l * .33, i > 0 ? .3 : PI - .3, .042, .0075, p.pick(C), { rib: 0, w: .7 }); heads.push([...e, 0]); }
    }
    heads.sort((a, b) => b[1] - a[1]).forEach(([x, y, top]) => {
      const bud = p.odds(top ? 0 : .22), r = p.u(.056, .07); for (let k = 0; k < 4; k++) p.leaf(x, y, -PI / 2 + (k - 1.5) * .6, .017, .005, '#7c9456', { rib: 0, w: .5, shade: 0 });
      if (bud) { for (let k = 0; k < 7; k++) p.leaf(x, y, PI / 2 + (k - 3) * .2, .032, .004, p.pick(K), { form: 'ray', rib: 0, w: .55, shade: 0 }); p.leaf(x, y - .008, PI / 2, .02, .009, '#8ba464', { form: 'ovate', rib: 0, w: .7 }); return; }
      const sq = p.u(.6, .95), n = p.n(24, 30); for (let k = 0; k < n; k++) { const a = ((k * 11) % n + p.j(.3)) / n * 2 * PI, l = r * p.u(.82, 1.08); p.leaf(x + cos(a) * r * .15, y + sin(a) * r * .15 * sq, atan2(sin(a) * sq, cos(a)), l * hypot(cos(a), sin(a) * sq), r * .072, p.pick(K), { form: 'ray', rib: 0, w: .55, shade: 0, line: '#36204e', la: .75, bend: p.j(.2), gap: 0 }); }
      p.dab(ell(x, y + .002, r * .27, r * .24 * (.4 + sq * .6)), '#e9ae2e', 1, .8); for (let k = 0; k < 11; k++) p.dab(ell(x + cos(k * 2.4) * sqrt(k / 11) * r * .22, y + .002 + sin(k * 2.4) * sqrt(k / 11) * r * .18, .0032, .003), k % 2 ? '#a8641c' : '#f9dc70', 1, 0);
    });
  },
  // little bluestem after frost, with the small white tufts that catch low sun
  copper(p) {
    p.mist(0, .015, .22, .05, '#b98650', .5); blades(p, p.n(26, 32), p.odds(.3) ? [...COPPER, '#a99a5c'] : COPPER, { spread: .095, lo: .32, hi: .7, w: .0085, droop: .9 });
    const S = p.n(7, 12); for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, h = p.u(.72, .98) - abs(f) * .16, q = p.stem(f * .1, f * .52 + p.j(.05), h, p.pick(COPPER), .0045, { line: 1, pow: 1.7 });
      for (let k = 0; k < 6; k++) { const t = .5 + k * .09, [x, y] = q.P(t), s = (k + m) % 2 ? 1 : -1, d = q.A(t) - s * .32, l = .062; p.ink([[x, y], [x + cos(d) * l * .5, y + sin(d) * l * .5], [x + cos(d - s * .2) * l, y + sin(d - s * .2) * l]], .95, { c: '#8a4a2c', gap: 0, lift: .5 }); for (let j = 1; j < 6; j++) { const u = j / 5 * l, a = x + cos(d) * u, b = y + sin(d) * u; p.flick(a, b, d - 1 * s, .02, '#fdf6e6', 1.35, .95, .3); p.flick(a, b, d + .9 * s, .013, '#b98a62', .5, .8); } }
    }
  },
  // common milkweed in October: split pods, seeds on their silk
  pods(p) {
    p.foot(TAN, 9, .14, .17); const S = p.n(1, 2); for (let m = S - 1; m >= 0; m--) {
      const s0 = p.pick([-1, 1]), q = p.stem(m ? s0 * .08 : 0, m ? s0 * .2 : p.j(.1), p.u(.82, .94) * (m ? .72 : 1), '#a98f68', .0135, { line: 1.5 });
      for (const t of [.22, .36, .5]) for (const s of [-1, 1]) { const [x, y] = q.P(t); if (p.odds(.55)) { p.flick(x, y, s > 0 ? .4 : PI - .4, .02, '#5a4632', 1.3); continue; } p.leaf(x, y, s > 0 ? -.3 : PI + .3, p.u(.1, .16), .022, p.pick(['#c9a45e', '#b08a50', '#d6bb78']), { form: 'blunt', bend: -s * p.u(.8, 1.6), veins: 2 }); }
      const n = m ? 2 : p.n(3, 5); for (let k = 0; k < n; k++) {
        const t = .98 - .13 * k, [x, y] = q.P(t), s = k % 2 ? s0 : -s0, open = !(k === n - 1 && p.odds(.5)), L = p.u(.15, .19), d = PI / 2 - s * p.u(.35, .75), bx = x + s * .035, by = y + .005, U = (a, b) => [bx + cos(d) * a * L - sin(d) * b * L * s, by + sin(d) * a * L + cos(d) * b * L * s];
        p.ink([[x, y], [x + s * .022, y - .014], [bx, by]], 2, { c: '#6a5238', gap: 0, lift: .2 });
        const hull = [U(0, 0), U(.16, -.13), U(.42, -.2), U(.72, -.13), U(1.06, .03), U(.8, .1), U(.45, .17), U(.14, .11)];
        if (!open) { p.form(hull, '#a7a07a', 1.2, {}); for (let i = 0; i < 12; i++) { const a = U(p.u(.15, .85), p.j(.1)); p.flick(...a, d - s * 1.4, .011, '#55472f', .8); } continue; }
        // open: the far lip, the silk pouring out, then the near half of the hull over it
        p.form([U(0, .02), U(.2, .17), U(.5, .27), U(.8, .19), U(1.05, .04), U(.6, .02)], '#d9c08c', 1, {});
        const g = p.g, [mx, my] = U(.55, .2); p.mist(mx, my, L * .45, L * .42, '#fffdf4', 1); p.mist(mx, my + .01, L * .32, L * .3, '#fffdf6', 1);
        for (let i = 0; i < 46; i++) { const a = U(p.u(.2, .92), p.u(.04, .16)), e = d + s * p.u(.2, 1.9), l = L * p.u(.25, .62); p.flick(...a, e, l, i % 4 ? '#fffdf6' : '#a89f8c', i % 4 ? 1.1 : .5, i % 4 ? .95 : .75, p.j(.7)); }
        for (let i = 0; i < 9; i++) { const u = .22 + (i % 5) * .15, v = .06 + (i > 4 ? .07 : 0), a = U(u, v); p.dab(ell(a[0], a[1], .0115, .0068, d + .3), i % 2 ? '#7a4a2c' : '#5f3820', 1, .6); }
        p.form([U(0, 0), U(.16, -.13), U(.42, -.2), U(.72, -.13), U(1.06, .03), U(.72, .02), U(.4, .03), U(.14, .05)], '#a89878', 1.25, {}); for (let i = 0; i < 12; i++) { const u = p.u(.14, .86), a = U(u, -.02 - .12 * sin(PI * u) * p.r()); p.flick(...a, d - s * 1.4, .01, '#4f4230', .75); }
      }
    }
    for (let k = p.n(1, 3); k--;) { const x = p.pick([-1, 1]) * p.u(.22, .34), y = p.u(.62, .95); p.dab(ell(x, y, .009, .0055, .6), '#6a4024', 1, .5); for (let i = 0; i < 13; i++) p.flick(x, y + .005, PI / 2 + (i - 6) * .16, .052, i % 3 ? '#cfc6b2' : '#8f8674', .5, .85, p.j(.3)); }   // a seed under way
  },
  // coneflower and bergamot, gone to seed
  seedhead(p) {
    p.foot(TAN, 9, .13, .17); const S = p.n(2, 4), mint = p.odds(.35), H = p.u(.86, .95), C = ['#a9834e', '#8f6c42', '#c09a60'];
    for (let m = S - 1; m >= 0; m--) {
      const f = S > 1 ? m / (S - 1) - .5 : 0, h = H - p.u(0, .26) * (m ? 1 : 0), q = p.stem(f * .08, f * .5 + p.j(.05), h, p.pick(['#a48558', '#94754c', '#b0966a']), .009), [x, y] = q.P(1);
      for (const t of [.2, .36, .52]) { const [a, b] = q.P(t), s = (m + round(t * 6)) % 2 ? 1 : -1; if (p.odds(.3)) continue; p.leaf(a, b, s > 0 ? .3 : PI - .3, p.u(.08, .14), .013, p.pick(C), { bend: -s * p.u(1.4, 2.6), rib: .5 }); }
      if (mint) { const ball = (a, b, r) => { for (let i = 0; i < 5; i++) p.leaf(a, b - r * .3, -PI / 2 + (i - 2) * .6, r * .9, r * .16, p.pick(C), { bend: (i - 2) * .3, rib: 0, w: .7 }); p.mist(a, b, r * 1.2, r * 1.1, '#8a6a4c', .7); for (let i = 34; i--;) { const v = sqrt(i / 34) * r, z = i * 2.4, u = a + cos(z) * v, w = b + sin(z) * v * .92; p.dab(ell(u, w, r * .155, r * .19, z), i % 3 ? '#94714c' : '#b89468', 1, .6); p.dab(ell(u, w, r * .065, r * .08), '#33241a', .95, 0); } }; ball(x, y, .046); if (p.odds(.6)) { const s = f < 0 ? -1 : 1, [a, b] = q.P(.7), e = [a + s * .09, b + .13]; p.ink([[a, b], [a + s * .06, b + .05], e], 1.5, { c: '#6a5236' }); ball(...e, .034); } continue; }
      for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1; if (p.odds(.4)) p.leaf(x + s * .02, y - .012, -PI / 2 + s * p.u(.2, .9), p.u(.04, .075), .006, '#b99a72', { bend: s * p.j(.8), rib: 0, w: .7 }); }
      const r = p.u(.042, .054), W = m === 0 && p.odds(.4); cone(p, x, y + .014, r, r * .98, '#55382a', '#a87a4c', W ? 26 : 62); if (W) for (let k = 0; k < 5; k++) p.dab(ell(x + p.j(r * .7), y + .03 + p.j(r * .4), .007, .006), '#cdb18a', .9, .4);   // goldfinches have been at it
    }
  },
  // goldenrod and aster stalks, gray-brown, some snapped
  stalks(p) {
    p.foot(TAN, 11, .16, .2); const S = p.n(3, 5), C = ['#a48a62', '#8d7450', '#b8a27a']; for (let m = 0; m < S; m++) {
      const f = m / (S - 1) - .5, snap = m !== S >> 1 && p.odds(.3), h = p.u(.72, .97) - abs(f) * .16, q = p.stem(f * .12, f * .46 + p.j(.06), snap ? h * .56 : h, p.pick(C), .0085), [x, y] = q.P(1), kind = m % 2;
      for (let k = 0; k < 6; k++) { const t = .15 + k * .085, [a, b] = q.P(t), s = k % 2 ? 1 : -1; if (p.odds(.45)) continue; p.leaf(a, b, s > 0 ? .1 : PI - .1, p.u(.05, .1), .0065, p.pick(['#b08f5c', '#96764a', '#8a6a4a']), { bend: -s * p.u(1.4, 3), rib: 0, w: .8 }); }
      if (snap) { const s = f < 0 ? -1 : 1, e = [x + s * .13, y - .06], z = [x + s * .19, y - .24]; p.ink([[x, y], [x + s * .05, y + .008], e, z], 2, { c: '#6a5438', gap: 0, lift: .5 }); for (let k = 0; k < 9; k++) p.flick(z[0] - s * .004 * k, z[1] + k * .012, -PI / 2 + p.j(1.1), .03, '#c9b48c', 1, .9, p.j(.6)); continue; }
      if (kind) { plume(p, q, .68, ['#d8c8a4', '#bda67c', '#efe4c8', '#a08a64'], { reach: .13, n: 10, side: f < 0 ? -1 : 1, dry: true }); continue; }
      for (let k = 0; k < 6; k++) { const t = .6 + k * .08, [a, b] = q.P(min(1, t)), s = k % 2 ? 1 : -1, l = k === 5 ? 0 : p.u(.07, .13) * (1.35 - t * .7), e = [a + s * l * .8, b + l]; if (l) p.ink([[a, b], [a + s * l * .5, b + l * .4], e], 1.2, { c: '#6a5438' }); p.dab(ell(...e, .008, .007), '#a08458', 1, .7); for (let i = 0; i < 12; i++) p.flick(...e, i / 12 * 6.28 + p.j(.2), p.u(.015, .024), i % 3 ? '#cdb994' : '#7a6240', .8, .9); }
    }
  },
};

// ---- what roots the rest: low, wide clumps for the feet of stems; green 1 is June, 0 is November ----
function clump(p, green) {
  const c = mix('#c0935a', '#93a65e', green); p.mist(0, .03, .41, .1, c, .62); p.mist(p.j(.12), .02, .25, .07, mix(c, '#5a4630', .35), .4);
  for (let k = 0; k < 46; k++) {
    const f = k / 46, x = ((k * .618) % 1 - .5) * .64, d = PI / 2 - x * 1.9 + p.j(.5), s = cos(d) >= 0 ? -1 : 1, live = p.r() < green * .92 + .02;
    p.leaf(x, -.008 + (1 - f) * .03, d, p.u(.16, .46) * (1 - 1.1 * abs(x)), .0078, p.pick(live ? GREEN : green > .5 ? TAN : [...TAN, '#b9753f', '#a96a40', '#cf9458']), { form: 'blade', bend: s * p.u(.2, 1.5), rib: 0, w: .6 + .35 * f, shade: f > .6 ? .14 : 0, a: .66 + .18 * f, clear: f > .5 });
  }
}
const LOW = { tuft: (p) => clump(p, .95), drytuft: (p) => clump(p, 0) };

const PLANTS = { ...SPRING_, ...MAY, ...JULY, ...FALL, ...LOW };
/** Height beside each other. Low plants get a wider nib when drawn, so that the pen looks the same all over the meadow. */
const TALL = {
  straw: .42, shoots: .34, violet: .36, grass: .52, shootingstar: .5, alexanders: .64, phlox: .55, lupine: .64, spiderwort: .68, palecone: .86, milkweed: .98,
  coneflower: .9, bergamot: .92, susan: .66, compass: 1.25, blazingstar: 1.02, bigbluestem: 1.22, goldenrod: 1.04, aster: .88,
  copper: .8, pods: .92, seedhead: .84, stalks: .86, tuft: .42, drytuft: .42, bluestem: .84, snowcap: .82, twigs: 1.05,
};

// Twelve places in the meadow, each with its own year: [from this day, this kind]. No two change on the same day, so a scrub through the
// year turns one plant in twelve at a time. First flowers are dated from Pleasant Valley Conservancy (Dane County, WI) records, with
// durations checked against Illinois Wildflowers. The first three places are the grass, which stays the most common thing.
const YEAR = [
  [[60, 'straw'], [97, 'shoots'], [123, 'grass'], [272, 'copper'], [345, 'bluestem']],
  [[60, 'straw'], [84, 'shoots'], [117, 'grass'], [265, 'copper'], [353, 'bluestem']],
  [[60, 'straw'], [91, 'shoots'], [129, 'grass'], [215, 'bigbluestem'], [283, 'copper'], [361, 'bluestem']],
  [[60, 'straw'], [75, 'shoots'], [106, 'violet'], [127, 'shootingstar'], [154, 'palecone'], [196, 'coneflower'], [234, 'goldenrod'], [277, 'pods'], [330, 'stalks']],
  [[60, 'seedhead'], [88, 'shoots'], [112, 'violet'], [135, 'alexanders'], [165, 'milkweed'], [206, 'blazingstar'], [246, 'goldenrod'], [290, 'stalks'], [348, 'snowcap']],
  [[60, 'straw'], [100, 'shoots'], [132, 'phlox'], [158, 'spiderwort'], [189, 'bergamot'], [237, 'goldenrod'], [280, 'pods'], [341, 'snowcap']],
  [[60, 'seedhead'], [109, 'violet'], [141, 'lupine'], [168, 'milkweed'], [198, 'compass'], [243, 'aster'], [284, 'seedhead'], [350, 'snowcap']],
  [[60, 'stalks'], [103, 'shoots'], [138, 'shootingstar'], [160, 'palecone'], [192, 'coneflower'], [221, 'blazingstar'], [250, 'aster'], [288, 'stalks']],
  [[60, 'drytuft'], [94, 'tuft'], [270, 'drytuft']],
  [[60, 'straw'], [115, 'alexanders'], [151, 'spiderwort'], [180, 'susan'], [231, 'bigbluestem'], [287, 'seedhead'], [356, 'twigs']],
  [[60, 'seedhead'], [120, 'grass'], [147, 'phlox'], [172, 'milkweed'], [203, 'bergamot'], [255, 'aster'], [292, 'copper'], [346, 'bluestem']],
  [[60, 'stalks'], [118, 'grass'], [186, 'susan'], [226, 'goldenrod'], [275, 'copper'], [347, 'bluestem']],
];
/** What grows on a day (60 to 424: past 365 is the next January and February), one kind for each of the twelve places. */
const GROWS = (d) => YEAR.map((y) => { let k = y[0][1]; for (const [from, kind] of y) if (d >= from) k = kind; return k; });
function drawPlant(kind, seed) {
  const far = typeof WINTER_PLANTS === 'object' && !PLANTS[kind] ? WINTER_PLANTS[kind] : null;               // winter's own plants live in winter.js
  if (far) { const p = new Pen(BOX, 560, true, seed, .42); far(p); return p; }
  const p = new Brush(seed, .42 * Math.min(1.7, 1 / Math.sqrt(TALL[kind]))); PLANTS[kind](p);
  const g = p.g, f = g.createLinearGradient(BOX.x, 0, BOX.x + BOX.w, 0); for (const [at, a] of [[0, 0], [.05, 1], [.95, 1], [1, 0]]) f.addColorStop(at, `rgba(0,0,0,${a})`); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h); g.globalCompositeOperation = 'source-over'; // a leaf that reaches the paper's edge fades, not stops
  return p;
}
const drawTuft = (seed, d) => drawPlant(d < 94 || d >= 270 ? 'drytuft' : 'tuft', seed);
return { PLANTS, TALL, GROWS, drawPlant, drawTuft };
})();
