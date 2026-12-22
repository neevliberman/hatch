// The drawing kit: turns one line of CAST (species.js) into pen drawings on canvas.
//
// Every insect is two pictures, the body and one wing side (the page mirrors it), so the page can hinge and flap them.
// Every picture is drawn twice from the same strokes: once in ink with watercolour, once in pencil. The painter `Pen`
// hides that difference: shapes only ever ask it to `wash` an area and `line` an edge.
//
// Units: 1 = the length of one wing (winged) or half the body (others); x runs out from the body, y runs to the head.

const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296); };
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
const mix = (a, b, t) => '#' + hex(a).map((v, k) => Math.round(v + (hex(b)[k] - v) * t).toString(16).padStart(2, '0')).join('');
const dark = (c) => { const [r, g, b] = hex(c); return 1 - (0.3 * r + 0.59 * g + 0.11 * b) / 255; };

/** A closed or open smooth path through points (Catmull-Rom to Bézier). */
function smooth(pts, closed = true, k = 6) {
  const p = new Path2D(), n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  p.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / k, b[1] + (c[1] - a[1]) / k, c[0] - (d[0] - b[0]) / k, c[1] - (d[1] - b[1]) / k, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}
const ell = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
const seg = (...pts) => smooth(pts, false);

class Pen {
  constructor(box, px, ink, seed, nib = 1) {
    this.nib = nib; this.box = box; this.ink = ink; this.r = rng(seed);
    this.s = px / Math.max(box.w, box.h);
    const c = this.canvas = document.createElement('canvas');
    c.width = Math.ceil(box.w * this.s); c.height = Math.ceil(box.h * this.s);
    const g = this.g = c.getContext('2d');
    g.setTransform(this.s, 0, 0, -this.s, -box.x * this.s, (box.y + box.h) * this.s);
    g.lineCap = g.lineJoin = 'round';
  }
  j(a) { return (this.r() - .5) * 2 * a; }
  clip(path, fn) { this.g.save(); this.g.clip(path); fn(); this.g.restore(); }
  /** Colour an area: a pooled, uneven wash in ink; hatching, heavier for darker colours, in pencil. */
  wash(path, colour, a = 1) {
    const g = this.g, b = this.box;
    if (this.ink) {
      g.save(); g.clip(path);
      g.fillStyle = rgba(colour, .86 * a); g.fillRect(b.x, b.y, b.w, b.h);
      for (let k = 0; k < 9; k++) {                                       // pigment pools and thin places
        const x = b.x + this.r() * b.w, y = b.y + this.r() * b.h, r = (.12 + this.r() * .3) * Math.max(b.w, b.h) * .6;
        const f = g.createRadialGradient(x, y, 0, x, y, r), light = k % 2;
        const c = light ? mix(colour, '#fffaf0', .5) : mix(colour, '#1b1420', .32);
        f.addColorStop(0, rgba(c, (light ? .5 : .34) * a)); f.addColorStop(.75, rgba(c, .16 * a)); f.addColorStop(1, rgba(c, 0));
        g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      g.strokeStyle = rgba(mix(colour, '#1b1420', .4), .5 * a); g.lineWidth = .035 * this.nib; g.stroke(path); // the dried edge
      g.restore();
    } else {
      const d = dark(colour) * a, gap = .075 - .045 * d;
      if (d < .12) return;
      g.save(); g.clip(path); g.strokeStyle = `rgba(74,70,74,${.16 + .42 * d})`; g.lineWidth = .009;
      const tilt = .75, span = b.w + b.h;
      for (let o = -span; o < span; o += gap) {
        g.beginPath(); g.moveTo(b.x + o + this.j(.01), b.y); g.lineTo(b.x + o + b.h * tilt + this.j(.02), b.y + b.h); g.stroke();
      }
      g.restore();
    }
  }
  /** An edge: a firm pen line that thickens and thins, or two light passes of pencil that do not quite agree. */
  line(path, w = 1, colour = '#1d1a1e', a = 1) {
    const g = this.g;
    if (this.ink) {
      g.strokeStyle = rgba(colour, .92 * a); g.lineWidth = .0095 * w * this.nib; g.stroke(path);
      g.save(); g.translate(.006, -.007); g.strokeStyle = rgba(colour, .5 * a); g.lineWidth = .0065 * w * this.nib; g.stroke(path); g.restore();
    } else {
      for (let k = 0; k < 2; k++) {
        g.save(); g.translate(this.j(.009), this.j(.009)); g.rotate(this.j(.008));
        g.strokeStyle = `rgba(66,62,68,${(.62 - .22 * k) * a})`; g.lineWidth = .0095 * Math.min(1.6, w); g.stroke(path); g.restore();
      }
    }
  }
  hairs(x, y, rx, ry, n, colour, len = .06) {
    const g = this.g;
    for (let k = 0; k < n; k++) {
      const t = this.r() * 6.283, m = .55 + this.r() * .5, px = x + Math.cos(t) * rx * m, py = y + Math.sin(t) * ry * m;
      const l = len * (.6 + this.r() * .7);
      g.strokeStyle = this.ink ? rgba(k % 3 ? colour : mix(colour, '#1b1420', .5), .8) : 'rgba(70,66,70,.42)'; g.lineWidth = .009 * this.nib;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(t) * l + this.j(.015), py + Math.sin(t) * l - l * .35); g.stroke();
    }
  }
}

// ---- wings of butterflies and moths: outline points of the right side, root near (0, 0) ----
const WINGS = {
  brush: { F: [[.02, .05], [.34, .36], [.7, .62], [.92, .72], [1, .64], [.94, .42], [.85, .16], [.7, -.03], [.34, -.05]], H: [[.02, .03], [.32, 0], [.62, -.02], [.76, -.15], [.8, -.34], [.7, -.54], [.5, -.66], [.27, -.63], [.1, -.44], [.02, -.18]] },
  round: { F: [[.02, .05], [.32, .38], [.66, .6], [.88, .64], [.97, .52], [.94, .28], [.82, .06], [.64, -.06], [.3, -.05]], H: [[.02, .03], [.32, .01], [.62, -.04], [.76, -.18], [.77, -.38], [.64, -.56], [.44, -.63], [.22, -.58], [.07, -.38], [.02, -.16]] },
  blue: { F: [[.02, .05], [.34, .4], [.7, .62], [.94, .64], [.98, .54], [.9, .26], [.76, .02], [.58, -.06], [.28, -.05]], H: [[.02, .03], [.32, .01], [.6, -.04], [.74, -.2], [.73, -.4], [.6, -.57], [.4, -.63], [.2, -.57], [.06, -.36], [.02, -.16]] },
  hair: { F: [[.02, .05], [.34, .4], [.7, .62], [.95, .66], [.98, .54], [.88, .24], [.74, .0], [.56, -.06], [.28, -.05]], H: [[.02, .03], [.32, .01], [.58, -.05], [.7, -.22], [.66, -.42], [.52, -.56], [.42, -.62], [.4, -.82], [.36, -.64], [.2, -.6], [.06, -.38]] },
  ragged: { F: [[.02, .05], [.34, .38], [.66, .6], [.9, .72], [.96, .6], [.84, .42], [.8, .3], [.9, .16], [.84, .06], [.68, -.04], [.32, -.05]], H: [[.02, .03], [.32, 0], [.6, -.02], [.74, -.12], [.7, -.26], [.82, -.4], [.7, -.48], [.56, -.62], [.46, -.58], [.26, -.66], [.1, -.44], [.02, -.18]] },
  tail: { F: [[.02, .06], [.3, .38], [.66, .7], [.92, .86], [1, .8], [.93, .5], [.8, .18], [.62, -.06], [.3, -.05]], H: [[.02, .03], [.3, .0], [.56, -.06], [.68, -.22], [.68, -.42], [.6, -.56], [.52, -.66], [.54, -.88], [.47, -.95], [.42, -.86], [.4, -.7], [.24, -.68], [.1, -.5], [.02, -.2]] },
  longtail: { F: [[.02, .06], [.32, .42], [.68, .74], [.94, .86], [.98, .76], [.86, .42], [.7, .1], [.52, -.06], [.26, -.05]], H: [[.02, .03], [.28, .0], [.46, -.08], [.52, -.26], [.5, -.46], [.47, -.62], [.5, -.92], [.47, -1.14], [.42, -1.12], [.4, -.84], [.34, -.66], [.18, -.62], [.06, -.42]] },
  skip: { F: [[.02, .07], [.36, .4], [.74, .66], [.96, .72], [.98, .6], [.84, .3], [.66, .02], [.46, -.05], [.2, -.05]], H: [[.02, .04], [.3, .0], [.56, -.08], [.68, -.26], [.62, -.46], [.46, -.58], [.32, -.62], [.16, -.54], [.05, -.32]] },
  luna: { F: [[.02, .08], [.32, .44], [.62, .62], [.92, .66], [1, .56], [.9, .4], [.82, .14], [.6, -.02], [.28, -.06]], H: [[.02, .03], [.3, .0], [.58, -.06], [.7, -.22], [.66, -.42], [.52, -.62], [.42, -.86], [.4, -1.12], [.5, -1.36], [.44, -1.46], [.32, -1.36], [.26, -1.08], [.28, -.78], [.2, -.56], [.05, -.34]] },
  silk: { F: [[.02, .07], [.3, .4], [.62, .62], [.9, .72], [1, .62], [.95, .4], [.88, .14], [.68, -.04], [.3, -.06]], H: [[.02, .03], [.32, .0], [.6, -.04], [.74, -.2], [.74, -.42], [.6, -.6], [.38, -.66], [.18, -.56], [.05, -.32]] },
  hawk: { F: [[.02, .1], [.34, .34], [.7, .52], [.98, .58], [.96, .46], [.74, .2], [.52, .02], [.36, -.08], [.12, -.06]], H: [[.03, .02], [.24, .0], [.46, -.06], [.54, -.18], [.46, -.3], [.3, -.36], [.14, -.32], [.04, -.18]] },
  tri: { F: [[.02, .08], [.36, .32], [.76, .48], [.98, .48], [.98, .36], [.88, .1], [.68, -.1], [.36, -.08]], H: [[.03, .02], [.28, -.02], [.54, -.08], [.66, -.24], [.62, -.42], [.44, -.54], [.22, -.5], [.06, -.28]] },
  geo: { F: [[.02, .07], [.34, .38], [.7, .58], [.95, .6], [.96, .46], [.9, .22], [.76, -.02], [.36, -.06]], H: [[.02, .02], [.32, .0], [.6, -.06], [.76, -.22], [.76, -.36], [.6, -.52], [.42, -.62], [.2, -.54], [.05, -.32]] },
};
const box = (pts, pad = .05) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y }; };
/** The outline shrunk towards its root: t = 1 is the edge itself. */
const inset = (pts, t, r = [.04, 0]) => pts.map(([x, y]) => [r[0] + (x - r[0]) * t, r[1] + (y - r[1]) * t]);

function mark(p, shape, pts, m, sp) {
  const [, what, c, a, b, d, e] = m, F = pts === shape.F, out = smooth(pts), INK = '#1d1a1e';
  const free = pts.slice(F ? 3 : 2, F ? 8 : 10);                        // the outer margin's points
  p.clip(out, () => {
    if (what === 'border') { const r = new Path2D(); r.rect(-2, -3, 6, 6); r.addPath(smooth(inset(pts, 1 - a))); p.g.save(); p.g.clip(r, 'evenodd'); p.wash(out, c); p.g.restore(); }
    if (what === 'tip') p.wash(smooth([[a, 1], [1.2, 1], [1.2, .1], [a + .22, .16], [a + .1, .4], [a - .02, .62]]), c);
    if (what === 'band') p.wash(smooth([[a - .12, .62], [a + b - .06, .66], [a + b + .12, .3], [a + b + .2, -.02], [a + .14, -.06], [a + .04, .26]]), c);
    if (what === 'lead') p.line(seg(...pts.slice(0, F ? 4 : 3)), a, c);
    if (what === 'stripes') for (let k = 0; k < a; k++) {
      const x = .16 + (k + .4) * (F ? .74 : .36) / a, w = .034 - .012 * (k / a);
      p.wash(F ? smooth([[x + .1, 1], [x + .1 + w * 1.6, 1], [x + w * 1.4, .3 - k * .05], [x + .01, .1 + k * .06]]) : smooth([[x + .1, .05], [x + .1 + w, .05], [x + w - .06, -.56], [x - .07, -.5]]), c);
    }
    if (what === 'blue') for (let k = 0; k < 5; k++) p.wash(ell(.2 + k * .1, -.54 + Math.abs(k - 1.4) * .055, .045, .055), c, .9);
    if (what === 'wash') { const f = p.g.createRadialGradient(a, b, 0, a, b, d); f.addColorStop(0, rgba(c, .9)); f.addColorStop(.6, rgba(c, .55)); f.addColorStop(1, rgba(c, 0)); if (p.ink) { p.g.fillStyle = f; p.g.fill(out); } else p.wash(ell(a, b, d * .7, d * .7), c, .7); }
    if (what === 'arc') { const q = inset(pts, a), r = inset(pts, a - (b || .02)); p.g.save(); const ring = smooth(q); ring.addPath(smooth(r)); p.g.clip(ring, 'evenodd'); p.wash(ring, c); p.g.restore(); if (b > .03) p.line(smooth(q), .5, INK, .5); }
    if (what === 'zig') { const q = inset(pts, a).flatMap(([x, y], k, all) => { const [x2, y2] = all[(k + 1) % all.length]; return [0, .33, .66].map((t, n) => [x + (x2 - x) * t + ((n + k) % 2 ? .022 : -.012), y + (y2 - y) * t + ((n + k) % 2 ? -.01 : .016)]); }); p.line(smooth(q), 1.7, c, .85); }
    if (what === 'rimline') p.line(smooth(inset(pts, .955)), 2.2, c, .9);
    if (what === 'patch') { p.wash(ell(a, b, d, e, F ? .7 : -.3), c); p.line(ell(a, b, d, e, F ? .7 : -.3), .5, INK, .5); }
    if (what === 'ray') p.wash(smooth([[.12, 0], [.98, .53], [.98, .57], [.1, .06]]), c);
    if (what === 'eye') { const [, , x, y, r, outer, inner] = m; p.wash(ell(x, y, r, r), outer, 1.1); p.wash(ell(x, y, r * .58, r * .58), inner, 1.1); p.line(ell(x, y, r, r), .9); if (p.ink) { p.g.fillStyle = 'rgba(255,252,244,.9)'; p.g.fill(ell(x - r * .2, y + r * .24, r * .16, r * .16)); } }
    if (what === 'dots') for (const [x, y, r] of a) { p.wash(ell(x, y, r, r * .85, .5), c); p.line(ell(x, y, r, r * .85, .5), .45, INK, .5); }
    if (what === 'rim') for (let row = 0; row < Math.max(1, a); row++) for (let k = 0; k < free.length - 1; k++) for (const t of [.25, .75]) {
      const s = 1 - (b ?? .055) - row * .045, x = free[k][0] + (free[k + 1][0] - free[k][0]) * t, y = free[k][1] + (free[k + 1][1] - free[k][1]) * t;
      if (!F && y < -.74) continue;
      const r = (a ? .021 : .015) - row * .005; p.wash(ell(.04 + (x - .04) * s, y * s, r, r), c, 1.1);
    }
    if (what === 'spotrow') for (let k = 0; k < free.length - 1; k++) for (const t of [.3, .8]) { const x = free[k][0] + (free[k + 1][0] - free[k][0]) * t, y = free[k][1] + (free[k + 1][1] - free[k][1]) * t; if (!F && y < -.72) continue; const r = .02 * (b || 1); p.wash(ell(.04 + (x - .04) * a, y * a, r, r), c, 1.1); }
    if (what === 'net') { for (const t of [.34, .48, .6]) { const q = inset(pts, t); for (let k = F ? 2 : 1; k < q.length - 1; k++) p.line(seg([q[k][0], q[k][1]], [(q[k][0] + q[k + 1][0]) / 2 + p.j(.03), (q[k][1] + q[k + 1][1]) / 2 + p.j(.03)], q[k + 1]), 1.9 * a, c, .85); } }
    if (what === 'speck') for (let k = 0; k < a * (F ? 1 : .7); k++) { const x = .14 + p.r() * .8, y = F ? -.04 + p.r() * .62 : -.58 + p.r() * .5, r = .01 + p.r() * .011; p.wash(ell(x, y, r, r * .8), c, 1.1); }
    if (what === 'rings') for (let k = 0; k < a; k++) { const x = .14 + ((k * .618) % 1) * .8, y = -.06 + ((k * .7549 + .3) % 1) * .54, r = .02 + p.r() * .016; if (b) p.wash(ell(x, y, r * 1.3, r), b); p.line(ell(x, y, r, r * .85), 2, c); }
    if (what === 'veins') veins(p, pts, F, a, c);
  });
}
function veins(p, pts, F, w, c = '#1d1a1e') {
  const cell = F ? [.44, .24] : [.36, -.22], n = pts.length;
  const lo = F ? 2 : 2, hi = F ? n - 1 : n - 1;
  p.line(seg([.03, .03], [cell[0] * .5, cell[1] * .55 + (F ? .05 : .03)], cell), w * .8, c, .8);
  p.line(seg([.03, .01], [cell[0] * .5, cell[1] * .42 - (F ? .03 : .05)], [cell[0] * .92, cell[1] * .7 - .02]), w * .8, c, .8);
  for (let k = lo; k < hi; k++) {
    const [x, y] = pts[k], s = k - lo, m = hi - lo - 1, t = m ? s / m : 0;
    const from = [cell[0] * (1 - t * .3), cell[1] * (1 - t * .5)];
    if (!F && k === hi - 1) from.splice(0, 2, .06, -.04);
    p.line(seg(from, [(from[0] + x) / 2 + p.j(.012), (from[1] + y) / 2 + (F ? .015 : -.01)], [x, y]), w * .7, c, .75);
  }
}
function wingPair(sp, ink) {
  const shape = WINGS[sp.w], p = new Pen(box([...shape.F, ...shape.H], .05), 420, ink, sp.i + 7);
  for (const part of ['H', 'F']) {
    const pts = shape[part], out = smooth(pts), base = part === 'H' && sp.h ? sp.h : sp.f;
    if (part === 'F') { p.g.save(); p.g.globalCompositeOperation = 'destination-out'; p.g.fillStyle = '#000'; if (!sp.clear) p.g.fill(out); p.g.restore(); }
    p.wash(out, base, sp.clear ? .28 : 1);
    const mine = (m) => m[0] === part || m[0] === 'A';
    const line = (m) => m[1] === 'rim' || m[1] === 'dots';
    for (const m of sp.marks.filter((m) => mine(m) && !line(m))) mark(p, shape, pts, m, sp);
    if (sp.edge) mark(p, shape, pts, [part, 'border', sp.edge, sp.ew], sp);
    p.clip(out, () => veins(p, pts, part === 'F', sp.vein || .85, dark(base) > .72 ? (ink ? '#0d0b10' : '#1d1a1e') : '#1d1a1e'));
    for (const m of sp.marks.filter((m) => mine(m) && line(m))) mark(p, shape, pts, m, sp);
    p.line(out, 1.25);
    if (part === 'F') p.line(seg(...pts.slice(0, 4)), 2);
  }
  return p;
}
function wingBody(sp, ink) {
  const kind = sp.body || (sp.w === 'skip' ? 'skip' : 'bfly'), fat = { bfly: 1, skip: 1.7, moth: 1.75, hawk: 2.1, bee: 2 }[kind];
  const p = new Pen({ x: -.36, y: -.66, w: .72, h: 1.32 }, 300, ink, sp.i + 3);
  const fur = sp.furry || mix(sp.f, '#4a3a30', kind === 'bfly' ? .72 : .18), len = { bfly: .5, skip: .42, moth: .42, hawk: .58, bee: .5 }[kind];
  // antennae
  for (const s of [-1, 1]) {
    if (kind === 'moth') {
      const a = [[.025 * s, .3], [.1 * s, .42], [.2 * s, .5]]; p.line(seg(...a), 1);
      if (sp.w === 'luna' || sp.w === 'silk') for (let k = 0; k < 11; k++) { const t = k / 10, x = (.025 + .175 * t) * s, y = .3 + .21 * t - .05 * t * t, l = .055 * Math.sin(.4 + t * 2.5); p.line(seg([x, y], [x + l * s, y - l * .7]), .8); p.line(seg([x, y], [x - l * .35 * s, y + l]), .8); }
    } else { p.line(seg([.02 * s, .3], [.08 * s, .45], [.18 * s, .6]), 1); p.line(seg([.165 * s, .578], [.185 * s, .61]), 3.4); }
  }
  const ab = smooth([[0, .02], [.045 * fat, -.02], [.05 * fat, -len * .45], [.03 * fat, -len * .85], [0, -len], [-.03 * fat, -len * .85], [-.05 * fat, -len * .45], [-.045 * fat, -.02]]);
  p.wash(ab, kind === 'moth' || kind === 'hawk' ? mix(fur, '#ffffff', .1) : fur);
  p.clip(ab, () => { for (let k = 1; k < 7; k++) { const y = -len * k / 7; if (sp.stripe && k % 2) p.wash(ell(0, y, .2, .028), sp.stripe); p.line(seg([-.12, y + .012], [0, y - .012], [.12, y + .012]), .8, '#1d1a1e', .7); } });
  p.line(ab, 1.1);
  const th = ell(0, .12, .058 * fat ** .8, .125); p.wash(th, fur); p.line(th, 1); p.hairs(0, .12, .055 * fat ** .8, .12, 60, fur, kind === 'bfly' ? .035 : .06);
  const hd = ell(0, .275, .042 * fat ** .5, .042); p.wash(hd, sp.head || mix(fur, '#1b1420', .3)); p.line(hd, 1);
  for (const s of [-1, 1]) { const e = ell(.036 * fat ** .5 * s, .285, .021, .025); p.wash(e, '#2a2024'); p.line(e, .8); }
  return p;
}

// ---- everything else, seen from above ----
function legs(p, at, len, w = 1.2, spread = 1) {
  [[.5, 1], [0, 1.05], [-.55, 1.25]].forEach(([dy, l], k) => { for (const s of [-1, 1]) { const y = at[k], x0 = .08 * s, kx = (.16 + .16 * len * l) * s * spread, ky = y + dy * .22 + (k ? 0 : .02); p.line(seg([x0, y], [kx, ky], [kx * 1.36, ky + (k === 0 ? .15 : -.17) * len]), w); p.line(seg([kx * 1.36, ky + (k === 0 ? .15 : -.17) * len], [kx * 1.45, ky + (k === 0 ? .24 : -.27) * len]), w * .7); } });
}
const feelers = (p, y, l, w = 1, out = .5) => { for (const s of [-1, 1]) p.line(seg([.04 * s, y], [(.08 + .14 * l * out) * s, y + .16 * l], [(.1 + .42 * l * out) * s, y + .34 * l]), w); };
const eyes = (p, y, x, r, c = '#3a2024') => { for (const s of [-1, 1]) { const e = ell(x * s, y, r, r * 1.3, -.3 * s); p.wash(e, c); p.line(e, .9); } };

const KIT = {
  bee(p, sp) {
    const w = sp.slim ? .78 : 1.05, B = sp.bands;
    legs(p, [.24, .1, -.02], .8, 1.8); feelers(p, .56, sp.long ? 1.5 : .62, 1.4, .8);
    const ab = smooth([[0, .06], [.2 * w, 0], [.25 * w, -.24], [.17 * w, -.5], [0, -.62], [-.17 * w, -.5], [-.25 * w, -.24], [-.2 * w, 0]]);
    p.clip(ab, () => { for (let k = 0; k < 5; k++) { const y = .08 - .135 * k; p.wash(smooth([[-.4, y], [0, y - .02], [.4, y], [.4, y - .75], [-.4, y - .75]]), B[k]); } });
    if (!sp.slim) for (let k = 0; k < 5; k++) p.hairs(0, .02 - .135 * k, .22 * w * Math.sqrt(1 - ((k - 1.6) / 4) ** 2), .05, 34, B[k], .06);
    else p.clip(ab, () => { for (let k = 1; k < 5; k++) { const y = .08 - .135 * k; p.line(seg([-.4, y], [0, y - .03], [.4, y]), 1.2, sp.pale ? '#e8dcc6' : '#1d1a1e'); } });
    p.line(ab, 1.3);
    const th = ell(0, .24, .2 * w, .18); p.wash(th, sp.f); if (!sp.slim) p.wash(ell(0, .24, .08, .07), '#231f1f', .9); p.hairs(0, .24, .19 * w, .17, 110, sp.f, .07); p.line(th, .7, '#1d1a1e', .5);
    const h = smooth([[0, .6], [.12 * w, .55], [.13 * w, .44], [0, .4], [-.13 * w, .44], [-.12 * w, .55]]); p.wash(h, '#26222a'); p.line(h, 1.1); eyes(p, .51, .11 * w, .035);
  },
  wasp(p, sp) {
    const w = sp.stout ? 1.15 : .82, B = sp.bands, y0 = sp.thin ? -.12 : -.02;
    legs(p, [.3, .16, .06], 1.05, 1.5); feelers(p, .6, .8, 1.5, .7);
    if (sp.thin) p.line(seg([0, .1], [0, -.14]), 5, '#3a2a26');
    const ab = smooth([[0, y0 + .04], [.09 * w, y0 - .05], [.2 * w, y0 - .2], [.17 * w, y0 - .42], [.06 * w, y0 - .62], [0, y0 - .7], [-.06 * w, y0 - .62], [-.17 * w, y0 - .42], [-.2 * w, y0 - .2], [-.09 * w, y0 - .05]]);
    p.clip(ab, () => B.forEach((c, k) => { const y = y0 + .05 - .15 * k; p.wash(smooth([[-.4, y], [0, y - .04], [.4, y], [.4, y - .8], [-.4, y - .8]]), c); p.line(seg([-.3, y], [0, y - .045], [.3, y]), 1.2); }));
    p.line(ab, 1.3);
    const th = smooth([[0, .44], [.13 * w, .38], [.15 * w, .22], [.08, .06], [-.08, .06], [-.15 * w, .22], [-.13 * w, .38]]); p.wash(th, sp.f); p.line(th, 1.2);
    p.clip(th, () => { p.line(seg([-.06, .42], [-.05, .1]), 1.4, sp.stout ? '#f0d040' : '#c98a3c', .8); p.line(seg([.06, .42], [.05, .1]), 1.4, sp.stout ? '#f0d040' : '#c98a3c', .8); });
    const h = ell(0, .53, .13 * w ** .6, .08); p.wash(h, sp.head || mix(sp.f, '#e0a040', .25)); p.line(h, 1.1); eyes(p, .54, .115 * w ** .6, .03);
  },
  ant(p, sp) {
    legs(p, [.24, .14, .04], 1.35, 1.6); for (const s of [-1, 1]) { p.line(seg([.05 * s, .52], [.2 * s, .62]), 1.6); p.line(seg([.2 * s, .62], [.14 * s, .8]), 1.6); }
    const ab = ell(0, -.34, .17, .25); p.wash(ab, sp.f); p.clip(ab, () => { for (let k = 0; k < 4; k++) p.line(seg([-.2, -.2 - k * .1], [0, -.24 - k * .1], [.2, -.2 - k * .1]), 1, '#cbbfae', .5); }); p.line(ab, 1.2);
    const n = ell(0, -.04, .035, .04); p.wash(n, sp.f); p.line(n, 1);
    const th = smooth([[0, .34], [.09, .28], [.06, .12], [.05, .0], [-.05, .0], [-.06, .12], [-.09, .28]]); p.wash(th, sp.f); p.line(th, 1.2);
    const h = smooth([[0, .6], [.11, .56], [.14, .44], [.07, .34], [-.07, .34], [-.14, .44], [-.11, .56]]); p.wash(h, sp.f); p.line(h, 1.2);
  },
  hover(p, sp) {
    const w = sp.slim ? .72 : 1; legs(p, [.24, .14, .04], .6, 1.2);
    const ab = smooth([[0, .06], [.15 * w, .02], [.22 * w, -.2], [.16 * w, -.46], [0, -.6], [-.16 * w, -.46], [-.22 * w, -.2], [-.15 * w, .02]]);
    p.clip(ab, () => { for (let k = 0; k < 5; k++) { const y = .08 - .135 * k; p.wash(smooth([[-.4, y], [0, y - .03], [.4, y], [.4, y - .7], [-.4, y - .7]]), sp.bands[k % 4]); if (k) p.wash(ell(0, y - .02, .3, .02), sp.bands[(k + 1) % 4]); } });
    p.line(ab, 1.2); if (sp.fluffy) p.hairs(0, -.2, .22, .3, 150, sp.bands[0], .1);
    const th = ell(0, .22, .17 * (w ** .5), .18); p.wash(th, sp.f); if (sp.stripe) p.clip(th, () => { for (const x of [-.09, 0, .09]) p.line(seg([x, .4], [x, .05]), 3, sp.stripe); }); p.line(th, 1.2); if (sp.fluffy) p.hairs(0, .22, .17, .18, 90, sp.f, .09);
    eyes(p, .48, .085, .075, '#8a3a2c'); feelers(p, .54, .28, 1.2); if (sp.fluffy) p.line(seg([0, .54], [0, .92]), 1.6);
  },
  beetle(p, sp) {
    const S = { dome: [.42, .46, .3, .13], oval: [.29, .5, .2, .13], long: [.2, .56, .17, .14], tiger: [.23, .48, .16, .15], chafer: [.33, .44, .27, .18], stag: [.25, .52, .25, .17] }[sp.b], [w, L, pw, pl] = S, top = .16;
    legs(p, sp.b === 'dome' ? [.18, 0, -.18] : [.26, .04, -.12], sp.b === 'tiger' ? 1.5 : 1.0, 1.7, sp.b === 'dome' ? 1.35 : 1.1);
    if (sp.ant) for (const s of [-1, 1]) p.line(seg([.05 * s, .44], [.26 * s, .44 + .3 * Math.min(1, sp.ant)], [.52 * s, .5 - .16 * (sp.ant - 1)], [.6 * s, .44 - .6 * (sp.ant - .9)]), 2);
    else feelers(p, .42, sp.b === 'long' ? .95 : .5, 1.4, sp.b === 'dome' ? .7 : .6);
    const h = ell(0, top + pl + .11, pw * .52, .075); p.wash(h, sp.b === 'tiger' ? sp.f : mix(sp.pro, '#1b1420', .55)); p.line(h, 1.1); eyes(p, top + pl + .12, pw * .5, sp.b === 'tiger' ? .05 : .03);
    if (sp.b === 'stag') for (const s of [-1, 1]) { const m = smooth([[.05 * s, .46], [.16 * s, .54], [.13 * s, .68], [.03 * s, .7], [.09 * s, .62], [.06 * s, .53]]); p.wash(m, sp.pro); p.line(m, 1.2); }
    const pr = smooth([[0, top + pl + .06], [pw * .75, top + pl + .03], [pw, top + .03], [pw * .8, top - .03], [-pw * .8, top - .03], [-pw, top + .03], [-pw * .75, top + pl + .03]]);
    const el = smooth([[0, top], [w * .8, top - .02], [w, top - L * .45], [w * .86, top - L * .95], [w * .3, top - L * 1.32], [-w * .3, top - L * 1.32], [-w * .86, top - L * .95], [-w, top - L * .45], [-w * .8, top - .02]]);
    if (sp.b === 'chafer') { const t = ell(0, top - L * 1.3, w * .6, .1); p.wash(t, sp.pro); p.line(t, 1.1); }
    p.wash(el, sp.f);
    p.clip(el, () => {
      for (const [what, c, a] of sp.marks) {
        const y = (t) => top - L * 1.32 * t, dot = (x, t, r) => { for (const s of [-1, 1]) p.wash(ell(x * w * s, y(t), r, r * 1.1), c, 1.15); };
        if (what === 'spots') { const r = sp.b === 'dome' ? .06 : .042; if (a === 3) { dot(0, .13, r * 1.1); dot(.45, .36, r * 1.15); dot(.62, .64, r); dot(.3, .74, r * .95); } else if (a === 4) { dot(.5, .12, r); dot(.45, .42, r * 1.2); dot(.0, .3, r * .7); dot(.4, .74, r); } else if (a === 5) { dot(0, .1, r); dot(.6, .2, r * .9); dot(.35, .45, r * 1.2); dot(.75, .55, r * .9); dot(.4, .8, r); } else if (a === 6) { for (const t of [.16, .48, .8]) { dot(.32, t, r); dot(.76, t, r); } } else { for (const [x, t] of [[.25, .16], [.68, .2], [.4, .42], [.84, .46], [.2, .64], [.6, .68], [.34, .86]]) dot(x, t, r * .9); } }
        if (what === 'edge') { dot(.86, .3, .024); dot(.86, .56, .024); dot(.6, .82, .022); }
        if (what === 'bars') { dot(.8, .18, .04); dot(.55, .5, .05); dot(.82, .5, .04); dot(.55, .84, .04); }
        if (what === 'side') { dot(.86, .3, .035); dot(.92, .52, .035); dot(.72, .76, .035); }
        if (what === 'speck') for (let k = 0; k < a; k++) dot(.1 + p.r() * .8, .08 + p.r() * .86, .014 + p.r() * .012);
        if (what === 'patch') p.wash(ell(0, y(a), w * .72, .12), c);
        if (what === 'chev') for (let k = 0; k < a; k++) { const t = y(.08 + k * .2); p.line(seg([-w * 1.1, t - .02], [-w * .5, t + .03], [0, t - .07], [w * .5, t + .03], [w * 1.1, t - .02]), 4.2, c); }
        if (what === 'margin') { p.line(el, 9, c); p.line(seg([0, top], [0, -1]), 4, c); }
        if (what === 'grooves') for (const x of [.2, .42, .64, .84]) for (const s of [-1, 1]) p.line(seg([x * w * s * .9, top], [x * w * s, y(.5)], [x * w * s * .5, y(1)]), 1.1, c);
        if (what === 'sheen') p.wash(ell(-w * .3, y(.3), w * .4, .2, .3), c, .6);
        if (what === 'scut') p.wash(ell(0, top - .03, .035, .035), c, 1.2);
      }
      if (p.ink && sp.b !== 'long') { p.g.fillStyle = 'rgba(255,253,246,.5)'; p.g.fill(ell(-w * .42, top - L * .3, w * .13, L * .16, -.2)); }
    });
    if (what_tufts(sp)) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.wash(ell(w * (1.0 - k * .05) * s, top - L * (.5 + k * .17), .025, .03), '#fbf8ee', 1.2);
    p.line(el, 1.4); p.line(seg([0, top], [0, top - L * 1.3]), 1.2);
    p.wash(pr, sp.pro); p.line(pr, 1.3);
    if (sp.pro === '#f8f3e4') p.clip(pr, () => p.line(seg([-.1, .2], [-.05, .27], [0, .21], [.05, .27], [.1, .2]), 4, '#231f1f'));
    if (sp.i === 64) p.clip(pr, () => { for (const s of [-1, 1]) p.wash(ell(pw * .8 * s, top + .11, .06, .05), '#fbf8ee', 1.2); });
    if (sp.pro === '#ecd98a') p.wash(ell(0, top + .06, .1, .08), '#26222a'); if (/#(cf6a72|d98a3c|eba0a0)/.test(sp.pro)) p.wash(ell(0, top + .07, .06, .09), '#26222a');
    if (sp.glow && p.ink) { p.g.fillStyle = 'rgba(214,240,90,.95)'; p.g.fill(ell(0, top - L * 1.3, w * .55, .07)); }
  },
  bug(p, sp) {
    const w = sp.shield ? .36 : sp.thin ? .13 : .22, L = sp.shield ? .42 : .52;
    legs(p, [.22, .06, -.1], sp.thin ? 1.5 : 1.1, 1.6, 1.1);
    if (sp.leaf && !sp.wheel) for (const s of [-1, 1]) { const f = ell(.4 * s, -.22, .045, .11, .25 * s); p.wash(f, sp.f); p.line(f, 1.1); }
    for (const s of [-1, 1]) p.line(seg([.04 * s, .5], [.16 * s, .66], [.15 * s, .8], [.24 * s, .94]), 2);
    const el = sp.shield ? smooth([[0, .26], [w * .95, .18], [w, -.1], [w * .72, -.42], [0, -.6], [-w * .72, -.42], [-w, -.1], [-w * .95, .18]]) : smooth([[0, .24], [w * .9, .14], [w, -.2], [w * .82, -.5], [0, -.64], [-w * .82, -.5], [-w, -.2], [-w * .9, .14]]);
    p.wash(el, sp.f);
    p.clip(el, () => {
      const c = sp.dark || sp.line;
      if (sp.x === 1) { p.wash(ell(0, -.12, .4, .09), c); p.wash(ell(0, -.52, .2, .14), c); p.wash(ell(0, .14, .07, .07), c); }
      if (sp.x === 2) { p.line(seg([-.24, .2], [0, -.12], [.24, .2]), 7, c); p.line(seg([-.2, -.34], [0, -.14], [.2, -.34]), 7, c); }
      if (!sp.dark) { p.line(el, 5, c); if (!sp.shield) { p.line(seg([-w, .12], [0, -.2]), 2, c); p.line(seg([w, .12], [0, -.2]), 2, c); } }
      const tri = smooth([[-w * .5, .2], [w * .5, .2], [0, -.14]]); p.line(tri, 1.2); p.line(seg([0, -.14], [w * .55, -.5]), 1); p.line(seg([-w * .8, .1], [w * .2, -.42]), 1);
      for (let k = 0; k < 5; k++) p.line(seg([-.12 + k * .06, -.34], [-.1 + k * .05, -.62]), .7, '#1d1a1e', .5);
    });
    p.line(el, 1.4);
    const pr = sp.shield ? smooth([[0, .42], [w * .55, .38], [w * 1.08, .2], [w * .7, .14], [-w * .7, .14], [-w * 1.08, .2], [-w * .55, .38]]) : smooth([[0, .4], [w * .55, .38], [w * 1.05, .18], [w * .8, .13], [-w * .8, .13], [-w * 1.05, .18], [-w * .55, .38]]);
    p.wash(pr, sp.f); p.clip(pr, () => { if (sp.x === 0 && !sp.shield) { p.line(seg([0, .42], [0, .1]), 3, sp.line); p.line(pr, 5, sp.line); } if (sp.x === 1) p.wash(ell(0, .3, .1, .1), sp.dark); }); p.line(pr, 1.3);
    if (sp.wheel) { const c = ell(0, .28, .05, .13); p.wash(c, sp.f); p.line(c, 1.2); for (let k = 0; k < 8; k++) p.line(seg([.04, .18 + k * .027], [.085, .185 + k * .03]), 1.5); }
    const h = ell(0, .46, sp.thin || sp.wheel ? .045 : .075, .075); p.wash(h, mix(sp.f, '#1b1420', .2)); p.line(h, 1.2); eyes(p, .48, sp.thin || sp.wheel ? .05 : .08, .024);
  },
  cicada(p, sp) {
    legs(p, [.34, .24, .14], .5, 1.6);
    const ab = smooth([[0, .16], [.17, .1], [.17, -.2], [.08, -.5], [0, -.58], [-.08, -.5], [-.17, -.2], [-.17, .1]]); p.wash(ab, sp.dark); p.clip(ab, () => { for (let k = 0; k < 6; k++) p.line(seg([-.2, .06 - k * .1], [0, .03 - k * .1], [.2, .06 - k * .1]), 1.2, '#cfc6b4', .6); }); p.line(ab, 1.3);
    const th = smooth([[0, .5], [.24, .46], [.23, .22], [.1, .1], [-.1, .1], [-.23, .22], [-.24, .46]]); p.wash(th, sp.f); p.clip(th, () => { p.line(seg([-.12, .5], [-.05, .3], [-.12, .12]), 5, sp.dark); p.line(seg([.12, .5], [.05, .3], [.12, .12]), 5, sp.dark); }); p.line(th, 1.3);
    const h = smooth([[0, .64], [.17, .6], [.22, .5], [0, .46], [-.22, .5], [-.17, .6]]); p.wash(h, sp.f); p.line(h, 1.2); eyes(p, .54, .21, .04, '#4a2a2a');
  },
  dragon(p, sp) {
    const w = sp.stout ? 1.55 : 1, thin = sp.k === 'damsel';
    const B = thin ? .024 : .042 * w; legs(p, [.42, .36, .3], .5, 1.1, .8);
    const ab = smooth([[0, .18], [B, .14], [B * (thin ? .8 : 1.15), -.12], [B * .8, -.55], [B * (thin ? 1.2 : .7), -.82], [0, -.88], [-B * (thin ? 1.2 : .7), -.82], [-B * .8, -.55], [-B * (thin ? .8 : 1.15), -.12], [-B, .14]]);
    p.wash(ab, sp.f); p.clip(ab, () => { for (let k = 0; k < 9; k++) { const y = .1 - k * .11; if (sp.ringsB && k > 2) p.wash(ell(0, y, .1, .03), '#2a2422'); p.line(seg([-.1, y], [.1, y]), 1); } if (sp.tip) p.wash(ell(0, -.74, .1, .07), sp.tip); }); p.line(ab, 1.2);
    const th = smooth([[0, .5], [.075 * (thin ? .6 : 1.2), .46], [.09 * (thin ? .6 : 1.2), .3], [.04, .16], [-.04, .16], [-.09 * (thin ? .6 : 1.2), .3], [-.075 * (thin ? .6 : 1.2), .46]]); p.wash(th, sp.thx); p.clip(th, () => { p.line(seg([-.03, .5], [-.03, .2]), 1.4); p.line(seg([.03, .5], [.03, .2]), 1.4); }); p.line(th, 1.2);
    if (thin) { const h = ell(0, .55, .09, .032); p.wash(h, sp.thx); p.line(h, 1.1); eyes(p, .55, .085, .026, '#33343a'); } else { eyes(p, .56, .048, .05, mix(sp.thx, '#5a2a20', .5)); }
  },
  hopper(p, sp) {
    // from the side, head right
    const L = (pts, c) => { const s = smooth(pts); p.wash(s, c); p.line(s, 1.3); return s; };
    p.line(seg([.5, .1], [.62, .34], [.86, .5]), 1.5); p.line(seg([.52, .1], [.7, .28], [.96, .34]), 1.5);
    p.line(seg([.3, -.08], [.42, -.22], [.36, -.42]), 2.2); p.line(seg([.14, -.1], [.2, -.24], [.08, -.42]), 2.2);
    if (sp.leaf) L([[.34, .16], [.1, .26], [-.4, .24], [-.8, .02], [-.5, -.16], [0, -.18], [.3, -.1]], sp.f);
    else { L([[.24, -.02], [-.2, .04], [-.62, 0], [-.66, -.06], [-.2, -.16], [.2, -.16]], mix(sp.f, '#e8d99a', .35)); const s = L([[.3, .14], [0, .13], [-.5, .08], [-.84, .0], [-.5, -.04], [0, -.02], [.28, 0]], sp.f); p.clip(s, () => p.line(seg([.3, .11], [-.3, .08], [-.8, .01]), 5, sp.line)); }
    L([[.32, .18], [.46, .16], [.5, 0], [.44, -.14], [.28, -.14], [.2, 0]], sp.f); const h = L([[.46, .16], [.6, .13], [.62, 0], [.56, -.15], [.46, -.12], [.44, .02]], mix(sp.f, '#ffffff', .08)); p.clip(h, () => p.wash(ell(.55, .07, .035, .05), '#33241f')); p.line(ell(.55, .07, .035, .05), 1);
    const f = L([[.12, -.1], [-.12, .18], [-.42, .4], [-.5, .4], [-.36, .16], [-.06, -.12]], sp.f); p.clip(f, () => { for (let k = 0; k < 7; k++) p.line(seg([-.02 - k * .055, -.1 + k * .07], [-.1 - k * .05, .08 + k * .055]), 1.5, sp.line, .9); }); p.line(seg([-.47, .4], [-.52, .0], [-.6, -.4]), 2.4); p.line(seg([-.6, -.4], [-.42, -.43]), 2);
  },
  mantis(p, sp) {
    const L = (pts, c) => { const s = smooth(pts); p.wash(s, c); p.line(s, 1.2); return s; };
    p.line(seg([.12, -.12], [.3, -.26], [.26, -.56]), 1.5); p.line(seg([-.04, -.14], [-.2, -.3], [-.12, -.58]), 1.5); p.line(seg([-.12, -.16], [-.42, -.3], [-.46, -.58]), 1.5);
    const w = L([[.12, .02], [-.1, .02], [-.6, -.16], [-.86, -.32], [-.6, -.3], [-.1, -.16], [.1, -.1]], sp.f); p.clip(w, () => p.line(seg([.1, .0], [-.4, -.08], [-.86, -.31]), 5, sp.line));
    L([[.06, -.02], [.24, .2], [.42, .44], [.48, .42], [.32, .16], [.14, -.08]], sp.f);
    L([[.38, .36], [.6, .2], [.74, .22], [.72, .28], [.58, .27], [.42, .42]], sp.f); L([[.72, .28], [.66, .4], [.56, .52], [.53, .5], [.64, .34], [.7, .23]], sp.f);
    for (let k = 0; k < 5; k++) p.line(seg([.56 + k * .03, .27], [.57 + k * .03, .31]), 1);
    p.line(seg([.5, .54], [.66, .7], [.86, .76]), 1.1); p.line(seg([.48, .55], [.56, .76], [.7, .88]), 1.1);
    L([[.4, .56], [.52, .57], [.58, .5], [.52, .43], [.46, .42], [.42, .48]], sp.f); eyes({ __proto__: p, wash: p.wash.bind(p), line: p.line.bind(p) }, .53, 0, 0); const e = ell(.44, .54, .03, .04); p.wash(e, '#5a4a30'); p.line(e, 1);
  },
};
KIT.damsel = KIT.dragon;
const what_tufts = (sp) => sp.marks.some((m) => m[0] === 'tufts');

const CLEAR = {
  bee: [[[.06, .28], [.42, .44], [.74, .4], [.78, .3], [.5, .16], [.12, .18]], [[.06, .2], [.34, .18], [.54, .04], [.44, -.04], [.14, .1]]],
  wasp: [[[.06, .34], [.44, .5], [.82, .44], [.86, .34], [.5, .22], [.1, .26]], [[.06, .24], [.36, .22], [.58, .08], [.46, .0], [.12, .14]]],
  hover: [[[.06, .28], [.4, .4], [.8, .28], [.82, .16], [.5, .04], [.12, .14]]],
  cicada: [[[.12, .44], [.4, .4], [.66, .06], [.74, -.42], [.62, -.56], [.4, -.3], [.14, .1]], [[.12, .2], [.34, .02], [.44, -.24], [.34, -.32], [.14, -.04]]],
  dragon: [[[.05, .44], [.4, .52], [.86, .54], [1, .48], [.96, .4], [.6, .36], [.1, .38]], [[.05, .32], [.36, .34], [.8, .26], [.95, .16], [.86, .08], [.5, .06], [.16, .14]]],
  damsel: [[[.03, .4], [.4, .54], [.72, .62], [.8, .58], [.66, .48], [.3, .4]], [[.03, .32], [.4, .36], [.72, .36], [.78, .3], [.62, .24], [.3, .26]]],
};
function clearWing(sp, ink) {
  let parts = CLEAR[sp.k]; if (sp.broad) parts = [[[.03, .4], [.36, .62], [.72, .74], [.84, .66], [.74, .48], [.36, .36]], [[.03, .32], [.4, .4], [.76, .36], [.82, .24], [.62, .14], [.28, .18]]];
  const p = new Pen(box(parts.flat(), .05), 340, ink, sp.i + 11), c = sp.wing || sp.wingc;
  for (const pts of parts.slice().reverse()) {
    const out = smooth(pts); p.wash(out, c || '#cfd9e2', sp.broad ? 1 : c ? .62 : .3);
    p.clip(out, () => {
      for (const [col, at, w] of sp.bandsW || []) { const x = .08 + at * .9; p.wash(smooth([[x - w * .45, .8], [x + w * .45, .8], [x + w * .5, -.2], [x - w * .5, -.2]]), col); }
      if (sp.fluffy) p.wash(smooth([[0, .5], [.8, .4], [.5, .22], [0, .1]]), '#4a3224');
      const n = pts.length, tip = pts[n >> 1];
      for (let k = 1; k < n - 1; k++) { const [x, y] = pts[k]; p.line(seg(pts[0], [(pts[0][0] + x) / 2, (pts[0][1] + y) / 2 + .012], [x, y]), .8, '#1d1a1e', .7); }
      if (/dragon|damsel/.test(sp.k)) for (let x = .12; x < 1; x += .055) p.line(seg([x, 1], [x + .02 + p.j(.02), -.2]), .5, '#1d1a1e', .4);
      else for (const t of [.45, .65, .8]) p.line(seg([tip[0] * t, 1], [tip[0] * t + .03, -.5]), .6, '#1d1a1e', .5);
      if (/dragon/.test(sp.k)) p.wash(ell(.82, pts === parts[0] ? .515 : .245, .045, .016), '#3a2c26', 1.2);
    });
    p.line(out, 1.1); p.line(seg(...pts.slice(0, 3)), 1.6);
  }
  return p;
}

/** One species, one medium: { body, wing } as { canvas, box }; wing is the right side, or null. */
function drawInsect(sp, ink) {
  let body, wing = null;
  if (sp.k === 'fly') { wing = wingPair(sp, ink); body = wingBody(sp, ink); }
  else {
    const side = sp.k === 'hopper' || sp.k === 'mantis';
    body = new Pen(side ? { x: -1, y: -.66, w: 2.02, h: 1.6 } : { x: -.68, y: -.98, w: 1.36, h: 1.98 }, 380, ink, sp.i + 3);
    KIT[sp.k](body, sp);
    if (CLEAR[sp.k]) wing = clearWing(sp, ink);
  }
  return { body, wing };
}
