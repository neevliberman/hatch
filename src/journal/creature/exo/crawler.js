// Caterpillars: animals that never fly. This one walks about on the page, climbs the finger you hold out, and lets go and curls up when the finger leaves.
// Same contract as beetle.js (dress(kit) returns what exo.js needs), plus drive(): it moves itself, so flight.js and land.js are not asked.
//
// THE IDEA: a train on a rail. The rail is a line in space, laid just ahead of the head: over the page, then up the side of the finger and across its tip. Every part of the
// body sits somewhere on that rail, so the climb is not a separate animation: the body bends because the rail does.
// THE STEP: a wave. The hindmost feet let go and move up first, then each pair ahead of them, then the legs near the head. Between two steps a foot does not move at all.
// Measured on tobacco hornworms (van Griethuijsen & Trimmer 2009, doi 10.1242/jeb.025783, table 1): when each pair lets go, as a share of one crawl (WAVE), how long it is in the air (SWING), how high it lifts, and
// that a caterpillar climbs just as it walks. Drawn here about three times faster than life when it comes to you. When the three front pairs of legs step is an estimate.
// Monarch caterpillars let go and drop when something disturbs them (Singh & Yang 2025, doi 10.1007/s00442-025-05837-7).
//
// Lengths are true mm. In the body: p runs from the tail (0) to the neck (1), a is the angle round it, 0 at the middle of the back.
import { KIT, HEAD, CAMERA, PAGE, CAST } from './shaders.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, chase = (x, to, r, dt) => to + (x - to) * Math.exp(-r * dt);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => add(a, add(b, a, -1), t), square = (n, t) => unit3(add(n, t, -dot(n, t)));
const table = (x, X, Y) => { let k = 0; while (k < X.length - 2 && x > X[k + 1]) k++; return lerp(Y[k], Y[k + 1], clamp((x - X[k]) / (X[k + 1] - X[k]))) };
const TAU = 2 * Math.PI, N = 48, HIND = [.035, .325, .425, .525, .625], FORE = [.878, .938, .975];      // where the prolegs (hind feet) and the true legs are
const AT = [...HIND, ...FORE, 1], WAVE = [0, .188, .366, .435, .643, .80, .85, .89, .91], SWING = .43;
const SKIN = 0, SKULL = 1, STUB = 2, LEG = 3, WHIP = 4, EYE = 5, HAIR = 6, B_HEAD = 0, B_STUB = 1, B_LEG = 11, B_WHIP = 17, BONES = 21;

// This family's sheet (families.json only names the plan). folds: where one segment ends and the next begins. girth: thickness along the body, times geo.girth. pace, hurry: crawls a second when wandering and when called. whips: the soft filaments. holes: the breathing holes [p, a]
const SHEET = { folds: [0, 0.095, 0.18, 0.275, 0.375, 0.475, 0.575, 0.675, 0.765, 0.845, 0.91, 0.965, 1],
  girth: [[0, 0.03, 0.08, 0.16, 0.3, 0.5, 0.7, 0.84, 0.92, 0.97, 1], [0.62, 0.72, 0.86, 0.97, 1.02, 1.03, 1.03, 1.0, 0.94, 0.86, 0.74]],
  clear: 1.25,
  stride: 0.155,
  lift: 0.019,
  pace: 0.62,
  hurry: 4.4,
  head: {r:  1.75, eye:  0.085, eyes:  [[0.7, -0.22], [0.79, -0.3], [0.83, -0.42], [0.78, -0.53], [0.68, -0.58], [0.6, -0.44]]},
  whips: [{at:  0.94, long:  11, angle:  0.75, lean:  [0.75, 0.62, 0.45], bow:  [0.016, -0.014]}, {at:  0.108, long:  4, angle:  0.62, lean:  [0.55, -0.62, 0.75], bow:  [0.02, 0.01]}],
  holes: [[0.15, 1.12], [0.235, 1.12], [0.332, 1.12], [0.432, 1.12], [0.53, 1.12], [0.628, 1.12], [0.728, 1.12], [0.812, 1.14], [0.978, 1.2]] };

class Mesh {
  constructor() { this.v = []; this.i = [] }
  sheet(f, nu, nv, bone, kind, info) {      // f(u, v) -> a point on a bone; its slope is felt out by small steps
    const b = this.v.length / 12, e = .002;
    for (let r = 0; r <= nv; r++) for (let c = 0; c <= nu; c++) { const u = c / nu, v = r / nv, p = f(u, v), du = u > .5 ? -e : e, dv = v > .5 ? -e : e; let n = cross(add(f(u + du, v), p, -1), add(f(u, v + dv), p, -1)).map(x => x * Math.sign(du * dv)); if (Math.hypot(...n) < 1e-12) n = cross(add(f(u + du, lerp(v, .5, .04)), f(u, lerp(v, .5, .04)), -1), add(f(u, lerp(v, .5, .08)), f(u, lerp(v, .5, .04)), -1)).map(x => x * Math.sign(du * dv)); this.v.push(...p, bone, ...unit3(n), kind, ...info(u, v, p)) }
    this.weave(b, nu, nv);
  }
  weave(b, nu, nv) { for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) { const q = b + r * (nu + 1) + c; this.i.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1) } }
  tube(rows, bone, kind, nu = 14, nv = 20, tag = 0) {      // along +z: rows [z, half width, half thickness, sideways, up]
    const Z = rows.map(r => r[0]), at = (v, j) => table(v * Z[Z.length - 1], Z, rows.map(r => r[j] || 0)), end = v => Math.sqrt(clamp(Math.min(1, (1 - v) / .05 + .0004)));
    this.sheet((u, v) => { const a = u * TAU; return [Math.sin(a) * at(v, 1) * end(v) + at(v, 3), Math.cos(a) * at(v, 2) * end(v) + at(v, 4), v * Z[Z.length - 1]] }, nu, nv, bone, kind, (u, v) => [u, v, tag, v * Z[Z.length - 1]]);
  }
}

function build(geo, F) {
  const m = new Mesh(), folds = F.folds, thick = p => geo.girth * table(p, F.girth[0], F.girth[1]) * Math.sqrt(clamp(p / .035, .0004)) * lerp(1, .72, ease(.965, 1, p));
  // each ring of the body swells between two folds
  const swell = p => { let k = 0; while (k < folds.length - 2 && p > folds[k + 1]) k++; const q = (p - folds[k]) / (folds[k + 1] - folds[k]); return 1 - .085 * Math.exp(-Math.min(q, 1 - q) * (folds[k + 1] - folds[k]) / .0075) + .012 * Math.sin(q * TAU * 3) }, rad = p => thick(p) * swell(p);
  const rows = 330, cols = 56, b = 0; for (let r = 0; r <= rows; r++) { const p = r / rows, d = (rad(Math.min(1, p + .001)) - rad(Math.max(0, p - .001))) / (Math.min(1, p + .001) - Math.max(0, p - .001)); for (let c = 0; c <= cols; c++) m.v.push(p, lerp(-Math.PI, Math.PI, c / cols), rad(p), -1, clamp(d, -60, 60), 0, 0, SKIN, table(p, folds, geo.folds), 0, 0, 0) } m.weave(b, cols, rows);
  // a woolly coat: every segment wears a ring of warts and a star of stiff hairs stands on each. A hair is a thin strip that always turns its flat side to you
  if (geo.wool) { let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rings = [.012, .03, .092, ...folds.slice(1).map((f, k) => (f + folds[k]) / 2)];      // the first three close the brush at the tail
    for (const p0 of rings) for (const s of [-1, 1]) for (const a0 of geo.wool.warts) { for (let i = 0; i < geo.wool.hairs; i++) { const w = rnd() * TAU, q = Math.sqrt(rnd()) * 1.25, r = Math.sqrt(rnd()) * .05, p = clamp(p0 + r * .22 * Math.cos(w), .004, .996), a = s * a0 + r * 3 * Math.sin(w), end = p0 > .9 ? .45 : p0 < .02 ? -2.2 : p0 < .04 ? -1.3 : p0 < .1 ? -.6 : 0, d = unit3([Math.sin(q) * Math.cos(w) + end, Math.cos(q), Math.sin(q) * Math.sin(w)]), L = geo.wool.long * (.62 + .5 * rnd()) * (p0 < .1 ? 1.25 : 1), b = m.v.length / 12, z = rnd(); for (let j = 0; j < 4; j++) for (const e of [-1, 1]) m.v.push(p, a, rad(p) * .97, -2, ...d.map(x => x * L), HAIR, e, j / 3, z, p0); for (let j = 0; j < 3; j++) { const o = b + j * 2; m.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) } } } }
  // the short hairs of a smooth kind, more of them low on the sides
  if (geo.down) { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < geo.down.n; i++) { const p = lerp(.02, .985, rnd()), a = (rnd() < .5 ? -1 : 1) * lerp(.15, 2.5, rnd() ** .6), d = unit3([(rnd() - .5) * .9, 1, (rnd() - .5) * .9]), L = geo.down.long * (.6 + .7 * rnd()), b = m.v.length / 12, z = rnd(); for (let j = 0; j < 4; j++) for (const e of [-1, 1]) m.v.push(p, a, rad(p) * .99, -2, ...d.map(x => x * L), HAIR, e, j / 3, z, p); for (let j = 0; j < 3; j++) { const o = b + j * 2; m.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) } } }
  // the head: a rounded capsule, two eye patches of six simple eyes each, stubby feelers, lip and jaws
  const h = F.head.r, flat = F.head.flat || 1; m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI, s = Math.sin(d), y = s * Math.cos(a); return [s * Math.sin(a) * h * .98, y * h * (y < 0 ? .95 : 1.02) + .05 * h * Math.abs(Math.sin(a)) * s, Math.cos(d) * h * .86 * (d < Math.PI / 2 ? flat : 1)] }, 60, 44, B_HEAD, SKULL, (u, v, p) => [p[0] / h, p[1] / h, 0, p[2] / h / (p[2] > 0 ? flat : 1)]);
  F.head.eyes.forEach(([x, y]) => { for (const s of [-1, 1]) { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)) * .86 * flat, o = [s * x * h, y * h, z * h], r = F.head.eye; m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI; return [o[0] + r * Math.sin(d) * Math.cos(a), o[1] + r * Math.cos(d), o[2] + r * Math.sin(d) * Math.sin(a)] }, 14, 10, B_HEAD, EYE, (u, v) => [u, v, 0, 0]) } });
  for (const s of [-1, 1]) { const o = [s * .5 * h, -.58 * h, .60 * h], d = unit3([s * .35, -.35, .9]), x = unit3(cross([0, 1, 0], d)), y = cross(d, x), Q = (a, r, l) => [0, 1, 2].map(i => o[i] + x[i] * Math.sin(a) * r + y[i] * Math.cos(a) * r + d[i] * l); m.sheet((u, v) => Q(u * TAU, .085 * (v < .45 ? 1 : v < .8 ? .7 : .35) * Math.sqrt(clamp((1 - v) / .05 + .001)), v * .5), 10, 16, B_HEAD, LEG, (u, v) => [u, v, 1, v]);      // feeler
    m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI, q = Math.sin(d); return [s * .15 * h + q * Math.sin(a) * .17 * h, -.73 * h + Math.cos(d) * .17 * h, .52 * h + q * Math.cos(a) * .15 * h] }, 18, 12, B_HEAD, LEG, (u, v) => [u, v, 4, .5]) }      // jaw
  m.sheet((u, v) => { const a = u * TAU, d = v * Math.PI, q = Math.sin(d); return [q * Math.sin(a) * .30 * h, -.60 * h + Math.cos(d) * .13 * h, .64 * h + q * Math.cos(a) * .13 * h] }, 18, 12, B_HEAD, LEG, (u, v) => [u, v, 4, .5]);      // lip
  // prolegs: soft stubs ending in a pad rimmed with hooks. True legs: three hard joints and a claw
  HIND.forEach((_, k) => [1, -1].forEach((s, j) => { const w = k ? 1 : .80; m.tube([[0, .80 * w, .70 * w], [.22, 1.12 * w, 1.08 * w], [.5, 1.34 * w, 1.40 * w], [.9, 1.34 * w, 1.46 * w], [1.45, 1.0 * w, 1.02 * w], [1.75, .74 * w, .70 * w], [2.1, .82 * w, .66 * w], [2.4, .70 * w, .56 * w]].map(r => r.map(x => x * geo.girth / 2.8)), B_STUB + 2 * k + j, STUB, 26, 30, (k || geo.skull === 1) && s);
    for (let i = 0; i < 18; i++) { const a = lerp(-1.25, 1.25, i / 17), L = 2.4 * geo.girth / 2.8; m.sheet((u, v) => { const q = u * TAU, r = .022 * (1 - v), t = v * 1.9; return [s * -(Math.cos(a) * .50 * w) + s * -.10 * Math.sin(t) + Math.cos(q) * r, Math.sin(a) * .46 * w + Math.sin(q) * r, L - .03 + .10 * (1 - Math.cos(t))] }, 5, 7, B_STUB + 2 * k + j, LEG, () => [0, 0, 3, .5]) } }));
  FORE.forEach((_, k) => [1, -1].forEach((s, j) => { const w = [1, .92, .7][k] * geo.girth / 2.8; m.tube([[0, .52, .56, 0, 0], [.55, .44, .46, 0, .04], [.66, .36, .38, 0, .06], [1.25, .29, .30, 0, .02], [1.34, .23, .24, 0, 0], [1.85, .20, .20, 0, -.10], [1.95, .10, .10, 0, -.14], [2.3, .025, .03, 0, -.34]].map(r => r.map(x => x * w)), B_LEG + 2 * k + j, LEG, 14, 46, 0) }));
  F.whips.forEach((w, k) => [0, 1].forEach(j => m.tube([[0, .30, .30], [.06, .24, .24], [.6, .17, .17], [1, .11, .11]].map(([z, a, b]) => [z * w.long, a, b]), B_WHIP + 2 * k + j, WHIP, 12, 48)));
  return { m, rad };
}

const VS = HEAD + CAMERA + PAGE + `uniform vec4 uC[${N + 1}]; uniform vec3 uN[${N + 1}]; uniform mat4 uBone[${BONES}]; uniform vec2 uFlop[4]; uniform float uB,uGrow,uPx; uniform vec2 uRes;
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aU; out vec3 vN,vW,vL; out vec4 vU; flat out int vK;
void main(){ vec3 q,n; vK=int(aN.w+.5); vU=aU; vL=aP.xyz;
  if(aP.w<-.5){ float x=aP.x*${N}.,i=clamp(floor(x),0.,${N - 1}.),f=x-i; int k=int(i),a=max(k-1,0),b=k+1,c=min(k+2,${N}); float g=1.-f; vec4 w=vec4(g*g*g,3.*f*f*f-6.*f*f+4.,3.*g*g*g-6.*g*g+4.,f*f*f)/6.,d=vec4(-g*g,3.*f*f-4.*f,4.*g-3.*g*g,f*f)*.5;
    vec4 C=uC[a]*w.x+uC[k]*w.y+uC[b]*w.z+uC[c]*w.w; vec3 T=(uC[a].xyz*d.x+uC[k].xyz*d.y+uC[b].xyz*d.z+uC[c].xyz*d.w)*${N}.; float len=length(T); T/=len; vec3 Y=uN[a]*w.x+uN[k]*w.y+uN[b]*w.z+uN[c]*w.w; Y=normalize(Y-T*dot(Y,T)); vec3 X=cross(Y,T); float s=sin(aP.y),c0=cos(aP.y),r=aP.z*C.w*(c0<0.?1.-.10*c0*c0:1.); vec3 O=c0*Y+s*X; q=C.xyz+O*r;
    if(aP.w<-1.5){ vec3 S=c0*X-s*Y,d=T*aN.x+O*aN.y+S*aN.z; float t=aU.y; vec4 w=world(q+d*t-vec3(0.,0.,.10*t*t*length(d))); vec3 dir=normalize(mat3(uM)*d); float per=uVP[1][1]*uRes.y*.5; vN=normalize(mix(mat3(uM)*O,vec3(0.,0.,1.),.4)); if(uShadow>.5) w=drop(w); vW=w.xyz; vec4 g=uVP*w,g2=uVP*(w+vec4(dir,0.)); vec2 n2=g2.xy/g2.w-g.xy/g.w; n2=normalize(vec2(-n2.y*uRes.y,n2.x*uRes.x)+1e-6); g.xy+=n2*aU.x*max(.030*(1.-t*.8)*per,.55*uPx*(1.-.45*t))/uRes*2.*g.w; vU=aU; vL=vec3(aP.y,t,length(d)); gl_Position=g; return; } n=normalize(O-T*(aN.x*C.w/len)); vL=vec3(aP.y*2.6,aP.x*uB,0.); vU.y=abs(aP.y)/3.14159265; vU.z=aP.x; }
  else { int k=int(aP.w+.5); vec3 p=aP.xyz; n=aN.xyz; if(k>=${B_WHIP}){ vec2 b=uFlop[k-${B_WHIP}]; float z=p.z; p.xy+=b*z*z+vec2(.26*sin(z*.75+float(k)*2.),.20*sin(z*.6+float(k)))*min(z*.3,1.); n.z-=dot(n.xy,2.*b*z); p.z-=dot(b,b)*z*z*z*.66; } q=(uBone[k]*vec4(p,1.)).xyz; n=normalize(mat3(uBone[k])*n); }
  vec4 w=world(q); vN=mat3(uM)*n; if(uShadow>.5) w=drop(w); vW=w.xyz; gl_Position=uVP*w; }`;
const FS = HEAD + KIT + `uniform float uPx;` + CAST + `in vec3 vN,vW,vL; in vec4 vU; flat in int vK; out vec4 o; uniform vec3 uEye,uSun,cPaper,cInk,cLead,cDark,cLight,cGold,cSpot,cUnder,cStub,cToe,cPad,cWool,cEnds; uniform vec4 uWool; uniform float uSkull,uWarp; uniform float uInk,uDraw,uShadow,uDark,uB; uniform sampler2D uPat; uniform vec2 uHole[9];
void main(){
  if(uShadow>.5){ o=vec4(shadow(uDark*.9),1.); return; }
  if(vK==${HAIR}){ // stiff hairs, darker at the root, black at both ends of the animal
    float ink=smoothstep(0.,.25,uInk),t=vU.y; vec3 base=mix(cWool,cEnds,clamp(smoothstep(uWool.y-.01,uWool.y+.01,vU.w)+smoothstep(uWool.x+.01,uWool.x-.01,vU.w),0.,1.)); float lum=dot(base,vec3(.3,.59,.11)),lit=clamp(dot(normalize(vN),uSun),0.,1.); vec3 c=base*(.55+.55*vU.z)*(.45+.75*t)*(.75+.5*lit)+smoothstep(.86,1.,vU.z)*vec3(.16,.13,.10)*lit; o=vec4(mix(mix(cPaper,cLead,clamp(.35+.5*(1.-lum)*vU.z+.2*(1.-t),0.,.9)),c,ink),1.); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; vec3 Hh=normalize(uSun+V); float ink=smoothstep(0.,.25,uInk),face=max(dot(N,V),0.),lit=dot(N,uSun),line=0.,gloss=22.,shine=.16,tag=vU.z,high=0.,soft=0.; vec3 base=cDark; vec2 uv=vL.xy;
  float mm=1./max(length(vec3(length(dFdx(vL)),length(dFdy(vL)),0.))*.7071,1e-7)/uPx,close=smoothstep(30.,110.,mm);
  if(vK==${SKIN}){ vec2 q=vec2(1.-vU.x,vU.y*(1.-.14*smoothstep(.62,.80,vU.z)*smoothstep(.985,.95,vU.z)*smoothstep(.25,.6,vU.y))); q+=uWarp*vec2(vn(uv*1.1)-.5+.4*(vn(uv*3.1+5.)-.5),1.3*(vn(uv*1.2+9.)-.5)+.5*(vn(uv*3.3+2.)-.5))/vec2(uB,8.2); vec3 t=texture(uPat,q).rgb; float e=(t.r-.5)*16.+(vn(uv*6.)-.5)*.5,w=max(fwidth(e),.05); float on=smoothstep(-w,w,e); vec3 pale=mix(mix(cLight,cUnder,max(smoothstep(.55,.72,vU.y),uWarp*1.4*smoothstep(3.6,.4,e)*(.5+vn(uv*.9)))),cGold*mix(1.,.90+.2*vn(uv*2.3),step(.001,uWarp)),smoothstep(.25,.75,t.g)); base=mix(cDark,pale,on); shine=mix(.30,.14,on);
    // under the ink the skin has a shape: soft pleats that wander and fade out, low swells, and near by the grains it is set with
    soft=1.; float y=vL.y*1.55+.55*(vn(vec2(vL.x*.8,vL.y*.5))-.5)+.12*sin(vL.x*2.3),ring=abs(fract(y)-.5),deep=smoothstep(.2,.65,vn(vec2(vL.x*.7+floor(y+.5)*3.7,floor(y+.5)))); high=(.085*smoothstep(.02,.34,ring)-.03*smoothstep(.10,.0,ring))*(.35+.65*deep)+.10*vn(uv*1.3)+.035*vn(uv*4.1+3.)+.012*vn(uv*11.); line=smoothstep(.05,.0,ring)*.20*deep*smoothstep(8.,24.,mm); base*=1.-.07*vn(uv*vec2(2.,5.))*on;
    if(close>0.){ vec2 g=uv*9.+vec2(vn(uv*3.),vn(uv*3.+9.)); vec2 c=floor(g),f=fract(g)-.5; float b=smoothstep(.55,.15,length(f+.25*(vec2(h2(c),h2(c+7.))-.5))); base*=mix(1.,.94+.09*b,close); high+=.014*b*close; }
    // the breathing holes: one black oval on the flank of most segments
    for(int i=0;i<9;i++){ vec2 d=vec2((vU.z-uHole[i].x)*uB/.16,(abs(vL.x/2.6)-uHole[i].y)*2.7/.28); float l=length(d); base=mix(base,mix(vec3(.02),vec3(.22,.19,.2),smoothstep(.75,.95,l)*smoothstep(1.2,1.,l)),smoothstep(1.25,1.1,l)); } }
  else if(vK==${SKULL}){ // nested yellow arches on black: each runs over the crown and down both cheeks, around the dark triangle above the mouth
    float x=abs(vU.x),y=vU.y,a=acos(clamp(dot(normalize(vec3(vU.x,y,vU.w/.86)),vec3(0.,-.543,.84)),-1.,1.)); a+=.34*x*smoothstep(1.7,.5,a); float w=max(fwidth(a),.004),b=0.;
    if(uSkull>1.5){ base=cDark; shine=.9; gloss=60.; line=smoothstep(.02,.008,x)*smoothstep(.2,.4,vU.w)*.4; uv=vU.xy*1.8; } else if(uSkull>.5){ // a black swallowtail's face: pale, a black dot low on the forehead between two black stripes that run back over the crown, yellow between them, a black bar on each cheek
      float e=max(fwidth(y),.01),f=smoothstep(.0,.25,vU.w); vec2 q=vec2(x,y); float arch=smoothstep(.10+e,.10-e,abs(x+.05*(vn(vU.xy*4.)-.5)-mix(.56,.15,smoothstep(-.45,.95,y)))-.035*sin((y+.5)*2.6))*smoothstep(-.52,-.44,y)*smoothstep(-.80,-.66,vU.w),dot_=smoothstep(1.+e*6.,1.-e*6.,length((q-vec2(0.,-.02))/vec2(.115,.19))),bar=smoothstep(1.+e*6.,1.-e*6.,length((q-vec2(.86-.12*y,-.10))/vec2(.065,.24)))*smoothstep(.05,.18,vU.w); base=mix(mix(cLight,cUnder,.6),cGold,smoothstep(.02,.35,y)*smoothstep(.42-.34*y+.03,.42-.34*y-.05,x)*f*.75); base=mix(base,cDark,clamp(max(max(arch,dot_*f),bar),0.,1.)); base=mix(base,vec3(.42,.27,.2),smoothstep(-.62,-.72,y)*f*.6); shine=.35; gloss=36.; line=0.; uv=vU.xy*1.8; } else { const vec2 ring[6]=vec2[6](vec2(.52,.70),vec2(.84,1.04),vec2(1.17,1.40),vec2(1.54,1.80),vec2(1.95,2.22),vec2(2.38,2.72));
    for(int i=0;i<6;i++) b+=smoothstep(ring[i].x-w,ring[i].x+w,a)*smoothstep(ring[i].y+w,ring[i].y-w,a); b*=smoothstep(-.62,-.52,y+.10*vU.w); base=mix(cDark,cGold,clamp(b,0.,1.)); shine=.55; gloss=40.; line=smoothstep(.02,.008,x)*smoothstep(.2,.4,vU.w)*step(.5,a)*.6; uv=vU.xy*1.8; }
    // the seam of the face: down from the crown, forked round the middle plate. And a skin of fine wrinkles
    { soft=uSkull<1.5?.6:0.; float leg=abs(x-.34*smoothstep(.62,-.35,y)),up=smoothstep(.0,.2,vU.w); high=.035*smoothstep(0.,.06,leg)*up*step(-.4,y)+.10*vn(vU.xy*2.2+vU.w)+.016*vn(vU.xy*13.+vU.w*5.)+.006*vn(vU.xy*34.); line=max(line,smoothstep(.022,.004,leg)*up*step(-.4,y)*.45); high*=1.8; } }
  else if(vK==${STUB}){ base=mix(uSkull>.5&&uSkull<1.5?mix(cLight,cUnder,.5):cStub,cStub,smoothstep(.0,.35,vU.y)); shine=.35; uv=vec2(vU.x*6.,vU.w); float a=abs(vU.x-(tag>0.?.25:.75)),r=length(vec2(a*4.6,(vU.w-1.42)*3.1)); if(abs(tag)>.5){ float w=fwidth(r); r+=.12*(vn(vec2(vU.x*14.,vU.w*4.))-.5); base=mix(base,cSpot,smoothstep(.62+w,.62-w,r)*step(a,.5)); } if(vU.y>.74){ base=mix(base,cPad,smoothstep(.74,.80,vU.y)); } shine=.18; soft=1.; high=.09*vn(vec2(vU.x*9.,vU.w*2.6))+.05*vn(vec2(vU.x*22.,vU.w*5.))-.05*exp(-pow((vU.w-.75-.2*sin(vU.x*12.6))*7.,2.)); line=smoothstep(.03,.0,abs(vU.y-.74))*.25; }
  else if(vK==${LEG}){ base=mix(cToe,cDark,smoothstep(.70,.80,vU.y)); if(tag>3.5) base=mix(cDark,cToe,.5); shine=.8; gloss=46.; uv=vec2(vU.x*2.,vU.w); if(tag>.5&&tag<1.5) base=mix(cDark,vec3(.45,.36,.26),.35); if(tag>2.5&&tag<3.5) base=vec3(.42,.25,.14); if(tag<.5) line=smoothstep(.03,.0,min(abs(vU.y-.27),abs(vU.y-.57)))*.8; }
  else if(vK==${WHIP}){ shine=.22; uv=vec2(vU.x*1.,vU.w*1.6); if(close>0.) base*=mix(1.,.8+.5*vn(vec2(vU.x*16.,vU.w*14.)),close); }
  else { base=vec3(.05,.045,.05); shine=1.; gloss=90.; }
  if(high!=0.){ vec3 a=dFdx(vW),b=dFdy(vW),c1=cross(b,N),c2=cross(N,a); float det=dot(a,c1),k=length(a)/max(length(dFdx(vL)),1e-6); vec3 dh=sign(det)*(dFdx(high)*c1+dFdy(high)*c2)*k; float dl=length(dh); if(dl>1.1*abs(det)) dh*=1.1*abs(det)/dl; N=normalize(abs(det)*N-dh); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.05); lit=dot(N,uSun); }
  float lum=dot(base,vec3(.3,.59,.11)),sp=smoothstep(.25,.72,pow(max(dot(N,Hh),0.),gloss))*shine,wide=pow(max(dot(N,Hh),0.),6.),rim=pow(1.-face,3.);
  vec3 c=base*(.80+.42*clamp(lit,0.,1.))+soft*base*vec3(1.05,1.,.85)*.10*(1.-clamp(lit,0.,1.))+rim*.10*(1.-lum)+wide*.10*shine; c=mix(c,vec3(1.,.995,.98),clamp(sp*.8,0.,.85));
  float g1=length(vec2(dFdx(uv.y),dFdy(uv.y))),g2=length(vec2(dFdx(uv.x),dFdy(uv.x))),wob=(vn(uv*vec2(.8,1.7))-.5)*.2;
  float jet=smoothstep(.24,.07,lum); c+=jet*vec3(.115,.11,.115)*clamp(lit+.15,0.,1.);      // a black shell is drawn as an engraver would: grey ground, ink lines closing up away from the light
  float dark=max(max(clamp(.66-lit*.95-.25*wide,0.,.8),.10),jet*clamp(.86-lit*.55-.5*wide,.12,.85))*mix(.75,1.,max(jet,smoothstep(.05,.4,lum))),A=rule(uv.x+wob+uv.y*.2,uv.y,g2+.2*g1,dark,uPx*2.4,3.),B=rule(uv.y-uv.x*.4+wob,uv.x,g1+.4*g2,clamp(dark-.35,0.,.6),uPx*2.6,8.);
  float edge=smoothstep(.30,.12,face),K=max(max(A,B)*(.85-.4*soft),max(edge*.92,line)); K*=step(h1(floor(uv.y*3.+uv.x))*.4,uDraw*1.3); c=mix(c,mix(cInk,base*mix(.25,.40,soft),mix(.45,.85,soft)),K);
  float tooth=vn(gl_FragCoord.xy/uPx*1.3),t2=clamp((1.-lum)*.8+.35*dark-.3*wide,0.,.85),R=rule(uv.x+uv.y*.2+wob,uv.y,g2+.2*g1,t2,uPx*2.4,5.)*step(h1(floor(uv.y*3.))*.6,uDraw*1.3); vec3 lead=mix(cPaper,cLead,max(R*(.45+.4*tooth),K*.75));
  o=vec4(mix(lead,c,ink),1.);
}`;

export async function dress({ gl, prog, vao, set, show, geo, fam }) {
  const F = { ...SHEET, ...fam, ...geo.sheet };
  const { m, rad } = build(geo, F), B = geo.mm - 1.7 * F.head.r, high = geo.girth + F.clear, STEP = F.stride * B, D = .25, body = vao(new Float32Array(m.v), new Uint32Array(m.i), [4, 4, 4]), P = { body: prog(VS, FS) };
  const wave = Array.from({ length: N + 1 }, (_, k) => table(k / N, AT, WAVE)), C = new Float32Array(4 * (N + 1)), Y = new Float32Array(3 * (N + 1)), bone = new Float32Array(16 * BONES), bend = new Float32Array(8), flat = Array.from({ length: N + 1 }, (_, k) => [0, (k / N - .5) * B, high]);

  // ---------- the rail: points a quarter of a millimetre apart, each with the way the back faces there. `from`: how far along the first one is ----------
  let rail = [], from = 0, tail = 0;
  const X = { state: 'walk', c: 0, rate: 0, hi: Infinity, head: 0, aim: null, side: 1, rear: 0, look: [0, 0], lookv: [0, 0], t: 0, rest: 2, hold: [0, 0], grip: 0, bow: 0, drift: [0, 0] };
  const start = (bend = 1) => { rail = []; from = 0; tail = 0; let p = [.055 * B * bend, -.47 * B]; for (let s = 0; s <= B + D; s += D) { rail.push([[...p, high], [0, 0, 1]]); const w = Math.PI / 2 + .62 * bend * Math.sin(5.2 * s / B + .5); p = [p[0] + D * Math.cos(w), p[1] + D * Math.sin(w)] } X.c = 0; G.fill(0); L.fill(0); X.hi = Infinity; X.rate = 0; X.state = 'walk'; X.aim = null; X.rear = 0; X.t = 0; X.grip = 0; X.walked = 0; X.rest = 0; X.next = 5; X.swing = null };
  const on = s => { const x = clamp((s - from) / D, 0, rail.length - 1.001), k = Math.floor(x), f = x - k, a = rail[k], b = rail[k + 1]; return [mix3(a[0], b[0], f), mix3(a[1], b[1], f)] };
  // how many steps each part has taken. It follows the wave, never backwards and never faster than a step can go, so stopping, starting and turning cannot make it jump
  const PH = [...wave, ...WAVE], G = new Float64Array(PH.length).fill(0), L = new Float64Array(PH.length), march = go => { const most = 1.6 / SWING * Math.max(X.rate, .8) * go; PH.forEach((w, k) => { const x = X.c - w, n = Math.floor(x); G[k] += clamp(Math.min(X.hi, n + ease(0, SWING, x - n)) - G[k], 0, most); L[k] = chase(L[k], G[k], 13, go) }) }, hopped = v => Math.sin(Math.PI * (v - Math.floor(v))) ** 2, foot_ = k => G[N + 1 + k];
  const heading = () => { const a = rail[rail.length - 1][0], b = rail[rail.length - 5][0]; return unit3(add(a, b, -1)) };
  const front = () => tail + B + STEP * G[N];
  // wandering: a slow curve that keeps it near the middle
  const stroll = need => { while (from + (rail.length - 1) * D < need) { const p = rail[rail.length - 1][0], h = heading(), a = Math.atan2(h[1], h[0]), s = from + rail.length * D, home = Math.atan2(-p[1], -p[0]), off = Math.atan2(Math.sin(home - a), Math.cos(home - a)), r = Math.hypot(p[0], p[1]); X.bow = chase(X.bow, clamp(off * .9, -1, 1) * ease(2, X.room || 12, r) / (X.tight ? 4.5 : 9) + Math.sin(s * .05) * .02, .22, D); const q = a + X.bow * D; rail.push([[p[0] + Math.cos(q) * D, p[1] + Math.sin(q) * D, lerp(p[2], high, .02)], unit3(mix3(rail[rail.length - 1][1], [0, 0, 1], .03))]) } };
  // no kinks: each new point becomes the average of its neighbours, more of them the further it is from the head
  const ironed = keep => { for (let pass = 0; pass < 3; pass++) { const was = rail.map(p => p[0]), sum = [[0, 0, 0]]; for (const p of was) sum.push(add(sum[sum.length - 1], p)); for (let i = keep; i < was.length - 1; i++) { const w = Math.min(11, i - keep, was.length - 1 - i); rail[i][0] = add(sum[i + w + 1], sum[i - w], -1).map(x => x / (2 * w + 1)) } }
    const old = rail.slice(keep), dock = (X.dock - from) / D - keep; let last = rail[keep - 1][0], k = 0; rail.length = keep; for (const [q, n] of old) { let l = Math.hypot(...add(q, last, -1)); while (l >= D) { last = mix3(last, q, D / l); rail.push([last, n]); l -= D } if (++k === Math.floor(dock)) X.dock = from + (rail.length - 1) * D } };
  // the ways from p heading h0 to e heading h1 that never turn tighter than q: an arc, a straight and an arc (Dubins 1957). Points D apart, corners eased
  const arcs = (p, h0, e, h1, q) => {
    const wrap = w => (w % TAU + TAU) % TAU, all = []; for (const i of [1, -1]) for (const j of [1, -1]) {
      const c = [p[0] - i * q * Math.sin(h0), p[1] + i * q * Math.cos(h0)], g = [e[0] - j * q * Math.sin(h1), e[1] + j * q * Math.cos(h1)], v = [g[0] - c[0], g[1] - c[1]], l = Math.hypot(...v); if (i !== j && l < 2 * q) continue;
      const run = i === j ? l : Math.sqrt(l * l - 4 * q * q), th = Math.atan2(v[1], v[0]) + (i === j ? 0 : i * Math.atan2(2 * q, run)), w1 = wrap(i * (th - h0) + 1e-6), w2 = wrap(j * (h1 - th) + 1e-6), n = q * (w1 + w2) + run, M = Math.max(2, Math.round(n / D)), pts = [[p[0], p[1]]]; let a = h0;
      for (let k = 0; k < M; k++) { const s = (k + .5) * D, b = s < w1 * q ? i / q : s < w1 * q + run ? 0 : j / q, o = pts[k]; a += b * D; pts.push([o[0] + Math.cos(a - b * D / 2) * D, o[1] + Math.sin(a - b * D / 2) * D]) }
      const soft = pts.map((_, k) => { const w = Math.min(14, k, M - k); let x = 0, y = 0; for (let m = -w; m <= w; m++) { x += pts[k + m][0]; y += pts[k + m][1] } return [x / (2 * w + 1), y / (2 * w + 1)] }), err = [e[0] - soft[M][0], e[1] - soft[M][1]]; all.push(soft.map((v, k) => [v[0] + err[0] * k / M, v[1] + err[1] * k / M]));
    } return all;
  };
  // how much of a way would run into its own body: the head at u along it meets what lies w behind the head now, unless the tail has gone by then
  const TURN = 2.5 * geo.girth, clash = way => { const near = 2.1 * geo.girth, step = 6, back = []; for (let w = 0; w < B; w += 1.5) back.push([-w, on(front() - w)[0]]); let hit = 0; for (let k = step; k < way.length; k += step) { const u = k * D, q = way[k]; for (const [w, o] of back) if (u - w > 2.6 * near && u - w < B && Math.hypot(o[0] - q[0], o[1] - q[1]) < near) hit++; back.push([u, q]) } return hit };
  // to the finger: across the page by the best of those ways, then straight up its side and over the tip, the back turning outward on the last of it. From above it may cross the tip and hang head down
  const toFinger = (at, r) => {
    if (X.aim) { const left = X.dock - front(), d = [at[0] - X.aim[0], at[1] - X.aim[1], 0]; X.warp = add(X.warp, d); if (left < 6 * geo.girth && Math.hypot(...X.warp) < 4) { const a = front() - B * .35; rail.forEach((p, i) => { p[0] = add(p[0], d, ease(a, X.dock, from + i * D)) }); X.aim = [...at]; return } }      // almost there: the last stretch bends along with the finger
    const keep = Math.max(4, Math.ceil((front() - from) / D) + 1); rail.length = Math.min(rail.length, keep); const p = rail[rail.length - 1][0], n0 = rail[rail.length - 1][1], h = heading(), R = r + high, z = high + r * .55, off = v => Math.max(0, Math.abs(v[0]) - X.half + 5) + Math.max(0, Math.abs(v[1]) - X.half * 1.3 + 5);
    let best = null; for (const over of p[1] > at[1] + 3 ? [true, false] : [false]) for (const s of [1, -1]) for (const q of [TURN, TURN * .72]) { const w0 = over ? .75 : 0, e = over ? [at[0] + s * Math.cos(w0) * R, at[1] + Math.sin(w0) * R, z] : [at[0] + s * R, at[1] - 3, z], h1 = over ? Math.atan2(Math.cos(w0), -s * Math.sin(w0)) : Math.PI / 2; for (const pts of arcs(p, Math.atan2(h[1], h[0]), e, h1, q)) { const cost = pts.length * D + 14 * clash(pts) + pts.reduce((a, v) => a + off(v), 0) * .5 + (q < TURN ? 12 : 0) + (X.aim && (X.side !== s || X.over !== over) ? 30 : 0); if (!best || cost < best.cost) best = { cost, pts, e, s, over, w0 } } }
    const { pts: line, e, s, w0 } = best, out = w => [s * Math.cos(w), Math.sin(w), 0], long = line.length * D; X.side = s; X.over = best.over; X.warp = [0, 0, 0]; let last = p; const lay = (q, n) => { let l = Math.hypot(...add(q, last, -1)); while (l >= D) { last = mix3(last, q, D / l); rail.push([last, n]); l -= D } };
    line.forEach((v, i) => { if (!i) return; const left = long - i * D, reach = Math.min(long, 9 * geo.girth), o = line[i - 1], g = ease(reach, 0, left); lay([v[0], v[1], lerp(p[2], z, g)], square(mix3(mix3(n0, [0, 0, 1], ease(0, 3 * geo.girth, i * D)), out(w0), g), unit3([v[0] - o[0], v[1] - o[1], 0]))) });
    X.dock = from + (rail.length - 1) * D; if (!X.over) for (let y = -3; y < 0; y += D) lay([e[0], at[1] + y, z], out(0)); const stop = X.over ? Math.PI : 2.6; for (let w = w0; w <= stop; w += .02) lay([at[0] + out(w)[0] * R, at[1] + out(w)[1] * R, z], out(w)); if (X.over) for (let y = 0; y > -24; y -= D) lay([at[0] - s * R, at[1] + y, z], [-s, 0, 0]);
    ironed(keep); X.c = Math.min(X.c, G[0] + 1); X.hi = Math.ceil((X.dock + (X.over ? R * (Math.PI - w0) + 11 : 3 + R * (Math.PI / 2 + .30)) - tail - B) / STEP); X.aim = [...at];
  };

  // come to rest across the tip, it brings its tail in: the end that still reaches back over the page swings down and holds the near side of the finger
  const gather = (r, go) => {
    const i0 = clamp(Math.round((X.dock - from) / D), 2, rail.length - 2), R = r + high, z1 = high + r * .55, s = X.side; if (!X.swing) { const a = []; let was = Math.PI / 2 * s + .75; for (let i = i0; i > 0; i--) { const d = add(rail[i][0], rail[i - 1][0], -1); let g = Math.atan2(d[1], d[0]); g = was + Math.atan2(Math.sin(g - was), Math.cos(g - was)); was = g; const w = .75 - (i0 - i) * D / R, to = Math.atan2(Math.cos(Math.max(0, w)), -s * Math.sin(Math.max(0, w))); a.push([g, to, rail[i - 1][0][2], rail[i - 1][1], [s * Math.cos(Math.max(0, w)), Math.sin(Math.max(0, w)), 0]]) } const o = Math.atan2(Math.sin(a[0][1] - a[0][0]), Math.cos(a[0][1] - a[0][0])) + a[0][0] - a[0][1]; X.swing = { a: a.map(q => { q[1] += o; return q }), t: 0, s0: from + i0 * D } }
    const W = X.swing; if (W.s0 - from < D / 2) return;                 // its tail has passed the bend already: nothing left to bring in
    W.t += go; const f = ease(.15, 1.25, W.t); let p = rail[Math.round((W.s0 - from) / D)][0]; for (let j = 0, i = Math.round((W.s0 - from) / D) - 1; i >= 0 && j < W.a.length; i--, j++) { const [g, to, z, n, n1] = W.a[j], q = lerp(g, to, f), z2 = lerp(z, z1, f), dz = z2 - p[2], l = Math.sqrt(Math.max(.2, 1 - (dz / D) ** 2)) * D; p = [p[0] - Math.cos(q) * l, p[1] - Math.sin(q) * l, z2]; rail[i] = [p, unit3(mix3(n, n1, f))] }
  };

  // ---------- letting go: the body falls, curls on its side, lies still, and opens out again ----------
  const middle = p => p.reduce((a, b) => add(a, b), [0, 0, 0]).map(x => x / p.length);
  const bends = p => { let was = 0; return Array.from({ length: N }, (_, k) => { const d = unit3(add(p[k + 1], p[k], -1)); let a = Math.atan2(d[1], d[0]); if (k) a = was + Math.atan2(Math.sin(a - was), Math.cos(a - was)); was = a; return [a, Math.asin(clamp(d[2], -1, 1))] }) };      // which way each piece of the body points: [turn, tilt]
  const near = (a, b) => { const o = TAU * Math.round((b[N / 2][0] - a[N / 2][0]) / TAU); return a.map(([t, z]) => [t + o, z]) }, unbend = (a, f) => { const p = [[0, 0, 0]]; a.forEach(([t, z], k) => p.push(add(p[p.length - 1], [Math.cos(t) * Math.cos(z), Math.sin(t) * Math.cos(z), Math.sin(z)], lerp(X.long[k], B / N, f)))); return p };
  const drop = (pts, ups, lim) => { const o = middle(pts); X.state = 'fall'; X.t = 0; X.was = bends(pts); X.long = X.was.map((_, k) => Math.hypot(...add(pts[k + 1], pts[k], -1))); X.wasUp = ups; X.o = o; const t = add(pts[N], pts[0], -1); X.dir = Math.atan2(t[1], t[0]); X.turn = ups[N / 2][0] * -t[1] + ups[N / 2][1] * t[0] >= 0 ? -1 : 1; X.o[2] = o[2]; X.to = [clamp(o[0], -lim, lim), clamp(o[1] - 9, -lim * 1.2, lim * 1.2), 0]; if (X.tight) { const d = Math.atan2(4 - X.to[1], -X.to[0]) - X.dir; X.dir += clamp(Math.atan2(Math.sin(d), Math.cos(d)), -2, 2) }   // little room: it tumbles round as it falls, and gets up facing the middle
    const r = B / (TAU * .90), w = X.turn; X.ball = []; X.ballUp = []; X.open = []; const big = 21; for (let k = 0; k <= N; k++) { const q = k / N - .5, a = X.dir - w * Math.PI / 2 + w * q * TAU * .90, b = X.dir - w * Math.PI / 2 + w * q * B / big; X.ball.push([Math.cos(a) * r, Math.sin(a) * r, geo.girth]); X.ballUp.push([Math.cos(a), Math.sin(a), .12]); X.open.push([(Math.cos(b) - Math.cos(X.dir - w * Math.PI / 2)) * big, (Math.sin(b) - Math.sin(X.dir - w * Math.PI / 2)) * big, high]) } X.rolled = near(bends(X.ball), X.was); X.unrolled = near(bends(X.open), X.was) };

  let feet = null, pts = flat.map(p => [...p]), ups = flat.map(() => [0, 0, 1]), centre = [0, 0, 0], live = 0, tick = 0; start();
  // set out the way it was left facing: the turn it was given that lies in the page becomes its own heading, and only the tilt is rolled back
  function turned(q, qrot, apply, qmul) {
    if (X.state !== 'walk' || X.aim) return q; const h = add(on(tail + B)[0], on(tail + B * .6)[0], -1), g = apply(q, h); if (Math.hypot(g[0], g[1]) < .3 * Math.hypot(...h)) return q;
    const w = Math.atan2(g[1], g[0]) - Math.atan2(h[1], h[0]), c = Math.cos(w), s = Math.sin(w), spin = v => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; for (const r of rail) { r[0] = add(centre, spin(add(r[0], centre, -1))); r[1] = spin(r[1]) } return qmul(q, qrot([0, 0, 1], -w));
  }
  function drive(S, dt, { at, reach, life, calm, still, wide, roam = wide, bow }) {
    const go = dt * (1 - .985 * calm); X.tight = roam < wide * .98; if (S.life <= (X.tight ? .03 : 0)) { start(bow === 0 ? 0 : 1); live = 0; X.bow = bow ?? (X.tight ? .22 : 0) } live = life; X.t += go; X.room = roam * .62; X.half = wide / .6; tick += go;
    if (at && X.state === 'walk') { X.still = X.seen && Math.hypot(at[0] - X.seen[0], at[1] - X.seen[1]) < 12 * dt ? (X.still || 0) + dt : 0; X.seen = [...at]; X.since = (X.since || 0) + dt; if (!X.aim || !X.grip && Math.hypot(at[0] - X.aim[0], at[1] - X.aim[1]) > .6 && (X.still > .12 || X.since > .7)) { X.since = 0; toFinger(at, reach) }      // a finger on the move is not chased turn by turn: it looks again when the finger rests, or now and then
      // once its front feet hold the finger, it goes where the finger goes
      if (X.grip) { const d = [at[0] - X.aim[0], at[1] - X.aim[1]]; X.aim = [...at]; for (const r of rail) r[0] = add(r[0], [d[0], d[1], 0]); X.drift = X.drift.map((v, i) => chase(v, clamp(d[i] / Math.max(dt, 1e-3), -300, 300), 10, dt)) } }
    if (X.state === 'walk' && X.aim) { const past = front() - X.dock; if (past > 2) X.grip = 1; if (!at) { if (X.grip) drop(pts, ups, roam * .55); else { X.aim = null; X.hi = Infinity; rail.length = Math.min(rail.length, Math.ceil((front() - from) / D) + 2) } } }
    if (X.state === 'walk') {
      const there = X.hi < Infinity && G[N] > X.hi - .01; if (X.aim && X.over && there && G[0] > X.hi - .01) gather(reach, go); else X.swing = null; const idle = !X.aim && X.rest > 0; if (!X.aim) { if (X.rest > 0) { X.rest -= go; if (X.rest <= 0) { X.c = X.hi; X.hi = Infinity; X.next = X.c + 4 + Math.floor(3 * Math.abs(Math.sin(X.c))) } } else if (X.hi === Infinity && X.c > X.next) X.hi = Math.ceil(X.c); else if (X.hi < Infinity && there) X.rest = 1.6 }
      X.rate = chase(X.rate, calm > .4 || life < .9 || still && !X.aim ? 0 : X.aim ? there ? 1.6 : F.hurry : idle ? .9 : F.pace, 5, dt); X.c = Math.min(X.c + go * X.rate, Math.max(X.c, X.hi + 1.4)); march(calm > .4 ? dt : go); if (!X.aim) { stroll(front() + STEP + 2); if (X.tight) { const m = on(tail + B / 2)[0], k = 1 - Math.exp(-2 * go * (1 - calm)); for (const r of rail) r[0] = add(r[0], [m[0], m[1], 0], -k) } }      // little room: the view goes with it, so it never crawls out of sight
      X.done = X.aim && there ? X.t : (X.t = X.aim ? 0 : X.t, 0); S.perch = chase(S.perch, X.aim && there ? 1 : 0, 5, dt); S.held = at ? S.held + dt : 0;
      // the front of the body lifts off and feels about: at the top of the finger, and a little whenever it stops
      const up = X.aim && there ? 1 : idle ? .45 : X.aim ? .12 : .04; X.rear = chase(X.rear, up * (1 - calm), 2.2, dt); const w = X.aim && there ? 1 : idle ? .8 : .22, want = [w * (.8 * Math.sin(tick * 1.15) + .3 * Math.sin(tick * 2.7 + 1)), w * .5 * Math.sin(tick * .83 + 2)]; for (const i of [0, 1]) { X.lookv[i] += go * ((want[i] - X.look[i]) * 26 - X.lookv[i] * 8); X.look[i] += go * X.lookv[i] }
      const raw = L, hop = G.map(hopped), soft = (a, k) => { let v = 0, n = 0; for (let j = -5; j <= 5; j++) { const w = 6 - Math.abs(j); v += w * a[clamp(k + j, 0, N)]; n += w } return v / n };      // the feet step one after another; the skin between them shares out the stretch
      const place = (p, d, h) => { const s = tail + p * B + STEP * d, [q, n] = on(s), g = ease(.60, 1.02, p) ** 1.3, x = unit3(cross(n, add(on(s + .3)[0], q, -1))); return [add(add(q, n, F.lift * B * h + X.rear * g * B * (.17 + .04 * X.look[1])), x, g * X.look[0] * B * (.05 + .10 * X.rear)), n, x] };
      pts = []; ups = []; for (let k = 0; k <= N; k++) { const [q, n] = place(k / N, soft(raw, k), .6 * soft(hop, k)); pts.push(q); ups.push(n) } feet = [...HIND, ...FORE].map((p, k) => place(p, foot_(k), hopped(foot_(k))));
      while (from + 2 < tail + STEP * L[0] && rail.length > 40) { rail.splice(0, 4); from += 4 * D }
    } else {
      feet = null; const t = X.t, F1 = .40, S1 = F1 + 1.0, S2 = S1 + 1.0, f = clamp(t / F1), c1 = ease(0, .34, t), op = ease(S1, S2, t), b = t > F1 && t < F1 + .22 ? Math.sin((t - F1) / .22 * Math.PI) * 1.1 : 0, o = [lerp(X.o[0], X.to[0], f), lerp(X.o[1], X.to[1], f * f), lerp(X.o[2], 0, f * f) + b]; S.perch = chase(S.perch, 0, 8, dt); S.held = 0;
      pts = unbend(X.was.map((a, k) => [0, 1].map(i => lerp(lerp(a[i], X.rolled[k][i], c1), X.unrolled[k][i], op))), c1); const m = middle(pts); pts = pts.map(p => add(add(p, m, -1), [o[0], o[1], o[2] + lerp(lerp(0, geo.girth, c1), high, op)])); ups = X.wasUp.map((u, k) => unit3(mix3(mix3(u, X.ballUp[k], c1), [0, 0, 1], op)));
      X.rear = chase(X.rear, 0, 4, dt); X.look = X.look.map(v => chase(v, 0, 4, dt));
      if (t >= S2) { rail = []; from = tail = 0; X.c = 0; G.fill(0); L.fill(0); X.hi = Infinity; X.rate = 0; X.grip = 0; X.aim = null; X.bow = X.turn / 21; X.next = 4; X.rest = 0; X.state = 'walk'; X.t = 0; let s = 0, k = 0; while (s < B + D) { while (k < N - 1 && (k + 1) * B / N < s) k++; rail.push([mix3(pts[k], pts[k + 1], s * N / B - k), [0, 0, 1]]); s += D } }
    }
    // folded flat when nobody has seen one; the engine turns the whole scene about the body's middle
    if (life < 1) { feet = null; pts = pts.map((p, k) => mix3(flat[k], p, life)); ups = ups.map(u => unit3(mix3([0, 0, 1], u, life))) }
    centre = middle(pts); dressUp(S, dt, life * (1 - calm)); return centre;
  }
  // bones for all that sticks out of the body
  const frame = k => { const x = clamp(k * N, 0, N - .001), i = Math.floor(x), f = x - i, q = mix3(pts[i], pts[i + 1], f), a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 2)], T = unit3(add(b, a, -1)), U = square(mix3(ups[i], ups[i + 1], f), T); return { q, T, U, X: cross(U, T), w: C[4 * i + 3] || 1 } }, put = (k, x, y, z, o) => bone.set([...x, 0, ...y, 0, ...z, 0, ...o, 1], 16 * k);
  const aim = (k, o, dir, face, l = 1) => { const z = unit3(dir), y = square(face, z); put(k, cross(y, z), y, z.map(v => v * l), o) };
  function dressUp(S, dt, move) {
    const l0 = B / N; for (let k = 0; k <= N; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(N, k + 1)], l = Math.hypot(...add(b, a, -1)) / (Math.min(N, k + 1) - Math.max(0, k - 1)); C.set([...pts[k], clamp(Math.sqrt(l0 / (l || l0)), .85, 1.22)], 4 * k); Y.set(ups[k], 3 * k) }
    const n = frame(1), dip = .52 - .25 * X.rear - .22 * X.look[1], yaw = X.look[0] * .35, z = unit3(add(add(n.T.map(v => v * Math.cos(dip)), n.U, -Math.sin(dip)), n.X, yaw)); aim(B_HEAD, add(add(n.q, n.T, F.head.r * .22), n.U, -.22), z, n.U);
    const curl = X.state === 'fall' ? ease(0, .3, X.t) * (1 - ease(1.6, 2.4, X.t)) : 0, girth = geo.girth / 2.8;
    HIND.forEach((p, k) => { const f = frame(p), r = rad(p) * f.w; [1, -1].forEach((s, j) => { const hip = add(add(f.q, f.X, s * r * (k ? .52 : .40)), f.U, -r * .42), g = feet?.[k] || [f.q, f.U, f.X], foot = add(add(add(g[0], g[2], s * lerp(k ? 1.75 : 1.25, 1.2, curl) * girth), g[1], -lerp(high, high * .86, curl)), f.T, k ? 0 : -.2), d = add(foot, hip, -1); aim(B_STUB + 2 * k + j, hip, d, f.T, Math.hypot(...d) / (2.4 * girth)) }) });
    FORE.forEach((p, k) => { const f = frame(p), r = rad(p) * f.w, w = [1, .92, .7][k] * girth; [1, -1].forEach((s, j) => { const hip = add(add(f.q, f.X, s * r * .42), f.U, -r * .78), free = clamp(X.rear * 1.5 + curl), g = feet?.[k + HIND.length] || [f.q, f.U, f.X], foot = add(add(add(g[0], g[2], s * lerp(1.35, .75, free) * girth), g[1], -lerp(high, r + 1.5 * w, free)), f.T, lerp(.55, .8, free) + .25 * Math.sin(tick * 5 + k * 2 + j * 3) * free * move), d = add(foot, hip, -1); aim(B_LEG + 2 * k + j, hip, d, f.T, clamp(Math.hypot(...d) / (2.25 * w), .7, 1.15)) }) });
    // the soft black filaments: they rock with the stride and are swung about by the lifted head
    F.whips.forEach((h, k) => { const f = frame(h.at), r = rad(h.at) * f.w; [1, -1].forEach((s, j) => { const beat = Math.sin(X.c * TAU + (k ? 2 : 0) + j * 1.3) * clamp(X.rate) * .12 + (k ? .05 : .16) * Math.sin(tick * 1.9 + j * 2.1 + k) , a = h.angle, o = add(add(f.q, f.X, s * Math.sin(a) * r * .93), f.U, Math.cos(a) * r * .93), d = add(add(f.T.map(v => v * (h.lean[1] + move * beat)), f.X, s * (h.lean[0] - .25 * curl) + move * X.look[0] * .15), f.U, h.lean[2] + move * beat * .8); aim(B_WHIP + 2 * k + j, o, d, f.U); bend.set([s * h.bow[0], h.bow[1] + move * beat * .012], 2 * (2 * k + j)) }) });
  }
  const rgb = c => c.map(x => x / 255), look = { cDark: rgb(geo.dark), cLight: rgb(geo.light), cGold: rgb(geo.gold), cSpot: rgb(geo.spot), cUnder: rgb(geo.under || geo.light), cStub: rgb(geo.stub || geo.dark), cToe: rgb(geo.toe || geo.dark), cPad: rgb(geo.pad || geo.stub || geo.dark), cWool: rgb(geo.wool?.colour || geo.down?.colour || geo.dark), cEnds: rgb(geo.wool?.ends || geo.dark), uWool: [...(geo.wool?.band || [0, 1]), 0, 0], uSkull: geo.skull || 0, uWarp: geo.warp || 0, uB: B, uHole: F.holes.flat() };
  function paint({ use, dark }) {
    const move = { ...look, uC: C, uN: Y, uBone: bone, uFlop: bend, uSide: 1 };
    if (dark > .01) { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); use(P.body, { ...move, uShadow: 1, uDark: dark }); show(body); gl.blendEquation(gl.FUNC_ADD) }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); use(P.body, move); show(body); gl.bindVertexArray(null);
  }
  const key = () => [...pts[0], ...pts[12], ...pts[24], ...pts[36], ...pts[N], ...bone.slice(8, 11), ...bone.slice(16 * B_WHIP + 8, 16 * B_WHIP + 11)].map(x => x * 2);
  dressUp({}, 0, 0); return { unit: 1 / (geo.near || 1), pose: { fly: [[0, 1, 0], [0, 0, 1]], perch: [[0, 1, 0], [0, 0, 1]] }, foot: [0, 0, 0], drive, turned, paint, key, extra: [body], free: () => gl.deleteProgram(P.body.p), hairs: 0, crawl: X, pt: k => pts[k], at: q => pts[{ t: 2, m: 26, h: N }[q] ?? 24] };
}
