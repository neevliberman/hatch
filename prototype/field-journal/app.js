// Hatch, in pencil and ink: one continuous picture from seven states down to one insect.
//
// Two rules run the whole page:
//   pencil = what Hatch's Atlas expects there on that day; ink = what people really photographed.
//   Everything on screen is a function of three numbers: where (`at`), when (`day`) and how close (`R`, the camera's
//   distance). Pinching only changes R. The tilt, the plants standing up, the sky and the insects all follow from it,
//   so any gesture can stop halfway and reverse.
//
// World: x = east, z = south, y = up; one unit is a degree of latitude. The meadow is drawn S units per metre-ish.

const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const KX = Math.cos(43.2 * Math.PI / 180), LNG0 = -89, LAT0 = 43;
const X = (lng) => (lng - LNG0) * KX, Z = (lat) => LAT0 - lat, LNG = (x) => x / KX + LNG0, LAT = (z) => LAT0 - z;
const S = .1, R_MEADOW = 3.35 * S, R_TILT = 3.4, R_MIN_MAP = 4.4, FOV = 50, EYE = 1.2;
const MAP = 14.6;                                                          // the map picture's side, centred on the origin
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateOf = (d) => { const t = new Date(Date.UTC(2026, 0, Math.round(d))); return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`; };
const D0 = 60, D1 = 332;

let data, at = { x: 0, z: 0 }, focus = { x: .15, z: .1 }, R = 30, Rto = 30, Rfit = 30, day = D0, playing = 0, night = 0, nightTo = 0;
let meadow = null, close = null, followed = -1, clock = 0, dirty = true;

// ------------------------------------------------------------------------------------------------ loading
async function bytes(url, onGet) {
  const r = await fetch(url); if (!r.ok) throw new Error(url);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onGet(value.length); }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all.buffer;
}
async function load() {
  let got = 0; const seenBytes = (n) => { got += n; $('load-n').textContent = `${(got / 6311787e6).toFixed(1)} of 6.3 MB`; $('load-bar').style.transform = `scaleX(${clamp(got / 5840595)})`; };
  const text = async (u) => JSON.parse(new TextDecoder().decode(await bytes(u, seenBytes)));
  const packed = async (u) => Uint8Array.from(atob(await text(u)), (c) => c.charCodeAt(0)).buffer; // bytes as base64 JSON: any static host serves it
  const [pages, cast, base, seen, photos, expect] = await Promise.all([text('data/pages.json'), text('data/cast.json'), text('data/base.json'), packed('data/seen.json'), packed('data/photos.json'), packed('data/expect.json')]);
  const n = cast.photos, lng = new Uint16Array(photos, 0, n), lat = new Uint16Array(photos, 2 * n, n), doy = new Uint16Array(photos, 4 * n, n), sp = new Uint8Array(photos, 6 * n, n);
  const px = new Float32Array(n), pz = new Float32Array(n);
  for (let k = 0; k < n; k++) { px[k] = X(-97.5 + 17 * lng[k] / 65535); pz[k] = Z(36.5 + 13 * lat[k] / 65535); }
  data = { ...cast, base, pages, seen: new Uint8Array(seen), expect: new Uint8Array(expect), px, pz, doy, sp, n, cells: cast.cells.map(([a, b]) => [X(a), Z(b)]) };
}
/** How near the camera goes for a portrait: the insect fills most of the narrower side. */
const side0 = () => innerHeight < 560;
const closeR = () => { const a = innerWidth / innerHeight; return clamp(close.len * S / (Math.tan(FOV * Math.PI / 360) * Math.min(a * .84, .44)), .05, R_MEADOW * .72); };
const share = (s, c, d) => {                                              // the Atlas's expected share of insect photos
  const T = data.days.length, C = data.cells.length, f = clamp((d - data.days[0]) / 8, 0, T - 1.001), k = f | 0, q = (t) => data.expect[(s * T + t) * C + c];
  const v = lerp(q(k), q(k + 1), f - k); return v < 1 ? 0 : 10 ** (v / 255 * 5 - 5);
};
const cellAt = (x, z) => { let b = 0, bd = 1e9; data.cells.forEach(([cx, cz], k) => { const d = (cx - x) ** 2 + (cz - z) ** 2; if (d < bd) { bd = d; b = k; } }); return [b, Math.sqrt(bd)]; };

// ------------------------------------------------------------------------------------------------ shaders
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
/* one layer of a wash: a patch with a crisp, slightly darker dried edge */
float wash(float v,float t){float e=fwidth(v)*.9+.0012;return smoothstep(t-e,t+e,v)*(1.+.55*(1.-smoothstep(0.,.05,v-t)));}
`;
const GROUND_FS = `
uniform sampler2D uBase,uField;uniform float uDay,uDive,uNight,uS,uFollow,uFar;uniform vec2 uAt;uniform vec3 uPig;varying vec3 vW;${NOISE}
float hatch(vec2 p,float px){float per=px*7.,l=log2(per),f=fract(l),a=exp2(floor(l)),b=a*2.;
 float w=vn(p/a*.35)*.5;float u=p.x*.8+p.y*.6;
 float la=abs(fract(u/a+w*.3)-.5)*a,lb=abs(fract(u/b+w*.3)-.5)*b;
 return mix(1.-smoothstep(px*.35,px*1.1,la),1.-smoothstep(px*.35,px*1.1,lb),smoothstep(.55,.95,f));}
void main(){
 vec2 w=vW.xz,uv=w/${MAP.toFixed(1)}+.5;float px=length(fwidth(w))*.7+1e-6;
 float in01=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
 vec4 b=texture2D(uBase,vec2(uv.x,1.-uv.y))*in01;
 vec3 paper=vec3(.972,.950,.902)+(.5-fbm(w*9.))*.022;vec3 c=paper;
 float n=fbm(w*2.6),n2=fbm(w*9.+4.);
 vec2 wob=(vec2(fbm(w*1.7),fbm(w*1.7+9.))-.5)*.02;
 vec2 F=texture2D(uField,uv+wob).rg;
 float land=b.g*(1.-b.b);
 // lakes: a cool wash, deeper off the shore
 float wv=b.b*(1.-smoothstep(6.05,6.55,w.x));c=mix(c,vec3(.63,.75,.88),wv*(.34+.34*n+wash(fbm(w*1.3+7.),.5)*.2));
 // pencil: hatching where insects are expected
 float want=mix(.8,F.g,uFollow);
 vec2 hp=w;float ht=hatch(hp,px)*smoothstep(.06,.5,want)+hatch(vec2(w.x,-w.y)*1.02+3.,px)*smoothstep(.55,.9,want)*uFollow;
 float ink=F.r*(1.-uFollow);
 c=mix(c,vec3(.33,.32,.36),land*ht*(.5-.36*smoothstep(.2,.8,ink))*(.5+.6*n2)*mix(1.,.3+1.5*F.g,uFollow));
 // ink: washes laid one over another as more of the cast is seen
 float v=ink+(n-.5)*.34+(n2-.5)*.1;vec3 p2=mix(uPig,uPig*uPig,.55);
 float L=wash(v,.16)*.26+wash(v,.36)*.24+wash(v,.56)*.26+wash(v,.76)*.3;
 c=mix(c,c*mix(vec3(1.),mix(uPig,p2,clamp(L-.35,0.,1.)),clamp(L*1.35,0.,1.)),land);
 // the pen
 c=mix(c,vec3(.13,.12,.15),b.r*.9);
 // the meadow's own ground takes over close in
 vec2 m=(w-uAt)/uS;float r=length(m*vec2(1.,.8));
 float g=fbm(m*vec2(.5,1.1)+3.)+.22*fbm(m*2.3);vec3 gr=paper;vec3 gg=mix(uPig,vec3(.62,.74,.42),.35);
 gr=mix(gr,gr*mix(vec3(1.),gg,.75),clamp((wash(g,.53)*.42+wash(g,.63)*.36+wash(g,.76)*.34)*(1.-.55*smoothstep(.1,1.1,m.y)),0.,1.));
 c=mix(c,gr,uDive*(1.-smoothstep(7.,26.,r+g*6.)));
 float haze=smoothstep(uFar*.25,uFar,length(w-uAt))*uDive;c=mix(c,vec3(.965,.945,.905),haze);
 c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07),uNight);
 gl_FragColor=vec4(c,1.);}`;
const SKY_FS = `
uniform float uT,uNight,uAsp,uUp;varying vec2 vU;${NOISE}
void main(){vec2 p=vec2(vU.x*uAsp,vU.y);vec3 c=vec3(.972,.950,.902)+(.5-fbm(p*60.))*.02;
 float d=fbm(p*1.5+vec2(uT*.006,2.));float v=d*.9+(vU.y-.86)*1.05+.16*abs(vU.x-.42);
 vec3 blue=vec3(.60,.74,1.);float gr=.8+.35*fbm(p*14.);float L=(wash(v,.46)*.2+wash(v,.55)*.34+wash(v,.7)*.34)*gr;
 c=mix(c,c*blue,clamp(L,0.,1.));
 float warm=1.-smoothstep(0.,.5,distance(p,vec2(uAsp*.82,.73)));c=mix(c,c*vec3(1.02,.96,.83),warm*.6);
 vec3 nt=mix(vec3(.23,.27,.44),vec3(.10,.13,.27),vU.y);nt=mix(nt,nt*vec3(.72,.76,.92),clamp(L*.9,0.,1.))+(.5-fbm(p*50.))*.02;
 vec2 g=p*26.,id=floor(g);float s=h21(id);float st=smoothstep(.10,.0,length(fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6))*step(.93,s)*smoothstep(.42,.7,vU.y);
 nt+=st*(.55+.35*sin(uT*2.+s*90.));float glow=1.-smoothstep(0.,.42,distance(p,vec2(uAsp*.82,.73)));nt+=glow*vec3(.14,.14,.13);
 c=mix(vec3(.965,.945,.905),c,uUp);gl_FragColor=vec4(mix(c,nt,uNight),1.);}`;
const PASS_VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,.9999,1.);}';
const INK_VS = 'uniform float uSway,uT,uRise;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.y*=uRise;p.x+=uSway*sin(uT*.9+modelMatrix[3].x*90.)*p.y*p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
const INK_FS = `
uniform sampler2D uPen,uInkT;uniform float uInk,uSeed,uNight,uA,uGlow;varying vec2 vU;${NOISE}
void main(){vec4 k=texture2D(uInkT,vU),p=texture2D(uPen,vU);
 p.rgb=mix(p.rgb,vec3(.86,.89,.97)*p.a,uNight);
 k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);
 float n=fbm(vU*5.+uSeed),m=smoothstep(n-.09,n+.09,uInk*1.25-.12);
 vec4 c=mix(p,k,m);float rim=m*(1.-m)*4.;c.rgb*=1.-.25*rim;
 gl_FragColor=c*uA;}`;

// ------------------------------------------------------------------------------------------------ the scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .008, 120);
const U = { uDay: { value: 0 }, uNight: { value: 0 }, uT: { value: 0 }, uDive: { value: 0 }, uAt: { value: new THREE.Vector2() }, uS: { value: S }, uFollow: { value: 0 }, uFar: { value: 9 }, uPig: { value: new THREE.Color() }, uAsp: { value: 1 }, uUp: { value: 0 }, uRise: { value: 0 } };
const deriv = { extensions: { derivatives: true } };
const FN = 112, field = new Uint8Array(FN * FN * 4), fieldTex = new THREE.DataTexture(field, FN, FN, THREE.RGBAFormat);
fieldTex.magFilter = fieldTex.minFilter = THREE.LinearFilter;
let near = null;                                                          // each field texel's nearest cells and weights
const world = new THREE.Group(), patch = new THREE.Group(); scene.add(world, patch);

function ink(ctx, line, k, closed) { ctx.beginPath(); line.forEach(([a, b], i) => { const x = (X(a) / MAP + .5) * k, y = (Z(b) / MAP + .5) * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); if (closed) ctx.closePath(); }
function basemap() {
  const k = Math.min(renderer.capabilities.maxTextureSize, Math.max(innerWidth, innerHeight) * devicePixelRatio > 1900 ? 3600 : 2800), c = document.createElement('canvas'); c.width = c.height = k;
  const g = c.getContext('2d'), B = data.base; g.fillStyle = '#000'; g.fillRect(0, 0, k, k); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round';
  const u = k / 2048;
  g.fillStyle = '#0f0'; for (const r of B.core) { ink(g, r, k, 1); g.fill(); }
  g.fillStyle = '#00f'; for (const r of B.water) { ink(g, r, k, 1); g.fill(); }
  g.globalCompositeOperation = 'lighten';
  g.strokeStyle = 'rgb(70,0,0)'; g.lineWidth = 1.1 * u; for (const r of B.near) { ink(g, r, k, 1); g.stroke(); }
  g.strokeStyle = 'rgb(95,0,0)'; g.lineWidth = .9 * u; for (const r of B.rivers) { ink(g, r, k); g.stroke(); }
  g.strokeStyle = 'rgb(120,0,0)'; g.lineWidth = .9 * u; for (const r of B.water) { ink(g, r, k, 1); g.stroke(); }
  g.strokeStyle = 'rgb(255,0,0)'; g.lineWidth = 2 * u; for (const r of B.core) { ink(g, r, k, 1); g.stroke(); }
  g.strokeStyle = 'rgb(130,0,0)'; g.lineWidth = 1 * u; g.save(); g.translate(1.8 * u, 1.4 * u); for (const r of B.core) { ink(g, r, k, 1); g.stroke(); } g.restore(); // the pen goes round twice
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function build() {
  near = []; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const x = ((i + .5) / FN - .5) * MAP, z = ((j + .5) / FN - .5) * MAP; const l = data.cells.map(([cx, cz], k) => [(cx - x) ** 2 + (cz - z) ** 2, k]).sort((a, b) => a[0] - b[0]).slice(0, 5); if (l[0][0] > .5) { near.push(null); continue; } const w = l.map(([d]) => 1 / (d + .012)), t = w.reduce((a, b) => a + b); near.push(l.map(([, k], n) => [k, w[n] / t])); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...deriv, uniforms: { ...U, uBase: { value: basemap() }, uField: { value: fieldTex } }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: GROUND_FS, depthWrite: false, depthTest: false }));
  ground.renderOrder = -9;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...deriv, uniforms: U, vertexShader: PASS_VS, fragmentShader: SKY_FS, depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -10;
  // every photo: a drop of its insect's own colour that lands, spreads and dries over three weeks
  const pos = new Float32Array(data.n * 3), col = new Float32Array(data.n * 3), inf = new Float32Array(data.n * 2), cols = CAST.map((s) => { const c = new THREE.Color(dark(s.f) < .16 ? mix(s.f, '#b7a98a', .45) : s.f); return [c.r, c.g, c.b]; });
  for (let k = 0; k < data.n; k++) { pos[3 * k] = data.px[k]; pos[3 * k + 2] = data.pz[k]; col.set(cols[data.sp[k]], 3 * k); inf[2 * k] = data.doy[k] + (k * .618) % 1; inf[2 * k + 1] = data.sp[k]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('inf', new THREE.BufferAttribute(inf, 2));
  const drops = new THREE.Points(g, new THREE.ShaderMaterial({ ...deriv, transparent: true, depthTest: false, depthWrite: false, uniforms: { uDay: U.uDay, uNight: U.uNight, uPx: { value: 1 }, uOnly: { value: -1 }, uA: { value: 1 } },
    vertexShader: `attribute vec3 col;attribute vec2 inf;uniform float uDay,uPx,uOnly;varying vec3 vC;varying float vA,vS;void main(){float age=uDay-inf.x;bool on=age>=0.&&age<21.&&(uOnly<-.5||abs(inf.y-uOnly)<.5);
      vC=col;vS=fract(inf.x*7.31+inf.y*.13);vA=on?(1.-smoothstep(5.,21.,age))*.72:0.;float pop=1.+1.3*exp(-age*1.6);
      gl_Position=on?projectionMatrix*modelViewMatrix*vec4(position,1.):vec4(9.,9.,9.,1.);gl_PointSize=on?uPx*(.65+vS*.8)*pop*(uOnly<-.5?1.:1.7):0.;}`,
    fragmentShader: `uniform float uA;varying vec3 vC;varying float vA,vS;void main(){vec2 p=gl_PointCoord-.5;float a=atan(p.y,p.x),r=length(p)*2.*(1.+.13*sin(a*3.+vS*40.)+.07*sin(a*5.+vS*90.));if(r>1.)discard;float e=smoothstep(.62,.95,r);gl_FragColor=vec4(vC*(1.-.24*e),vA*uA*(.62+.38*e)*(1.-smoothstep(.93,1.,r)));}` }));
  drops.frustumCulled = false; drops.renderOrder = -8; world.add(sky, ground, drops); Object.assign(world, { ground, sky, drops });
}
function paint() {                                                        // the washes for this day
  const T = data.days.length, C = data.cells.length, f = clamp((day - data.days[0]) / 8, 0, T - 1.001), k = f | 0, t = f - k, v = new Float32Array(C), e = new Float32Array(C);
  for (let c = 0; c < C; c++) v[c] = lerp(data.seen[k * C + c], data.seen[(k + 1) * C + c], t);
  if (followed >= 0) for (let c = 0; c < C; c++) e[c] = 255 * clamp((share(followed, c, day) / data.top[followed]) ** .8);
  near.forEach((l, i) => { let a = 0, b = 0; if (l) for (const [c, w] of l) { a += v[c] * w; b += e[c] * w; } field[4 * i] = a; field[4 * i + 1] = b; });
  fieldTex.needsUpdate = true;
  const stops = [[60, '#c9c08a'], [105, '#b6cf7c'], [150, '#8fc46c'], [205, '#5fa564'], [245, '#9aa94e'], [285, '#d59a45'], [332, '#b98a62']];
  let q = 0; while (q < stops.length - 2 && day > stops[q + 1][0]) q++; U.uPig.value.set(mix(stops[q][1], stops[q + 1][1], clamp((day - stops[q][0]) / (stops[q + 1][0] - stops[q][0]))));
}

// ------------------------------------------------------------------------------------------------ drawings as textures
const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.premultiplyAlpha = true; t.anisotropy = 4; return t; };
const art = new Map();
function artOf(s) { if (!art.has(s)) { const a = drawInsect(CAST[s], true), b = drawInsect(CAST[s], false); art.set(s, ['body', 'wing'].map((k) => a[k] && { box: a[k].box, ink: tex(a[k].canvas), pen: tex(b[k].canvas) })); } return art.get(s); }
const inkMat = (inkT, pen, seed) => new THREE.ShaderMaterial({ uniforms: { uInkT: { value: inkT }, uPen: { value: pen }, uInk: { value: 0 }, uSeed: { value: seed }, uNight: U.uNight, uA: { value: 1 }, uGlow: { value: 0 }, uSway: { value: 0 }, uT: U.uT, uRise: { value: 1 } }, vertexShader: INK_VS, fragmentShader: INK_FS, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
const quad = (b) => { const g = new THREE.PlaneGeometry(b.w, b.h); g.translate(b.x + b.w / 2, b.y + b.h / 2, 0); return g; };
const plantArt = new Map();
function plantOf(kind, n) { const key = kind + n; if (!plantArt.has(key)) { const p = drawPlant(kind, 31 * n + kind.length * 7 + 1); plantArt.set(key, { box: p.box, tex: tex(p.canvas) }); } return plantArt.get(key); }

class Insect {
  constructor(s, slot) {
    this.s = s; this.sp = CAST[s]; this.slot = slot; this.seed = (s * .618) % 1 * 40; this.ink = 0; this.life = 0; this.gone = false;
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ';
    const [body, wing] = artOf(s), mk = (a) => new THREE.Mesh(quad(a.box), inkMat(a.ink, a.pen, this.seed));
    this.mats = []; const add = (a) => { const m = mk(a); this.mats.push(m.material); return m; };
    if (wing) { this.R = add(wing); this.L = add(wing); this.L.scale.x = -1; this.root.add(this.R, this.L); }
    this.B = add(body); this.root.add(this.B); if (this.sp.k === 'cicada') this.root.children.reverse();
    this.len = (this.sp.k === 'fly' ? innerWidth < innerHeight ? .2 : .235 : .215) * (this.sp.k === 'mantis' ? .82 : 1) * (Math.min(this.sp.mm, 130) / 130) ** .27; // small ones are drawn larger than life
    this.root.children.forEach((m, k) => { m.renderOrder = 20 + s * 4 + k; });
    patch.add(this.root); this.p = new THREE.Vector3(); this.face = (this.seed % 1 - .5) * 1.1;
    this.beat = this.sp.k === 'fly' ? (this.sp.mm > 60 ? 3.1 : 5.2) : 0;
  }
  step(dt, t, on, focusMe) {
    const near = 1 - Math.exp(-dt * 4); for (const k of [0, 1]) this.at[k] += (this.slot.p[k] - this.at[k]) * near;
    this.life = clamp(this.life + (this.gone ? -dt * 1.6 : dt * 1.1)); this.ink += (on - this.ink) * (1 - Math.exp(-dt * 2.2));
    const a = ease(0, 1, this.life) * U.uRise.value, [sx, sy] = this.at, w = this.slot.fly ? 1 : 0, k = focusMe ? .12 : 1, q = this.seed;
    const leave = this.gone ? (1 - this.life) ** 2 : (1 - ease(0, 1, this.life)) ** 2, side = this.side || (sx > 0 ? 1 : -1), still = calm ? 0 : 1;
    const wx = (Math.sin(t * .53 + q) * .014 + Math.sin(t * 1.31 + q * 2) * .006) * w * k * still, wy = (Math.sin(t * .71 + q * 3) * .014 + Math.sin(t * 1.9 + q) * .006) * w * k * still;
    this.p.set(sx + wx + leave * side * (this.side ? .8 : w * .9), sy + wy + (this.side ? 0 : leave * w * .6), .02 * (this.s % 9));
    this.root.position.copy(this.p); this.root.scale.setScalar(this.len * (w ? 1 : lerp(.3, 1, ease(0, 1, this.life))));
    if (this.sp.k === 'fly') {
      const cyc = t * this.beat + q, glide = ease(.25, .75, .5 + .5 * Math.sin(t * .37 + q * 5)), amp = still * (focusMe ? .35 : lerp(1, .22, glide)), fl = .28 + amp * (.55 + .72 * Math.sin(cyc * 2.2));
      this.R.rotation.y = -fl; this.L.rotation.y = fl; this.root.rotation.set(focusMe ? -.18 : -.42 - .1 * Math.sin(cyc * 2.2), 0, focusMe ? 0 : this.face + Math.sin(t * .5 + q) * .16 * k);
      this.root.position.y += (focusMe ? .003 : .012) * Math.sin(cyc * 2.2 + 2.6) * amp;
    } else if (this.R) {
      const buzz = /dragon|damsel|cicada/.test(this.sp.k) ? .07 : .22; if (this.sp.k !== 'cicada') { const f = still * buzz * Math.sin(t * 31 + q); this.R.rotation.y = -.1 - f; this.L.rotation.y = .1 + f; }
      this.root.rotation.set(-.25, 0, focusMe ? 0 : this.face * (w ? 1 : .5) + Math.sin(t * .7 + q) * .08 * w);
    } else this.root.rotation.set(0, 0, focusMe ? 0 : /hopper|mantis/.test(this.sp.k) ? this.face * .2 : this.face * .7 + Math.sin(t * .4 + q) * .02);
    this.mats.forEach((m) => { m.uniforms.uInk.value = this.ink; m.uniforms.uA.value = a * (close && !focusMe ? .28 : 1) * (this.sp.glow && night > .5 ? .75 + .25 * Math.sin(t * 2 + q) : 1); });
  }
  free() { patch.remove(this.root); this.root.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.label?.remove(); }
}

// ------------------------------------------------------------------------------------------------ the meadow at one place
/** The grid for this screen, worked out in pixels: how many columns and rows fit with room for every wing and name. Flyers get the
 *  sky rows, crawlers the ground rows, and the sun takes the last place of the top row. One unit of the meadow is U pixels. */
function grid() {
  const w = innerWidth, h = innerHeight, half = 3.35 * Math.tan(FOV * Math.PI / 360), U = h / 2 / half, short = side0(), wide = w > h;
  const least = .4 * U + 16, cols = clamp(Math.floor((Math.min(w, 1180) - 10) / least), 2, 7), cw = Math.min((w - 10) / cols, least * 1.3);
  const top = $('title').getBoundingClientRect().top + (short ? 0 : 92), ground = h / 2 + EYE * U, room = ground - (short ? 14 : .195 * h - 10) - top, fp = .385 * U + 52, cp = .27 * U + 52;
  const [f, c] = [[2, 2], [2, 1], [1, 1]].find(([f, c]) => (!wide || c === 1) && (f * fp + c * cp) * .87 <= room) || [1, 1], air = clamp(room / (f * fp + c * cp), .7, 1.18), size = Math.min(1, (air * fp - 52) / (fp - 52));
  const rows = []; let y = top; for (let k = 0; k < f + c; k++) { const fly = k < f; rows.push({ fly, y: y + (fly ? .195 : .125) * U * Math.min(size * 1.02, 1) + (air > 1 ? (air - 1) * 30 : 0), n: k === 0 ? cols - 1 - (short ? Math.ceil((330 - (w - cols * cw) / 2) / cw) : 0) : cols, from: k === 0 && short ? Math.ceil((330 - (w - cols * cw) / 2) / cw) : 0 }); y += (fly ? fp : cp) * air; }
  const X0 = (c) => (c - (cols - 1) / 2) * cw / U, Y0 = (y) => EYE + (h / 2 - y) / U; document.documentElement.style.setProperty('--cw', `${Math.round(cw - 6)}px`);
  const cells = rows.flatMap((q) => Array.from({ length: q.n }, (_, c) => ({ p: [X0(c + q.from), Y0(q.y)] }))), room4 = (fly) => rows.filter((q) => q.fly === fly).reduce((t, q) => t + q.n, 0);
  return { rows, cells, size, cw: cw / U, name: (.2 * U * size + 54) / U, flyers: room4(true), crawlers: room4(false), sun: [w / 2 + ((cols - 1) / 2) * cw, rows[0].y], X0, Y0, cols };
}
/** Where each of n insects goes: rows as even as they can be, each row centred, always the same distance apart. */
function places(fly, n) {
  const g = meadow.grid, rows = g.rows.filter((q) => q.fly === fly), out = [], count = rows.map(() => 0); let left = Math.min(n, rows.reduce((t, q) => t + q.n, 0));
  while (left) { let b = -1; rows.forEach((q, k) => { if (count[k] < q.n && (b < 0 || count[k] <= count[b])) b = k; }); count[b]++; left--; }
  rows.forEach((q, k) => { const full = q === g.rows[0], mid = full ? q.from + (q.n - 1) / 2 : (g.cols - 1) / 2; for (let c = 0; c < count[k]; c++) out.push([g.X0(mid + c - (count[k] - 1) / 2), g.Y0(q.y)]); });
  return out;
}
function land(x, z) {
  const [cell] = cellAt(x, z); leaveMeadow(); at = { x, z }; U.uAt.value.set(x, z); patch.position.set(x, 0, z); patch.scale.setScalar(S);
  const km2 = (data.near_km / 111) ** 2, seen = CAST.map(() => []);
  for (let k = 0; k < data.n; k++) if ((data.px[k] - x) ** 2 + (data.pz[k] - z) ** 2 < km2) seen[data.sp[k]].push(data.doy[k]);
  const peak = CAST.map((_, s) => { let m = 0; for (const d of data.days) m = Math.max(m, share(s, cell, d)); return m; });
  let town = TOWNS[0], bd = 1e9; for (const t of TOWNS) { const d = Math.hypot(X(t[1]) - x, Z(t[2]) - z); if (d < bd) { bd = d; town = t; } }
  const mi = Math.round(bd * 69 / 5) * 5, dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'], dir = dirs[(Math.round(Math.atan2(z - Z(town[2]), x - X(town[1])) / (Math.PI / 4)) + 8) % 8];
  meadow = { cell, seen, peak, all: seen.flat().sort((a, b) => a - b), place: mi < 5 ? town[0] : `${mi} mi ${dir} of ${town[0]}`, grid: grid(), leaf: 0, F: [], C: [], insects: [], plants: [], grown: '', page: pageAt(x, z) };
  sun.style.left = `${meadow.grid.sun[0] - 42}px`; sun.style.top = `${meadow.grid.sun[1] - 42}px`; gather(true); grow();
}
const group = (s) => { const c = CAST[s]; return c.k === 'damsel' ? 'dragon' : c.k === 'beetle' ? c.b : c.k === 'fly' ? c.body || c.w : c.k; };
const lately = (s) => { const l = meadow.seen[s]; let n = 0; for (const d of l) if (d <= day && d > day - data.lately) n++; return n; };
/** The notebook page (about 10 miles across) under a spot: insects nobody has recorded on it, with the chance that somebody does. */
function pageAt(x, z) {
  let p = null, bd = 1e9; for (const q of data.pages.pages) { const d = (X(q[1]) - x) ** 2 + (Z(q[0]) - z) ** 2; if (d < bd) { bd = d; p = q; } }
  const list = (l) => { const o = []; for (let k = 0; k < l.length; k += 2) { const [name, latin, taxon, s] = data.pages.species[l[k]]; o.push({ name: s >= 0 ? CAST[s].name : name, latin, taxon, s, chance: l[k + 1] / 100 }); } return o; };
  const near = bd < .03, likely = near ? list(p[3]) : [], rare = near ? list(p[4]) : [];
  return { likely, rare, recorded: near ? p[2] : 0, first: new Map([...likely, ...rare].filter((o) => o.s >= 0).map((o) => [o.s, o.chance])) };
}
const odds = (c) => (c > .94 ? 'almost certain' : c >= .15 ? `about ${Math.round(c * 10)} in 10` : `about 1 in ${Math.round(1 / c)}`);
const inked = (s) => lately(s) > 0 && !meadow.page.first.has(s);           // a first for the page stays in pencil, even if the next town has one
function gather(first) {
  if (!meadow) return; const { cell, peak, grid: g, page } = meadow, dk = nightTo > .5;
  const rank = CAST.map((sp, s) => ({ s, e: share(s, cell, day) })).filter(({ s, e }) => e > 1 / 4000 && e > .12 * peak[s] && (dk ? CAST[s].n : !CAST[s].n)).map((o) => ({ ...o, v: o.e * (o.e / peak[o.s]) ** .4 })).sort((a, b) => b.v - a.v);
  const busy = clamp((data.weeks[clamp(Math.round(day / 7), 0, 51)] / Math.max(...data.weeks)) ** .45 + .12), flies = (s) => ['fly', 'bee', 'wasp', 'hover', 'dragon', 'damsel'].includes(CAST[s].k);
  // Every insect out here today, in stretches of one screen each. In each stretch a third of the places go to insects never recorded
  // here; then the likeliest come first, but a second of the same kind has to be likelier. Early and late in the year fewer are about.
  const line = (f, per) => {
    const l = rank.filter((o) => flies(o.s) === f), total = Math.ceil(l.length * busy ** 1.5), out = [];
    while (out.length < total) {
      const kinds = {}, take = (o) => { l.splice(l.indexOf(o), 1); out.push(o.s); kinds[group(o.s)] = (kinds[group(o.s)] || 0) + 1; }, end = Math.min(total, out.length + per), hope = (o) => page.first.get(o.s) * o.e / peak[o.s], worth = (o) => o.v / (1 + .7 * (kinds[group(o.s)] || 0));
      l.filter((o) => page.first.has(o.s)).sort((a, b) => hope(b) - hope(a)).slice(0, Math.floor(per / 3)).forEach((o) => out.length < end && take(o));
      while (out.length < end) take(l.reduce((a, b) => (worth(b) > worth(a) ? b : a)));
    }
    return out;
  };
  const F = line(true, g.flyers), C = line(false, g.crawlers); meadow.here = [...F, ...C]; meadow.leaves = Math.max(1, Math.ceil(F.length / g.flyers), Math.ceil(C.length / g.crawlers)); meadow.leaf = Math.min(meadow.leaf, meadow.leaves - 1);
  for (const [key, l, per, fly] of [['F', F, g.flyers, true], ['C', C, g.crawlers, false]]) {
    const want = l.slice(meadow.leaf * per, (meadow.leaf + 1) * per); if (close && !close.gone && flies(close.s) === fly && !want.includes(close.s)) { if (want.length >= per) want.pop(); want.push(close.s); }
    const add = want.filter((s) => !meadow[key].some((b) => b.s === s)), row = [];                       // a newcomer takes the place of one that left
    for (const b of meadow[key]) { if (want.includes(b.s)) row.push(b); else { b.gone = true; b.side = -meadow.way || 0; if (add.length) row.push(enter(add.shift(), fly, first)); } }
    while (add.length) row.push(enter(add.shift(), fly, first));
    meadow[key] = row; places(fly, row.length).forEach((p, k) => { row[k].slot.p = p; row[k].at ||= [...p]; });
  }
}
function enter(s, fly, first) {
  const b = new Insect(s, { p: [0, 0], fly }); b.len *= meadow.grid.size; b.at = null; b.side = meadow.way || 0; if (first) { b.life = calm ? 1 : -.02 * meadow.insects.length; b.ink = inked(s) ? 1 : 0; }
  b.label = document.createElement('button'); b.label.className = meadow.page.first.has(s) ? 'tag first' : 'tag'; b.label.textContent = CAST[s].name; b.label.onclick = () => look(b); $('tags').append(b.label); meadow.insects.push(b); return b;
}
/** Walk along the meadow: the next screenful of the insects that are out here today. */
function walk(way) {
  if (!meadow || close || meadow.leaves < 2) return; meadow.leaf = (meadow.leaf + way + meadow.leaves) % meadow.leaves; meadow.way = way; gather(); grow(); words(); meadow.way = 0; stop();
}
function grow() {                                                         // plants for the season; perched insects get a stem
  if (!meadow) return; const kinds = GROWS(day), key = kinds.join() + meadow.leaf; if (key === meadow.grown) return; meadow.grown = key;
  meadow.plants.forEach((m) => { patch.remove(m); m.geometry.dispose(); m.material.dispose(); }); meadow.plants = [];
  const add = (kind, n, x, z, h, order, a = 1) => { const p = plantOf(kind, n % 3), m = new THREE.Mesh(quad(p.box), inkMat(p.tex, p.tex, n)); m.material.uniforms.uInk.value = 1; m.material.uniforms.uSway.value = calm ? 0 : .02; m.material.uniforms.uRise = { value: 0 }; m.material.uniforms.uA.value = a; m.position.set(x, 0, z); m.scale.setScalar(h); m.renderOrder = order; m.userData.n = n; m.userData.a = a; patch.add(m); meadow.plants.push(m); };
  const r = rng(Math.round((at.x + 9) * 97 + (at.z + 9) * 13) + key.length + meadow.leaf * 7919), W = Math.max(1.1, 1.75 * innerWidth / innerHeight);
  // Nothing grows over an insect or its name: a plant is kept only where its outline, as seen from the camera, is clear of every slot.
  const D = R_MEADOW / S, clear = (x, z, h) => { const q = D / (D - z), cx = x * q, hw = .24 * h * q, lo = EYE - EYE * q, hi = EYE + (h - EYE) * q; return !meadow.grid.cells.some(({ p }) => Math.abs(p[0] - cx) < hw + meadow.grid.cw * .47 && lo < p[1] + .17 && hi > p[1] - meadow.grid.name); };
  for (let k = 0, n = 0; k < 1500 && n < 110; k++) {
    const front = k % 5 > 0, z = front ? .2 - r() * 1.1 : -1 - 7 * r(), kind = kinds[n % kinds.length], x = (r() - .5) * 2.3 * W * (1 - z * .3), full = TALL[kind] * (.75 + r() * .6);
    const h = [1.12, 1, .88, .76, .66, .56, .47, .38].map((f) => f * full).find((v) => clear(x, z, v)); if (h) add(kind, n++, x, z, h, Math.round(z * 4) - 1, front ? .95 : lerp(.55, .3, -z / 8));
  }
}
function leaveMeadow() { if (!meadow) return; close = null; meadow.insects.forEach((b) => b.free()); meadow.plants.forEach((m) => { patch.remove(m); m.geometry.dispose(); m.material.dispose(); }); meadow = null; $('card').hidden = true; night = nightTo = 0; }

// ------------------------------------------------------------------------------------------------ going places
const stop = () => { playing = 0; $('play').setAttribute('aria-label', 'Play the season'); $('play').classList.remove('on'); };
function play(to = D1, speed = 11) { if (day >= to - 1) day = D0; playing = speed; play.to = to; $('play').classList.add('on'); $('play').setAttribute('aria-label', 'Pause'); }
function dive(x, z) { const [c, d] = cellAt(x, z); if (d > .55) return say('Hatch covers seven states so far. Tap inside them.'); if (d > .33) [x, z] = data.cells[c]; land(x, z); Rto = R_MEADOW; hint(0); }
function rise() { close = null; $('card').hidden = true; Rto = Rfit; nightTo = 0; }
function look(b) { close = b; Rto = closeR(); stop(); card(b); }
/** Hand the close-up insect to the 3D creature: the same animal, place, day and pencil-or-ink. A listener for 'hatch:creature' that
 *  takes it calls preventDefault(); with none, nothing happens. To come back, call journal.unlook(). */
function handOver() {
  const b = close, box = b.root.getWorldPosition(v3).project(camera), px = b.len * S * innerHeight / (2 * R * Math.tan(FOV * Math.PI / 360));
  return !dispatchEvent(new CustomEvent('hatch:creature', { cancelable: true, detail: { atlas: b.sp.i, name: b.sp.name, latin: data.species[b.s].latin, lat: LAT(at.z), lng: LNG(at.x), place: meadow.place, day: Math.round(day), night: nightTo > .5, ink: inked(b.s), screen: { x: (box.x + 1) / 2 * innerWidth, y: (1 - box.y) / 2 * innerHeight, length: px } } }));
}
function unlook() { close = null; $('card').hidden = true; Rto = R_MEADOW; }
function follow(s) { followed = s; world.drops.material.uniforms.uOnly.value = s; rise(); dirty = true; ribbon(); }
let sayT; function say(t) { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 3600); }
let hinted = false; function hint(on) { if (on && hinted) return; hinted ||= !on; $('hint').classList.toggle('on', !!on); }

function card(b) {
  const s = b.s, sp = CAST[s], e = share(s, meadow.cell, day), n = lately(s), row = data.species[s], year = meadow.seen[s].filter((d) => d <= day).length, first = meadow.seen[s].length ? Math.min(...meadow.seen[s]) : 0;
  $('c-name').textContent = sp.name; $('c-latin').textContent = row.latin; $('c-size').textContent = `${sp.k === 'fly' || /dragon|damsel/.test(sp.k) && 0 ? 'wingspan' : 'length'} ${sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`}`;
  $('c-expect').textContent = `1 in ${Math.max(2, Math.round(1 / Math.max(e, 1e-5))).toLocaleString('en-US')} insect photos here`;
  $('c-seen').textContent = n ? `${n} photo${n > 1 ? 's' : ''} within 25 miles, past 3 weeks` : year ? `none in the past 3 weeks (last seen ${dateOf(Math.max(...meadow.seen[s].filter((d) => d <= day)))})` : first ? `not yet this year (it first turned up ${dateOf(first)})` : 'nobody photographed it here in 2026';
  const chance = meadow.page.first.get(s); if (chance) $('c-seen').textContent = n ? `never on this page (${n} within 25 miles lately)` : 'never recorded on this page';
  $('c-log').textContent = chance ? `The chance someone logs the first one here within two years is ${odds(chance)}. It could be you.` : 'Spot one, log it on iNaturalist, and it gets inked in.';
  $('card').classList.toggle('pencil', !inked(s)); $('c-log').hidden = inked(s); $('c-taxon').href = `https://www.inaturalist.org/taxa/${row.taxon}`; $('card').hidden = false; ribbon();
}

// ------------------------------------------------------------------------------------------------ the season ribbon
const rib = $('ribbon'), rc = rib.getContext('2d'); let ribW = 0;
const ribX = (d) => 14 + (ribW - 28) * (d - D0) / (D1 - D0);
function ribbon() {
  const w = rib.clientWidth, h = rib.clientHeight, dp = Math.min(devicePixelRatio, 2); if (!w || !data) return; if (rib.width !== Math.round(w * dp)) { rib.width = w * dp; rib.height = h * dp; } ribW = w;
  const g = rc, pale = nightTo > .5 && Rto < 1; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h); const base = h - 20, H = base - 9, s = close ? close.s : !meadow || Rto > 1 ? followed : -1, inkC = pale ? '#e6eaf6' : '#29262c', pc = pale ? 'rgba(226,232,248,.75)' : 'rgba(66,62,68,.75)';
  // pencil: expected; ink: photographed, up to today
  let want, have; const hist = (l) => { const o = new Float32Array(53); for (const d of l) o[d / 7 | 0]++; return o; };
  if (s >= 0) { const c = meadow && Rto < 1 ? meadow.cell : -1; want = data.days.map((d) => { if (c >= 0) return [d, share(s, c, d)]; let t = 0; for (let k = 0; k < data.cells.length; k += 9) t += share(s, k, d); return [d, t]; });
    if (c >= 0) have = hist(meadow.seen[s]); else { const l = []; for (let k = 0; k < data.n; k++) if (data.sp[k] === s) l.push(data.doy[k]); have = hist(l); } }
  else have = meadow && Rto < 1 ? hist(meadow.all) : Float32Array.from([...data.weeks, 0]);
  const top = Math.max(...have, 1), at7 = (d) => { const f = clamp((d - 4) / 7, 0, 51.9), k = f | 0; return lerp(have[k], have[k + 1] || 0, f - k); };
  if (!want) want = Array.from({ length: 90 }, (_, k) => { const d = lerp(D0, D1, k / 89); return [d, at7(d)]; });
  const wt = Math.max(...want.map((q) => q[1]), 1e-9);
  g.save(); g.beginPath(); g.moveTo(ribX(D0), base); for (const [d, v] of want) g.lineTo(ribX(d), base - H * (v / wt) ** .8); g.lineTo(ribX(D1), base); g.clip(); g.strokeStyle = pale ? 'rgba(226,232,248,.3)' : 'rgba(66,62,68,.3)'; g.lineWidth = .8; for (let x = -h; x < w + h; x += 5) { g.beginPath(); g.moveTo(x, base); g.lineTo(x + h * .8, base - h); g.stroke(); } g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, ribX(day), h); g.clip(); g.beginPath(); g.moveTo(ribX(D0), base); for (let k = 0; k <= 120; k++) { const d = lerp(D0, D1, k / 120); g.lineTo(ribX(d), base - H * (at7(d) / top) ** .8); } g.lineTo(ribX(D1), base); g.closePath();
  const c = s >= 0 ? (dark(CAST[s].f) < .16 ? mix(CAST[s].f, '#a89a7a', .5) : CAST[s].f) : '#' + U.uPig.value.getHexString(); g.fillStyle = rgba(c, .8); g.fill(); g.strokeStyle = inkC; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(); g.restore();
  g.strokeStyle = pc; g.lineWidth = 1; g.beginPath(); want.forEach(([d, v], k) => { const y = base - H * (v / wt) ** .8; k ? g.lineTo(ribX(d), y) : g.moveTo(ribX(d), y); }); g.stroke();
  g.strokeStyle = inkC; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ribX(D0) - 6, base + .5); g.lineTo(ribX(D1) + 6, base); g.stroke();
  g.font = '600 15px Caveat, cursive'; g.fillStyle = inkC; g.textAlign = 'left'; for (let m = 2; m < 11; m++) { const d = (Date.UTC(2026, m, 1) - Date.UTC(2026, 0, 0)) / 864e5; if (m < 11) g.fillText(MONTHS[m], ribX(d) + 1, h - 5); }
  const x = ribX(day); g.beginPath(); g.moveTo(x, 4); g.lineTo(x, base); g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.arc(x, base - 1, 8.5, 0, 7); g.fillStyle = pale ? '#1d2440' : '#fffaf0'; g.fill(); g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(x, base - 1, 3, 0, 7); g.fillStyle = '#d8622a'; g.fill();
  rib.setAttribute('aria-valuenow', Math.round(day)); rib.setAttribute('aria-valuetext', dateOf(day));
}

// ------------------------------------------------------------------------------------------------ words
function words() {
  const low = R < 1 && meadow; document.body.classList.toggle('low', !!(Rto < 1)); document.body.classList.toggle('close', !!close); document.body.classList.toggle('night', nightTo > .5 && Rto < 1);
  $('date').textContent = dateOf(day);
  if (Rto < 1 && meadow) { const l = meadow.here, n = l.filter(inked).length, m = l.length - n;
    $('where').textContent = meadow.place; $('line').textContent = !l.length ? (nightTo > .5 ? 'Too early for the night shift.' : 'Quiet. Most insects are still asleep.') : m ? `${n} of ${l.length} seen lately, ${m} in pencil` : `All ${l.length} seen here lately`; }
  else { $('where').textContent = followed >= 0 ? CAST[followed].name : 'Summer 2026'; $('line').textContent = followed >= 0 ? 'Darker pencil, more expected.' : ''; }
  const open = meadow ? meadow.page.likely.length + meadow.page.rare.length : 0; $('more').hidden = !(Rto < 1 && meadow && meadow.leaves > 1 && !close); if (meadow) $('more-n').textContent = `${meadow.leaf + 1} of ${meadow.leaves}`;
  $('b-page').hidden = !(Rto < 1 && open && !close); $('b-page').textContent = `${open} firsts to find here`;
  document.body.classList.toggle('one', followed >= 0); $('unfollow').hidden = !(followed >= 0 && Rto > 1);
}

// ------------------------------------------------------------------------------------------------ every frame
const v3 = new THREE.Vector3(); let lastT = 0, lastDay = -1, wordT = 0;
function place() {
  const tilt = 1 - ease(Math.log(.5), Math.log(R_TILT), Math.log(R)), near01 = 1 - ease(R_MEADOW * .98, R_MEADOW * 1.02, R), dive = 1 - ease(Math.log(R_MEADOW * 1.2), Math.log(1.6), Math.log(R));
  const el = lerp(Math.PI / 2, .035, tilt), land01 = 1 - ease(Math.log(R_TILT), Math.log(12), Math.log(Math.min(R, 12)));
  if (meadow) { focus.x = lerp(focus.x, at.x, land01); focus.z = lerp(focus.z, at.z, land01); }
  let fx = focus.x, fy = EYE * S * tilt, fz = focus.z;
  if (close) { const k = 1 - ease(Math.log(closeR()), Math.log(R_MEADOW), Math.log(R)), p = close.p; const lift = -(R / S) * (innerHeight > innerWidth ? .17 : side0() ? .02 : .15); const side = side0() ? (R / S) * .36 : 0; fx = lerp(fx, at.x + (p.x + side) * S, k); fy = lerp(fy, (p.y + lift) * S, k); fz = lerp(fz, at.z + p.z * S, k); place.last = [fx, fy, fz]; }
  camera.position.set(fx, fy + R * Math.sin(el), fz + R * Math.cos(el)); camera.rotation.set(-el, 0, 0); camera.updateMatrixWorld();
  U.uDive.value = dive; U.uRise.value = 1 - ease(Math.log(.42), Math.log(1.3), Math.log(R)); world.sky.visible = tilt > .3; U.uUp.value = ease(.86, .99, tilt); U.uFar.value = lerp(40, 7, tilt);
  world.drops.material.uniforms.uPx.value = ratio * clamp(3.1 * (30 / R) ** .55, 2.6, 9); world.drops.material.uniforms.uA.value = 1 - dive; world.drops.visible = dive < .98;
  patch.visible = !!meadow && R < 2; return { dive, tilt };
}
const sun = $('sun');
function tick(ms) {
  requestAnimationFrame(tick); tick.on = 1; if (still < 3) pace(ms - lastT); frame(Math.min(.05, (ms - lastT) / 1000 || 0)); lastT = ms;
}
let slow = 0, ratio = 0, still = 0;
function pace(ms) {                                                         // a phone that cannot keep up gets a softer picture, not a jerky one
  if (ms > 200) return; slow = slow * .95 + ms * .05; if (slow > 27 && ratio > 1) { ratio = Math.max(1, ratio - .35); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); slow = 16; still = 0; }
}
function frame(dt) {
  clock += dt; U.uT.value = clock;
  if (playing) { day = Math.min(play.to, day + playing * dt); if (day >= play.to) { stop(); if (!meadow) hint(1); } }
  R = Math.exp(lerp(Math.log(R), Math.log(Rto), hands.pinch ? 1 : 1 - Math.exp(-dt * (Rto < 1 !== R < 1 || Math.abs(Math.log(R / Rto)) > 1 ? 2.3 : 5)))); if (Math.abs(R / Rto - 1) < .001) R = Rto;
  night += (nightTo - night) * (1 - Math.exp(-dt * 2.4)); U.uNight.value = night * U.uDive.value;
  const moved = Math.abs(day - lastDay) > .15; if (moved || dirty) { U.uDay.value = day; paint(); if (meadow) { gather(); grow(); if (close && !hands.scrub) card(close); } ribbon(); words(); lastDay = day; dirty = false; }
  U.uFollow.value += ((followed >= 0 ? 1 : 0) - U.uFollow.value) * (1 - Math.exp(-dt * 4)); if (Math.abs(U.uFollow.value - (followed >= 0 ? 1 : 0)) < .01) U.uFollow.value = followed >= 0 ? 1 : 0;
  const { dive } = place();
  if (meadow) {
    if (Rto > 1 && R > 2.4) { leaveMeadow(); words(); ribbon(); }
    else {
      for (const b of meadow.insects) { b.step(dt, clock, inked(b.s) ? 1 : 0, b === close); tagAt(b, dive); }
      meadow.insects = meadow.insects.filter((b) => { if (b.gone && b.life <= 0) { b.free(); return false; } return true; });
      meadow.plants.forEach((m) => { m.material.uniforms.uRise.value = clamp(U.uRise.value * 1.5 - (m.userData.n % 7) * .07); m.material.uniforms.uA.value = m.userData.a * (close ? .35 : 1); });
    }
  }
  cities(dive); sun.style.opacity = clamp(dive * 3 - 2) * (close ? .0 : 1); sun.style.pointerEvents = dive > .9 && !close ? 'auto' : 'none';
  if ((wordT += dt) > .5) { wordT = 0; words(); }
  if (Rto === Rfit && !hands.pts.size) { const k = 1 - Math.exp(-dt * 3); focus.x = Math.abs(focus.x - .15) < .002 ? .15 : lerp(focus.x, .15, k); focus.z = Math.abs(focus.z - .1) < .002 ? .1 : lerp(focus.z, .1, k); }
  const key = [R, focus.x, focus.z, U.uDay.value, U.uFollow.value, night].join(); if (meadow || key !== frame.key) still = 0; else still++; frame.key = key;
  if (still < 3 || !tick.on) renderer.render(scene, camera);
}
function tagAt(b, dive) {
  const shown = dive > .92 && !b.gone && b.life > .6 && !close; b.label.classList.toggle('on', shown); b.label.classList.toggle('pencil', !inked(b.s)); const seenN = inked(b.s) ? lately(b.s) : 0; if (b.seenN !== seenN) { b.seenN = seenN; if (seenN) b.label.dataset.n = `${seenN} photo${seenN > 1 ? "s" : ""}`; else delete b.label.dataset.n; } if (!shown) return;
  v3.set(b.at[0], b.at[1] - (b.slot.fly ? .185 : .16) * meadow.grid.size - .025, 0).multiplyScalar(S).add(patch.position).project(camera); b.label.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-22%)`;
}
let cityEls; function cities(dive) {
  if (!cityEls) cityEls = data.base.cities.filter((c) => !/St\. Paul|Warren|Sterling|Independence|Naperville|Joliet|Aurora/.test(c[0])).map(([n, a, b], k) => { const e = document.createElement('span'); e.textContent = n; e.className = 'city'; $('cities').append(e); return { e, x: X(a), z: Z(b), k }; });
  const show = dive < .05 && R > 2; $('cities').style.opacity = show ? 1 : 0; if (!show) return; const cap = R > 22 ? 6 : R > 12 ? 14 : 40;
  const used = []; for (const c of cityEls) { v3.set(c.x, 0, c.z).project(camera); const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight, on = c.k < cap && x > 0 && x < innerWidth - 40 && y > 90 && y < innerHeight - 100 && !used.some(([a, b]) => Math.abs(a - x) < 74 && Math.abs(b - y) < 20); if (on) used.push([x, y]); c.e.style.opacity = on ? 1 : 0; c.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
}
function size() {
  const w = innerWidth, h = innerHeight; ratio ||= Math.min(devicePixelRatio, 2); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); still = 0; camera.aspect = w / h; camera.updateProjectionMatrix(); U.uAsp.value = w / h;
  const t = Math.tan(FOV * Math.PI / 360), was = Rfit; Rfit = Math.max(6.35 / (t * w / h), 6.9 / t / (1 - (h < 560 ? 84 : 150) / h)); if (Rto > 1 && (Rto === was || !size.done)) R = Rto = Rfit; size.done = 1; if (meadow) { const p = at, c = close; land(p.x, p.z); if (c) unlook(); } dirty = true;
}

// ------------------------------------------------------------------------------------------------ hands
const hands = { pts: new Map(), pinch: false, scrub: false, moved: 0 };
function under(cx, cy) { v3.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(camera).sub(camera.position); const k = -camera.position.y / v3.y; return [camera.position.x + v3.x * k, camera.position.z + v3.z * k]; }
function insectAt(cx, cy) { let best = null, bd = 54; for (const b of meadow?.insects || []) { if (b.gone) continue; if (!close && b.label.classList.contains('on')) { const q = b.label.getBoundingClientRect(); if (cx > q.left && cx < q.right && cy > q.top && cy < q.bottom) return b; } b.root.getWorldPosition(v3).project(camera); const d = Math.hypot((v3.x + 1) / 2 * innerWidth - cx, (1 - v3.y) / 2 * innerHeight - cy); if (d < bd) { bd = d; best = b; } } return best; }
const view = $('view');
view.addEventListener('pointerdown', (e) => { view.setPointerCapture(e.pointerId); hands.pts.set(e.pointerId, [e.clientX, e.clientY]); if (hands.pts.size === 1) { hands.moved = 0; hands.at = [e.clientX, e.clientY]; } if (hands.pts.size === 2) { const [a, b] = [...hands.pts.values()]; hands.pinch = true; hands.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); hands.R0 = R; hands.from = close; hands.mid = under((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); hands.c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; hint(0); if (!meadow) stop(); } });
view.addEventListener('pointermove', (e) => {
  const p = hands.pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; hands.moved += Math.hypot(dx, dy);
  if (hands.pinch && hands.pts.size > 1) { const [a, b] = [...hands.pts.values()]; reach(hands.R0 * hands.d0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), hands.mid, hands.c); }
  else if (!meadow && hands.pts.size === 1 && hands.moved > 6) { const u = 2 * R * Math.tan(FOV * Math.PI / 360) / innerHeight; focus.x = clamp(focus.x - dx * u, -6.6, 6.6); focus.z = clamp(focus.z - dy * u, -6.4, 6.6); }
});
/** Set the distance from a gesture; crossing the tilt line picks the landing spot. */
function reach(r, mid, c) {
  r = clamp(r, .05, Rfit * 1.05);
  if (r < R_TILT && !meadow) { if (cellAt(...mid)[1] > .55) r = R_TILT; else land(...mid); }
  if (r > R_TILT) { const k = 1 - r / R; if (!meadow && k > 0) { focus.x += (mid[0] - focus.x) * k; focus.z += (mid[1] - focus.z) * k; } else if (!meadow) { const back = ease(Rfit * .55, Rfit, r) * .15; focus.x = lerp(focus.x, .15, back); focus.z = lerp(focus.z, .1, back); } }
  if (r < R_MEADOW * .8 && meadow && !close) { const b = insectAt(...c); if (b) { close = b; card(b); } else r = R_MEADOW * .8; }
  if (close && r < closeR() * .6) handOver();
  if (r > R_MEADOW * .95 && close) { close = null; $('card').hidden = true; }
  Rto = R = r;
}
/** Finish a pinch or a wheel turn in the direction it was going: outwards is up a level (portrait, meadow, map), inwards is down one. */
function settle() {
  const out = R / hands.R0; hands.pinch = false; hands.moved = 99; dirty = true;
  if (R > R_TILT) return;
  if (out > 1.08) { if (hands.from && R < R_MEADOW * 1.6) unlook(); else rise(); }
  else if (out < .92 || R < 1) Rto = close ? closeR() : meadow ? R_MEADOW : R_MIN_MAP;
  else Rto = meadow && R < 2 ? R_MEADOW : R_MIN_MAP;
}
const up = (e) => {
  const at0 = hands.at, had = hands.pts.delete(e.pointerId); if (hands.pinch) { if (hands.pts.size < 2) settle(); return; }
  if (had && Rto < 1 && !close && e.type === 'pointerup' && Math.abs(e.clientX - at0[0]) > 44 && Math.abs(e.clientX - at0[0]) > 1.4 * Math.abs(e.clientY - at0[1])) return walk(e.clientX < at0[0] ? 1 : -1);
  if (!had || hands.moved > 9 || e.type === 'pointercancel') return;
  if (Rto < 1) { const b = insectAt(e.clientX, e.clientY); if (close) b === close && handOver() || (b && b !== close ? look(b) : unlook()); else if (b) look(b); } else if (!meadow) dive(...under(e.clientX, e.clientY));
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // iOS: the drawing zooms, never the page
let wheelT; view.addEventListener('wheel', (e) => { e.preventDefault(); hint(0); if (!wheelT) { hands.R0 = R; hands.from = close; } reach(R * Math.exp(clamp(e.deltaY, -90, 90) * (e.ctrlKey ? .012 : .0032)), under(e.clientX, e.clientY), [e.clientX, e.clientY]); clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; settle(); }, 220); }, { passive: false });
const scrub = (e) => { const r = rib.getBoundingClientRect(); day = clamp(D0 + (e.clientX - r.left - 14) / (r.width - 28) * (D1 - D0), D0, D1); };
rib.addEventListener('pointerdown', (e) => { rib.setPointerCapture(e.pointerId); hands.scrub = true; stop(); scrub(e); }); rib.addEventListener('pointermove', (e) => { if (hands.scrub) scrub(e); });
for (const t of ['pointerup', 'pointercancel']) rib.addEventListener(t, () => { hands.scrub = false; dirty = true; });
const nudge = (n) => { stop(); day = clamp(day + n, D0, D1); };
rib.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1, PageDown: -7, PageUp: 7 }[e.key]; if (k) { e.preventDefault(); nudge(k); } });
addEventListener('keydown', (e) => { if (!$('sheet').hidden || document.activeElement === rib) ; else if (e.key === 'ArrowRight') walk(1); else if (e.key === 'ArrowLeft') walk(-1);
  if (e.key === 'Escape') { if (!$('sheet').hidden) $('sheet').hidden = true; else if (close) unlook(); else if (Rto < 1) rise(); } });
$('play').onclick = () => { hint(0); playing ? stop() : play(D1, meadow ? 9 : 14); }; $('back').onclick = () => (close ? unlook() : rise()); $('c-x').onclick = unlook; $('c-map').onclick = () => follow(close.s);
$('unfollow').onclick = () => { followed = -1; world.drops.material.uniforms.uOnly.value = -1; dirty = true; }; sun.onclick = () => { nightTo = nightTo > .5 ? 0 : 1; dirty = true; sun.setAttribute('aria-label', nightTo ? 'Bring back the day' : 'Turn to night'); drawSun(); };
const wide = (p) => { $('sheet').hidden = false; $('find').hidden = p !== 'find'; $('about').hidden = p !== 'about'; $('page').hidden = p !== 'page'; };
/** The page as a list: what nobody has recorded here yet, the likely ones and the rare ones. */
function openPage() {
  const { likely, rare, recorded } = meadow.page, cell = meadow.cell; wide('page'); $('page').parentNode.scrollTop = 0;
  $('p-line').textContent = `${recorded.toLocaleString('en-US')} species are recorded on this page, about 10 miles across. These are not, yet.`;
  for (const [id, l] of [['p-likely', likely], ['p-rare', rare]]) { $(id).previousElementSibling.hidden = !l.length; $(id).className = l.some((o) => o.s >= 0) ? 'pics' : ''; $(id).replaceChildren(...l.map((o) => {
    const a = document.createElement('a'), c = document.createElement('canvas'), t = document.createElement('span'), n = document.createElement('b'), i = document.createElement('i'), q = document.createElement('em');
    a.href = `https://www.inaturalist.org/taxa/${o.taxon}`; a.target = '_blank'; a.rel = 'noopener'; c.width = c.height = 112; n.textContent = o.name; q.textContent = odds(o.chance);
    if (o.s >= 0) { let m = 0, d = 0; for (const k of data.days) { const v = share(o.s, cell, k) * data.weeks[Math.min(51, k / 7 | 0)]; if (v > m) { m = v; d = k; } } i.textContent = `best around ${dateOf(d)}`; thumb(c, o.s); } else { i.textContent = o.latin === o.name ? 'not drawn yet' : o.latin; c.style.visibility = 'hidden'; }
    t.append(n, i); a.append(t, q, c); return a; })); }
}
function thumb(c, s) {
  const [body, wing] = artOf(s), g = c.getContext('2d'), y0 = Math.min(body.box.y, wing ? wing.box.y : 9), y1 = Math.max(body.box.y + body.box.h, wing ? wing.box.y + wing.box.h : -9), w = Math.max(body.box.x + body.box.w, wing ? wing.box.x + wing.box.w : 0), u = 108 / Math.max(y1 - y0, 2 * w), my = (y0 + y1) / 2;
  const put = (p, f) => { g.save(); g.translate(56, 56); if (f) g.scale(-1, 1); g.drawImage(p.pen.image, p.box.x * u, (my - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u); g.restore(); }; if (wing) { put(wing); put(wing, 1); } put(body);
}
$('b-page').onclick = openPage; $('next').onclick = () => walk(1); $('prev').onclick = () => walk(-1);
$('b-find').onclick = () => { wide('find'); list(''); if (matchMedia('(pointer: fine)').matches) $('q').focus(); }; $('b-about').onclick = () => wide('about'); $('sheet').onclick = (e) => { if (e.target === $('sheet') || e.target.closest('.x')) $('sheet').hidden = true; };
function list(q) { q = q.trim().toLowerCase(); $('towns').replaceChildren(...TOWNS.filter((t) => t[0].toLowerCase().includes(q)).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 60).map((t) => { const b = document.createElement('button'); b.textContent = t[0]; b.onclick = () => go(X(t[1]), Z(t[2])); return b; })); if (!$('towns').children.length) $('towns').textContent = 'No town by that name here yet. Tap the map instead.'; }
$('q').oninput = (e) => list(e.target.value);
function go(x, z) { $('sheet').hidden = true; if (Rto < 1) { R = Math.max(R, .9); } dive(x, z); }
$('blank').onclick = () => { const C = data.cells.length, k = clamp(Math.round((day - data.days[0]) / 8), 0, data.days.length - 1), l = data.cells.map((_, c) => [data.seen[k * C + c] + Math.random() * 30, c]).sort((a, b) => a[0] - b[0]); go(...data.cells[(l.find(([, c]) => pageAt(...data.cells[c]).first.size > 3) || l[0])[1]]); };

function drawSun() {
  const p = new Pen({ x: -1.5, y: -1.5, w: 3, h: 3 }, 220, true, 5), moon = nightTo > .5;
  if (moon) { const m = smooth([[.2, .95], [-.55, .7], [-.9, 0], [-.55, -.7], [.2, -.95], [-.2, -.5], [-.32, 0], [-.2, .5]]); p.wash(m, '#f4ecd0'); p.line(m, 3, '#f8f3e4'); }
  else { p.wash(ell(.05, 0, 1.02, .98), '#f7cf86', .55); p.wash(ell(0, .03, .72, .72), '#f5b14e', .8); p.line(ell(0, 0, .74, .72), 3); p.line(ell(.05, .03, .7, .72), 2); for (let k = 0; k < 13; k++) { const a = k * .483 + .1, r = 1 + p.r() * .12; p.line(seg([Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + .05) * (r + .3), Math.sin(a + .05) * (r + .3)]), 2.6); } }
  $('sun-c').replaceChildren(p.canvas);
}

(async () => {
  try {
    await load(); data.top = CAST.map((_, s) => { let m = 0; const T = data.days.length, C = data.cells.length; for (let k = s * T * C; k < (s + 1) * T * C; k++) m = Math.max(m, data.expect[k]); return 10 ** (m / 255 * 5 - 5); });
    if (document.fonts) await Promise.race([document.fonts.load('600 15px Caveat'), new Promise((r) => setTimeout(r, 1500))]);
    build(); drawSun(); size(); addEventListener('resize', size); document.body.classList.add('ready');
    window.journal = { go, look, unlook, rise, follow, play, stop, dive, set: (d) => { stop(); day = d; }, frame, state: () => ({ R, Rto, day, n: meadow?.insects.map((b) => [b.sp.name, lately(b.s)]) }), night: () => sun.onclick(), insects: () => meadow.insects };
    if (calm) { day = 171; hint(1); } else play(171, 13);
    if (!window.HOLD) requestAnimationFrame(tick);
  } catch (e) { console.error(e); $('load-n').textContent = 'The season could not load. Reload to try again.'; }
})();
