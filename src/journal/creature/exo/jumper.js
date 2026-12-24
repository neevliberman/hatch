// Grasshoppers: animals that get about by leaping. This one stands on the page, turns to face the finger you hold out, crouches, leaps onto it, and leaps off again when the finger leaves.
// Same contract as crawler.js: dress(kit) returns what exo.js needs, and drive() moves it.
//
// THE IDEA: the feet are nailed down and the body moves; the legs are worked out from those two, joint by joint. So standing, walking, crouching and pushing off need no animation of
// their own: lower the body and the knees fold, throw it forward and the long hind legs straighten until they can reach no further and let go.
// THE LEAP is one curve: an even push along a straight line, then a thrown stone's path. The push is solved backward from where it must land, so it always arrives.
// Known: a grasshopper loads its hind legs like a spring, held shut by a catch, and lets go all at once; locusts leave at about 3 m/s whatever their size, with very little spin, 1.3% of the energy
// (Goode et al. 2023, doi 10.1007/s00360-023-01524-2). Drawn here about fifteen times slower. How the legs are held in the air and at touchdown is an estimate.
//
// Lengths are true mm. The body's shape is read from one photo, so it is written in that photo's pixels (geo.px of them to a mm): X right, Y up, Z toward the head in the body's own frame.
import { KIT, HEAD, CAMERA, PAGE, CAST } from './shaders.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, chase = (x, to, r, dt) => to + (x - to) * Math.exp(-r * dt);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], size = v => Math.hypot(...v), unit3 = v => { const l = size(v) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => add(a, add(b, a, -1), t), square = (n, t) => unit3(add(n, t, -dot(n, t)));
const table = (x, T, j) => { let k = 0; while (k < T.length - 2 && x > T[k + 1][0]) k++; const a = T[k], b = T[k + 1]; return lerp(a[j], b[j], clamp((x - a[0]) / (b[0] - a[0]))) }, soft = (x, T, j, w) => (table(x - w, T, j) + 2 * table(x, T, j) + table(x + w, T, j)) / 4;
const TAU = 2 * Math.PI, HULL = 0, WING = 1, FEMUR = 2, TIBIA = 3, LEG = 4, EYE = 5, FEELER = 6, SPINE = 7, FACE = 8, B_BODY = 0, B_HEAD = 1, B_GUT = 2, B_LEG = 3, B_FEEL = 21, BONES = 23;

// This family's sheet (families.json only names the plan). legs: hip and foot, lengths of thigh, shin and foot, and the outline of each. tall: how high the body stands. push: the furthest the hind legs drive it. kick: how straight they are when they let go
const SHEET = { tall: 5.4,
  push: 24, kick: .95,
  legs: [{hip:  [354, 438, 2.0], foot:  [5.0, 11.5], long:  [5.6, 5.6, 2.8], pole:  [0.8, 0.9, 0.35], toe:  0.27, toeing:  [0.35, 0.9], femur:  [[0, 0.62, 0.6, 0], [0.12, 0.82, 0.72, 0], [0.5, 0.72, 0.62, 0], [0.88, 0.6, 0.55, 0], [1, 0.55, 0.5, 0]], tibia:  [[0, 0.46, 0.42, 0], [0.1, 0.42, 0.38, 0], [0.9, 0.38, 0.36, 0], [1, 0.36, 0.34, 0]]}, {hip:  [442, 462, 2.4], foot:  [6.6, -1.5], long:  [7.0, 6.2, 3.0], pole:  [0.9, 0.9, -0.15], toe:  0.27, toeing:  [0.8, -0.35], femur:  [[0, 0.62, 0.6, 0], [0.12, 0.82, 0.72, 0], [0.5, 0.72, 0.62, 0], [0.88, 0.6, 0.55, 0], [1, 0.55, 0.5, 0]], tibia:  [[0, 0.46, 0.42, 0], [0.1, 0.42, 0.38, 0], [0.9, 0.38, 0.36, 0], [1, 0.36, 0.34, 0]]}, {hip:  [512, 450, 2.6], foot:  [5.4, -9.5], long:  [20, 17.5, 6], pole:  [0.12, 0.75, -0.55], toe:  0.32, toeing:  [0.25, -0.95], femur:  [[0, 1.0, 0.75, 0], [0.05, 1.85, 1.05, 0], [0.18, 2.4, 1.25, 0.05], [0.34, 2.1, 1.15, 0.12], [0.6, 1.2, 0.8, 0.2], [0.84, 0.78, 0.6, 0.2], [0.93, 1.15, 0.72, 0.05], [1, 0.75, 0.6, -0.1]], tibia:  [[0, 0.55, 0.5, 0], [0.05, 0.62, 0.5, 0], [0.12, 0.42, 0.42, 0], [0.6, 0.4, 0.42, 0], [0.95, 0.5, 0.52, 0], [1, 0.45, 0.48, 0]]}],
  prong: [1.1, .46],
  eye: {at:  [274, 337], x:  1.95, r:  [1.35, 1.95, 1.35], tilt: .26},
  feeler: {at:  [238, 334, 0.95], long:  14, joints:  25, r:  [0.22, 0.15], lean:  [0.38, 0.75, 0.75]} };

class Mesh {
  constructor() { this.v = []; this.i = [] }
  sheet(f, nu, nv, bone, kind, info) {
    const b = this.v.length / 12, e = .003;
    for (let r = 0; r <= nv; r++) for (let c = 0; c <= nu; c++) { const u = c / nu, v = r / nv, p = f(u, v), du = u > .5 ? -e : e, dv = v > .5 ? -e : e, slope = (u, v) => cross(add(f(u + du, v), f(u, v), -1), add(f(u, v + dv), f(u, v), -1)).map(x => x * Math.sign(du * dv)); let n = slope(u, v); if (size(n) < 1e-10) n = slope(u, lerp(v, .5, .03)); this.v.push(...p, bone, ...unit3(n), kind, ...info(u, v, p)) }
    for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) { const q = b + r * (nu + 1) + c; this.i.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1) }
  }
  limb(rows, L, bone, kind, side = 0, nu = 16, nv = 30) {      // along +z: rows [how far along 0..1, half height, half width, bend]
    const end = v => Math.sqrt(clamp(Math.min(v / .03, (1 - v) / .03) + .0004)); this.sheet((u, v) => { const a = u * TAU; return [Math.sin(a) * soft(v, rows, 2, .025) * end(v), Math.cos(a) * soft(v, rows, 1, .025) * end(v) + soft(v, rows, 3, .025), v * L] }, nu, nv, bone, kind, (u, v) => [u, v, side, v * L]);
  }
  spike(o, d, l, r, bone, tag = 0) { const z = unit3(d), x = unit3(cross([.3, 1, .2], z)), y = cross(z, x); this.sheet((u, v) => { const a = u * TAU, q = r * (1 - v ** 1.5); return [0, 1, 2].map(i => o[i] + z[i] * v * l + (x[i] * Math.cos(a) + y[i] * Math.sin(a)) * q) }, 6, 4, bone, SPINE, (u, v) => [u, v, tag, 0]) }
}

function build(geo, F) {
  const m = new Mesh(), k = geo.px, [ox, oy] = geo.zero, Z = x => (ox - x) / k, Y = y => (oy - y) / k, pow = (x, e) => Math.sign(x) * Math.abs(x) ** e, [x0, y0, w, h] = geo.map, at = (z, y) => [(ox - z * k - x0) / w, (oy - y * k - y0) / h];
  // a tube along the body: rows [photo x, top, bottom, half width in mm]; `from`..`to` is the part of its ring that is there, 0 the middle of the back, 1 the middle of the belly
  const loft = (T, bone, kind, { part = () => 1, grow = 1, box = 2.5, low = 0, nu = 72, nv = 90, tag = 0, inside = [318, 850], inset = 5 } = {}) => { const a0 = T[0][0], a1 = T[T.length - 1][0], cap = v => Math.sqrt(clamp(Math.min(v, 1 - v) / .02 + .0004)); m.sheet((u, v) => { const x = lerp(a0, a1, v), t = Y(table(x, T, 1)), b = Y(table(x, T, 2)), hw = table(x, T, 3) * cap(v) * grow, a = (2 * u - 1) * Math.PI * part(x), c = (t + b) / 2, r = (t - b) / 2 * (cap(v) * .3 + .7) * grow; return [pow(Math.sin(a), 2 / box) * hw, c + pow(Math.cos(a), 2 / box) * r, Z(x)] }, nu, nv, bone, kind, (u, v, p) => { const x = clamp(ox - p[2] * k, inside[0], inside[1]), top = table(x, T, 1) + inset, y = kind === WING ? Math.min(oy - p[1] * k, (table(x, T, 1) + table(x, T, 2) - 6) / 2 - 5) : oy - p[1] * k; return [(x - x0) / w, Math.max((y - y0) / h, low, (top - y0) / h), tag, kind === HULL && !tag ? 9 : (y - top) / inset] }) };
  const B = geo.body; loft(B.trunk, B_BODY, HULL, { grow: .955 }); loft(B.gut, B_GUT, HULL, { low: geo.gutTop, nv: 110 });
  // the four short prongs a female lays her eggs with: the upper pair curves up, the lower pair down
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const o = [s * .24, Y(444 - q * 5), Z(848)]; m.sheet((u, v) => { const a = u * TAU, r = F.prong[1] * (1 - v ** 2.2) + .02; return [o[0] + Math.sin(a) * r * .8, o[1] + q * .32 * v ** 3 + Math.cos(a) * r * .8, o[2] - F.prong[0] * v] }, 14, 14, B_GUT, SPINE, (u, v) => [u, v, 5, 0]) }
  // the saddle over the front of the body: the same ring as the trunk, cut off along its lower edge
  const reach = x => { const t = table(x, B.trunk, 1), b = table(x, B.trunk, 2), c = (t + b) / 2, r = (b - t) / 2, q = clamp((c - table(x, B.saddle, 1)) / r, -1, 1); return Math.acos(pow(q, 1.25)) / Math.PI }; loft(B.trunk.filter(r => r[0] <= 452).concat([452, 478].map(x => [x, table(x, B.trunk, 1) - (x > 460 ? 3 : 0), table(x, B.trunk, 2), table(x, B.trunk, 3)])), B_BODY, HULL, { part: x => Math.max(.004, Math.min(reach(x), x > 436 ? Math.asin(Math.pow(1 - clamp((x - 436) / 42) ** 1.6, 1.25)) / Math.PI : 1)), grow: 1.02, tag: 1, inset: 13 });
  loft(B.wing.map(([x, t, b, hw]) => [x, t, 2 * b - t + 6, hw]), B_BODY, WING, { part: () => .5, box: 2.15, nv: 80, tag: 2, inside: [456, 884], inset: 12 });
  // the head, built from the top down: rows [photo y, front, back, half width in mm]
  const H = B.head, neck = [0, Y(370), Z(316)]; m.sheet((u, v) => { const y = lerp(H[0][0], H[H.length - 1][0], v), a = u * TAU, f = Z(soft(y, H, 1, 5)), b = Z(soft(y, H, 2, 5)), hw = soft(y, H, 3, 6) * Math.sqrt(clamp(Math.min(v, 1 - v) / .03 + .001)), c = (f + b) / 2, d = (f - b) / 2; return [pow(Math.sin(a), .82) * hw, Y(y) - neck[1], c + pow(Math.cos(a), .78) * d - neck[2]] }, 72, 70, B_HEAD, FACE, (u, v, p) => { const [s, t] = at(p[2] + neck[2], p[1] + neck[1]); return [clamp(s, .028, .118), clamp(t, .05, .76), p[0], p[1] + neck[1]] });
  const E = F.eye; for (const s of [-1, 1]) m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI, q = Math.sin(d); return [s * (E.x + E.r[0] * Math.cos(d) - E.tilt * E.r[1] * q * Math.cos(a)), Y(E.at[1]) + E.r[1] * q * Math.cos(a) - neck[1], Z(E.at[0]) + E.r[2] * q * Math.sin(a) - neck[2]] }, 44, 30, B_HEAD, EYE, (u, v) => { const d = v * Math.PI * (E.r[1] + E.r[2]) / 2; return [d * Math.sin(u * TAU), d * Math.cos(u * TAU), 0, v] });
  for (const s of [-1, 1]) for (const [o, d, l] of [[[s * 1.5, Y(444), Z(306)], [s * .15, -.75, .3], 2.5], [[s * .8, Y(452), Z(300)], [s * .1, -.8, .5], 1.9]]) { const z = unit3(d), x = unit3(cross([0, 0, 1], z)), y = cross(z, x); m.sheet((u, v) => { const a = u * TAU, r = .17 * (1 - .15 * Math.cos(v * TAU * 3)) * Math.sqrt(clamp((1 - v) / .1 + .001)); return [0, 1, 2].map(i => o[i] + z[i] * v * l + (x[i] * Math.cos(a) + y[i] * Math.sin(a)) * r - [0, neck[1], neck[2]][i]) }, 10, 18, B_HEAD, LEG, (u, v) => [u, v, 0, v]) }      // the little feelers by the mouth
  // legs. outer: the side of the hind thigh that shows its chevrons
  F.legs.forEach((g, k) => [1, -1].forEach((s, j) => { const b = B_LEG + 3 * (2 * k + j), [a, t, c] = g.long; m.limb(g.femur, a, b, k === 2 ? FEMUR : LEG, s, k === 2 ? 30 : 16, k === 2 ? 70 : 24); m.limb(g.tibia, t, b + 1, TIBIA, k === 2 ? 1 : 0, 14, 40);
    const n = k === 2 ? 9 : 5; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const v = lerp(k === 2 ? .30 : .35, .95, i / (n - 1)), r = table(v, g.tibia, 1); m.spike([q * r * .6, -r * .7, v * t], [q * .5, -.8, .55], k === 2 ? .95 : .3, k === 2 ? .09 : .05, b + 1) } if (k === 2) for (const q of [-1, 1]) for (const l of [1.25, .85]) m.spike([q * .3, -.1 * l, t * .985], [q * (1.5 - l), -.45, .8], l, .11, b + 1);
    const T = 3; m.sheet((u, v) => { const a = u * TAU, x = v * T, i = Math.min(T - 1, Math.floor(x)), q = x - i, r = g.toe * (.72 + .28 * Math.sin(q * Math.PI)) * (i === 2 ? .72 : 1) * Math.sqrt(clamp((1 - v) / .03 + .001)); return [Math.sin(a) * r, Math.cos(a) * r * .75, v * c] }, 10, 36, b + 2, LEG, (u, v) => [u, v, 2, v * c]); for (const q of [-1, 1]) m.spike([q * .08, 0, c * .97], [q * .75, -.45, .7], .5, .07, b + 2, 1); m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI; return [.16 * Math.sin(d) * Math.sin(a), -.08 + .10 * Math.cos(d), c * 1.02 + .18 * Math.sin(d) * Math.cos(a)] }, 8, 6, b + 2, LEG, () => [0, 0, 0, 0]) }));
  const A = F.feeler; for (const j of [0, 1]) m.sheet((u, v) => { const a = u * TAU, n = A.joints, q = (v * n) % 1, r = lerp(A.r[0], A.r[1], v) * (.9 + .1 * Math.sin(q * Math.PI)) * Math.sqrt(clamp((1 - v) / .02 + .001)); return [Math.sin(a) * r, Math.cos(a) * r, v * A.long] }, 8, 110, B_FEEL + j, FEELER, (u, v) => [u, v, v * A.joints, v * A.long]);
  return { m, neck, Y, Z };
}

const VS = HEAD + CAMERA + PAGE + `uniform mat4 uBone[${BONES}]; uniform vec2 uFlop[2];
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aU; out vec3 vN,vW,vL; out vec4 vU; flat out int vK;
void main(){ int k=int(aP.w+.5); vec3 p=aP.xyz,n=aN.xyz; if(k>=${B_FEEL}){ vec2 b=uFlop[k-${B_FEEL}]; float z=p.z; p.xy+=b*z*z; n.z-=dot(n.xy,2.*b*z); p.z-=dot(b,b)*z*z*z*.66; } vec4 w=world((uBone[k]*vec4(p,1.)).xyz); vN=mat3(uM)*(mat3(uBone[k])*n); if(uShadow>.5) w=drop(w); vW=w.xyz; vL=aP.xyz; vU=aU; vK=int(aN.w+.5); gl_Position=uVP*w; }`;
const FS = HEAD + KIT + `uniform float uPx;` + CAST + `in vec3 vN,vW,vL; in vec4 vU; flat in int vK; out vec4 o; uniform vec3 uEye,uSun,cPaper,cInk,cLead,cLeg,cThigh,cBar,cPale,cFeel,cEye,cFace,cBack1,cBack2; uniform float uInk,uDraw,uShadow,uDark; uniform sampler2D uTint;
void main(){
  if(uShadow>.5){ o=vec4(shadow(uDark*.9),1.); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; vec3 Hh=normalize(uSun+V); float ink=smoothstep(0.,.25,uInk),face=max(dot(N,V),0.),lit=dot(N,uSun),line=0.,gloss=26.,shine=.28,seen=0.; vec3 base=cLeg,extra=vec3(0.); vec2 uv=vec2(vU.x*3.,vU.w);
  float mm=1./max(length(vec3(length(dFdx(vL)),length(dFdy(vL)),0.))*.7071,1e-7)/uPx,close=smoothstep(26.,90.,mm);
  if(vK==${HULL}||vK==${WING}||vK==${FACE}){ base=texture(uTint,vU.xy).rgb; uv=vec2(vL.y+(vK==${FACE}?.45*vL.z:0.),vL.z); if(vK==${WING}) shine=.10;
    // the middle of the back, which a photo from the side cannot show: plain colour, the saddle's three grooves and low ridge, and the wing's long veins
    if(vK!=${FACE}&&vU.w<1.5){ float t=smoothstep(.9,-.1,vU.w),x=abs(vL.x); if(vK==${WING}){ base=mix(base,cBack2*(.92+.16*vn(vec2(vL.x*5.,vL.z*.7))),t); line=smoothstep(.10,.03,abs(fract(x*1.7+.02*vL.z)-.5))*.45*t; } else { base=mix(base,cBack1*(.97+.06*vn(vL.xz*vec2(3.,3.))),t); float z=vL.z+.10*x*x; float g=min(min(abs(z-7.75),abs(z-6.95)),abs(z-6.0)+.02); line=max(smoothstep(.10,.03,g)*.6,smoothstep(.07,.02,x)*step(z,6.)*.5)*t; } }
    if(vK==${FACE}){ float x=abs(vU.z),y=vU.w,z=vL.z,front=smoothstep(.2,.45,normalize(vec3(vL.x*.6,0.,vL.z-2.2)).z),cheek=smoothstep(4.9,4.2,y)*smoothstep(.2,1.2,y)*smoothstep(1.9,1.1,abs(z-2.5)); base=mix(base,cFace,max(front*.75,cheek*.85));
      // the face: two ridges down the middle, the seam below each eye, the mask over the jaws, upper lip and jaw
      float d=min(abs(x-.62-.03*(7.-y))+step(y,2.1)*9.+step(6.9,y)*9.,abs(y-2.0-.05*x)+step(2.6,x)*9.); d=min(d,abs(length(vec2(x*step(4.2,y)*step(y,5.4),(y-4.8)))-.13)+step(.3,x)*9.); d=min(d,abs(length(vec2(x-.95,(y-6.75)))-.12)); d=min(d,abs(y-.75+.05*x*x)+step(2.1,x)*9.); d=min(d,abs(y+.75-.28*exp(-x*x*9.))+step(1.7,x)*9.);
      float side=min(abs(z-2.55-.10*(4.-y))+step(4.1,y)*9.+step(y,1.5)*9.,min(abs(y-1.5-.18*(z-2.5))+step(3.6,z)*9.+step(z,.9)*9.,abs(z-3.1-.12*(1.5-y))+step(1.5,y)*9.)); base=mix(base,cBar,smoothstep(.22,.12,length(vec2(x-2.0,y-2.05)))*front*.8);
      line=max(smoothstep(.09,.02,d)*front,smoothstep(.09,.02,side)*(1.-front)*step(1.2,x))*.8; }
    if(close>0.){ vec2 g=uv*7.+vec2(vn(uv*3.),vn(uv*3.+9.)); vec2 c=floor(g),f=fract(g)-.5; float b=smoothstep(.36,.10,length(f+.4*(vec2(h2(c),h2(c+7.))-.5))); if(vK!=${WING}) base*=1.-.22*b*close; else base*=.94+.12*vn(uv*22.); } }
  else if(vK==${FEMUR}){ // the chevrons of the outer thigh, its black knee, and the plain inner side
    float a=vU.x*6.2831853,q=cos(a),out_=-sin(a)*vU.z,s=vU.y; base=mix(cThigh,cPale,smoothstep(.55,.9,abs(q))*.35); float w=max(fwidth(s)*17.,.02),j=fract(s*19.-abs(q)*1.5-.2),bar=smoothstep(.30-w,.30+w,j)*(1.-smoothstep(.80-w,.80+w,j))*smoothstep(.09,.13,abs(q))*smoothstep(.66,.58,abs(q))*smoothstep(.10,.13,s)*smoothstep(.71,.67,s)*step(0.,out_);
    float dots=smoothstep(.36,.22,length(vec2(fract(s*17.)-.5,(q+.84)*3.2)))*smoothstep(.12,.16,s)*smoothstep(.8,.74,s)*step(q,0.); float up=(smoothstep(.40,.43,s)*smoothstep(.54,.51,s)+smoothstep(.66,.69,s)*smoothstep(.80,.77,s))*smoothstep(.80,.90,q)*.85; vec2 lb=vec2((s-.955)/.040,(q+.42)/.66); float knee=smoothstep(.888,.896,s-.012*q)*smoothstep(1.,1.12,length(lb))*smoothstep(-.80,-.70,q)*smoothstep(.998,.988,s); base=mix(base,cBar,clamp(max(max(bar,dots*.9),max(knee,up)),0.,1.)); line=smoothstep(.05,.02,abs(abs(q)-.72))*.5*smoothstep(.05,.1,s)*smoothstep(.86,.8,s); uv=vec2(vU.x*8.,vU.w*.8); shine=.35; }
  else if(vK==${TIBIA}){ base=cLeg; if(vU.z>.5) base=mix(base,cBar,smoothstep(.095,.105,vU.y)*smoothstep(.165,.155,vU.y)); shine=.4; }
  else if(vK==${LEG}){ base=cLeg; if(vU.z>1.5) line=smoothstep(.05,.01,min(fract(vU.y*3.),1.-fract(vU.y*3.)))*.8; shine=.4; }
  else if(vK==${SPINE}){ base=mix(cBar,cBar*1.6,.3); if(vU.z>4.) base=mix(cThigh,cBar,smoothstep(.45,.8,vU.y)); shine=.7; gloss=50.; }
  else if(vK==${FEELER}){ base=mix(cLeg,cFeel,smoothstep(.0,.45,vU.y)); base=mix(base,cFeel*vec3(.66,.5,.5),smoothstep(.4,1.,vU.y)); float k=fract(vU.z),jn=smoothstep(.14,.04,min(k,1.-k)); base=mix(base,cPale,jn*.45); uv.y*=2.; }
  else { base=cEye*(.75+.35*vn(vU.xy*vec2(2.2,.5)+3.)); shine=.9; gloss=80.; float D=.030,fp=D*mm,on=smoothstep(3.6,8.,fp); if(on>0.){ vec2 g=vU.xy/D,S=vec2(1.,1.7320508),a=mod(g,S)-S*.5,b=mod(g-S*.5,S)-S*.5,q=dot(a,a)<dot(b,b)?a:b,h=abs(q); float e=.5-max(h.x*.5+h.y*.8660254,h.x); extra=mix(base*(.8+.6*max(lit,0.))+smoothstep(.2,.08,length(q-vec2(-.12,.16)))*.2,vec3(.03),1.-smoothstep(.02,.09,e)); seen=on; } }
  float lum=dot(base,vec3(.3,.59,.11)),sp=pow(max(dot(N,Hh),0.),gloss)*shine,wide=pow(max(dot(N,Hh),0.),6.),rim=pow(1.-face,3.);
  vec3 c=base*(.82+.40*clamp(lit,0.,1.))+rim*.08*(1.-lum)+wide*.10*shine; c=mix(c,vec3(1.,.995,.98),clamp(sp*.8,0.,.85));
  float g1=length(vec2(dFdx(uv.y),dFdy(uv.y))),g2=length(vec2(dFdx(uv.x),dFdy(uv.x))),wob=(vn(uv*vec2(.8,1.7))-.5)*.2;
  float dark=clamp(.62-lit*.95-.25*wide,0.,.8)*mix(.75,1.,smoothstep(.05,.4,lum)),A=rule(uv.x+wob+uv.y*.3,uv.y,g2+.3*g1,dark,uPx*2.4,3.),B=rule(uv.y-uv.x*.4+wob,uv.x,g1+.4*g2,clamp(dark-.35,0.,.6),uPx*2.6,8.);
  float edge=smoothstep(.30,.12,face)*(vK==${WING}?.6:1.),K=max(max(A,B)*.85,max(edge*.92,line)); K*=step(h1(floor(uv.y*3.+uv.x))*.4,uDraw*1.3); c=mix(c,mix(cInk,base*.25,.45),K); if(seen>0.) c=mix(c,extra,seen);
  float tooth=vn(gl_FragCoord.xy/uPx*1.3),t2=clamp((1.-lum)*.7+.35*dark-.3*wide,0.,.85),R=rule(uv.x+uv.y*.3+wob,uv.y,g2+.3*g1,t2,uPx*2.4,5.)*step(h1(floor(uv.y*3.))*.6,uDraw*1.3); vec3 lead=mix(cPaper,cLead,max(R*(.45+.4*tooth),K*.75));
  o=vec4(mix(lead,c,ink),1.);
}`;

export async function dress({ gl, prog, vao, set, show, geo, fam }) {
  const F = { ...SHEET, ...fam };
  const { m, neck, Y, Z } = build(geo, F), body = vao(new Float32Array(m.v), new Uint32Array(m.i), [4, 4, 4]), P = { body: prog(VS, FS) }, bone = new Float32Array(16 * BONES), flop = new Float32Array(4), TALL = F.tall;
  const hips = [], home = [], side = []; F.legs.forEach(g => [1, -1].forEach(s => { hips.push([s * g.hip[2], Y(g.hip[1]), Z(g.hip[0])]); home.push([s * g.foot[0], -TALL + .15, g.foot[1]]); side.push(s) }));
  const frameOf = (h, u) => { const z = unit3(h), y = square(u, z); return [cross(y, z), y, z] }, out = (f, o, p) => [0, 1, 2].map(i => o[i] + f[0][i] * p[0] + f[1][i] * p[1] + f[2][i] * p[2]), turned = (f, v) => out(f, [0, 0, 0], v), into = (f, o, p) => { const d = add(p, o, -1); return f.map(a => dot(a, d)) }, blend = (a, b, t) => frameOf(mix3(a[2], b[2], t), mix3(a[1], b[1], t)), about = (v, k, w) => add(add(v.map(x => x * Math.cos(w)), cross(k, v), Math.sin(w)), k, dot(k, v) * (1 - Math.cos(w)));
  // the shortest turn from one way of standing to another, however far apart they are
  const roll = (a, b, t) => { const k = a.reduce((s, v, i) => add(s, cross(v, b[i])), [0, 0, 0]), c = (a.reduce((s, v, i) => s + dot(v, b[i]), 0) - 1) / 2, w = Math.atan2(size(k) / 2, c), u = size(k) < 1e-3 ? a[1] : unit3(k); return a.map(v => about(v, u, w * t)) };
  const knee = (a, c, l1, l2, pole) => { const d = add(c, a, -1), D = clamp(size(d), Math.abs(l1 - l2) * 1.02, (l1 + l2) * .998), u = unit3(d), x = (D * D + l1 * l1 - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); return add(add(a, u, x), square(pole, u), h) };

  const UP = [0, 0, 1], X = { mode: 'stand', on: 'page', t: 0, base: [0, 0, TALL], f: frameOf([0, 1, 0], UP), off: [0, 0, 0], offv: [0, 0, 0], pitch: 0, pitchv: 0, at: [0, 0], side: 1, wait: 2.5, walk: 0, bend: 0, look: 0, seed: 1 };
  let feet = [], pos = [0, 0, 0], fr = X.f, tick = 0; const rnd = () => (X.seed = (X.seed * 16807) % 2147483647) / 2147483647;
  const plant = () => { feet = home.map((p, i) => ({ w: out(X.f, X.base, p), step: 1, group: (Math.floor(i / 2) + i) % 2, from: null, to: null })) }, start = () => { Object.assign(X, { mode: 'stand', on: 'page', t: 0, base: [0, 0, TALL], f: frameOf([0, 1, 0], UP), off: [0, 0, 0], offv: [0, 0, 0], pitch: 0, pitchv: 0, wait: 2, walk: 0, bend: 0, seed: 7 }); plant() }; start();
  // where its feet go on a fingertip: over the top and down the far side, as on the end of a twig
  const perch = (at, r, s) => { const f = frameOf([s * .90, .16, .36], [-s * .12, .96, .22]), c = [at[0], at[1], 4], spot = (deg, x) => add(add(c, [Math.sin(deg * s) * r * 1.05, Math.cos(deg * s) * r * 1.05, 0]), f[0], x); return { base: add(add(c, [0, r, 0]), f[1], TALL * .94), f, feet: [.95, .95, -.12, -.12, -1.45, -1.45].map((a, i) => spot(a, side[i] * [1.9, 2.4, 2.3][i >> 1])) } };
  const ground = (x, y, h) => { const f = frameOf(h, UP), base = [x, y, TALL]; return { base, f, feet: home.map(p => out(f, base, p)) } };
  // solve the push: the straight run-up and the speed at its end, so that a stone thrown from there lands on the target `T` seconds later
  const leap = (goal, g, landing) => { const s = [...pos], far = size(add(goal.base, s, -1)), T = clamp(.40 + far / 170, .44, .66) + (landing === 'page' ? .08 : 0); let u = unit3(g.map(x => -x)), v = [0, 0, 0], push = 9; const long = (F.legs[2].long[0] + F.legs[2].long[1]) * F.kick; for (let i = 0; i < 24; i++) { if (i < 8) push = 6; while (i < 8 && push < F.push * (landing === 'page' ? 1.25 : 1) && [4, 5].every(k => size(add(add(out(fr, s, hips[k]), u, push), feet[k].w, -1)) < long)) push += .25; const a = add(s, u, push), d = add(goal.base, a, -1); v = d.map((x, i) => x / T - .5 * g[i] * T); if (i < 23) { u = unit3(mix3(u, unit3(v), .4)); if (i > 6) push = lerp(push, Math.min(push, size(v) * .28), .4) } } const sp = size(v); Object.assign(X, { mode: 'push', t: 0, s, u, v, sp, T, g, goal, push, tp: Math.max(.2, 1.5 * push / sp), f0: fr, landing, slip: [0, 0, 0], lift: null, last: null, from: feet.map(q => [...q.w]) }) };

  // set out the way it was left facing: the turn it was given becomes its own way of standing, on its side or on its back too
  function outset(q, _, apply) {
    if (X.mode !== 'stand' || X.on !== 'page') return q; const o = [...pos], go = v => add(o, apply(q, add(v, o, -1))); X.f = X.f.map(v => apply(q, v)); X.base = go(X.base); X.off = apply(q, X.off); for (const p of feet) { p.w = go(p.w); p.step = 1 } return [0, 0, 0, 1];
  }
  function drive(S, dt, { at, reach, life, calm, still, wide }) {
    dt *= 1 - .985 * calm; if (S.life <= 0) start(); tick += dt; X.t += dt; const r = reach;
    const touch = at && [at[0], at[1]]; if (touch) { X.moved = X.seenAt ? [touch[0] - X.seenAt[0], touch[1] - X.seenAt[1]] : [0, 0]; X.seenAt = touch } else { X.moved = [0, 0]; X.seenAt = null }
    let low = 0, back = 0, up = 0, busy = false;
    if (X.mode === 'stand') {
      if (X.on === 'finger') {
        if (touch) { const d = [...X.moved, 0]; X.base = add(X.base, d); for (const q of feet) q.w = add(q.w, d); X.off = add(X.off, d, -.55) } else { X.mode = 'crouch'; X.t = 0 }
      } else if (touch && life > .9) { // face the finger, then crouch
        const u = X.f[1], z = X.f[2], d = [touch[0] - X.base[0], touch[1] + r - X.base[1], 0], w = add(d, u, -dot(d, u)), o = size(w) < .3 * size(d) ? 0 : Math.atan2(dot(cross(z, w), u), dot(z, w)); X.face = (X.face || 0) + dt; X.f = frameOf(about(z, u, clamp(o, -5.5 * dt, 5.5 * dt)), u); if (Math.abs(o) < .3 || X.face > .55) { X.mode = 'crouch'; X.t = 0; X.face = 0 }
      } else if (life > .9 && !still) { // on its own: stands, shifts, walks a few steps
        X.wait -= dt; if (X.wait < 0) { X.walk = .7 + rnd() * .9; X.wait = 3 + rnd() * 3; const p = X.base, far = Math.hypot(p[0], p[1]), a = Math.atan2(X.f[2][1], X.f[2][0]), h = Math.atan2(-p[1], -p[0]), o = Math.atan2(Math.sin(h - a), Math.cos(h - a)); X.bend = far > 7 ? clamp(o, -1.5, 1.5) : (rnd() - .5) * 1.6 }
        if (X.walk > 0) { X.walk -= dt; const v = 9 * ease(0, .2, X.walk), a = Math.atan2(X.f[2][1], X.f[2][0]) + X.bend * dt; X.f = frameOf([Math.cos(a), Math.sin(a), 0], UP); X.base = add(X.base, X.f[2], v * dt) }
      }
    }
    if (X.mode === 'crouch') { const away = X.on === 'finger', long = away ? .17 : .24; low = away ? 1.5 : 2.0; back = away ? 1.2 : 1.8; up = .20; busy = true;
      if (away && touch && X.t < long) { X.mode = 'stand' } else if (X.t > long) { if (away) { const s = X.side, lim = wide * .8, x = clamp(X.base[0] + s * 16, -lim, lim), y = clamp(X.base[1] * .45 - 3, -lim * 1.8, lim * 1.8), h = unit3([s, clamp((y - X.base[1]) / 40, -.55, .55), 0]); leap(ground(x, y, h), [0, -220, -620], 'page') } else if (touch) { X.side = touch[0] - X.base[0] >= -1 ? 1 : -1; leap(perch(touch, r, X.side), X.f[1].map((x, i) => -x * [150, 200, 720][i] - (i === 1 ? 170 : 0)), 'finger') } else X.mode = 'stand' } }
    if (X.mode === 'push' || X.mode === 'fly') {
      const G = X.goal; if (X.mode === 'push') { const h = clamp(X.t / X.tp), n = X.tp * X.sp / X.push, l = X.push * h ** n; pos = add(X.s, X.u, Math.min(l, X.push)); X.vel = X.u.map(x => x * X.sp * h ** (n - 1)); if (l >= X.push) { X.mode = 'fly'; X.t = 0; X.p1 = add(X.s, X.u, X.push); X.v1 = [...X.v] } }
      else { const t = Math.min(X.t, X.T); pos = X.p1.map((p, i) => p + X.v1[i] * t + .5 * X.g[i] * t * t + X.slip[i] * ease(0, X.T, t)); X.vel = X.v1.map((v, i) => v + X.g[i] * t);
        if (X.t >= X.T) { X.mode = 'stand'; X.t = 0; X.base = G.base; X.f = G.f; X.on = X.landing; pos = [...G.base]; X.off = [0, 0, 0]; X.offv = X.vel.map(v => v * .42); feet.forEach((q, i) => { q.w = [...G.feet[i]]; q.step = 1 }); X.wait = 1.6; X.walk = 0; X.pitchv = -2 } }
    }
    if (X.mode === 'stand' || X.mode === 'crouch') { // the body on springy legs
      const to = add(X.f[1].map(x => -x * low), X.f[2], -back), K = busy ? 420 : 190, C = busy ? 34 : 17; for (const i of [0, 1, 2]) { X.offv[i] += dt * (K * (to[i] - X.off[i]) - C * X.offv[i]); X.off[i] += dt * X.offv[i] } const l = size(X.off); if (l > 3.6) X.off = X.off.map(x => x * 3.6 / l); pos = add(X.base, X.off); fr = X.f;
      feet.forEach((q, i) => { const want = out(X.f, X.base, home[i]); if (X.on === 'page') { if (q.step >= 1 && size(add(want, q.w, -1)) > 1.7 && !feet.some(o => o.step < 1 && o.group !== q.group)) { q.step = 0; q.from = q.w } if (q.step < 1) { q.step = Math.min(1, q.step + dt / (X.face ? .07 : .12)); const ahead = X.walk > 0 ? 1.0 : 0; q.w = add(mix3(q.from, add(want, X.f[2], ahead), ease(0, 1, q.step)), X.f[1], 1.3 * Math.sin(Math.PI * q.step)) } } }) }
    if (X.mode === 'push' || X.mode === 'fly') air(at, r);
    X.pitchv += dt * (150 * (up - X.pitch) - 17 * X.pitchv); X.pitch += dt * X.pitchv; S.perch = chase(S.perch, X.on === 'finger' && X.mode === 'stand' ? 1 : 0, 7, dt); S.held = at ? S.held + dt : 0;
    if (life >= 1) { dressUp(S, dt, 1 - calm); return pos }
    const real = [pos, fr, feet], h = frameOf([0, 1, 0], UP), o = [0, 0, TALL]; pos = mix3(o, pos, life); fr = blend(h, fr, life); feet = feet.map((q, i) => ({ ...q, w: mix3(out(h, o, home[i]), q.w, life) })); dressUp(S, dt, life * (1 - calm)); const shown = pos; [pos, fr, feet] = real; return shown;      // not alive yet, or going: it settles into the drawing's own pose
  }
  // in the air: it turns from how it stood to how it will stand, nose along its path; the long legs trail, then swing forward for the landing
  function air(at, r) {
    const whole = X.tp + X.T, t = X.mode === 'push' ? X.t : X.tp + X.t, q = clamp(t / whole), G = X.goal; if (at && X.landing === 'finger') { const n = perch(at, r, X.side), d = add(n.base, G.base, -1); if (size(d) > .001) { G.base = n.base; G.feet = n.feet; X.slip = add(X.slip, d) } }
    const nose = unit3(X.vel), b = roll(X.f0, G.f, ease(.02, .92, q)), w = .55 * ease(30, 150, size(X.vel)) * ease(-.35, .5, dot(nose, b[2])) * Math.sin(Math.PI * clamp(q * 1.05)) ** 1.2; fr = frameOf(mix3(b[2], nose, w), b[1]);
    const late = ease(.62, 1, q); feet.forEach((p, i) => { const k = i >> 1, s = side[i], trail = [[s * 2.6, -3.6, 8.5], [s * 4.2, -4.4, -3.5], [s * 4.4, -6, -34]][k], tuck = out(fr, pos, trail), reach_ = F.legs[k].long[0] + F.legs[k].long[1], held = k === 2 ? 1 : ease(.55, .25, X.mode === 'push' ? X.t / X.tp : 1), hip = out(fr, pos, hips[i]);
      if (k === 2 && (X.mode === 'push' || X.lift === null && X.t < .10 && size(add(X.from[i], hip, -1)) < reach_ * .97)) { /* the foot stays where it is until the leg is straight */ p.w = [...X.from[i]]; const d = add(p.w, hip, -1), l = size(d); X.straight = Math.min(1, l / reach_); if (l > reach_ * .985) p.w = add(hip, d, reach_ * .985 / l); (X.last ||= [])[i] = into(fr, pos, p.w); return }
      if (k === 2) { X.lift ??= X.t; const t = X.t - X.lift; /* the straight leg swings back and trails */
        const a = add(out(fr, pos, X.last?.[i] || trail), hip, -1), b = add(tuck, hip, -1), e = ease(0, .05, t), f = ease(.02, .22, t), l = lerp(lerp(size(a), reach_ * .97, e), size(b), f); p.w = mix3(add(hip, unit3(mix3(unit3(a), unit3(b), f)), l), G.feet[i], late); p.step = 1; return }
      p.w = mix3(mix3(X.from[i], tuck, 1 - held), G.feet[i], late); p.step = 1 });
  }
  const put = (k, o, x, y, z) => bone.set([...x, 0, ...y, 0, ...z, 0, ...o, 1], 16 * k), aim = (k, o, d, face) => { const z = unit3(d), y = square(face, z); put(k, o, cross(y, z), y, z) };
  function dressUp(S, dt, move) {
    const c = Math.cos(X.pitch), s = Math.sin(X.pitch), f = [fr[0], add(fr[1].map(x => x * c), fr[2], -s), add(fr[2].map(x => x * c), fr[1], s)]; put(B_BODY, pos, ...f);
    X.look = chase(X.look, move * (.16 * Math.sin(tick * .7) + .10 * Math.sin(tick * 1.9 + 2)), 5, dt); const hf = [add(f[0], f[2], -X.look), f[1], add(f[2], f[0], X.look)].map(unit3); put(B_HEAD, out(f, pos, neck), ...hf);
    const pump = 1 + .022 * move * Math.sin(tick * 5.2) * (X.mode === 'stand' ? 1 : .2); put(B_GUT, pos, f[0], f[1].map(x => x * pump), f[2]);      // it breathes by pumping its abdomen
    F.legs.forEach((g, k) => [1, -1].forEach((sd, j) => { const i = 2 * k + j, b = B_LEG + 3 * i, hip = out(f, pos, hips[i]), foot = feet[i].w, pole = turned(f, [sd * g.pole[0], g.pole[1], g.pole[2]]), kn = knee(hip, foot, g.long[0], g.long[1], pole), an = add(kn, unit3(add(foot, kn, -1)), g.long[1]), outer = turned(f, [sd, .25, 0]), d1 = add(kn, hip, -1), up = k === 2 ? square(pole, unit3(d1)) : pole; aim(b, hip, d1, up); const d2 = add(an, kn, -1); aim(b + 1, kn, d2, k === 2 ? cross(unit3(d2), outer).map(x => x * sd) : up);
      const flying = X.mode === 'fly' ? 1 - ease(.7, 1, X.t / X.T) : 0, toe = turned(f, [sd * g.toeing[0], lerp(-.12, -.35, flying), g.toeing[1]]); aim(b + 2, an, mix3(unit3(toe), unit3(d2), flying * .75), f[1]) }));
    const A = F.feeler, wind = X.mode === 'push' || X.mode === 'fly' ? 1 : 0; X.wind = chase(X.wind || 0, wind, 9, dt); for (const j of [0, 1]) { const sd = j ? -1 : 1, w = move * (.22 * Math.sin(tick * (1.3 + .37 * j) + j * 2) + .10 * Math.sin(tick * 3.1 + j)), o = out(hf, out(f, pos, neck), [sd * A.at[2], Y(A.at[1]) - neck[1], Z(A.at[0]) - neck[2]]); aim(B_FEEL + j, o, turned(hf, [sd * (A.lean[0] + .15 * w), lerp(A.lean[1] + w * .8, .45, X.wind), lerp(A.lean[2], .35, X.wind)]), hf[1]); flop.set([sd * .004, lerp(-.006 - .008 * w, -.004, X.wind)], 2 * j) }
  }
  const rgb = c => c.map(x => x / 255), look = Object.fromEntries(Object.entries({ cLeg: geo.leg, cThigh: geo.thigh, cBar: geo.bar, cPale: geo.pale, cFeel: geo.feeler, cEye: geo.eye, cFace: geo.face, cBack1: geo.back[0], cBack2: geo.back[1] }).map(([k, v]) => [k, rgb(v)]));
  function paint({ use, dark }) {
    const mine = { ...look, uBone: bone, uFlop: flop, uSide: 1 };
    if (dark > .01) { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); use(P.body, { ...mine, uShadow: 1, uDark: dark }); show(body); gl.blendEquation(gl.FUNC_ADD) }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); use(P.body, mine); show(body); gl.bindVertexArray(null);
  }
  const key = () => [...pos, ...fr[2].map(x => x * 20), ...fr[1].map(x => x * 9), ...feet.flatMap(q => q.w), X.look * 6, ...bone.slice(16 * B_FEEL + 8, 16 * B_FEEL + 11).map(x => x * 14), ...bone.slice(16 * B_FEEL + 24, 16 * B_FEEL + 27).map(x => x * 14), bone[16 * B_GUT + 4] * 9, bone[16 * B_GUT + 5] * 3].map(x => x * 1.5);
  dressUp({}, 0, 0); return { unit: 1 / (geo.near || 1), pose: { fly: [[0, 1, 0], [0, 0, 1]], perch: [[0, 1, 0], [0, 0, 1]] }, foot: [0, 0, 0], drive, turned: outset, paint, key, extra: [body], free: () => gl.deleteProgram(P.body.p), hairs: 0, crawl: X, pt: k => k < 24 ? out(fr, pos, [0, 0, (k - 12) * 1.3]) : k < 40 ? feet[k < 30 ? 4 : 0].w : feet[5].w, at: q => out(fr, pos, { h: [0, 4, 14], t: [0, 0, -22], m: [0, 0, 2], k: [4, 6, -18] }[q] || [0, 0, 0]) };
}
