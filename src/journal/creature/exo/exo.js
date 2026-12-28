// Exo: one butterfly, drawn entirely in pen strokes, that you can turn, call to your finger, and look into.
// How a page uses it: README.md, "Using it". What it does of itself: act.js.
//
// The state that matters is `seen`. If nobody has photographed the species near the place lately, the animal is only a
// pencil drawing lying on the page. A sighting inks it in, colours it, and it lifts off the paper.
import * as G from './shaders.js';
import { flight } from './flight.js';
import { landing } from './land.js';
import { dome, wingMesh, wingStrokes, creature, guides, SPOTS, Strokes } from './creature.js';

// Data files sit beside this one; build.py can also pack them into the page as window.EXO_FILES.
const packed = f => globalThis.EXO_FILES?.[f];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
const chase = (x, to, rate, dt) => to + (x - to) * Math.exp(-rate * dt);   // frame-rate independent easing

// --- quaternions [x,y,z,w] and small vectors ---
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (ax, a) => { const n = norm(ax), s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)] };
const slerp = (a, b, t) => { let d = a.reduce((s, x, i) => s + x * b[i], 0); if (d < 0) { b = b.map(x => -x); d = -d } if (d > .9995) return norm(a.map((x, i) => lerp(x, b[i], t))); const o = Math.acos(d), s = Math.sin(o); return a.map((x, i) => (x * Math.sin((1 - t) * o) + b[i] * Math.sin(t * o)) / s) };
const cols = q => { const [x, y, z, w] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]] };
const apply = (q, v) => { const c = cols(q); return [0, 1, 2].map(i => c[0][i] * v[0] + c[1][i] * v[1] + c[2][i] * v[2]) };
// Orientation from where the head points and where the back faces, both in screen space (x right, y up, z to you).
function pose(head, back) {
  const Z = norm(head), X = norm(cross(back, Z)), Y = cross(Z, X), m = [X, Y, Z], t = X[0] + Y[1] + Z[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4] }
  else { const i = X[0] > Y[1] && X[0] > Z[2] ? 0 : Y[1] > Z[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = [0, 0, 0, (m[j][k] - m[k][j]) / s]; q[i] = s / 4; q[j] = (m[i][j] + m[j][i]) / s; q[k] = (m[i][k] + m[k][i]) / s }
  return norm(q);
}
const FLAT = pose([0, 1, 0], [0, 0, 1]), FLY = pose([.34, .80, -.50], [-.16, .52, .84]), PERCH = pose([-.80, .30, .52], [.22, .94, -.20]);
const ROOF = pose([-.85, .20, .40], [.20, .94, .25]), RAISED = [.72, 1.02];      // how a moth stands on a finger: from the side, like a butterfly, its weight over its feet. ROOF: the kinds that fold their wings back over the body. The kinds that rest with spread wings (rest.flap near 0) take PERCH, and hold them RAISED, as they do when they have just come down
const FOOT = [0, -8.4, -.4], EYE = 330, TIP = 24;                                  // the camera is EYE mm above the page. TIP: how far a fingertip shows above the point it touches, px

export function mount({ canvas, manual = false, species = 'species/monarch/', start, root = document, embedded = false, over = false, onLeave, onOut, onTap, hover = true, base = new URL('.', import.meta.url).href, url: here = f => new URL(f, new URL(base, document.baseURI)).href } = {}) {
  let cancel = null;      // stops the downloads of the species being loaded
  const get = f => fetch(here(f), { signal: cancel?.signal });
  const json = async f => { const p = packed(f); if (p) return p; const r = await get(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json() };
  const quit = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, f, { ...o, signal: quit.signal });
  const $ = id => root.getElementById(id);
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: over, powerPreference: 'high-performance', preserveDrawingBuffer: manual });
  if (!gl) { const f = $('fail'); if (f) f.style.display = 'grid'; return null }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- GPU plumbing ----------
  const mix = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);      // keeps the picture's own see-through right when it lies over a page
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
    gl.linkProgram(p); const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = { at: gl.getUniformLocation(p, a.name), type: a.type } }
    return { p, u };
  };
  const set = (P, o) => { for (const k in o) { const u = P.u[k]; if (!u) continue; const v = o[k];
    switch (u.type) { case gl.FLOAT: gl.uniform1f(u.at, v); break; case gl.INT: case gl.SAMPLER_2D: gl.uniform1i(u.at, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.at, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.at, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.at, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.at, false, v) } } };
  const vao = (data, index, layout, usage = gl.STATIC_DRAW) => {
    const a = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, usage);
    const stride = layout.reduce((s, x) => s + x, 0) * 4; let off = 0; layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4 });
    gl.bindVertexArray(null); return { a, b, e, n: index.length, big: index instanceof Uint32Array };
  };
  const pens = (S, usage) => vao(new Float32Array(S.v), new Uint32Array(S.i), [3, 3, 4, 2], usage);
  const show = m => { gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0) };
  const texture = async f => {
    const im = new Image(); let blob = ''; if (packed(f)) im.src = packed(f); else { const r = await get(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); im.src = blob = URL.createObjectURL(await r.blob()) }
    try { await im.decode() } catch (e) { if (!blob) throw e; im.src = here(f); await im.decode() } finally { if (blob) URL.revokeObjectURL(blob) } const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
  };
  let art = null, P_ = null, drawn = '', limbKey = null;
  const programs = () => P_ ||= { wing: prog(G.wingVS, G.wingFS), shade: prog(G.wingVS, G.shadeFS), pen: prog(G.penVS, G.penFS), body: prog(G.bodyVS, G.bodyFS), paper: prog(G.paperVS, G.paperFS) };
  const scrap = a => { if (!a) return; for (const m of [...a.wings, a.lines, a.body, a.hair, a.guide, a.fringe, a.margin, a.crown, a.limb, ...(a.extra || [])]) if (m) { gl.deleteVertexArray(m.a); gl.deleteBuffer(m.b); gl.deleteBuffer(m.e) } gl.deleteVertexArray(a.none); for (const t of [a.pat, a.tint, a.skin]) if (t) gl.deleteTexture(t); a.free?.() };
  let making = null, made = '';
  const load = next => {
    species = next; if (made === next && art) return Promise.resolve(); if (making?.of === next) return making;
    cancel?.abort(); cancel = new AbortController(); const p = making = build(); p.of = next; const done = () => { if (making === p) making = null }; p.then(done, done); return p;
  };
  const build = async () => {
    const mine = species, my = cancel.signal;
    const file = f => species + f, pic = f => texture(file(f));
    const got = await Promise.allSettled([pic('pattern.webp'), pic('tint.webp'), json('families.json'), json(file('geo.json'))]), bad = got.find(x => x.reason), [pat, tint, kin, geo] = got.map(x => x.value);
    if (bad || my.aborted) { for (const t of [pat, tint]) if (t) gl.deleteTexture(t); if (my.aborted) return; throw bad.reason } const fam = { name: geo.family || 'milkweed', ...kin[geo.family || 'milkweed'], ...geo.tones?.own, fine: { ...kin[geo.family || 'milkweed'].fine, ...geo.tones?.own?.fine } };      // fine: what shows only up close; a species may correct one number of it
    if (fam.plan) return other(mine, my, fam, geo, pat, tint);
    Object.assign(fam, dome(fam)); const animal = creature(fam, geo.tones); let skin = null, paleAt, dyeAt;
    if (geo.skin) {   // the body's colours: left half of the strip is its back, right half its belly
      const { w, h, rgb } = geo.skin, b = Uint8Array.from(atob(rgb), c => c.charCodeAt(0)); skin = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, skin); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const at = (z, a) => { const n = w / 2, x = Math.floor((Math.sin(a) * .47 + .5) * (n - .01)) + (Math.cos(a) < 0 ? n : 0), y = Math.floor(clamp((7.35 - z) / 30.85) * (h - 1)); return 3 * (y * w + x) };
      const side = (z, a) => { if (!fam.join) return a; const k = Math.sin(z * 91.7 + a * 377.1) * 9e3, c = Math.cos(a); return (k - Math.floor(k) < ease(-.45, .45, c)) === (c >= 0) ? a : Math.PI - a };      // a moth's flanks: hairs of the back and of the belly stand mixed along the side
      if (geo.tones?.fur) dyeAt = (z, a) => { const q = at(z, side(z, a)); return [.78, .83, .92].map((g, i) => Math.min(1, 1.05 * Math.pow(b[q + i] / 255, g))) };      // as the body shader lifts them
      paleAt = (z, a) => { const q = at(z, a); return geo.tones ? ease(35, 100, Math.max(b[q], b[q + 1])) : ease(90, 170, Math.max(b[q], b[q + 1])) };
    }
    const lead = { F: norm([.80, .60]), H: norm([.93, .10]) };
    const old = art, sits = fam.rest?.pose; limbKey = null; drawn = '';
    const crown = geo.tones?.crown && new Strokes();
    art = { geo, pat, tint, skin, fam, perch: sits && (fam.rest.hand ? pose(...fam.rest.hand) : fam.rest.flap[0] > -.2 ? PERCH : ROOF), limbs: animal.limbs, tones: geo.tones?.parts.flat().map(x => x / 255), pale: geo.tones ? geo.tones.hair.map(x => x / 255) : fam.pale, near: geo.near || 1, bulk: geo.body || 1, hinge: ['F', 'H'].flatMap(k => [...geo[k].hinge, ...lead[k]]),
      P: programs(),
      wings: ['F', 'H'].map(k => { const m = wingMesh(geo[k]); return vao(m.v, m.i, [2, 2, 2]) }), lines: pens(wingStrokes(geo, fam.swell)), body: (m => vao(m.v, m.i, [3, 3, 3]))(animal.bodyMesh()), hair: pens(animal.hairs(paleAt, crown, dyeAt)), crown: crown && pens(crown), guide: pens(guides()), fringe: animal.fringe && pens(animal.fringe(geo)), margin: geo.tones?.margin && pens(animal.margin(geo, geo.tones.margin)), line: geo.tones?.line?.map(x => x / 255), rim: geo.tones?.margin?.rgb.map(x => x / 255), top: geo.tones?.crown?.map(x => x / 255),
      limb: pens(animal.limbs(S), gl.DYNAMIC_DRAW), none: gl.createVertexArray() };
    scrap(old); made = mine;
  };
  // Not a butterfly: the family names a plan, and the module of that name (jointed.js) builds, moves and paints it. See its first lines for what it returns.
  const part = f => globalThis.EXO_PLANS?.[f]?.() || import(new URL(`./${f}.js`, import.meta.url).href);
  const other = async (mine, my, fam, geo, pat, tint) => {
    const { dress } = await part(fam.plan);
    const look = await dress({ gl, prog, vao, set, show, geo, fam, file: f => packed(mine + f) || here(mine + f) }); const old = art; limbKey = null; drawn = '';
    if (look.mip) { gl.bindTexture(gl.TEXTURE_2D, tint); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) }
    const next = { geo, pat, tint, fam: { seg: [0, 1, 0], ...fam }, near: geo.near || 1, bulk: 1, P: programs(), wings: [], hinge: Array(8).fill(0), pale: [0, 0, 0], guide: pens(guides()), none: gl.createVertexArray(), ...look, fly: pose(...look.pose.fly), perch: pose(...look.pose.perch) };
    if (my.aborted) return scrap(next); art = next; scrap(old); made = mine;
  };

  // ---------- the animal's state ----------
  let W = 1, H = 1, px = 1, fit = 3.4, res = 1, cx = 0, cy = 0, whole = 3.4, reach = 0, sway = 1, roam = 0;      // cx, cy: where it rests on the screen; whole: the size at which it fills the screen
  const S = { t: 0, draw: 0, ink: 0, life: 0, seen: false, day: 60, stand: 0, sip: 0, tremble: 0, ant: [0, 0, 0], antOpen: 0,
    q: [0, 0, 0, 1], spin: [0, 0, 0], pos: [0, 0, 0], vel: [0, 0, 0], perch: 0, held: 0,
    ph: 1.2, beat: 0, beatTo: 1, next: 0, th: .1, thv: 0, open: .4,
    flex: [0, 0, 0, 0], flexv: [0, 0, 0, 0], wag: 0, wagv: 0, Z: 1, o: [0, 0], goal: null, leaving: false, home: { z: 1, o: [0, 0] }, settle: 1, idle: 0, done: {} };
  const wings = new Float32Array(16);   // [right F, right H, left F, left H] x [flap, bend, trail, sweep]
  let R = FLAT, P = [0, 0, 0], page = -.6, size = 1;

  let F = null, L = null;      // F: how this family flies (flight.js); L: how it comes down on a finger and leaves again (land.js)
  const air_ = () => Math.min(1, sway / unit());   // a small butterfly drawn as large as a big one flies no further across the screen (place: sway)
  const unit = () => art?.unit || 1;   // flying is worked out in butterfly-sized millimetres; smaller animals shrink the whole stage
  const bulk = () => art?.bulk || 1, fam = () => art?.fam || { beat: 3.1, glide: [.7, 1.1] };
  const noise = (t, s) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * 2.17 + s * 2.3) * .3 + Math.sin(t * .61 + s * 5.1) * .4;
  // The wing springs are stiff, so time moves in small even slices whatever the screen's frame rate.
  function step(dt) { dt = Math.min(dt, .1); const n = Math.max(1, Math.ceil(dt * 100)); for (let i = 0; i < n; i++) slice(dt / n); art?.move?.(S, dt); story(dt) }
  // a perch: what the page has asked for, and how this kind sits on it (settle.js). A finger comes first; it changes from one to the other in the air
  let ask = null, settle = null, site = null, soon = null, sat = null, to = '';
  const perch = async o => { ask = o || null; sat = null; if (o) settle ||= await part('settle') }, held_ = () => to === 'site' && site ? site.rest : fam().rest, rest_ = () => A?.rest || held_();
  // what it does: act.js, fetched when first asked for
  let A = null; const X = { S, wings, get art() { return art }, get name() { return made.split('/').at(-2) }, get rest() { return held_() }, get site() { return soon }, get landing() { return L }, get flight() { return F } };
  // While it has a perch you do not turn the animal, you walk round it (settle.js, walk): az about its plant, el up or down. Both stay where you leave them.
  const V = { az: 0, el: 0, q: [0, 0, 0, 1], own: [0, 0, 0, 1] }, conj = q => [-q[0], -q[1], -q[2], q[3]];      // own: how it stands or flies, seen from where you started
  let scenery = null;      // the page's: draws what it sits on, in this same space 
  const lows = () => Math.max(1.2, Math.abs(art.foot ? art.foot[1] : FOOT[1] * (fam().legs?.size || 1) * unit()) * bulk() || 7);      // how high it stands, mm
  const round = () => !!soon && !S.leaving && S.life >= .5;
  const orbit = (a, e) => { if (soon) V.q = qmul(qrot([1, 0, 0], (settle.walk(V, a, e, soon), V.el)), qrot(soon.on === 'ground' ? [0, 0, 1] : [0, 1, 0], V.az)) };
  const act = async (n, o) => { A ||= (await part('act')).acts(X); return n ? A.do(n, o) : A.names() };
  const fat = p => p.fat ?? p.r / fit;      // half the thickness of a stem, mm
  function slice(dt) {
    if (F?.of !== art?.fam && art) { F = flight(art.fam); L = landing(art.fam); F.of = art.fam } if (!F) return;
    S.t += dt; const t = S.t; if (sat !== art && (settle || !ask)) { sat = art; soon = ask && art && settle.settle({ ...ask, low: lows() }, art.fam, made.split('/').at(-2), pose, soon) } soon?.step?.(dt, slerp); A?.step(dt);
    S.draw = Math.min(1, S.draw + dt / 2.3);
    S.ink = clamp(S.ink + (S.seen && S.draw >= .85 ? dt / 2.1 : -dt / 1.3));
    const alive = S.seen && S.ink > .55 && !S.leaving; S.life = alive ? Math.min(1, S.life + dt / 1.7) : Math.max(0, S.life - dt / (over ? .55 : 1.5));
    const life = ease(0, 1, S.life), calm = ease(1.06, 1.45, S.Z), hush = lerp(1, .008, calm);   // up close everything holds its breath

    // turning: the drawing keeps the spin your finger gave it
    const sp = Math.hypot(...S.spin);
    if (round()) orbit(S.spin[1] * dt, S.spin[0] * dt); if (sp > 1e-4) { if (!round()) S.q = norm(qmul(qrot(S.spin, sp * dt), S.q)); if (!ptr.turning) S.spin = S.spin.map(x => x * Math.exp(-1.9 * dt)) }
    if (ptr.turning) S.spin = S.spin.map(x => x * Math.exp(-14 * dt));
    if ((S.life < .5 || S.leaving) && (V.az || V.el)) { V.az = Math.atan2(Math.sin(V.az), Math.cos(V.az)); const k = Math.exp(-7 * dt) - 1; orbit(V.az * k, V.el * k) }
    if (soon) S.q = norm(qmul(V.q, V.own)); else V.own = qmul(conj(V.q), S.q);
    if ((S.life < .5 || S.leaving) && !ptr.turning) S.q = slerp(S.q, [0, 0, 0, 1], 1 - Math.exp(-(over ? 7 : 2.6) * dt));

    if (art?.drive) {      // it walks or jumps instead: its module says where it is, in true mm (crawler.js)
      const c = touching(dt), ball = ptr.round, at = c && [(c[0] - cx) / fit, (cy - c[1] + ptr.rim - ball) / fit]; if (c && !S.faced && !ptr.turning) S.q = art.turned(S.q, qrot, apply, qmul); S.faced = !!c;      // called: it sets out the way you left it facing
      const l = c || S.life < .5 ? null : soon; S.stem = soon?.r && fat(soon); const m = art.drive(S, dt, { at, life, calm, still: still || l && !l.roams, reach: clamp(ball / fit, 1.2, 10), wide: l && fam().plan === 'jumper' ? .01 : W / fit * .3, bow: soon?.on === 'stem' ? 0 : undefined, roam: l ? l.roams : (roam || Math.min(W, H) * .3) / fit }), g = !l || l.roams ? [0, 0, 0, 1] : qmul(l.q, pose(art.at('h').map((x, i) => i < 2 ? x - art.at('m')[i] : 0), [0, 0, 1]).map((x, i) => i < 3 ? -x : x)); if (c || l && !S.halt) S.q = slerp(S.q, l ? qmul(V.q, g) : g, 1 - Math.exp(-(c ? 6 : 3) * dt)); V.own = qmul(conj(V.q), S.q); if (l) site = l; S.rise = chase(S.rise || 0, +!!l, 4, dt); R = S.q; const at_ = site && apply(V.q, site.n.map((x, i) => (i < 2 ? m[i] : 0) + x * (m[2] + fat(site)))), Rm = apply(R, m); P = m.map((x, i) => ((at_ ? lerp(x, at_[i], S.rise) : x) - Rm[i]) / unit()); S.sits = S.rise; size = 1; page = -.1 / unit(); zooming(dt); if (!ptr.map.size) S.idle += dt; return;
    }

    // flying to your finger, standing on it, leaving again
    const hand = touching(dt), aim = A?.away ? '' : hand ? 'hand' : soon !== site ? '' : site && S.life > .6 ? 'site' : to; if (L.state === 'air') { to = aim; site = soon } const here = to === 'site' ? site : null, call = to === aim && (hand || here), q = air_(), mm = 1 / fit / unit(), at = !call ? null : here ? [0, 0] : [(call[0] - cx) * mm, (cy - call[1] + ptr.rim) * mm + .3 * q], sole = (art?.foot?.map(x => x / unit()) || FOOT.map(x => x * (fam().legs?.size || 1))).map(x => x * bulk()), stance = here ? qmul(S.q, here.q) : (p => S.flip ? [p[0], -p[1], -p[2], p[3]] : p)(art?.perch || PERCH), stand = A ? qmul(stance, qrot([0, 0, 1], A.roll)) : stance;
    S.held = hand ? S.held + dt : 0; if (soon) { V.own = slerp(V.own, [0, 0, 0, 1], 1 - Math.exp(-5 * dt)); S.q = qmul(V.q, V.own) } S.sits = chase(S.sits || 0, here && L.state === 'down' ? 1 : 0, 8, dt);
    if (call && L.state === 'air' && L.away > .3) { const n = apply(R, [0, 0, 1])[0], p = apply(art?.perch || PERCH, [0, 0, 1])[0]; S.flip = Math.abs(S.q[3]) < .97 && n * p < -.2; }      // turned to face the other way, it lands facing that way
    if (call && L.state === 'air' && L.away > .3) L.meet(apply(R, sole).map((x, i) => P[i] + x * size - (i < 2 ? apply(R, [0, 1, 0])[i] * F.bob * q : 0)), S.vel.map(x => x * q));
    if (!call && L.state !== 'air') { if (S.life < .9 && L.state === 'down') L.part(); else L.leave() }
    const was = L.state; L.step(dt, at, apply(stance, [0, 0, 1]), still ? [0, 0, 0] : [noise(t * 2.6, 1), 1.2 * noise(t * 2.6, 8), 0]);
    if (was !== 'air' && L.state === 'air' && S.drift) S.vel = S.drift;      // it leaves with the speed its middle really had
    const free = L.state === 'air', gone = free ? 1 : L.state === 'near' ? ease(1, 16, L.gap) : 0, leaving = L.go >= 0;
    S.going = leaving; S.perch = clamp(S.perch + (L.state === 'down' && !leaving ? dt / .5 : -dt / (leaving ? L.w.warm + L.w.crouch[0] + .12 : .28))); S.stand = L.reach;
    const pace = 2 * Math.PI * (L.state === 'near' || L.away < .8 ? 1.3 : 1) * fam().beat; F.move(S, dt, life * gone * (1 - calm), 2 * Math.PI * fam().beat, still, !free);
    S.lit = free ? F.lit * F.air : 0; const sit = ease(0, 1, S.perch);
    let sup; S.sip = chase(S.sip, fam().tongue !== false && !fam().rest?.pose && (!here || here.sip) && S.perch > .98 && (sup = here ? L.down : S.held) > 3.2 && Math.sin((sup - 3.2) * .55) > -.35 ? 1 : 0, 2.6, dt);

    // wingbeat: bursts of beats broken by glides, as monarchs fly; slowed about threefold so you can see it
    if (free) S.beatTo = still ? 0 : F.beats(S, dt);
    const told = L.beats(), eager = told ?? (S.life < .98 && alive && !still ? 1 : S.beatTo), beatTo = eager * life * (1 - calm);
    S.beat = chase(S.beat, beatTo, beatTo > S.beat ? (leaving ? 15 : 9) : L.state === 'down' ? L.w.still : 4.5, dt);
    if (L.waits()) { if (S.beat < .2) S.ph = 0 } else S.ph += dt * pace * (.35 + .65 * Math.max(S.beat, beatTo));
    const pose_ = rest_();      // rest: README.md, "Resting"
    const wave = p => { p = F.phase(p); return .40 + .98 * (fam().sweep || 1) * F.hard * L.effort * Math.cos(p + .30 * Math.sin(p)) };
    const bare = pose_?.show ? sit * ease(.70, .93, .5 - .5 * Math.cos(t * .62)) : 0, swept = i => pose_.show ? lerp(pose_.sweep[i], pose_.show[i], bare) : pose_.sweep[i];
    const glide = F.w.vee + .05 * Math.sin(t * 1.7), slow = .5 + .5 * Math.cos(L.down * 1.15), rest = lerp(...(!here && pose_?.pose && pose_.flap[0] > -.2 ? RAISED : pose_?.flap || [.42, 1.44]), ease(.12, .88, slow));
    const base = lerp(lerp(lerp(.0, glide, life), rest, sit), lerp(.06, .13, life), calm);
    const th = lerp(base, wave(S.ph), S.beat) + (L.shiver ? .055 * L.shiver * Math.sin(t * 75) : 0), thh = Math.min(th - .02 * S.beat, lerp(base * .97, wave(S.ph - .42) * .95, S.beat));      // the forewing presses the hindwing down with it
    const thv = clamp((th - S.th) / Math.max(dt, .004), -40, 40); S.th = th;

    // the wings are thin sheets: they bend against the air, and against you when you spin them
    const cs = cols(R), twist = soon ? [0, 0, 0] : S.spin, dot3 = c => twist[0] * c[0] + twist[1] * c[1] + twist[2] * c[2], roll = dot3(cs[2]), nod = dot3(cs[0]);      // walking round it stirs no air
    const press = (S.vel[0] * cs[1][0] + S.vel[1] * cs[1][1]) * .0022 * life;
    [1, -1].forEach((s, i) => {
      const load = thv + s * roll * 3.2 * lerp(.45, 1, life), to = [-.019 * load - press, -.024 * load - press * 1.4 + nod * .05];
      for (const j of [0, 1]) { const a = i * 2 + j; S.flexv[a] += dt * ((to[j] - S.flex[a]) * 1500 - S.flexv[a] * 44); S.flex[a] = clamp(S.flex[a] + dt * S.flexv[a], -.65, .65) }
      const fold = sit * ease(.5, 1.4, th), o = i * 8, sweep = pose_ ? lerp(.05 * Math.sin(S.ph) * S.beat - .05 * life * (1 - calm), swept(0), sit * (1 - S.beat)) : lerp(.05 * Math.sin(S.ph) * S.beat - .05 * life * (1 - calm), -.50, fold);
      const one = fam().join, soft = x => x * (one || x < 0 ? 1 : .75);      // a moth's are hooked together: they beat as one
      wings.set([th, S.flex[i * 2], S.flex[i * 2 + 1], sweep, (one ? th : thh - .02) - (pose_?.under || 0) * sit * (1 - S.beat), soft(S.flex[i * 2]), soft(S.flex[i * 2 + 1]), pose_ ? lerp(0, swept(1), sit * (1 - S.beat)) : lerp(0, .10, fold)], o);
    });
    // the abdomen swings against the beat; antennae trail behind any turn
    S.wagv += dt * ((-.16 * Math.sin(S.ph) * S.beat + .10 * life + (pose_?.flap[0] < -.2 ? -.14 : .16) * sit - S.wag - nod * .06) * 190 - S.wagv * 13); S.wag += dt * S.wagv;
    const local = v => cs.map(a => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]), drag = local([S.vel[0] * .006 + twist[1] * .16, S.vel[1] * .006 - twist[0] * .16, 0]);
    for (const i of [0, 1, 2]) S.ant[i] = chase(S.ant[i], clamp(-drag[i], -.9, .9) + .05 * noise(t * 1.4, i * 3) * life * hush, 11, dt);
    S.antOpen = 1.2 * noise(t * .5, 4) * life * hush; S.tremble = sit * ease(.6, 1, Math.sin(t * .7)); A?.wear(dt);

    // where everything ends up
    S.bank = chase(S.bank || 0, free ? -F.lean * .6 : clamp(-S.vel[0] * .003, -.4, .4), 8, dt); let fly = slerp(FLAT, art?.fly || FLY, life); fly = qmul(qrot([0, 0, 1], S.bank * life * (1 - calm)), qmul(qmul(fly, qmul(qrot([0, 0, 1], -F.turn), qrot([0, 1, 0], F.lean))), qrot([1, 0, 0], (F.nod(S) + F.tilt) * life)));
    fly = qmul(S.q, fly); const lean = qrot([0, 0, 1], clamp(-L.atv[0] * .005, -.4, .4));
    R = qmul(slerp(fly, qmul(lean, stand), clamp(L.turn, 0, 1.05)), qrot([1, 0, 0], L.pitch * life));
    size = lerp(1, lerp(1, fam().plan === 'beetle' ? .68 : fam().rest?.pose ? .92 : 1.06, L.size), life);
    // in the air the body is placed by its middle, near the finger by its feet; whichever is not in charge is worked out from the other, so either can take over
    const up = apply(R, [0, 1, 0]), foot = apply(R, sole).map(x => x * size), mid = apply(R, [0, 0, -3]), lift = i => up[i] * F.bob * q, hung = i => -mid[i] * q + [-3.5 * q * life, lerp(3, 4, life) * q, 0][i];
    if (free && was === 'down') S.pos = S.pos.map((_, i) => (L.feet[i] - foot[i] - hung(i)) / q);
    if (free) P = [0, 1, 2].map(i => S.pos[i] * q + lift(i) + hung(i));
    else { P = [0, 1, 2].map(i => L.feet[i] + (L.state === 'down' ? L.off[i] : 0) - foot[i] + lift(i)); const old = S.pos; S.pos = S.pos.map((_, i) => (P[i] - lift(i) - hung(i)) / q); S.vel = L.v.map(x => x / q); S.drift = was === 'air' ? S.vel : S.pos.map((x, i) => clamp((x - old[i]) / dt, -260, 260)) }
    // where a planted foot is, seen from the body: legs stretch, bend and trail because the foot stays while the body moves
    S.hold = chase(S.hold || 0, L.state === 'down' ? 1 : L.state === 'near' ? ease(7, .5, L.gap) : 0, free ? 9 : 30, dt); const k_ = size * bulk() / (art?.foot ? unit() : 1), inv = [-R[0], -R[1], -R[2], R[3]], from = [L.at[0] - P[0], L.at[1] - P[1], -P[2]], heel = sole.map(x => x / bulk() * (art?.foot ? unit() : 1));
    // the end of a finger is round: each foot comes down to the edge you see, and those that would miss it are drawn in to hold its sides (strides: a long-legged kind keeps them apart)
    const rim = Math.max(ptr.round, 24) * mm, grip = (v, h) => { const w = Math.abs(v[0]) / rim, x = fam().strides ? Math.sign(v[0]) * rim * (w < .3 ? w : .3 + .62 * (1 - Math.exp(.3 - w)) + .10 * Math.tanh(v[2] / rim) * ease(.3, .8, w)) : clamp(v[0], -.74 * rim, .74 * rim); return [x, clamp(Math.sqrt(rim * rim - x * x) - rim + h, v[1] - 4.5 * k_, v[1] + 4.5 * k_), v[2]] };
    const plant = (v, h) => apply(S.q, settle.foot(here, v, h, fat(here) / unit(), unit()));
    S.tread = S.hold < .01 ? null : p => { const g = apply(inv, (here ? plant : grip)(apply(here ? here.q : stance, p.map((x, i) => (x - heel[i]) * k_)), Math.max(0, p[1] - heel[1]) * k_).map((x, i) => x + from[i])); return p.map((x, i) => lerp(x, g[i] / k_, S.hold)) };
    page = -lerp(.7, 46, ease(0, 1, S.life)) * Math.pow(art?.near || 1, -.7) + lerp(0, 14, sit);

    zooming(dt); if (!ptr.map.size) S.idle += dt;
  }

  // ---------- looking closer: zoom happens on the picture plane, so the point under your fingers stays put ----------
  const deep = () => over ? fit / whole / (art?.near || 1) : 1, maxz = () => 300 / (art?.near || 1) / deep();      // deep: a zoom of 1 here, against one that fills the screen
  function zoomAt(x, y, z) { z = clamp(z, embedded ? .3 : .6, maxz()); const a = [x - cx, y - cy], r = z / S.Z; S.o = S.o.map((o, i) => a[i] - (a[i] - o) * r); S.Z = z }
  function zooming(dt) {
    if (S.leaving) { const h = S.home; S.Z = Math.exp(chase(Math.log(S.Z), Math.log(h.z), 8, dt)); S.o = S.o.map((o, i) => chase(o, h.o[i], 8, dt)); return }
    S.settle = Math.min(1, S.settle + dt / 1.4); const home = lerp(2.2, 7, ease(.3, 1, S.settle));
    if (S.goal) { const g = S.goal, z = Math.exp(chase(Math.log(S.Z), Math.log(g.z), g.rate || 7, dt)); zoomAt(g.x, g.y, z); if (Math.abs(Math.log(S.Z / g.z)) < .002) S.goal = null }
    if (ptr.map.size < 2) {
      if ((S.Z < 1.12 || S.settle < 1 && !S.goal) && !(S.goal && S.goal.z > 1.12)) { S.Z = chase(S.Z, 1, home, dt); S.o = S.o.map(o => chase(o, 0, home, dt)) }
      else { const m = [54, 42].map(v => v * fit * unit() * S.Z); S.o = S.o.map((o, i) => Math.abs(o) > m[i] ? chase(o, Math.sign(o) * m[i], 8, dt) : o); if (!ptr.map.size) { S.o[0] += glideV[0] * dt; S.o[1] += glideV[1] * dt; glideV[0] *= Math.exp(-4 * dt); glideV[1] *= Math.exp(-4 * dt) } }
    }
  }
  let glideV = [0, 0];

  // ---------- drawing ----------
  const stats = { frames: 0, limbs: 0 }, paper = [.984, .965, .918], ink = [.125, .108, .130], lead = [.43, .41, .43];
  const geo_ = () => art.geo.tones || {};      // the species' own look, from tones.json
  let bare_ = false;      // drawn without its perch, to find out where the animal itself is
  const view = () => ({ gl, w: canvas.width, h: canvas.height, px: canvas.width / W, x: cx + S.o[0], y: cy + S.o[1], mm: fit * S.Z, zoom: S.Z, eye: EYE, q: V.q, site: site || soon, life: ease(0, 1, S.life), sits: S.sits || 0 });
  function draw() {
    if (!art || gl.isContextLost()) return;
    const s = fit * S.Z, now = [...P, ...R.map(x => x * 40), ...wings.map(x => x * 40), S.wag * 20, S.ant[0] * 20, S.ant[1] * 5, S.ant[2] * 5, S.antOpen, S.sip * 8, S.stand * 8, S.life * 40, page, size * 40, ...(art.key?.() || [])].map(x => Math.round(x * s * 4)).join() + [S.draw, S.ink, S.o.map(x => Math.round(x * 4)), Math.round(cx * 4), Math.round(cy * 4), S.Z, canvas.width, canvas.height, S.tremble ? S.t : 0, scenery && !bare_ ? scenery.key(view()) : 0];
    if (now === drawn && !manual) return; drawn = now; stats.frames++;   // nothing has moved: the picture on screen is still right
    const w = canvas.width, h = canvas.height, sx = 2 * s / W, sy = 2 * s / H, ox = 2 * (S.o[0] + cx) / W - 1, oy = 1 - 2 * (S.o[1] + cy) / H, e = 1 / EYE;
    const VP = new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, -ox * e, -oy * e, -1 / 150, -e, ox, oy, 150 / EYE, 1]);
    const c = cols(R), M = new Float32Array([...c[0].map(x => x * size), 0, ...c[1].map(x => x * size), 0, ...c[2].map(x => x * size), 0, ...P.map(x => x * unit()), 1]);
    const life = ease(0, 1, S.life), all = { uVP: VP, uM: M, uHinge: art.hinge, uBend: S.wag, uSway: clamp(S.ant[0] * .3, -.2, .2), uRes: [w, h], uPx: px, uTime: 0, uInk: S.ink, uDraw: S.draw, uPage: page * unit(), uEye: [0, 0, EYE], uSun: SUN, uGlow: 1, uPat: 0, uTint: 1, cPaper: paper, cInk: ink, cLead: lead, uMinW: .5, uAlpha: 1, uLay: 1, uSpot: SPOTS.flat(), uBody: art.bulk, uSeat: 1.1 * (art.fam.seat === 'body' ? art.bulk : 1), uWild: art.skin ? 1 : 0, uSkinTex: 2, uPale: art.pale, uSeg: art.fam.seg, uLine: 1 / art.near, uToned: art.tones ? 1 : 0, uCrisp: +(geo_().crisp || 0), uFur: geo_().fur ? 1 : 0, uLock: art.fam?.coat ? .3 : 1, uRoot: geo_().root ?? 1, uLook: [art.tones ? +(geo_().far ?? .88) : 0, geo_().bands || 0], uShine: (geo_().shine || [0, 0, 0, 0]).slice(0, 4).map((x, i) => i < 3 ? x / 255 : x), uSmoke: geo_().shine?.[4] || 0, uRise: art.fam.lift || .16, uTile: art.fam.fine.scale || [.088, .066], uPits: art.fam.fine.pits || .075, uLens: (art.fam.fine.lens || 24) / 1000 / ((art.fam.eye?.r?.[1] + art.fam.eye?.r?.[2]) / 2 * art.bulk || 1), uPupils: geo_().pupils || 0, uGloss: (geo_().gloss || [0, 0, 0, 0]).map((x, i) => i < 3 ? x / 255 : x), uAnt: [art.fam.antenna?.plume?.segments || art.fam.fine.joints || 42, art.fam.fine.grooves || 0, art.fam.fine.scaled ? 1 : 0, geo_().tip?.[3] || 40.9], uJoin: art.fam.join ? 1 : 0, uTone: art.tones || [0, 0, 0], uRings: art.fam.antenna?.rings || 0, uHue: art.fam.hue || 0, uBand: (art.fam.legs?.bands || [0, 0, 0, 0]).map((x, i) => i < 3 ? x / 255 : x), uPlume: (art.fam.fine.thigh || art.fam.antenna?.plume?.rgb)?.map(x => x / 255) || (art.tones || [0, 0, 0, 0, 0, 0]).slice(3, 6), uTip: geo_().tip?.slice(0, 3).map(x => x / 255) || (art.tones || [0, 0, 0, 0, 0, 0, 0, 0, 0]).slice(6, 9), uShadow: 0 };
    const hold = rest_(), down = S.perch > 0 && hold ? ease(0, 1, S.perch) * (1 - S.beat) : 0; all.uFan = (hold?.fan || 0) * down; all.uRide = (hold?.lift || 0) * art.bulk * down; all.uFore = (hold?.fore || 0) * art.bulk * down;      // rest.fan: how much of the hindwing's spread is pleated away under the forewing; rest.lift: how far the wings ride up over the abdomen, in body units; rest.fore: how far their roots are drawn forward, over the sides of the thorax
    const use = (p, extra) => { gl.useProgram(p.p); set(p, all); if (extra) set(p, extra) };
    gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (over) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) } else { use(art.P.paper); gl.bindVertexArray(art.none); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    if (scenery && !bare_) { scenery.draw(view()); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true) }
    if (art.skin) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, art.skin) }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, art.tint); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art.pat);
    const thin = geo_().clear ? 1 : 0, sides = [[1, 0], [-1, 1]], each = (p, f) => sides.forEach(([m, i]) => { set(p, { uSide: m, uWing: wings.subarray(i * 8, i * 8 + 8) }); f(m) });

    gl.enable(gl.BLEND);
    if (!over && (life < 1 || S.ink < 1)) { // pencil construction lines belong to the page, not to the animal
      mix(); const f = cols(FLAT);
      use(art.P.pen, { uM: new Float32Array([...f[0], 0, ...f[1], 0, ...f[2], 0, 0, 3 * unit(), page * unit(), 1]), uSide: 1, uWing: wings.subarray(0, 8), uInk: 0, uBody: unit() / art.near, uDraw: S.draw * 1.6, uAlpha: .55 * (1 - .75 * life) }); show(art.guide);
    }
    // the shadow on the page: MIN blending, so overlapping wings never darken twice
    const dark = !over && ease(.02, .5, S.life) * (1 - .25 * life) * (1 - .45 * S.perch);
    if (art.paint) return art.paint({ all, use, S, px, zoom: s * px, size: [w, h], dark, spot, over });
    if (dark > .01) {
      gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE);
      use(art.P.shade, { uShadow: 1, uDark: dark, uSoft: lerp(.06, .72, life), uThin: thin }); each(art.P.shade, () => art.wings.forEach((m, k) => { set(art.P.shade, { uK: k, uLift: 0 }); show(m) }));
      use(art.P.body, { uShadow: 1, uDark: dark, uSide: 1 }); show(art.body); gl.blendEquation(gl.FUNC_ADD);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    use(art.P.wing, { uTime: 0, uThin: thin }); each(art.P.wing, () => art.wings.forEach((m, k) => { set(art.P.wing, { uK: k, uLift: k ? 0 : art.fam.lift || .16 }); show(m) }));
    use(art.P.body, { uSide: 1 }); show(art.body);
    if (thin) {      // tones.clear: the see-through parts of all four wings, laid over everything behind them, farthest first
      gl.enable(gl.BLEND); mix(); gl.depthMask(false); use(art.P.wing, { uTime: 0, uThin: 2 });
      for (const [m, i] of c[0][2] > 0 ? [sides[1], sides[0]] : sides) for (const k of c[1][2] * Math.cos(wings[i * 8]) - m * c[0][2] * Math.sin(wings[i * 8]) > 0 ? [1, 0] : [0, 1]) { set(art.P.wing, { uSide: m, uWing: wings.subarray(i * 8, i * 8 + 8), uK: k, uLift: k ? 0 : art.fam.lift || .16 }); show(art.wings[k]) }
    }
    gl.enable(gl.BLEND); mix(); gl.depthMask(false);
    use(art.P.pen, { uAlpha: 1 - ease(16, 34, S.Z * deep()), uSkin: 0, uCap: art.tones ? 15 : 0, uMinW: .5 + .3 * (1 - S.ink), ...(art.line && { cInk: art.line }) }); if (S.Z * deep() < 34) each(art.P.pen, () => show(art.lines)); set(art.P.pen, { uCap: 0, cInk: ink });   // up close the wing's own scales draw its edge
    set(art.P.pen, { uSide: 1, uAlpha: 1, uSkin: 1, uMinW: .5 }); show(art.hair); if (art.crown) { set(art.P.pen, { uPale: art.top }); show(art.crown); set(art.P.pen, { uPale: art.pale }) } if (art.fringe) each(art.P.pen, () => show(art.fringe)); if (art.margin) { set(art.P.pen, { uPale: art.rim }); each(art.P.pen, () => show(art.margin)) }
    // legs, antennae and tongue are rebuilt only when one of them has moved by a third of a pixel or more
    const m = art.limb, key = [life * 8, S.stand * 8, S.sip * 8, S.antOpen, ...S.ant.map(x => x * 5), ...(S.tread?.([4, -8.4, 0]) || [0, 0, 0]), ...(S.tread?.([4, -8.4, -8]) || [0, 0, 0]), S.tremble * Math.sin(S.t * 31) * .1, S.Z > 5 ? 99 : 0, art.fam.hug ? S.wag * 9 : 0], step_ = .33 / s;
    if (!limbKey || key.some((x, i) => Math.abs(x - limbKey[i]) > step_)) { limbKey = key; stats.limbs++; const L = art.limbs({ ...S, life, bulk: art.bulk, splay: held_()?.splay }); gl.bindVertexArray(m.a); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L.v), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(L.i), gl.DYNAMIC_DRAW); m.n = L.i.length }
    gl.depthMask(true); show(m); gl.bindVertexArray(null);
  }
  const SUN = norm([-.42, .62, .66]);

  // ---------- fingers ----------
  // what each of these is: README.md, "A finger, or a mouse"
  const ptr = { map: new Map(), turning: false, call: null, soft: null, tip: TIP, wide: TIP, rim: TIP, round: 34, hover: false, timer: 0, moved: 0, tap: 0, tapAt: [0, 0] };
  const xy = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  const two = () => { const [a, b] = [...ptr.map.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]) } };
  let pinch = null, lastMove = 0, spare = 1, lent = false;  /* lent: these two fingers have been handed to the page */      // spare: how far two fingers have closed past its resting size
  const drop = () => { clearTimeout(ptr.timer); ptr.call = null; if (ptr.hover) { ptr.hover = false; canvas.style.cursor = '' } };
  // A finger covers the point it touches, so the animal stands on the edge you can still see. The width a browser reports is no help: README.md
  const feel = e => { const t = e.pointerType; ptr.wide = t === 'mouse' ? 0 : t === 'pen' ? 3 : ptr.tip; ptr.round = t === 'mouse' ? 9 : t === 'pen' ? 6 : 34 };
  // a finger is never quite still: small shivers are swallowed, real moves are followed at once.
  function touching(dt) {
    if (!ptr.call || S.life <= .6) return ptr.soft = null; const c = ptr.call, s = ptr.soft;
    if (!s) { ptr.rim = ptr.wide; return ptr.soft = [...c] } ptr.rim = chase(ptr.rim, ptr.wide, 4, dt); const r = 5 + 4 * Math.hypot(c[0] - s[0], c[1] - s[1]); return ptr.soft = s.map((x, i) => chase(x, c[i], r, dt));
  }
  // a mouse that rests for a moment is as good as a finger held out; when it hurries off, the animal lets it go
  function rest(e) {
    const p = xy(e), now = performance.now(), d = ptr.at ? Math.hypot(p[0] - ptr.at[0], p[1] - ptr.at[1]) : 99, v = d / Math.max(8, now - ptr.when); ptr.when = now; if (d < 1) return; ptr.at = p; S.idle = 0;
    if (ptr.hover) { ptr.call = p; if (v > 1.6 || S.perch < .5 && Math.hypot(p[0] - ptr.from[0], p[1] - ptr.from[1]) > 70) drop(); else return }
    clearTimeout(ptr.timer); const call = () => { if (ptr.map.size || S.Z > 1.1 || S.leaving || S.goal) return; if (S.life < .97) { if (live) ptr.timer = setTimeout(call, 200); return } feel(e); ptr.call = ptr.from = ptr.at; ptr.hover = true; S.spin = [0, 0, 0]; canvas.style.cursor = 'default' }; ptr.timer = setTimeout(call, 650);
  }
  if (hover) on(canvas, 'pointerleave', e => { if (e.pointerType === 'mouse' && !ptr.map.size) drop() });
  on(canvas, 'pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId) } catch { } ptr.map.set(e.pointerId, xy(e)); feel(e); S.idle = 0; S.goal = null; glideV = [0, 0]; canvas.classList.add('held');
    if (ptr.map.size === 1) { ptr.moved = 0; ptr.turning = S.Z < 2.4; clearTimeout(ptr.timer); const p = xy(e); const hold = () => { if (ptr.map.size !== 1 || ptr.moved > 8) return; if (S.life <= .6) return ptr.timer = setTimeout(hold, 120); drop(); ptr.call = [...ptr.map.values()][0]; ptr.turning = false; S.spin = [0, 0, 0] }; if (S.Z < 1.1) ptr.timer = setTimeout(hold, 480) }      // held before it is awake: it comes once it is
    else { drop(); ptr.turning = false; S.spin = [0, 0, 0]; pinch = ptr.map.size === 2 ? two() : null }
  });
  on(canvas, 'pointermove', e => {
    const a = ptr.map.get(e.pointerId); if (!a) { if (hover && e.pointerType === 'mouse' && !e.buttons) rest(e); return } feel(e); const b = xy(e), dx = b[0] - a[0], dy = b[1] - a[1]; ptr.map.set(e.pointerId, b); ptr.moved += Math.hypot(dx, dy);
    const now = performance.now(), dt = clamp((now - lastMove) / 1000, .006, .05); lastMove = now;
    if (ptr.map.size === 2 && pinch) {
      const n = two(); if (!over || S.Z > 1) { S.o[0] += n.x - pinch.x; S.o[1] += n.y - pinch.y }
      if (over) { const all = S.Z * spare * n.d / pinch.d, was = spare; if (!S.leaving) zoomAt(n.x, n.y, Math.max(1, all)); spare = Math.min(1, all); if (all <= 1) S.o = S.o.map(x => x * .8); if (spare !== was) { lent = true; onOut?.(spare, n.x, n.y) } } else zoomAt(n.x, n.y, S.Z * n.d / pinch.d);
      if (S.Z < 2.4) { let r = n.a - pinch.a; r = Math.atan2(Math.sin(r), Math.cos(r)); if (!soon) S.q = norm(qmul(qrot([0, 0, 1], -r), S.q)) } pinch = n; if (S.Z > 2) did('zoom'); return }
    if (ptr.map.size !== 1) return;
    if (ptr.call && !ptr.hover) { ptr.call = b; return } if (ptr.hover && ptr.moved > 5) drop();
    if (ptr.turning) { if (ptr.moved < 5) return; const g = 1 / (Math.min(W, H) * .36), w = [dy * g, dx * g, 0], l = Math.hypot(...w); if (l > 1e-6) { if (soon) orbit(w[1], w[0]); else S.q = norm(qmul(qrot(w, l), S.q)); const v = w.map(x => clamp(x / dt, -14, 14)); S.spin = S.spin.map((x, i) => lerp(x, v[i], .45)); turned = now } if (ptr.moved > 130) did('turn') }
    else { S.o[0] += dx; S.o[1] += dy; glideV = [lerp(glideV[0], dx / dt, .4), lerp(glideV[1], dy / dt, .4)] }
  });
  let turned = 0, out = 0;
  // the point of the animal nearest a tap, going in towards its middle: a tap between the wings must not lead into thin air
  const onIt = p => { drawn = ''; bare_ = true; draw(); bare_ = false; drawn = ''; const a = new Uint8Array(4), k = canvas.width / W; for (let t = 0; t < 1; t += .04) { const q = [lerp(p[0], cx, t), lerp(p[1], cy, t)]; gl.readPixels(Math.round(q[0] * k), Math.round((H - q[1]) * k), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); if (a[3] > 200) return q } return p };
  const closer = (x = cx, y = cy, z = 9 / deep()) => { S.goal = { x, y, z: Math.max(1, z), rate: 4 }; if (z > 2) did('zoom') };
  const up = e => {
    if (!ptr.map.has(e.pointerId)) return; const p = ptr.map.get(e.pointerId); ptr.map.delete(e.pointerId); if (over) { if (pinch && lent) onOut?.(spare, pinch.x, pinch.y, true); spare = 1; lent = false } else if (pinch && S.Z < .8) leave(); pinch = null;
    if (ptr.map.size) { ptr.turning = false; ptr.moved = 99; return }
    canvas.classList.remove('held'); const called = ptr.call && !ptr.hover; if (called && S.perch > .8) did('hold'); drop(); if (performance.now() - turned > 70) S.spin = S.spin.map(x => x * .1); ptr.turning = false;
    const now = e.timeStamp;
    if (over && !called && ptr.moved < 9 && e.type === 'pointerup' && S.Z < 1.3) { if (Math.hypot(p[0] - cx, p[1] - cy) < reach) closer(...onIt(p)); else onTap?.(...p); return }
    if (!called && ptr.moved < 9 && e.type === 'pointerup') { if (now - ptr.tap < 330 && Math.hypot(p[0] - ptr.tapAt[0], p[1] - ptr.tapAt[1]) < 34) { S.goal = { x: p[0], y: p[1], z: S.Z > 1.3 ? 1 : 9, rate: 5 }; ptr.tap = 0 } else { ptr.tap = now; ptr.tapAt = p; onTap?.(...p) } }
  };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up);
  // wheel, two fingers on a trackpad, or its pinch (which browsers send as a wheel with ctrl; Safari has events of its own). by: how much closer, as a power of e. An insect standing on the pointer keeps its place on the page while you go in
  const zoomBy = (p, by, away) => {
    if (ptr.hover) { ptr.into = { at: p, on: onIt(p) }; drop() } else clearTimeout(ptr.timer); if (ptr.into && Math.hypot(p[0] - ptr.into.at[0], p[1] - ptr.into.at[1]) > 12) ptr.into = null; const q = ptr.into?.on || p, z = S.goal ? S.goal.z : S.Z;
    if (z < 1.02 && by < 0 && S.settle >= 1) { ptr.into = null; out += away; if (out > 160) { out = 0; if (over) onLeave?.(); else leave() } } else out = 0; S.goal = { x: q[0], y: q[1], z: clamp(z * Math.exp(by), 1, maxz()), rate: 11 }; if (S.Z > 2) did('zoom');
  };
  on(canvas, 'wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? H : 1); if (e.ctrlKey) zoomBy(xy(e), -clamp(d, -30, 30) * .012, 4 * d); else zoomBy(xy(e), -clamp(d, -240, 240) * .0022, d) }, { passive: false });
  let scaled = 1; on(canvas, 'gesturestart', () => { scaled = 1 }); on(canvas, 'gesturechange', e => { e.preventDefault(); if (ptr.map.size) return; const by = Math.log(e.scale / scaled); scaled = e.scale; zoomBy(xy(e), by, -by * 330) }, { passive: false });
  for (const n of ['contextmenu', 'gesturestart', 'touchmove', 'selectstart']) on(over ? canvas : document, n, e => { if (!e.target.closest?.('dialog')) e.preventDefault() }, { passive: false });

  // ---------- Hatch: the year near one place ----------
  let near = null, auto = !still, said = '', months = 'JFMAMJJASOND';
  const year = $('year'), yc = year && year.getContext('2d'), LATELY = 21;
  const seenOn = d => { if (!near) return false; for (let i = Math.ceil(d) - LATELY + 1; i <= d; i++) if (i > 0 ? near.per[i] : near.before?.at(i - 1)) return true; return false };
  function setDay(d) { S.day = clamp(d, 1, 365); S.seen = seenOn(S.day); label() }
  const dateOf = d => new Date(Date.UTC(near.year, 0, Math.round(d))).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  function label() {
    if (!near || !$('date')) return; const a = dateOf(S.day), future = S.day > near.last, b = future ? 'still to come' : S.seen ? `${near.who || 'photographed'} ${near.where || 'near ' + near.place} lately` : `no photos ${near.where || 'near ' + near.place} lately`;
    if (a + b === said) return; said = a + b; $('date').textContent = a; $('what').textContent = b; year.setAttribute('aria-valuenow', Math.round(S.day)); year.setAttribute('aria-valuetext', `${a}, ${b}`); ribbon();
  }
  function ribbon() {
    if (!near || !yc) return; const r = Math.min(devicePixelRatio || 1, 3), w = year.clientWidth, h = year.clientHeight; if (year.width !== Math.round(w * r)) { year.width = Math.round(w * r); year.height = Math.round(h * r) }
    const g = yc, X = d => 6 + (w - 12) * (d - 1) / 364, y = h - 19; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round';
    g.strokeStyle = '#8d8788'; g.lineWidth = 1; g.beginPath(); for (let x = 6; x <= w - 6; x += 6) g.lineTo(x, y + Math.sin(x * .13) * .5 + Math.sin(x * .041) * .6); g.stroke();
    g.font = '500 15px Caveat, cursive'; g.textAlign = 'center'; g.fillStyle = '#6d676b';
    for (let m = 0; m < 12; m++) { const a = Date.UTC(near.year, m, 1), d = (a - Date.UTC(near.year, 0, 1)) / 864e5 + 1; g.fillText(months[m], X(d + 15), h - 3) }
    g.strokeStyle = '#29262c'; const most = Math.max(...near.per);
    near.per.forEach((n, d) => { if (!n) return; const x = X(d), l = 5 + 15 * Math.sqrt(n / most); g.lineWidth = 1.15; g.beginPath(); g.moveTo(x + Math.sin(d * 7) * .5, y + 1); g.lineTo(x + Math.sin(d * 3) * .7, y - l); g.stroke() });
    const x = X(S.day); g.strokeStyle = '#d9691a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 3); g.lineTo(x + .5, y + 5); g.stroke(); g.fillStyle = '#d9691a'; g.beginPath(); g.arc(x, 5, 4.2, 0, 7); g.fill();
  }
  if (year) {
    const slide = e => { const r = year.getBoundingClientRect(); auto = false; setDay(1 + 364 * clamp((e.clientX - r.left - 6) / (r.width - 12))) };
    on(year, 'pointerdown', e => { year.setPointerCapture(e.pointerId); year.held = true; slide(e) }); on(year, 'pointermove', e => { if (year.held) slide(e) }); for (const n of ['pointerup', 'pointercancel']) on(year, n, () => { year.held = false });
    on(year, 'keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1, PageDown: -30, PageUp: 30 }[e.key]; if (k) { auto = false; setDay(S.day + k); e.preventDefault() } });
  }

  // ---------- the few words on the page ----------
  const touch = matchMedia('(pointer: coarse)').matches, HINTS = [['turn', 'drag to turn it'], ['hold', touch ? 'now hold one finger still' : 'now rest the pointer'], ['zoom', touch ? 'pinch in, and keep going' : 'scroll or pinch in, and keep going']];
  const did = k => { if (!S.done[k]) { S.done[k] = true; S.quiet = S.t + 1.6 } };
  let hinted = null;
  function story(dt) {
    if (ptr.hover && S.perch > .9) did('hold');
    if (auto && near && S.draw >= 1) { const end = 259; if (S.day < end) setDay(Math.min(end, S.day + dt * (S.day < 100 ? 30 : S.ink < .95 ? 14 : 46))); else auto = false }
    const n = S.life > .97 && !auto && S.t > (S.quiet || 0) && S.Z < 1.2 && !ptr.call ? HINTS.find(([k]) => !S.done[k]) : null, el = $('hint');
    if (el && hinted !== n) { hinted = n; if (n) el.textContent = n[1]; el.classList.toggle('on', !!n) }
    const f = $('foot'), b = $('bar'), away = S.Z > 1.25; if (f) f.classList.toggle('away', away); for (const n of ['name', 'prev', 'next']) $(n)?.classList.toggle('away', away); if (b) { b.classList.toggle('on', away); if (away) scalebar() }
  }
  function scalebar() {
    const mm = (art?.grow || 1) / (fit * size * S.Z), steps = [10, 5, 2, 1, .5, .2, .1, .05, .02, .01], v = steps.find(x => x / mm < 130) || .01;
    $('rule').style.width = (v / mm).toFixed(1) + 'px'; const t = v >= 10 ? '1 cm' : v >= .1 ? `${v} mm` : `${v} mm`; if ($('len').textContent !== t) $('len').textContent = t;
  }

  // ---------- arriving from the meadow, and going back ----------
  function place(h) { cx = h.x; cy = h.y; fit = h.length / 104; sway = h.sway ?? 1; roam = h.roam || 0; reach = Math.max(44, h.reach || 0) }
  async function enter(h) {
    const want = h.species || species; await load(want); if (made !== want || species !== want) return false;      // someone left, or asked for another, before it arrived
    if (over) { near = null; auto = false; resize(); place(h.screen) }
    else {
    near = { ...h, per: h.per }; auto = false; said = ''; resize() }
    const z = over ? 1 : clamp(h.screen.length / (104 * fit), .1, 6), o = over ? [0, 0] : [h.screen.x - W / 2, h.screen.y - H / 2];
    Object.assign(S, { draw: 1, life: 0, beat: 0, beatTo: 1, next: 2.5, q: [0, 0, 0, 1], spin: [0, 0, 0], pos: [0, 0, 0], vel: [0, 0, 0], perch: 0, stand: 0, sip: 0, Z: z, o: [...o], home: { z, o }, goal: null, leaving: false, settle: +over }); Object.assign(V, { az: 0, el: 0, q: [0, 0, 0, 1], own: [0, 0, 0, 1] }); S.sits = 0;
    if (over) S.seen = h.seen; else setDay(h.day); S.ink = S.seen ? 1 : 0; ptr.map.clear(); ptr.call = null; ptr.turning = false; pinch = null; spare = 1; lent = false; out = 0; if (!live && !manual) { live = true; last = 0; requestAnimationFrame(frame) } step(0); draw();
  }
  function leave() { if (!embedded || S.leaving) return; S.leaving = true; S.goal = null; drop(); if (!over) { ptr.map.clear(); onLeave?.(S.day) } ptr.turning = false }
  const flat = () => S.life < .04 && Math.abs(S.Z - 1) < .03 && Math.abs(S.q[3]) > .998;

  // ---------- running ----------
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; px = Math.min(devicePixelRatio || 1, 2.5) * res; const w = Math.round(W * px), h = Math.round(H * px); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } whole = Math.min(W / 109, H / 114); if (!over) { fit = whole * (art?.near || 1); cx = W / 2; cy = H / 2 } ribbon() }
  on(window, 'resize', resize); resize();
  let last = 0, slow = 0, count = 0, live = !embedded;
  function frame(now) {
    if (!live) return; requestAnimationFrame(frame); if (!art || document.hidden) { last = now; return }
    const dt = last ? (now - last) / 1000 : .016; last = now;
    if (dt < .2) { slow += dt; if (++count === 45) { if (slow / 45 > .021 && res > .5) { res *= .85; const at = [fit, cx, cy]; resize(); [fit, cx, cy] = at } slow = count = 0 } }   // a phone that can't keep up gets fewer pixels, not fewer frames, and the animal stays where it was put
    step(dt); draw();
  }
  on(canvas, 'webglcontextlost', e => e.preventDefault()); on(canvas, 'webglcontextrestored', () => { art = P_ = null; made = ''; if (live) load(species) });
  const ready = Promise.all([embedded ? null : load(species).then(resize), embedded ? null : json(species + 'near.json').then(d => { near = d; setDay(start || (still ? 259 : 60)); if (start) auto = false; if (still) { S.draw = S.ink = S.life = 1 } })]).then(() => { document.fonts?.ready.then(ribbon); ribbon(); if (!manual && live) requestAnimationFrame(frame) });
  // where a point on the body (mm) sits on screen
  const spot = p => { const v = apply(R, p).map((x, i) => x * size + P[i] * unit()), k = fit * S.Z * EYE / (EYE - v[2]); return [cx + S.o[0] + v[0] * k, cy + S.o[1] - v[1] * k] };
  async function open(next, day = S.day) {
    const [, d] = await Promise.all([load(next), embedded ? null : json(next + 'near.json')]); if (species !== next) return;
    drop(); if (d) near = d; said = ''; Object.assign(S, { draw: 0, ink: 0, life: 0, beat: 0, q: [0, 0, 0, 1], spin: [0, 0, 0], pos: [0, 0, 0], vel: [0, 0, 0], perch: 0, stand: 0, sip: 0, Z: 1, o: [0, 0], goal: null }); resize(); auto = false; setDay(day);
  }
  const best = () => { let b = 0, at = 200; for (let d = 1; d < near.per.length; d++) { let n = 0; for (let i = Math.max(1, d - 20); i <= d; i++) n += near.per[i] || 0; if (n > b) { b = n; at = d } } return at };   // the day with the most photos behind it
  const face = (head, back) => { S.q = qmul(pose(head, back), (art?.fly || FLY).map((x, i) => i < 3 ? -x : x)); S.spin = [0, 0, 0] };   // turn it to a chosen view
  return { spot, face, open, perch, act, get site() { return soon }, get round() { return V.q }, set scenery(x) { scenery = x; drawn = '' }, get flight() { return F }, get crawl() { return art?.crawl }, get landing() { return L }, best, stats, get art() { return art }, ready, step, draw, S, ptr, setDay(d) { auto = false; setDay(d) }, resize, enter, leave, place, flat, closer, warm: () => { programs() }, sleep() { live = false; drop() }, load, stop() { this.sleep(); cancel?.abort(); making = null; scrap(art); art = null; made = drawn = '' }, close() { this.stop(); quit.abort() } };
}
