// How each insect sits on a plant, a trunk or the ground: which way up, how its wings are held, what its feet hold.
// exo.perch({ on, dir, wide, asleep }) loads this file and flies the insect there; what it stands on is drawn by the page.
//   on     flower, leaf, underside, stem, bark, ground. Left out: where this kind most often sits
//   dir    which way the stem, midrib or trunk points on the page, degrees clockwise from straight up
//   wide   half the thickness of a stem, px     asleep: as it spends the night
// Asked again for the same perch, it stays and changes: asleep or awake over a few seconds, and a dir that swings a little (up to 40 degrees, a plant in the wind)
// is followed as a stalk is, a moment late and past the mark. So a page may call perch() on every frame.
// The numbers come from photos of living insects and the pages named here; README.md, "Resting", says which is which.
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), D = Math.PI / 180;

// Wings. flap [low, high] in radians (0 level, 1.5 shut over the back, below 0 a roof); sweep [forewing, hindwing] towards the tail; under: how much lower the hindwing lies
const WINGS = {
  shut: { flap: [1.50, 1.54], sweep: [-.72, -.42] },              // over the back, edge to edge, the hindwings hiding most of the abdomen
  held: { flap: [1.40, 1.46], sweep: [-.50, .10] },               // the same, a little higher
  sun: { flap: [.16, .62], sweep: [-.30, -.24] },                  // opened to the sun, slowly raised and lowered
  flat: { flap: [.16, .62], sweep: [-.12, .02] },                 // the monarch's own way of the same
  open: { flap: [.02, .16], sweep: [-.34, -.27] },                // held out level
  feed: { flap: [.55, 1.42], sweep: [-.30, .06] },                // on a flower they open and close
  half: { flap: [.70, .95], sweep: [-.25, .04] },
  grass: { flap: [1.46, 1.52], sweep: [-1.30, -.42], under: 0 },             // small skippers: shut, the hindwing's underside in full view
  jet: { flap: [.88, 1.02], sweep: [-.45, -.05], under: .72 },    // the grass skippers: forewings half raised, hindwings flat
  delta: { flap: [-.10, -.06], sweep: [-1.52, -1.15], fan: .5 },              // a flat triangle, forewings over the hindwings
  wide: { flap: [-.06, -.02], sweep: [-1.16, -.86], fan: .14 },            // the same, spread wider
  bird: { flap: [.10, .24], sweep: [-.95, -.55] },                // the foresters: drawn back, a little apart
};
// back: this much further towards the tail. own: numbers of this one's own, over the family's. side: how far it is shown from the side
// head: 'up', 'down' or 'any' on a trunk or stem. rear: how far the front is raised, degrees. day: wings by surface, or one for all
const KIND = {
  milkweed: { on: 'flower', wings: 'held', flower: 'feed', leaf: 'flat' }, swallowtail: { on: 'flower', wings: 'open', flower: 'half', rear: 10 },
  brushfoot: { on: 'leaf', wings: 'sun', flower: 'feed' }, white: { on: 'flower', wings: 'shut' }, gossamer: { on: 'leaf', wings: 'shut' }, satyr: { on: 'leaf', wings: 'shut' }, skipper: { on: 'leaf', wings: 'grass', ground: 'jet', rear: 15 },
  silkmoth: { on: 'bark' }, sphinx: { on: 'bark' }, tiger: { on: 'leaf' }, noctuid: { on: 'bark' }, geometer: { on: 'leaf' }, tussock: { on: 'bark' },
  bumblebee: { on: 'flower' }, paperwasp: { on: 'leaf' }, yellowjacket: { on: 'leaf' }, baldfaced: { on: 'leaf' }, cicadakiller: { on: 'leaf' }, goldendigger: { on: 'flower' }, scoliid: { on: 'flower' }, helophilus: { on: 'flower' }, eristalis: { on: 'flower' }, toxomerus: { on: 'flower' }, beefly: { on: 'leaf' }, ladybird: { on: 'stem', head: 'any' }, firefly: { on: 'leaf' }, tigerbeetle: { on: 'ground', rear: 14 }, click: { on: 'bark' },
  caterpillar: { on: 'leaf' }, grasshopper: { on: 'stem' }, ant: { on: 'bark', roams: 14 },
};
const ONE = {
  'mourning-cloak': { on: 'bark', wings: 'open' }, 'compton-tortoiseshell': { on: 'bark', wings: 'open', own: { sweep: [-.27, -.14] } }, buckeye: { on: 'ground', wings: 'open' }, 'red-spotted-purple': { on: 'leaf', wings: 'sun' }, 'red-admiral': { on: 'bark' },
  'clouded-sulphur': { on: 'flower', wings: 'shut', level: .24, own: { flap: [1.55, 1.57] } }, 'orange-sulphur': { on: 'flower', wings: 'shut', level: .24, own: { flap: [1.55, 1.57] } },      // almost never seen open at rest
  'eastern-comma': { on: 'bark', wings: 'shut' }, 'question-mark': { on: 'bark', wings: 'shut' }, 'milberts-tortoiseshell': { on: 'leaf', wings: 'sun', own: { sweep: [-.42, -.2] } },
  'hackberry-emperor': { on: 'bark', head: 'down', wings: 'shut' }, 'northern-pearly-eye': { on: 'bark', head: 'down' },       // Missouri Department of Conservation field guide, both
  'silver-spotted-skipper': { wings: 'held', ground: 'held', rear: 12 }, 'juvenals-duskywing': { on: 'ground', wings: 'open', ground: 'open', flower: 'open' },
  'white-underwing': { head: 'up', wings: 'delta', back: .34 },                                        // 11 of 11 head up, unlike most underwings: Sargent & Keiper 1969
  'phigalia-titea': { on: 'bark', wings: 'wide', own: { sweep: [-1.42, -1.2], fan: .5, fore: 1 } }, 'epimecis-hortaria': { on: 'bark' }, 'haematopis-grataria': { wings: 'wide', own: { sweep: [-1.22, -1.0], fan: .2 } }, 'hypena-scabra': { on: 'leaf', wings: 'delta' }, 'acronicta-americana': { wings: 'delta', back: .14 },
  'eight-spotted-forester': { on: 'leaf', wings: 'bird' }, 'psychomorpha-epimenis': { on: 'leaf', wings: 'bird' }, 'atteva-aurea': { on: 'flower', rear: 16 },
  // hawk moths hold their wings out in a wide triangle, the belly bare between them; some moths fold a steep roof, shown a little from the side
  'eumorpha-pandorus': { own: { flap: [-.10, -.06], sweep: [-1.22, -1.0], fan: .15, lift: .3 } }, 'darapsa-myron': { own: { flap: [-.10, -.06], sweep: [-1.24, -.85], fan: .3, lift: .3 } },
  'amphion-floridensis': { on: 'leaf', own: { flap: [-.08, -.04], sweep: [-.80, -.38], fan: .1, lift: .3 } }, 'snowberry-clearwing': { on: 'leaf', own: { flap: [.02, .06], sweep: [-1.30, -1.25], fan: .3, lift: .3 } },
  'automeris-io': { own: { flap: [-.26, -.2], sweep: [-1.62, -1.05], fan: .95, lift: 4.2 } }, 'noctua-pronuba': { on: 'ground', own: { flap: [-.26, -.24], sweep: [-1.90, -1.80], fan: .95 } },
  'nadata-gibbosa': { side: .6, own: { flap: [-1.0, -.96], sweep: [-1.80, -1.5] } }, 'anagrapha-falcifera': { on: 'leaf', side: .6, own: { flap: [-.98, -.94], sweep: [-1.84, -1.5] } }, 'malacosoma-americana': { side: .2 },
  'schinia-arcigera': { on: 'flower', own: { flap: [-.42, -.38], sweep: [-1.58, -1.4], fan: .9, lift: 3.4 } }, 'helicoverpa-zea': { on: 'leaf' }, 'mythimna-unipuncta': { on: 'leaf' },
  'pterophylla-camellifolia': { on: 'leaf' }, 'dissosteira-carolina': { on: 'ground' }, 'chortophaga-viridifasciata': { on: 'ground' }, 'woolly-bear-caterpillar': { on: 'ground' }, 'black-swallowtail-caterpillar': { on: 'stem' },
};
const UPRIGHT = { shut: 1, held: 1, feed: 1, half: 1, jet: 1, grass: 1 };

/** @returns q: how it stands, n: the way its perch faces, axis: the way the stem runs, r: half its thickness (0: a flat place), rest: its wings, sip, roams */
function stand({ on, dir = 0, wide = 5, asleep = false }, fam, name, pose) {
  const k = { head: 'up', rear: 0, ...(KIND[fam.name] || KIND[fam.kin]), ...ONE[name] }, where = on || k.on, lies = where === 'stem' || where === 'bark', walks = fam.plan === 'jumper' || fam.plan === 'walker' || fam.plan === 'crawler';
  const day = (KIND[fam.name] || KIND[fam.kin])?.wings, wings = !day && !k.wings ? '' : asleep && day ? 'shut' : k[where] || k.wings, turn = (dir + (k.head === 'down' && lies ? 180 : 0)) * D, axis = [Math.sin(turn), Math.cos(turn), 0], side = [-axis[1], axis[0], 0];
  // which way the perch faces. Wings shut over the back would be a thin line seen from above, so those kinds are shown from the side
  const flat = !UPRIGHT[wings], from = (s, u, z) => norm([0, 1, 2].map(i => side[i] * s + [0, u, 0][i] + [0, 0, z][i]));
  let n = where === 'stem' ? from(1, 0, .28) : where === 'underside' ? flat ? [0, 0, 1] : norm([-.35, -.85, .4]) : flat ? from(k.side || .12, .10, 1) : lies ? from(1, 0, .42) : norm([-.30, .80, k.level ?? .52]);
  if (walks && (where !== 'stem' || fam.plan === 'crawler')) n = [0, 0, 1];
  let head = lies || flat || walks ? axis : norm([-.86, .28, .42]); head = norm(head.map((x, i) => x - n[i] * dot(head, n)));
  const a = (asleep ? 0 : k.rear) * D, c = Math.cos(a), s = Math.sin(a), h = head.map((x, i) => x * c + n[i] * s), b = n.map((x, i) => x * c - head[i] * s);
  const w = WINGS[wings]; const splay = +(flat && !!fam.coat && !!fam.hug && where !== 'stem' && where !== 'underside'); return { on: where, q: pose(h, b), n, axis, r: where === 'stem' ? wide : 0, rest: wings ? { ...fam.rest, fan: 0, splay, ...w, sweep: [w.sweep[0] - (k.back || 0), w.sweep[1]], ...k.own } : fam.rest && { ...fam.rest, show: undefined, splay, ...k.own }, sip: where === 'flower' && !asleep, roams: where === 'stem' ? 0 : k.roams || 0 };
}

const mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), blend = (a, b, t) => { const o = { ...a }; for (const k of ['flap', 'sweep']) o[k] = a[k].map((x, i) => mix(x, b[k][i], t)); for (const k of ['fan', 'under', 'lift', 'fore']) o[k] = mix(a[k] || 0, b[k] || 0, t); return o };

/** Walking round it: V.az about the plant's upright (or, over open ground, about the ground's), V.el up or down, radians. Not to where its perch would hide it. */
export function walk(V, a, e, { on, n }) {
  const [lo, hi] = on === 'ground' ? [-1.05, .35] : on === 'bark' ? [-.6, .6] : [-.45, 1.05], within = (x, a, b) => Math.max(a, Math.min(b, x)); V.az += a; V.el = within(V.el + e, lo, hi);
  const most = on === 'bark' ? 1.3 : on !== 'ground' && on !== 'stem' && Math.abs(n[1]) < .5 ? on === 'leaf' ? .85 : 1.75 : 0, f = Math.atan2(n[0], n[2]); if (most) V.az = within(V.az, -most - f, most - f);
}

/** Where a foot goes that would be at v on a flat floor, h above it: round a stem of half-thickness w, or wherever the page's hold() says there is something. unit: mm to one of its own */
export function foot(at, v, h, w, unit) {
  const { n, axis: a, r } = at, on = dot(v, n); let k = 0, o = [0, 0, 0];
  if (r) { const al = dot(v, a), si = v.map((x, i) => x - n[i] * on - a[i] * al), l = Math.hypot(...si) || 1e-6, x = Math.min(l, w * .96); v = v.map((_, i) => a[i] * al + n[i] * on + si[i] / l * x); k = Math.sqrt(w * w - x * x) - w } else if (at.hold) o = at.hold(v.map((x, i) => (x - n[i] * on) * unit), at);
  return v.map((x, i) => x + n[i] * (h + k - on) + o[i] / unit);
}

/** was: the perch it has now. Returns that same object when it need not fly. */
export function settle(ask, fam, name, pose, was) {
  const dir = ask.dir || 0, wide = ask.wide ?? 5, z = +!!ask.asleep, at = asleep => stand({ ...ask, asleep }, fam, name, pose), fresh = at(!!z);
  if (was?.of === name && was.on === fresh.on && was.kind === ask.kind && was.wide === wide && Math.abs(dir - was.dir) < 40) { was.want = { dir, z }; was.sip = fresh.sip; return was }
  const a = at(false), b = at(true), f = ask.fit?.({ ...a, low: ask.low, pose }) || {};
  if (f.tip) for (const p of [a, b, fresh]) { const [x, y, w, o] = f.tip, v = p.q, t = u => { const c = [y * u[2] - w * u[1] + o * u[0], w * u[0] - x * u[2] + o * u[1], x * u[1] - y * u[0] + o * u[2]]; return [u[0] + 2 * (y * c[2] - w * c[1]), u[1] + 2 * (w * c[0] - x * c[2]), u[2] + 2 * (x * c[1] - y * c[0])] };
    p.q = [o * v[0] + x * v[3] + y * v[2] - w * v[1], o * v[1] - x * v[2] + y * v[3] + w * v[0], o * v[2] + x * v[1] - y * v[0] + w * v[3], o * v[3] - x * v[0] - y * v[1] - w * v[2]]; p.n = t(p.n) }      // its perch is steeper there than its kind usually has it: it leans with it
  const s = { ...fresh, ...f, of: name, kind: ask.kind, wide, dir, sway: 0, v: 0, z, want: { dir, z } };
  s.step = (dt, slerp) => {
    const w = s.want, off = w.dir - s.dir - s.sway; if (Math.abs(off) + Math.abs(s.v) < .01 && s.z === w.z) return;
    s.v += dt * (90 * off - 7 * s.v); s.sway += dt * s.v; s.z = s.z < w.z ? Math.min(w.z, s.z + dt / 4) : Math.max(w.z, s.z - dt / 4);
    const t = soft(s.z), h = -s.sway * D / 2, c = Math.cos(h * 2), n = Math.sin(h * 2), turn = v => [v[0] * c - v[1] * n, v[0] * n + v[1] * c, v[2]], q = slerp(a.q, b.q, t), S = Math.sin(h), C = Math.cos(h);
    s.q = [C * q[0] - S * q[1], C * q[1] + S * q[0], C * q[2] + S * q[3], C * q[3] - S * q[2]]; s.n = turn(norm(a.n.map((x, i) => mix(x, b.n[i], t)))); s.axis = turn(a.axis); if (a.rest) s.rest = blend(a.rest, b.rest, soft(Math.min(1, s.z * 1.8)));      // the wings close first
  };
  return s;
}
