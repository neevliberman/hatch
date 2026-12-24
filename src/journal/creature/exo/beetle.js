// Beetles: one body for all of them. A species is its outline from above and from the side, three landmarks, and the colours of its back and
// belly, all read off museum photos by bake/beetle.py. Its family's sheet in families.json says what kind of feelers, legs and jaws it has.
// Same contract as jointed.js: dress(kit) returns what exo.js needs to pose, move and paint it. Lengths are true mm; X right, Y up, Z toward the head.
import { KIT, HEAD, CAMERA, PAGE, CAST } from './shaders.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const frame = (x, y, z, o) => [...x, 0, ...y, 0, ...z, 0, ...o, 1], put = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
const along = (o, dir, face) => { const z = unit3(dir), y = unit3(add(face, z, -dot(face, z))); return frame(cross(y, z), y, z, o) };
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), q = cross(k, v), d = dot(k, v) * (1 - c); return v.map((x, i) => x * c + q[i] * s + k[i] * d) };
const TAU = 2 * Math.PI, BODY = 0, CASE = 1, SCAPE = 2, LASH = 3, JAW = 4, LEG = 5, BONES = 17;
const BACK = 0, BELLY = 1, LIMB = 2, EYE = 3, FEELER = 4, SOFT = 5, HORN = 6, TUFT = 7, HULL = 8;

class Mesh {
  constructor() { this.v = []; this.i = [] }
  // f(u, v) -> point; info(u, v, p) -> four numbers for the surface: across, along, and two the material may use
  sheet(f, nu, nv, bone, kind, info) {
    const b = this.v.length / 12, e = .002;
    for (let r = 0; r <= nv; r++) for (let c = 0; c <= nu; c++) {
      const u = c / nu, v = r / nv, p = f(u, v), du = u > .5 ? -e : e, dv = v > .5 ? -e : e; let n = cross(add(f(u + du, v), p, -1), add(f(u, v + dv), p, -1)).map(x => x * Math.sign(du * dv));
      if (Math.hypot(...n) < 1e-13) n = cross(add(f(clamp(u + .1), lerp(v, .5, .03)), p, -1), add(f(u, lerp(v, .5, .03)), p, -1));
      this.v.push(...p, bone, ...unit3(n), kind, ...info(u, v, p));
    }
    for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) { const q = b + r * (nu + 1) + c; this.i.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1) }
  }
  // a limb along +z: rows [how far along 0..1, half width, half thickness, sideways bend]
  rod(rows, L, bone, kind, nu = 14, nv = 22, more = 0) {
    const at = t => { let k = 0; while (k < rows.length - 2 && rows[k + 1][0] < t) k++; const a = rows[k], b = rows[k + 1], u = ease(0, 1, (t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(j => lerp(a[j] || 0, b[j] || 0, u)) };
    this.sheet((u, v) => { const [w, t, s] = at(v), a = u * TAU, r = Math.sqrt(clamp(Math.min(v, 1 - v) / .02 + .02)); return [Math.sin(a) * w * r + s, Math.cos(a) * t * r, v * L] }, nu, nv, bone, kind, (u, v) => [(u - .5) * TAU * at(v)[0], v * L, more, v]);
  }
}
const curve = (a, L) => t => { const x = clamp(t) * (a.length - 1), k = Math.min(a.length - 2, Math.floor(x)), f = x - k, p = a[Math.max(0, k - 1)], q = a[k], r = a[k + 1], s = a[Math.min(a.length - 1, k + 2)]; return Math.max(.001, q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))) };

export function shapes(geo, F) {
  const L = geo.mm, [neck, waist, end] = geo.marks, half = curve(geo.half), top = curve(geo.top || geo.half.map(x => x * .75)), low = curve(geo.low || geo.half.map(x => x * .7)), n = 2 / (F.square || 2.25);
  const zed = t => L * (.5 - t), tip = t => Math.sqrt(clamp(Math.min(t / .02, (1 - t) / .025 * (2 - (1 - t) / .025 * (t > .975))), .0004, 1)), dent = t => 1 - .05 * Math.exp(-(((t - waist) / .008) ** 2)) - .05 * Math.exp(-(((t - neck) / .007) ** 2)) * !F.hood;
  const cap = t => Math.sqrt(clamp(1 - clamp((t - .92) / .08) ** 2, .0004)), rim = t => (t = clamp(t, .03, .975), lerp(-low(t), top(t), F.rim ?? .36)), W = t => half(t) * tip(t);
  const over = (t, a, k = 1) => { const s = Math.sin(a), c = Math.max(0, Math.cos(a)), d = dent(t); return [Math.sign(s) * W(t) * Math.abs(s) ** n * d * k, rim(t) + (Math.max(top(t), rim(t)) - rim(t)) * tip(t) * cap(t) * d * c ** n * k, zed(t)] };
  const below = (t, a) => { const s = Math.sin(a), c = Math.max(0, Math.cos(a)); return [Math.sign(s) * W(t) * Math.abs(s) ** n, rim(t) - (rim(t) + low(t)) * tip(t) * cap(t) * (F.belly ?? .82) * c ** n, zed(t)] };
  const shut = t => { const q = (t - neck) / (waist - neck); return [Math.sqrt(clamp(1 - (1 - clamp(q / .10)) ** 2, .0002)), Math.sqrt(clamp(1 - (1 - clamp(q / .45)) ** 2 * (F.brow ?? .75), .0002)) * Math.sqrt(clamp(q / .02, .0002))] };      // the collar's front edge rolls in, leaving room for the head
  const collar = (t, a) => { const p = over(t, a), [x, y] = shut(t), r = rim(t); return [p[0] * x, r + (p[1] - r) * y, p[2]] }, chest = (t, a) => { const p = below(t, a), [x, y] = t < waist ? shut(t) : [1, 1], r = rim(t); return [p[0] * x, r + (p[1] - r) * y * (t < waist ? lerp(F.chin || 1, 1, clamp((t - neck) / (waist - neck))) : 1), p[2]] };
  // the head: a rounded block of its own, half width / half height / length, nodding forward. hp turns head coordinates (-1..1) into mm
  const E = F.head, hw = E.w * Math.max(...[.3, .5, .7, .9].map(q => half(lerp(neck, waist, q)))), hh = hw * E.h, cn = Math.cos(E.nod), sn = Math.sin(E.nod), hl = F.hood || E.nod > .9 ? hw * (E.long || .8) : Math.max(hw * .5, (neck + .07) / 2 * L * (E.stretch || 1)), tn = F.hood ? F.hood.at * waist : neck, hc = [0, F.hood ? rim(tn) - hh * .9 : lerp(rim(neck + .03), top(neck + .03), E.up ?? .12), F.hood ? zed(tn) : zed(-(E.out || 0)) - .96 * Math.hypot(hl * cn, hh * sn)];
  const hp = p => { const y = p[1] * hh, z = p[2] * hl; return [p[0] * hw, hc[1] + y * cn - z * sn, hc[2] + y * sn + z * cn] };
  const skull = (u, v) => { const b = v * Math.PI, a = u * TAU, k = 2 / (E.box || 2.5), pw = x => Math.sign(x) * Math.abs(x) ** k, r = pw(Math.sin(b)), z = pw(Math.cos(b)), n = lerp(1, E.snout ?? .8, clamp(z)); return [r * pw(Math.sin(a)) * n, r * pw(Math.cos(a)) * lerp(1, .8, clamp(z)), z] };
  return { hp, skull, hw, hh, hl, collar, chest, L, neck, waist, end, half: W, top, low, zed, rim, over, below };
}

function build(geo, F) {
  const g = shapes(geo, F), { L, neck, waist, end, zed } = g, body = new Mesh(), side = new Mesh(), H = Math.PI / 2, P = (p, t, k = 0) => [Math.min(1, Math.abs(p[0]) / (g.half(t) || 1)), t, k, 0];
  // the collar, read from the back's photo; under the wing cases a soft back; a plain belly, its plates drawn
  const scut = (F.scutellum ?? .05), start = F.hood ? 0 : neck;
  const brim = F.brim || 0; body.sheet((u, v) => { const e = 2 * u - 1, o = brim ? clamp((Math.abs(e) - .86) / .14) : 0, a = Math.sign(e) * Math.min(1, brim ? Math.abs(e) / .86 : 1) * H * (brim ? 1 : Math.abs(e)), t = lerp(start, waist, v), p = F.hood ? g.over(t, a) : g.collar(t, a); return [p[0] * (1 - brim) + Math.sign(e) * o * brim * g.half(t), p[1] + brim * .25 * L * o * o * .12, p[2]] }, 84, 70, BODY, BACK, (u, v) => [brim ? Math.min(1, Math.abs(2 * u - 1) / .86) : Math.abs(2 * u - 1), lerp(start, waist, v), 1, 0]);
  body.sheet((u, v) => { const t = lerp(waist - .01, 1, v); return g.over(t, lerp(-H, H, u), t > end - .02 ? .95 : .92) }, 60, 90, BODY, end < .99 ? BACK : SOFT, (u, v) => { const t = lerp(waist - .01, 1, v); return [Math.abs(2 * u - 1), t, 2, t < end - .025 ? 1 : 0] });
  body.sheet((u, v) => { const t = lerp(start, 1, v); return F.hood ? g.below(t, lerp(-H, H, u)) : g.chest(t, lerp(-H, H, u)) }, 72, 130, BODY, BELLY, (u, v, p) => { const t = lerp(start, 1, v); return P(p, t) });
  // the small shield (scutellum) between the wing cases
  if (scut) body.sheet((u, v) => { const t = waist - .006 + v * scut, w = (1 - v) ** .8 * scut * L * .62 * (F.shield || 1), x = lerp(-1, 1, u) * w, q = g.over(t, 0, 1.012); return [x, q[1] + .009 * L * Math.sqrt(clamp(1 - (2 * u - 1) ** 2 * .8)) - Math.abs(x) * .12, q[2]] }, 14, 14, BODY, HULL, (u, v) => [u, v, 1, 0]);
  // some collars end in a spike at each hind corner
  if (F.spike) side.sheet((u, v) => { const t = waist - .03 + v * F.spike, q = g.over(waist - .03, H * .97), r = .018 * L * (1 - v) ** .8, a = u * TAU; return [q[0] - .008 * L + Math.sin(a) * r + .004 * L * v, q[1] + .006 * L + Math.cos(a) * r, zed(t)] }, 12, 14, BODY, HULL, (u, v) => [u, v, 0, 0]);
  // a wing case: from the seam down the middle out to the rim, its corner rounded where it ends
  const far = (u, v) => lerp(waist - .004 + (F.shoulder ?? .012) * clamp((u - .45) / .55) ** 3, end - (F.square_end ?? .05) * (end < .99 ? 1 : 0) * u ** 4, v), lipw = F.flange ?? .02, held = t => end < .99 ? Math.max(1, g.half(Math.min(t, end - (F.hold ?? .07))) * .985 / g.half(t)) : 1, shell = k => (u, v) => { const t = far(u, v), e = Math.min(1, u / .93), p = g.over(t, e * H, 1.012 * k), o = clamp((u - .93) / .07), w = g.half(t) * held(t), n = lerp(1, held(t), Math.abs(p[0]) / g.half(t)); return [p[0] * n * (1 - lipw) + w * lipw * o * 1.012, p[1] + .004 * L - .006 * L * o * o, p[2]] };
  side.sheet(shell(1), 40, 110, CASE, BACK, (u, v, p) => [Math.min(1, u / .93), far(u, v), 3 + .9 * u, 0]);
  side.sheet(shell(.975), 16, 40, CASE, SOFT, (u, v, p) => [u, far(u, v), 0, 1]);
  // tufts of white hair along the sides and tail, where a species has them: [how far along, angle down from the edge, size]
  const blob = (o, r, bone, kind) => side.sheet((u, v) => { const b = u * TAU, c = v * Math.PI; return [o[0] + r[0] * Math.sin(c) * Math.cos(b), o[1] + r[1] * Math.cos(c), o[2] + r[2] * Math.sin(c) * Math.sin(b)] }, 14, 10, bone, kind, (u, v) => [u * 6, v, 0, 0]);
  for (const [t, a, r] of geo.tufts || []) { const p = a < 0 ? g.over(t, H + a, .97) : g.below(t, H - a); blob(add(p, unit3([p[0], a < 0 ? .4 * g.half(t) : -.3 * g.half(t), 0]), .001 * L), a < 0 ? [r * L * 1.25, r * L * .5, r * L * .7] : [r * L * .75, r * L * 1.2, r * L * .85], BODY, TUFT) }
  // the head: skull, eyes, upper lip
  const E = F.head, hp = g.hp; body.sheet((u, v) => hp(g.skull(u, v)), 60, 44, BODY, HULL, (u, v) => [(u - .5) * 6 * g.hw, v * 3 * g.hl, 2, v]);
  for (const [x, y, z, a, b, c] of E.eyes) { const r = [a * g.hw, b * g.hw, c * g.hw], o = hp([x, y, z]); side.sheet((u, v) => { const q = u * TAU, d = v * Math.PI; return [o[0] + r[0] * Math.cos(d), o[1] + r[1] * Math.sin(d) * Math.cos(q), o[2] + r[2] * Math.sin(d) * Math.sin(q)] }, 40, 26, BODY, EYE, (u, v) => { const d = v * Math.PI * (r[1] + r[2]) / 2; return [d * Math.sin(u * TAU), d * Math.cos(u * TAU), 0, v] }) }
  for (const [x, y, z, r] of geo.face || []) blob(hp([x, y, z]), [r * g.hw, r * g.hw, r * g.hw * .5], BODY, TUFT);
  if (E.lip) { const [w, h, up = -.25, tz = .98] = E.lip; body.sheet((u, v) => { const x = lerp(-1, 1, u), p = hp([x * w, up, tz]); return [p[0], p[1] - v * .02 * L, p[2] + v * h * L * (1 - .35 * x * x) - .02 * L] }, 20, 8, BODY, HORN, (u, v) => [u, v, 1, .3]) }
  // feelers: they spring from the head and are placed by move()
  const A = F.antenna, al = A.length * L, J = A.joints, sum = J.reduce((a, b) => a + b[0], 0), S0 = J[0][0] / sum * al; side.rod([[0, .5 * J[0][1] * L, .5 * J[0][1] * L], [.3, J[0][1] * L, J[0][1] * L], [1, .7 * J[0][1] * L, .7 * J[0][1] * L]], S0, SCAPE, FEELER, 12, 14, 0);
  { const cuts = [0]; J.slice(1).forEach(j => cuts.push(cuts[cuts.length - 1] + j[0] / sum * al)); const T = cuts[cuts.length - 1], hit = s => { let k = 0; while (k < J.length - 2 && s > cuts[k + 1]) k++; return [k, clamp((s - cuts[k]) / (cuts[k + 1] - cuts[k]))] }, bend = A.bend || 0;
    side.sheet((u, v) => { const s = v * T, [k, q] = hit(s), j = J[k + 1], a = u * TAU, r = j[1] * L * lerp(.62, 1, Math.sin(Math.PI * Math.min(1, .12 + q * .8)) ** .7) * Math.sqrt(clamp((1 - v) / .012 + .02)), saw = Math.max(0, Math.sin(a)) * (j[2] || 0) * L * q; return [Math.sin(a) * r + saw + bend * T * v * v, Math.cos(a) * r * .85 - .06 * T * v * v, s] }, 14, 12 * J.length, LASH, FEELER, (u, v) => { const [k, q] = hit(v * T); return [(u - .5) * TAU * J[k + 1][1] * L, v * T, k + 1 >= J.length - (A.club || 0) ? 2 : 1, k + Math.min(.999, q)] });
    // a fan: leaves hinged side by side on the last joints of the stalk, all on its inner side
    if (A.fan) for (let i = 0; i < A.fan.n; i++) { const z0 = T - (A.fan.n - 1 - i) * (A.fan.gap || .010) * L - .002 * L, f = z0 / T, o = [bend * T * f * f, -.06 * T * f * f, z0], sp = (i - (A.fan.n - 1) / 2) * (A.fan.open || .10); side.sheet((u, v) => { const a = u * TAU, h = Math.sin(Math.PI * clamp(v * .9 + .08)) ** .5, d = v * A.fan.len * L; return [o[0] - d * .85, o[1] + Math.cos(a) * .013 * L * h, o[2] + d * (.45 + sp) + Math.sin(a) * .0045 * L * h] }, 12, 14, LASH, FEELER, (u, v) => [u * .05 * L, v * A.fan.len * L, 2, .5]) } }
  // jaws: each bows out from the front of the head and curves in to a point. bow, meet: shares of its length; tooth: [how far along, size]
  const j = F.jaw; if (j) { const l = j.length * L, o = hp([j.out ?? .5, j.low ?? -.3, .82]), xt = (j.meet ?? .1) * g.hw; side.sheet((u, v) => { const a = u * TAU, r = j.wide * L * Math.sqrt(1 - v ** 1.6 * .999) * lerp(1, .62, v), x = lerp(o[0], xt, v * v) + (j.bow ?? .2) * l * Math.sin(Math.PI * v), th = j.tooth ? j.tooth[1] * L * Math.exp(-(((v - j.tooth[0]) / .06) ** 2)) * Math.max(0, -Math.sin(a)) ** 2 : 0; return [x + Math.sin(a) * r - th, o[1] + Math.cos(a) * r * .6 + (j.up || 0) * l * v * v, o[2] - .012 * L + l * v] }, 16, 40, JAW, HORN, (u, v) => [u * .1 * L, v * l, 0, v]) }
  // legs
  F.legs.forEach((leg, k) => { const w = leg.wide.map(x => x * L), l = leg.long.map(x => x * L), b = LEG + 4 * k;
    side.rod([[0, w[0] * .9, w[0] * .8], [.5, w[0], w[0] * .9], [1, w[0] * .6, w[0] * .6]], l[0], b, LIMB, 14, 12);
    side.rod([[0, w[1] * .45, w[1] * .45], [.45, w[1], w[1] * .72], [.85, w[1] * .75, w[1] * .6], [1, w[1] * .5, w[1] * .5]], l[1], b + 1, LIMB, 16, 24, 1);
    side.rod([[0, w[2] * .6, w[2] * .6], [.12, w[2] * .75, w[2] * .7], [.85, w[2] * (leg.flare || 1.05), w[2] * .75], [1, w[2] * .9, w[2] * .6]], l[2], b + 2, LIMB, 14, 24);
    for (let s = 0; s < (leg.teeth || 0); s++) { const at = 1 - .06 - s * .2; side.sheet((u, v) => { const a = u * TAU, r = .010 * L * (1 - v); return [w[2] * .7 + v * .028 * L, Math.cos(a) * r, l[2] * at + Math.sin(a) * r + v * .012 * L] }, 8, 6, b + 2, LIMB, (u, v) => [u * .02, v * .02, 0, .5]) }
    for (const s of [-1, 1]) side.sheet((u, v) => { const a = u * TAU, r = .0045 * L * (1 - v); return [s * w[2] * .5 + Math.sin(a) * r, -w[2] * .3 + Math.cos(a) * r - v * .006 * L, l[2] * .985 + v * .03 * L] }, 8, 8, b + 2, LIMB, (u, v) => [u * .02, v * .02, 0, .5]);      // spurs at the end of the shin
    const N = leg.toes || 5; side.sheet((u, v) => { const x = v * N, i = Math.min(N - 1, Math.floor(x)), q = x - i, last = i === N - 1, a = u * TAU, r = w[3] * (last ? .62 : (leg.pads || 1) * lerp(.6, 1.05, q)) * (q > .93 && !last ? .6 : 1) * Math.sqrt(clamp((1 - v) / .02 + .02)); return [Math.sin(a) * r, Math.cos(a) * r * .7, v * l[3]] }, 12, N * 10, b + 3, LIMB, (u, v) => [(u - .5) * TAU * w[3], v * l[3], 0, v]);
    for (const s of [-1, 1]) side.sheet((u, v) => { const a = u * TAU, r = .0055 * L * (1 - v) ** .7, q = v * 1.5; return [s * (.004 * L + .017 * L * Math.sin(q)) + Math.sin(a) * r, -.012 * L * (1 - Math.cos(q)) + Math.cos(a) * r, l[3] * .985 + .024 * L * Math.sin(q)] }, 8, 10, b + 3, LIMB, (u, v) => [u * .02, v * .03, 0, .9]);
  });
  return { g, body, side };
}

// The flight wing: a clear sheet folded away under the case. Its outline and few strong front veins are the common beetle plan (estimated, not traced for each species).
const FLAP = [[0, .02], [.12, .075], [.35, .10], [.55, .095], [.75, .06], [.92, -.01], [1, -.085], [.96, -.17], [.82, -.25], [.6, -.31], [.4, -.335], [.2, -.31], [.06, -.2], [0, -.06]];
const VEIN = [[[0, .01], [.2, .07], [.45, .088], [.60, .075]], [[0, 0], [.2, .045], [.45, .055], [.58, .055]], [[0, -.02], [.25, -.03], [.5, -.06], [.72, -.11]], [[.03, -.04], [.2, -.11], [.4, -.2], [.5, -.30]], [[.60, .075], [.75, .02], [.9, -.06]], [[.58, .055], [.7, -.03], [.8, -.14]]];

const VS = HEAD + CAMERA + `uniform mat4 uBone[${BONES}];
vec3 skin(vec3 p,float b){ return (uBone[int(b+.5)]*vec4(p,1.)).xyz; }
` + PAGE + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aU; out vec3 vN,vW,vL; out vec4 vU; flat out int vK;
void main(){ vec3 a=skin(aP.xyz,aP.w),b=skin(aP.xyz+aN.xyz*.05,aP.w); vec4 w=world(a); vN=mat3(uM)*(normalize(b-a)*vec3(uSide,1.,1.)); if(uShadow>.5) w=drop(w); vW=w.xyz; vL=aP.xyz; vU=aU; vK=int(aN.w+.5); gl_Position=uVP*w; }`;
const FS = HEAD + KIT + `uniform float uPx;` + CAST + `
in vec3 vN,vW,vL; in vec4 vU; flat in int vK; out vec4 o; uniform vec3 uEye,uSun,cPaper,cInk,cLead,cLeg,cHorn,cTip,cThigh,cHead,cNape,cMouth,cUnder,cUnder2,cScut,cRim,cBelly,cGut,cLamp,cFeel,cClub,cSoft,cEye; uniform float uInk,uDraw,uShadow,uDark,uLen,uSheen,uGloss; uniform sampler2D uTint; uniform vec3 uMark,uLamp; uniform float uEnd,uMouth,uCollar,uChest,uRim,uPatch,uEdge;
void main(){
  if(uShadow>.5){ o=vec4(shadow(uDark*.9),1.); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; vec3 Hh=normalize(uSun+V); float ink=smoothstep(0.,.25,uInk),face=max(dot(N,V),0.),lit=dot(N,uSun);
  float mm=1./max(length(vec3(length(dFdx(vL)),length(dFdy(vL)),0.))*.7071,1e-7)/uPx,line=0.,gloss=uGloss,shine=.55; vec3 base; vec2 uv=vU.xy; bool photo=vK<=${BELLY}||vK==${HULL}; float metal=0.;
  if(vK==${BACK}){ base=texture(uTint,vec2(vU.y,clamp(vU.x,.004,.992))).rgb; uv=vL.xz; metal=uSheen;
    if(vU.w>.5) base=cSoft; else if(vU.z<1.5&&uCollar>.5) base=mix(base,cRim*(.85+.4*vn(vL.xz*90./uLen)),smoothstep(.86,.91,vU.x)*.9); else if(vU.z>2.5){ float h=.0035*uLen; line=smoothstep(1.6,.4,abs(vL.x)/h)*step(uMark.x,vU.y)*.9; if(uEnd<.99) line=max(line,smoothstep(.013,.006,uEnd-vU.y)); float e=(vU.z-3.)/.9; base=mix(base,cRim*(.85+.4*vn(vL.xz*90./uLen)),smoothstep(.93-uRim,.95-uRim,e)*step(.0001,uRim)); } }
  else if(vK==${BELLY}){ uv=vL.xz; shine=.35; float t=vU.y,k=(t-uMark.y)/(1.-uMark.y),j=k*5.4,w=abs(fract(j)-.5); base=mix(cBelly,cGut,smoothstep(-.02,.02,k)); base*=.86+.28*vn(uv*vec2(38.,16.)/uLen*4.); if(uChest>.5) base=mix(base,mix(cUnder,cUnder2,max(smoothstep(.55,.7,vU.x),smoothstep(.035,.02,t))),step(t,uMark.z)); line=smoothstep(.47,.5,w)*step(0.,k)*step(k,.97)*.8*step(vU.x,.93);
    line=max(line,max(smoothstep(.006,.002,abs(t-uMark.z)),smoothstep(.006,.002,abs(t-mix(uMark.z,uMark.y,.45)-.03*vU.x)))*.8*step(k,0.)); line=max(line,smoothstep(.004,.001,abs(vL.x)/uLen)*step(uMark.z,t)*step(k,0.)*.5);
    if(uLamp.y>0.) base=mix(base,cLamp*(.9+.2*vn(uv*8.)),smoothstep(uLamp.x,uLamp.x+.006,t)*smoothstep(uLamp.y,uLamp.y-.006,t)*smoothstep(uLamp.z,uLamp.z-.05,vU.x)); base=mix(base,cRim,smoothstep(uEdge,uEdge+.02,vU.x)*step(uMark.z+.01,t)*step(uEdge,.99)); }
  else if(vK==${HULL}){ base=vU.z<1.5?cScut:mix(cHead,cNape,smoothstep(.40,.50,vU.w)); if(uMouth>.5&&vU.z>1.5) base=mix(cMouth,base,smoothstep(.20,.215,vU.w)); uv=vU.z>1.5?vU.xy:vL.xz; metal=uSheen; base*=.9+.2*vn(uv*vec2(60.,60.)/uLen*2.); base*=1.-.26*smoothstep(.30,.12,vn(uv*280./uLen*2.)); }
  else if(vK==${LIMB}||vK==${HORN}){ base=vK==${HORN}?mix(cHorn,cTip,vU.z>.5?0.:smoothstep(.35,.7,vU.w)):vU.z>.5?mix(cLeg,cThigh,uPatch>.5?smoothstep(.2,.32,vU.w)*smoothstep(.85,.7,vU.w):1.):cLeg; shine=.6; metal=uSheen*.5; }
  else if(vK==${EYE}){ base=cEye; gloss=90.; shine=1.; }
  else if(vK==${FEELER}){ base=vU.z>1.5?cClub:cFeel; shine=.3; float k=fract(vU.w); if(vU.z>.5) line=smoothstep(.10,.03,min(k,1.-k)); }
  else if(vK==${TUFT}){ base=vec3(.93,.92,.86)*(.8+.3*vn(vU.xy*vec2(9.,2.))); shine=0.; }
  else { base=cSoft; shine=.2; if(vU.w<.5) line=smoothstep(.12,.0,abs(fract(vU.y*11.)-.5))*.5; }
  float lum=dot(base,vec3(.3,.59,.11)),sp=pow(max(dot(N,Hh),0.),gloss)*shine,wide=pow(max(dot(N,Hh),0.),6.),rim=pow(1.-face,3.);
  // a metallic shell throws its own colour back, not white
  base*=1.+metal*(1.1*wide-.25*rim);
  float eyes=0.; vec3 extra=vec3(0.);
  if(vK==${EYE}){ float D=.022,fp=D*mm,on=smoothstep(3.6,8.,fp); if(on>0.){ vec2 g=vU.xy/D,S=vec2(1.,1.7320508),a=mod(g,S)-S*.5,b=mod(g-S*.5,S)-S*.5,q=dot(a,a)<dot(b,b)?a:b,h=abs(q); float e=.5-max(h.x*.5+h.y*.8660254,h.x),r=h2(floor((g-q)*4.+.5)*.37); vec3 c=base*(.7+1.1*max(lit,0.))*(.85+.3*r)+smoothstep(.2,.08,length(q-vec2(-.12,.16)))*(.12+.5*wide); extra=mix(c,vec3(.02),1.-smoothstep(.02,.09,e)); eyes=on; } }
  // colour laid on in washes, then the pen: lines gather where the light leaves
  vec3 c=base*(.80+.42*clamp(lit,0.,1.))+rim*.10*(1.-lum)+wide*.10*shine; c=mix(c,vec3(1.,.995,.98),clamp(sp*(photo?.55:.8),0.,.85));
  float g1=length(vec2(dFdx(uv.y),dFdy(uv.y))),g2=length(vec2(dFdx(uv.x),dFdy(uv.x))),wob=(vn(uv*vec2(1.1,2.3)*30./uLen)-.5)*.006*uLen;
  float dark=clamp(.66-lit*.95-.25*wide,0.,.8)*mix(.75,1.,smoothstep(.05,.4,lum)),A=rule(uv.y+wob+uv.x*.35,uv.x,g1+.35*g2,dark,uPx*2.4,3.),B=rule(uv.x-uv.y*.5+wob,uv.y,g2+.5*g1,clamp(dark-.35,0.,.6),uPx*2.6,8.);
  float edge=smoothstep(.30,.12,face)*(vK==${EYE}?.5:1.),K=max(max(A,B)*.85,max(edge*.92,line)); K*=step(h1(floor(uv.y*3.+uv.x))*.4,uDraw*1.3);
  c=mix(c,mix(cInk,base*.25,.45),K); if(eyes>0.) c=mix(c,extra,eyes);
  // before anyone has seen one: bare pencil
  float tooth=vn(gl_FragCoord.xy/uPx*1.3),t2=clamp((1.-lum)*.55+.35*dark-.3*wide,0.,.85),R=rule(uv.y+uv.x*.35+wob,uv.x,g1+.35*g2,t2,uPx*2.4,5.)*step(h1(floor(uv.y*3.))*.6,uDraw*1.3); vec3 lead=mix(cPaper,cLead,max(R*(.45+.4*tooth),K*.75));
  o=vec4(mix(lead,c,ink),1.);
}`;
const WVS = HEAD + CAMERA + PAGE + `layout(location=0) in vec4 aP; uniform mat4 uWingM; uniform float uSpan,uFlex; out vec2 vP; out float vE; out vec3 vN;
void main(){ float s=aP.x*uSpan; vec3 p=vec3(s,uFlex*s*aP.x*(.4-aP.y),aP.y*uSpan); vec4 w=world((uWingM*vec4(p,1.)).xyz); vN=mat3(uM)*(mat3(uWingM)*vec3(0.,1.,0.)*vec3(uSide,1.,1.)); if(uShadow>.5) w=drop(w); vP=aP.xy; vE=aP.z; gl_Position=uVP*w; }`;
const WFS = HEAD + KIT + `uniform float uPx;` + CAST + `in vec2 vP; in float vE; in vec3 vN; out vec4 o; uniform vec3 cInk,cLead,uSun; uniform float uInk,uShadow,uDark,uShow;
void main(){ if(uShadow>.5){ o=vec4(shadow(uDark*.45*uShow),1.); return; } float w=fwidth(vE); if(vE>1.5){ o=vec4(mix(cLead,mix(cInk,vec3(.36,.22,.12),.5),uInk),.8*uShow); return; }
  float R=rule(vP.y+vP.x*.2,vP.x,length(vec2(dFdx(vP.y+vP.x*.2),dFdy(vP.y+vP.x*.2))),.14,uPx*3.4,2.),h=pow(abs(normalize(vN).z),2.); vec3 c=mix(vec3(.66,.58,.46),vec3(.86,.86,.84),h*.6); o=vec4(mix(c,cInk,R*.6),(.26+R*.4)*uShow); }`;

export async function dress({ gl, prog, vao, set, show, geo, fam: F }) {
  const { g, body: B0, side: S0 } = build(geo, F), L = g.L, unit = 1 / (geo.near || 1), solid = m => vao(new Float32Array(m.v), new Uint32Array(m.i), [4, 4, 4]), body = solid(B0), side = solid(S0), P = { body: prog(VS, FS), wing: prog(WVS, WFS) };
  const wing = (() => { const v = [], ix = [], c = [.45, -.1]; const ring = []; for (let k = 0; k < FLAP.length; k++) { const [a, b, d, e] = [-1, 0, 1, 2].map(j => FLAP[(k + j + FLAP.length) % FLAP.length]); for (let s = 0; s < 6; s++) { const t = s / 6; ring.push([0, 1].map(i => .5 * (2 * b[i] + (d[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * d[i] - e[i]) * t * t + (3 * b[i] - a[i] - 3 * d[i] + e[i]) * t ** 3))) } }
    for (let r = 0; r <= 6; r++) for (const p of ring) v.push(lerp(c[0], p[0], r / 6), lerp(c[1], p[1], r / 6), r / 6, 0); const n = ring.length; for (let r = 0; r < 6; r++) for (let k = 0; k < n; k++) { const a = r * n + k, b = r * n + (k + 1) % n; ix.push(a, b, a + n, b, b + n, a + n) }
    const strip = (pts, w) => { const b = v.length / 4; pts.forEach((p, k) => { const q = pts[Math.min(k + 1, pts.length - 1)], o = pts[Math.max(0, k - 1)], d = [q[0] - o[0], q[1] - o[1]], l = Math.hypot(...d) || 1; for (const s of [-1, 1]) v.push(p[0] - d[1] / l * w * s, p[1] + d[0] / l * w * s, 2, 0); if (k) ix.push(b + 2 * k - 2, b + 2 * k - 1, b + 2 * k, b + 2 * k - 1, b + 2 * k + 1, b + 2 * k) }) };
    strip([...ring, ring[0]], .0035); VEIN.forEach((q, i) => strip(q, i < 2 ? .007 : .004)); return vao(new Float32Array(v), new Uint32Array(ix), [4]) })();
  // legs: hip on the body, ankle where the pose puts it; the knee is found between them, always bent upward and out
  const hips = F.legs.map(l => { const t = lerp(g.neck, 1, l.at); return [g.half(t) * (l.in ?? .5), -g.low(t) * .62, g.zed(t)] }), long = F.legs.map(l => l.long.map(x => x * L)), deep = Math.max(...Array.from({ length: 20 }, (_, i) => g.low(.2 + i * .03))) * .82, ground = -deep - (F.stand ?? .06) * L;
  const wide = Math.max(...geo.half), far = F.legs.map(l => l.reach), ankle = { stand: hips.map((h, k) => [h[0] + far[k][0] * L, ground + .012 * L, h[2] + far[k][1] * L]), fly: hips.map((h, k) => [h[0] + far[k][0] * L * [.62, .95, .55][k], -deep - [.02, .10, .10][k] * L, h[2] + [.08, -.03, -.26][k] * L]), plate: hips.map((h, k) => [h[0] + far[k][0] * L * 1.12, -deep * .35, h[2] + far[k][1] * L * 1.25]) };
  const toe = { stand: [[.55, -.04, .8], [.95, -.04, .1], [.45, -.04, -.9]], fly: [[.2, -.5, .8], [.5, -.6, -.5], [.2, -.35, -.95]], plate: [[.6, -.1, .8], [.95, -.1, -.1], [.45, -.1, -.9]] };
  const knee = (a, c, l1, l2, up) => { const d = add(c, a, -1), D = Math.min(Math.hypot(...d), (l1 + l2) * .995), u = unit3(d), x = (D * D + l1 * l1 - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = unit3(add(up, u, -dot(up, u))); return add(add(a, u, x), n, h) };
  const bones = [new Float32Array(16 * BONES), new Float32Array(16 * BONES)], wm = [new Float32Array(16), new Float32Array(16)], V = { stand: 1, open: 0, flex: 0, show: 0 }, A = F.antenna, root = g.hp(A.root);
  const hinge = [g.half(g.waist + .02) * .5, g.top(g.waist + .02) * .8, g.zed(g.waist + .015)], span = (g.end - g.waist) * L * (F.wing?.span || 1.25);
  function move(S, dt) {
    if (geo.lamp) look.cLamp = lamp.map((x, i) => lerp(x, [1, .97, .36][i], S.lit || 0)); V.lit = S.lit || 0;      // the lantern lights as it swoops up
    const life = ease(0, 1, S.life), sit = ease(0, 1, S.perch), t = S.t, calm = ease(1.06, 1.45, S.Z), air = life * (1 - calm) * (S.going ? 1 : (1 - sit) * ease(.05, .35, S.beat)); V.open += (air - V.open) * (1 - Math.exp(-7 * dt)); const o = ease(0, 1, V.open), beat = o * lerp(.25, 1, S.beat); V.show = ease(.25, .8, V.open); V.stand = Math.max(S.stand, 1 - ease(0, .6, V.open)); V.flex = -.22 * Math.sin(S.ph) * beat;
    [1, -1].forEach((s, i) => { const B = bones[i], at = (k, m) => B.set(m, 16 * k), id = frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); at(BODY, id);
      // the case lifts and swings forward about its shoulder, and rocks a little with each beat
      const lift = o * ((F.wing?.lift ?? 1.0) + .05 * Math.sin(S.ph)), swing = o * (F.wing?.swing ?? .85), turn = v => spin(spin(v, [0, 0, 1], lift), [0, 1, 0], -swing), [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(turn), c = frame(x, y, z, [0, 0, 0]), q = put(c, hinge); at(CASE, frame(x, y, z, add(hinge, q, -1)));
      const sway = (.10 * Math.sin(t * 2.1 + i * 1.7) + .05 * Math.sin(t * 4.3 + i * 3)) * life * (1 - calm), d0 = A.scape, d1 = mix3(A.whip, add(A.whip, [.15, .25, -.2]), air), m0 = along(root, add(d0, [sway * .4, sway * .4, 0]), [0, 1, .1]), e = put(m0, [0, 0, A.joints[0][0] / A.joints.reduce((a, b) => a + b[0], 0) * A.length * L * .97]); at(SCAPE, m0); at(LASH, along(e, add(d1, [sway - s * S.ant[0] * .3, sway + S.ant[1] * .4, 0]), [0, 1, .1]));
      at(JAW, frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [.012 * L * sway, 0, 0]));
      F.legs.forEach((leg, k) => { const l = long[k], b = LEG + 4 * k, step = (1 - V.stand) * life * (1 - calm) * .012 * L; let a = add(mix3(mix3(ankle.plate[k], ankle.fly[k], life), ankle.stand[k], V.stand), [Math.sin(t * 1.3 + k * 2 + i) * step, Math.sin(t * 1.7 + k + i * 2) * step, Math.sin(t * 1.1 + k * 3) * step]); if (S.tread) { const q = S.tread([a[0] * s, a[1], a[2]]), d = add([q[0] * s, q[1], q[2]], a, -1), far = Math.hypot(...d), most = (l[1] + l[2]) * .8; a = add(a, d, Math.min(1, most / (far || 1))) }      // a planted foot stays where it is while the body moves
        const h = hips[k], out = unit3([.75, -.35, [.35, 0, -.35][k]]), e1 = add(h, out, l[0] * .9), kn = knee(e1, a, l[1], l[2], [.35, 1, [.25, 0, -.1][k]]), an = add(kn, unit3(add(a, kn, -1)), l[2]), f = mix3(mix3(toe.plate[k], toe.fly[k], life), toe.stand[k], V.stand), edge = [-.2, .3, [1, .2, -1][k]];
        at(b, along(h, out, [0, 0, 1])); at(b + 1, along(e1, add(kn, e1, -1), [0, .2, 1])); at(b + 2, along(kn, add(an, kn, -1), [.3, .9, .1])); at(b + 3, along(an, f, [0, 1, 0])) });
      // the flight wing sweeps up and down and turns over at each end of the stroke; folded, it shrinks back under the case
      const st = -.06 + .78 * Math.cos(S.ph) * beat, tw = .7 * Math.sin(S.ph) * beat, x1 = unit3([Math.cos(st) * .97, Math.sin(st), -.12 + .25 * Math.sin(st)]), z1 = unit3(add(spin([0, .18, 1], x1, tw), x1, -dot(spin([0, .18, 1], x1, tw), x1))), k_ = Math.max(.02, V.show); wm[i].set(frame(x1.map(v => v * k_), cross(z1, x1), z1.map(v => v * k_), [hinge[0] * .9, hinge[1] * .8, hinge[2] - .05 * L]));
    });
  }
  const rgb = c => c.map(x => x / 255), lamp = rgb(geo.lamp?.[3] || [0, 0, 0]), dark = geo.leg, look = { cLeg: rgb(geo.leg), cThigh: rgb(geo.thigh || geo.leg), uPatch: geo.patch ? 1 : 0, cHorn: rgb(geo.horn || geo.leg), cTip: rgb(geo.tip || geo.horn || geo.leg), cHead: rgb(geo.head || geo.leg), cNape: rgb(geo.nape || geo.head || geo.leg), uChest: geo.under ? 1 : 0, uEnd: g.end, uMouth: geo.mouth ? 1 : 0, cMouth: rgb(geo.mouth || dark), uCollar: geo.collarRim ? 1 : 0, cUnder: rgb(geo.under?.[0] || dark), cUnder2: rgb(geo.under?.[1] || dark), cScut: rgb(geo.scut || geo.leg), cRim: rgb(geo.rim?.[1] || [0, 0, 0]), uRim: geo.rim?.[0] || 0, uEdge: geo.edge || 1, cBelly: rgb(geo.belly || dark), cGut: rgb(geo.gut || geo.belly || dark), cLamp: rgb(geo.lamp?.[3] || [0, 0, 0]), uLamp: geo.lamp ? geo.lamp.slice(0, 3) : [0, 0, 0], cFeel: rgb(geo.feeler), cClub: rgb(geo.club || geo.feeler), cSoft: rgb(geo.soft || geo.gut || geo.belly || [60, 48, 40]), cEye: rgb(geo.eye || F.head.rgb || [24, 20, 20]), uLen: L, uSheen: geo.sheen || 0, uGloss: F.gloss || 38, uMark: [g.waist + (F.scutellum ?? .05) * .9, lerp(g.waist, 1, .42), g.waist + .01] };
  function paint({ all, use, size: [w, h], dark, over }) {
    const solidly = p => { set(p, { uSide: 1, uBone: bones[0] }); show(body); [1, -1].forEach((m, i) => { set(p, { uSide: m, uBone: bones[i] }); show(side) }) }, wings = (p, only) => { if (V.show > .02) for (const i of only || [0, 1]) { set(p, { uSide: i ? -1 : 1, uWingM: wm[i], uSpan: span, uFlex: V.flex, uShow: V.show }); show(wing) } };
    if (dark > .01) { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); const sh = { uShadow: 1, uDark: dark }; use(P.wing, sh); wings(P.wing); use(P.body, { ...sh, ...look }); solidly(P.body); gl.blendEquation(gl.FUNC_ADD) }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); use(P.body, look); solidly(P.body);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use(P.wing, {}); wings(P.wing, all.uM[2] > 0 ? [1, 0] : [0, 1]); gl.depthMask(true); if (V.show > .02 && all.uM[6] > 0) { gl.disable(gl.BLEND); use(P.body, look); [1, -1].forEach((m, i) => { set(P.body, { uSide: m, uBone: bones[i] }); show(side) }) }      // seen from above, the raised cases hide the roots of the wings
    gl.bindVertexArray(null);
  }
  const key = () => [V.lit, ...bones[0].slice(16 * LASH + 8, 16 * LASH + 11), ...bones[1].slice(16 * LASH + 8, 16 * LASH + 11), ...bones[0].slice(16 * CASE, 16 * CASE + 12), ...bones[0].slice(16 * (LEG + 6) + 12, 16 * (LEG + 6) + 15), ...wm[0]].map(x => x * 9);
  const pose = F.pose || { fly: [[.3, .86, .3], [-.2, -.24, .92]], perch: [[-.88, .1, .46], [.12, .94, .32]] };
  return { whereIs: (s, b, p) => { const q = put([...bones[s].slice(16 * b, 16 * b + 16)], p); return [s ? -q[0] : q[0], q[1], q[2]] }, unit, pose, foot: [0, ground, 0], move, paint, key, extra: [body, side, wing], free: () => { for (const p of Object.values(P)) gl.deleteProgram(p.p) }, hairs: 0 };
}
