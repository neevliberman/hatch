// Hatch, in pencil and ink: one continuous picture from seven states down to one insect.
//
// The interface is a specimen label: what, where, when. Every screen is that label with its blanks filled in, and changing a
// blank is the only way to go anywhere: tap the insect, tap the place, slide the line. Tapping something drawn does the same
// as writing it on the label. In is a tap or a pinch, out is the arrow or a pinch. The sun turns any screen to night.
//
// Two rules run the drawing:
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
const dateOf = (d) => { const t = new Date(Date.UTC(YEAR, 0, Math.round(d))); return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`; };
const D0 = 60, D1 = 424, COLD = 338;                                        // the year runs March to February; from COLD on, everything is asleep
const TODAY = (() => { const n = new Date(), d = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(n.getFullYear(), 0, 0)) / 864e5); return d < D0 ? d + 365 : d; })();
const snowOn = (d) => Math.max(ease(338, 354, d) * (1 - .65 * ease(404, 424, d)), .35 * (1 - ease(60, 76, d)));
/** What this visitor keeps between visits: the last meadow, and the insects they saw themselves. */
const kept = (() => { try { return { mine: [], ...JSON.parse(localStorage.getItem('hatch') || '{}') }; } catch { return { mine: [] }; } })();
const keep = () => { try { localStorage.setItem('hatch', JSON.stringify(kept)); } catch { /* private window: the journal lasts for this visit */ } };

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
  let got = 0; const seenBytes = (n) => { got += n; $('load-n').textContent = `${(got / 1e6).toFixed(1)} of 6.4 MB`; $('load-bar').style.transform = `scaleX(${clamp(got / 6442658)})`; };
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
const closeR = () => { const a = innerWidth / innerHeight; return clamp((close.reach || close.len) * S / (Math.tan(FOV * Math.PI / 360) * Math.min(a * .84, .44)) * (1 + With.back() * With.k), .05, R_MEADOW * .72); };
const share = (s, c, d) => {                                              // the Atlas's expected share of insect photos
  if (d >= COLD) return 0; if (Live.shift?.has(s)) d -= Live.shift.get(s)[c]; if (Years.warp) d = Years.slide(c, d, s);
  const T = data.days.length, C = data.cells.length, f = clamp((d - data.days[0]) / 8, 0, T - 1.001), k = f | 0; if (s === GUEST) return lerp(All.now.map[k * C + c], All.now.map[(k + 1) * C + c], f - k);
  const q = (t) => data.expect[(s * T + t) * C + c];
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
uniform sampler2D uBase,uField,uPenT,uF0,uF1,uF2,uF3,uF4,uF5;uniform vec3 uTile[6];uniform float uFine,uAtlas,uDay,uDive,uNight,uS,uFollow,uFar,uSnow,uDraw;uniform vec2 uAt;uniform vec3 uPig;varying vec3 vW;${NOISE}
float hatch(vec2 p,float px){float per=px*7.,l=log2(per),f=fract(l),a=exp2(floor(l)),b=a*2.;
 float w=vn(p/a*.35)*.5;float u=p.x*.8+p.y*.6;
 float la=abs(fract(u/a+w*.3)-.5)*a,lb=abs(fract(u/b+w*.3)-.5)*b;
 return mix(1.-smoothstep(px*.35,px*1.1,la),1.-smoothstep(px*.35,px*1.1,lb),smoothstep(.55,.95,f));}
// one sheet of the finer drawing, where it lies and once it is here (z)
void sheet(sampler2D t,vec3 at,vec2 q,inout vec3 e){if(at.z<=0.)return;vec2 p=q-at.xy;vec3 f=texture2D(t,vec2(p.x,1.-p.y),-.6).rgb;e=mix(e,f,at.z*step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.));}
void main(){
 vec2 w=vW.xz,uv=w/${MAP.toFixed(1)}+.5;float px=length(fwidth(w))*.7+1e-6;
 float in01=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
 vec4 b=texture2D(uBase,vec2(uv.x,1.-uv.y))*in01;
 if(uFine>0.){float k=smoothstep(.72,1.,b.r);b.r=mix(b.r,k*.92+b.r*.45*(1.-k),uFine);}      // from closer the borders stay as thin as the rest of the pen
 vec3 paper=vec3(.972,.950,.902)+(.5-fbm(w*9.))*.022;vec3 c=paper;
 float n=fbm(w*2.6),n2=fbm(w*9.+4.);
 vec2 wob=(vec2(fbm(w*1.7),fbm(w*1.7+9.))-.5)*.02;
 vec3 F=texture2D(uField,uv+wob).rgb;
 float land=b.g*(1.-b.b);
 // the opening: the pen starts at Lake Michigan and works outwards, water follows, then pencil comes up from the south
 float far=length((w-vec2(1.3,-.2))*vec2(.85,1.))+2.4*(vn(w*.9)-.5);float drawn=1.-smoothstep(-.5,.3,far-uDraw*17.);
 float wet=1.-smoothstep(-.9,.2,far-(uDraw-.16)*17.),pencil=1.-smoothstep(-.8,.2,(7.-w.y)+1.6*(n-.5)-(uDraw-.42)*30.);
 float L=0.,gold=0.,gw=F.b+(n-.5)*.10;float wv=b.b*(1.-smoothstep(6.05,6.55,w.x));vec3 chalk=vec3(0.);
 if(uAtlas>.5){
  // the engraved map (draw/burin/map_eng.py): red = the pen on land, green = the pen on water, blue = crowns, each tree its own shade
  vec3 e=texture2D(uPenT,vec2(uv.x,1.-uv.y),-.6).rgb;
  if(uFine>0.){vec2 q=uv*4.;vec3 g=e;sheet(uF0,uTile[0],q,g);sheet(uF1,uTile[1],q,g);sheet(uF2,uTile[2],q,g);sheet(uF3,uTile[3],q,g);sheet(uF4,uTile[4],q,g);sheet(uF5,uTile[5],q,g);e=mix(e,g,uFine);}
  e*=in01;float tree=smoothstep(.06,.16,e.b)*land,ever=tree*(1.-smoothstep(.33,.45,e.b)),leafy=tree-ever,own=clamp((e.b-.5)*2.,0.,1.);
  float v=F.r*(1.-uFollow)+(n-.5)*.10,here=smoothstep(.06,.62,v),want=mix(.55,F.g,uFollow),bare=uSnow;
  float fall=smoothstep(.02,.30,uPig.r-uPig.g);      // autumn: from the colour of the day
  vec3 pig=uPig*mix(vec3(1.16,1.02,.80),vec3(1.05,1.06,1.0),fall),deep=pig*pig*vec3(.95,.86,.72);
  // lakes: clear near the shore, blue lines that follow it
  c=mix(c,vec3(.80,.875,.93),wet*wv*(.55+.25*n));c=mix(c,vec3(.90,.94,.97),wv*bare*.6);
  // ground colour where they have been photographed
  vec3 g0=mix(vec3(1.),mix(vec3(1.),pig,.50),here);vec3 gt=mix(vec3(1.),mix(pig,mix(mix(pig*vec3(1.08,1.04,.78),deep*1.3,own),(own<.36?vec3(1.02,.80,.28):own<.7?vec3(.86,.36,.16):own<.86?vec3(.72,.20,.14):vec3(.62,.66,.34))/g0,fall*.9),.92),here*leafy);
  gt=mix(gt,mix(vec3(1.),vec3(.44,.56,.46),max(.35+.65*here,bare)),ever);
  vec3 lit=c*g0*mix(vec3(1.),gt,tree*(1.-bare*(1.-ever)));c=mix(c,lit,land*pencil);
  c=mix(c,vec3(.985,.988,.992),land*bare*pencil*(1.-.9*ever));
  // one insect: the pencil shades the country where it is expected
  c=mix(c,c*vec3(.80,.79,.80),land*uFollow*pencil*smoothstep(.04,.9,F.g)*.75*(1.-bare));
  gold=clamp(wash(gw,.47)*.62+wash(gw,.72)*.16,0.,1.)*land*uFollow*(1.-uDive);c=mix(c,c*vec3(.98,.80,.42),gold*(1.-uNight));
  float k1=e.r*pencil*(1.-uDive);vec3 inkc=mix(vec3(.40,.385,.40),mix(vec3(.16,.13,.11),deep*.40,.6),here);inkc=mix(inkc,vec3(.36,.39,.47),bare);
  c=mix(c,inkc,k1*land*mix(mix(.66,.95,here),.18+.62*smoothstep(0.,.8,F.g),uFollow*(1.-bare)));
  c=mix(c,vec3(.20,.35,.50),e.g*wv*wet*(1.-uDive)*mix(.95,.5,bare));
  chalk=mix(vec3(.50,.58,.80),vec3(.98,.78,.42),here*.75)*k1*land*mix(.42+.30*here,.14+.5*F.g,uFollow)+vec3(.34,.48,.78)*e.g*wv*wet*(1.-uDive)*.55;L=here*(.10+.28*leafy);
  if(uDive<1.){vec3 dark=mix(vec3(.105,.135,.25),vec3(.075,.105,.225),wv);dark*=mix(1.,.86,tree)*(1.-.35*k1*land);c=mix(c,(dark-vec3(.02,.03,.07))/vec3(.20,.25,.42),uNight*(1.-uDive));}
 }else{
 // lakes: a cool wash, deeper off the shore
 c=mix(c,vec3(.63,.75,.88),wet*wv*(.34+.34*n+wash(fbm(w*1.3+7.),.5)*.2));
 // pencil: hatching where insects are expected
 float want=mix(.8,F.g,uFollow);
 vec2 hp=w;float ht=hatch(hp,px)*smoothstep(.06,.5,want)+hatch(vec2(w.x,-w.y)*1.02+3.,px)*smoothstep(.55,.9,want)*uFollow;
 float ink=F.r*(1.-uFollow);
 c=mix(c,vec3(.33,.32,.36),pencil*(1.-uDive)*(1.-uSnow)*land*ht*(.5-.36*smoothstep(.2,.8,ink))*(.5+.6*n2)*mix(1.,.3+1.5*F.g,uFollow));
 // ink: washes laid one over another as more of the cast is seen
 float v=ink+(n-.5)*.34+(n2-.5)*.1;vec3 p2=mix(uPig,uPig*uPig,.55);
 L=wash(v,.16)*.26+wash(v,.36)*.24+wash(v,.56)*.26+wash(v,.76)*.3;
 c=mix(c,c*mix(vec3(1.),mix(uPig,p2,clamp(L-.35,0.,1.)),clamp(L*1.35,0.,1.)*pencil),land);
 // a nightly forecast's own doubt: a gold wash over where the front likely stands
 gold=clamp(wash(gw,.47)*.62+wash(gw,.72)*.16,0.,1.)*land*uFollow*(1.-uDive);c=mix(c,c*vec3(.98,.80,.42),gold*(1.-uNight));
 // the pen
 float cold=uSnow*1.7-.45*(w.y+7.)/14.-.12,sn=smoothstep(-.05,.05,cold-n*.75-n2*.3);
 vec3 white=mix(vec3(.985,.985,.99),vec3(.80,.86,.95),clamp(wash(fbm(w*3.3+30.),.56)*.4+wash(fbm(w*8.+3.),.62)*.22,0.,1.));
 sn*=pencil;c=mix(c,white,land*sn*.92);c=mix(c,vec3(.90,.94,.98),wv*uSnow*.5*step(.55,n));
 }
 c=mix(c,vec3(.13,.12,.15),b.r*.9*drawn*(1.-.82*uDive));
 // the meadow's own ground takes over close in
 vec2 m=(w-uAt)/uS;float r=length(m*vec2(1.,.8));
 float g=fbm(m*vec2(.5,1.1)+3.)+.22*fbm(m*2.3);vec3 gr=paper;vec3 gg=mix(uPig,vec3(.62,.74,.42),.35);
 gr=mix(gr,gr*mix(vec3(1.),gg,.75),clamp((wash(g,.53)*.42+wash(g,.63)*.36+wash(g,.76)*.34)*(1.-.55*smoothstep(.1,1.1,m.y)),0.,1.));
 float ms=smoothstep(-.04,.04,uSnow*1.25-g*.72-.18);vec3 mw=mix(vec3(.985,.985,.985),vec3(.74,.82,.94),clamp(wash(fbm(m*vec2(.6,1.7)+9.),.5)*.34+wash(fbm(m*vec2(1.1,2.6)),.62)*.3,0.,1.));gr=mix(gr,mw,ms*.96);
 c=mix(c,gr,uDive*(1.-smoothstep(7.,26.,r+g*6.)));
 float haze=smoothstep(uFar*.25,uFar,length(w-uAt))*uDive;c=mix(c,vec3(.965,.945,.905),haze);
 c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07),uNight);c+=chalk*uNight*(1.-uDive);c+=vec3(.40,.25,-.08)*gold*uNight;c+=vec3(.62,.44,.17)*clamp(L,0.,1.)*land*pencil*(1.-uSnow)*uNight*(1.-uDive)*.62;c=mix(c,vec3(.70,.76,.92),b.r*.62*drawn*uNight*(1.-uDive));
 gl_FragColor=vec4(c,1.);}`;
const SKY_FS = `
uniform float uT,uNight,uAsp,uUp,uSeed,uSnow,uLow;varying vec2 vU;${NOISE}
void main(){vec2 p=vec2(vU.x*uAsp,vU.y);vec3 c=vec3(.972,.950,.902)+(.5-fbm(p*60.))*.02;
 float d=fbm(p*1.5+vec2(uT*.006+uSeed,2.+uSeed*.7));float v=d*.9+(vU.y-.86)*1.05+.16*abs(vU.x-.42)+.1*sin(uSeed*3.);
 vec3 blue=mix(vec3(.60,.74,1.),vec3(.74,.80,.90),uSnow);float gr=.8+.35*fbm(p*14.);float L=(wash(v,.46)*.2+wash(v,.55)*.34+wash(v,.7)*.34)*gr;
 c=mix(c,c*blue,clamp(L,0.,1.));
 float warm=1.-smoothstep(0.,.5,distance(p,vec2(uAsp*.82,.73)));c=mix(c,c*mix(vec3(1.02,.96,.83),vec3(1.03,.88,.72),uLow),warm*.6);
 float dusk=4.*uNight*(1.-uNight),lo=1.-smoothstep(.46,.98,vU.y+.12*(d-.5));
 vec3 nt=mix(vec3(.23,.27,.44),vec3(.10,.13,.27),vU.y);nt=mix(nt,nt*vec3(.72,.76,.92),clamp(L*.9,0.,1.))+(.5-fbm(p*50.))*.02;
 vec2 g=p*26.,id=floor(g);float s=h21(id);float st=smoothstep(.10,.0,length(fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6))*step(.93,s)*smoothstep(.42,.7,vU.y);
 nt+=st*(.55+.35*sin(uT*2.+s*90.));float glow=1.-smoothstep(0.,.42,distance(p,vec2(uAsp*.82,.73)));nt+=glow*vec3(.14,.14,.13);
 vec3 day=mix(c,nt,uNight);vec3 fire=mix(vec3(1.,.66,.42),vec3(.80,.52,.68),smoothstep(.5,.86,vU.y+.2*(d-.5)));
 day=mix(day,mix(day,fire,.8)*(1.-.25*uNight),dusk*(.25+.75*lo)*(.6+.8*clamp(L*1.6,0.,1.)));
 day=mix(vec3(.965,.945,.905)*mix(vec3(1.),vec3(.23,.27,.44),uNight),day,uUp);gl_FragColor=vec4(day,1.);}`;
const PASS_VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,.9999,1.);}';
const INK_VS = 'uniform float uSway,uT,uRise;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.y*=uRise;p.x+=uSway*sin(uT*.9+modelMatrix[3].x*90.)*p.y*p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
const INK_FS = `
uniform sampler2D uPen,uInkT;uniform float uInk,uSeed,uNight,uA,uGlow,uChalk,uFoot;varying vec2 vU;${NOISE}
float tuft(float x,float n){float i=floor(x*n),f=abs(fract(x*n)-.5)*2.;return (.25+.75*h21(vec2(i,uSeed)))*max(0.,1.-f);}      // grass blades standing in front of a plant's foot
void main(){vec4 k=texture2D(uInkT,vU),p=texture2D(uPen,vU);
 p.rgb=mix(p.rgb,vec3(.86,.89,.97)*p.a,uNight);p.rgb=mix(p.rgb,vec3(.93,.90,.83)*p.a,uChalk*(1.-uNight));      // on dark ground the pencil is a white one

 k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);
 float n=fbm(vU*5.+uSeed),m=smoothstep(n-.09,n+.09,uInk*1.25-.12);
 vec4 c=mix(p,k,m);float rim=m*(1.-m)*4.;c.rgb*=1.-.25*rim;
 if(uFoot>0.&&vU.y<.12)c*=smoothstep(0.,.008,vU.y-.02-uFoot*max(max(tuft(vU.x+vU.y*.12,26.),tuft(vU.x-vU.y*.18+.37,33.)),.6*tuft(vU.x+.71,51.)));
 gl_FragColor=c*uA;}`;

// ------------------------------------------------------------------------------------------------ the scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .008, 120);
const U = { uDay: { value: 0 }, uNight: { value: 0 }, uT: { value: 0 }, uDive: { value: 0 }, uAt: { value: new THREE.Vector2() }, uS: { value: S }, uFollow: { value: 0 }, uFar: { value: 9 }, uPig: { value: new THREE.Color() }, uAsp: { value: 1 }, uUp: { value: 0 }, uSeed: { value: 0 }, uSnow: { value: 0 }, uLow: { value: 0 }, uDraw: { value: 1 }, uLeafy: { value: 0 }, uLeafC: { value: new THREE.Color() }, uRise: { value: 0 } };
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
/**
 * The engraved land and lakes (made by draw/burin/map_eng.py from real land cover and heights). Until it is here, or without a signal, the plain washes show.
 * Seen from closer, the pen would grow thick. So there is a second drawing with twice as many lines, cut in 4 x 4 sheets: near() lays out the ones
 * in view, at most six, and forgets the farthest.
 */
const Atlas = {
  is: { value: 0 }, tex: new THREE.Texture(), sheets: { uFine: { value: 0 }, uTile: { value: [...Array(6)].map(() => new THREE.Vector3(9, 9, 0)) } }, on: [], blank: /^(03|30)$/,
  fetch(src, then) { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.format = THREE.RGBFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; then(t); dirty = true; }; i.src = src; },
  open(u) { this.u = u; if (/[?&]map=old/.test(location.search)) return; this.fetch('view/map.webp', (t) => { t.anisotropy = 4; u.uPenT.value = t; this.is.value = 1; }); },
  /** Each frame: x, z = middle of the view, w, h = half its size, all in map units. */
  near(x, z, w, h, dt) {
    const want = this.is.value ? 1 - ease(.36, .5, R / Rfit) : 0; this.sheets.uFine.value = want; if (!want) return;
    const c = (v) => (v / MAP + .5) * 4, list = []; for (let i = Math.floor(c(x - w)); i <= c(x + w); i++) for (let j = Math.floor(c(z - h)); j <= c(z + h); j++) if (i >= 0 && j >= 0 && i < 4 && j < 4 && !this.blank.test('' + i + j)) list.push([Math.hypot(i + .5 - c(x), j + .5 - c(z)), i, j]);
    list.sort((a, b) => a[0] - b[0]); const keep = new Set(list.slice(0, 6).map(([, i, j]) => '' + i + j)), at = this.sheets.uTile.value;
    for (const k of keep) if (!this.on.some((o) => o?.k === k)) {
      let n = [0, 1, 2, 3, 4, 5].find((n) => !this.on[n]); if (n === undefined) n = this.on.findIndex((o) => !keep.has(o.k)); const o = this.on[n] = { k }; at[n].z = 0;
      this.fetch(`view/map${k}.webp`, (t) => { if (this.on[n] !== o) return t.dispose(); this.u['uF' + n].value?.dispose(); this.u['uF' + n].value = t; at[n].set(+k[0], +k[1], 0); o.here = true; });
    }
    this.on.forEach((o, n) => { if (o.here && at[n].z < 1) { at[n].z = Math.min(1, at[n].z + dt * 2.5); dirty = true; } });
  },
};
for (let n = 0; n < 6; n++) Atlas.sheets['uF' + n] = { value: null };
/** Every photo of the year on show, as points. */
function dropsOf() {
  const pos = new Float32Array(data.n * 3), col = new Float32Array(data.n * 3), inf = new Float32Array(data.n * 2), cols = CAST.map((s, k) => { const c = new THREE.Color(mix('#dd7433', k % 2 ? '#b9502a' : '#e9a04a', (k * .37) % .5)); return [c.r, c.g, c.b]; });
  for (let k = 0; k < data.n; k++) { pos[3 * k] = data.px[k]; pos[3 * k + 2] = data.pz[k]; col.set(cols[data.sp[k]], 3 * k); inf[2 * k] = data.doy[k] + (k * .618) % 1; inf[2 * k + 1] = data.sp[k] + (CAST[data.sp[k]].n ? .25 : 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('inf', new THREE.BufferAttribute(inf, 2));
  return g;
}
function build() {
  near = []; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const x = ((i + .5) / FN - .5) * MAP, z = ((j + .5) / FN - .5) * MAP; const l = data.cells.map(([cx, cz], k) => [(cx - x) ** 2 + (cz - z) ** 2, k]).sort((a, b) => a[0] - b[0]).slice(0, 5); if (l[0][0] > .5) { near.push(null); continue; } const w = l.map(([d]) => 1 / (d + .012)), t = w.reduce((a, b) => a + b); near.push(l.map(([, k], n) => [k, w[n] / t])); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...deriv, uniforms: { ...U, uBase: { value: basemap() }, uPenT: { value: Atlas.tex }, uAtlas: Atlas.is, ...Atlas.sheets, uField: { value: fieldTex } }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: GROUND_FS, depthWrite: false, depthTest: false }));
  Atlas.open(ground.material.uniforms); ground.renderOrder = -9;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...deriv, uniforms: U, vertexShader: PASS_VS, fragmentShader: SKY_FS, depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -10;
  // every photo: a drop of its insect's own colour that lands, spreads and dries over three weeks
  const g = dropsOf();
  const drops = new THREE.Points(g, new THREE.ShaderMaterial({ ...deriv, transparent: true, depthTest: false, depthWrite: false, uniforms: { uDay: U.uDay, uNight: U.uNight, uAtlas: Atlas.is, uPx: { value: 1 }, uOnly: { value: -1 }, uA: { value: 1 } },
    vertexShader: `attribute vec3 col;attribute vec2 inf;uniform float uDay,uPx,uOnly,uAtlas;varying vec3 vC;varying float vA,vS;void main(){float age=uDay-inf.x;bool on=age>=0.&&age<21.&&(uOnly<-1.5?fract(inf.y)>.1:uOnly<-.5||abs(inf.y-uOnly)<.5);
      vC=col;vS=fract(inf.x*7.31+inf.y*.13);vA=on?(1.-smoothstep(5.,21.,age))*.55:0.;float pop=1.+1.3*exp(-age*1.6);
      gl_Position=on?projectionMatrix*modelViewMatrix*vec4(position,1.):vec4(9.,9.,9.,1.);gl_PointSize=on?uPx*(.65+vS*.8)*pop*(uOnly<-.5?1.-.42*uAtlas:1.7):0.;}`,
    fragmentShader: `uniform float uA,uNight;varying vec3 vC;varying float vA,vS;void main(){vec2 p=gl_PointCoord-.5;float a=atan(p.y,p.x),r=length(p)*2.*(1.+.13*sin(a*3.+vS*40.)+.07*sin(a*5.+vS*90.));if(r>1.)discard;float e=smoothstep(.62,.95,r);gl_FragColor=vec4(mix(vC,vec3(1.,.88,.58),uNight*.72)*(1.-.24*e),vA*uA*(.62+.38*e)*(1.-smoothstep(.93,1.,r)));}` }));
  drops.frustumCulled = false; drops.renderOrder = -8; world.add(sky, ground, drops); Object.assign(world, { ground, sky, drops }); outdoors();
}
/** The night map's ink: of the dozen likeliest night insects at each spot, how many were photographed within about 25 miles in three weeks. */
let lit; function nightShift(v) {
  const C = data.cells.length, W = 62, N = CAST.map((c, s) => (c.n ? s : -1)).filter((s) => s >= 0);
  if (!lit) {
    const raw = N.map(() => new Uint8Array(W * C)), of = new Map(N.map((s, k) => [s, k])), by = data.cells.map(([x, z]) => data.cells.map((q, k) => [Math.hypot(q[0] - x, q[1] - z), k]).filter((q) => q[0] < .4).map((q) => q[1]));
    for (let k = 0; k < data.n; k++) { const q = of.get(data.sp[k]); if (q !== undefined) { const [c, d] = cellAt(data.px[k], data.pz[k]); if (d < .5) raw[q][(data.doy[k] / 7 | 0) * C + c] = 1; } }
    lit = raw.map((a) => { const o = new Uint8Array(W * C); for (let w = 0; w < W; w++) for (let c = 0; c < C; c++) if (a[w * C + c]) for (let u = w; u < Math.min(W, w + 3); u++) for (const m of by[c]) o[u * C + m] = 1; return o; });
  }
  const w = Math.min(W - 1, day / 7 | 0); for (let c = 0; c < C; c++) { const l = N.map((s, k) => [share(s, c, day), k]).filter((o) => o[0] > 1 / 4000).sort((a, b) => b[0] - a[0]).slice(0, 12); v[c] = l.length > 2 ? 255 * l.filter(([, k]) => lit[k][w * C + c]).length / l.length : 0; }
}
/** The colour of the land on a day. */
const pigOf = (d, stops = [[60, '#c9c08a'], [105, '#b6cf7c'], [150, '#8fc46c'], [205, '#5fa564'], [245, '#9aa94e'], [285, '#d59a45'], [332, '#b98a62'], [352, '#c4b28e'], [424, '#c4b28e']]) => { let q = 0; while (q < stops.length - 2 && d > stops[q + 1][0]) q++; return mix(stops[q][1], stops[q + 1][1], clamp((d - stops[q][0]) / (stops[q + 1][0] - stops[q][0]))); };
function paint() {                                                        // the washes for this day
  const T = data.days.length, C = data.cells.length, f = clamp((day - data.days[0]) / 8, 0, T - 1.001), k = f | 0, t = f - k, v = new Float32Array(C), e = new Float32Array(C);
  const dark = nightTo > .5; world.drops.material.uniforms.uOnly.value = onMap() >= 0 ? onMap() : dark ? -2 : -1;
  if (dark) nightShift(v); else for (let c = 0; c < C; c++) v[c] = lerp(data.seen[k * C + c], data.seen[(k + 1) * C + c], t);
  if (onMap() >= 0) { const top = onMap() === GUEST ? 1 : data.top[onMap()]; for (let c = 0; c < C; c++) e[c] = 255 * clamp((share(onMap(), c, day) / top) ** .8); } if (All.cloud) All.cloud.visible = onMap() === GUEST && YEAR === THIS;
  const gone = 1 - ease(330, 348, day); for (let c = 0; c < C; c++) v[c] *= gone;
  const p = Live.part(onMap()), g = new Float32Array(C); if (p) for (let c = 0; c < C; c++) if (p.lo[c] && p.hi[c]) g[c] = 255 * clamp(.5 + Math.min(day - p.lo[c][0], p.hi[c][0] - day) / 14);     // how sure: where the front likely stands today
  near.forEach((l, i) => { let a = 0, b = 0, q = 0; if (l) for (const [c, w] of l) { a += v[c] * w; b += e[c] * w; q += g[c] * w; } field[4 * i] = a; field[4 * i + 1] = b; field[4 * i + 2] = q; });
  fieldTex.needsUpdate = true;
  U.uSnow.value = snowOn(day); U.uLow.value = ease(230, 330, day) * .9 + (1 - ease(60, 130, day)) * .6; leafage();
  U.uPig.value.set(pigOf(day));
}

// ------------------------------------------------------------------------------------------------ drawings as textures
const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.premultiplyAlpha = true; t.anisotropy = 4; return t; };
const art = new Map();
/** The preview's host takes 512 files at most, so draw/bundle.py joins pictures end to end for it: `of` says in which file each one is,
 *  where it starts and how long it is. Empty everywhere else. */
const Packs = {
  of: {}, held: new Map(),
  async image(src) {
    const [f, at, n] = this.of[src]; if (!this.held.has(f)) { const p = fetch(`packs/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }); this.held.set(f, p); p.catch(() => this.held.delete(f)); if (this.held.size > 12) this.held.delete(this.held.keys().next().value); }
    return createImageBitmap(new Blob([(await this.held.get(f)).slice(at, at + n)], { type: 'image/webp' }));
  },
};
/** Drawings engraved from museum specimens (made by draw/, see its README). Each is one picture: ink above, pencil below as grey on
 *  black; the body on the left, its right wing beside it. Fetched when an insect first needs it; without a signal the pen kit draws it. */
const Drawn = {
  of: {}, busy: new Map(), lost: new Set(),
  async open() { try { const j = await (await fetch('drawn/draw.json')).json(); Packs.of = j.packs || {}; this.small = await this.image('drawn/small.webp'); this.rows = j.rows; this.of = j.of; } catch { this.of = {}; } },
  image: (src) => Packs.of[src] ? Packs.image(src) : new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; }),
  has(s) { return !!this.of[CAST[s].i] && !this.lost.has(s); },
  fetch(s) {
    if (!this.busy.has(s)) this.busy.set(s, this.image(`drawn/${CAST[s].i}.webp`).then((im) => { if (!art.has(s)) art.set(s, this.split(im, this.of[CAST[s].i])); }, () => { this.lost.add(s); }).finally(() => this.busy.delete(s)));
    return this.busy.get(s);
  },
  split(im, [H, at]) {
    const cut = (x, y, w, h, pencil) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: pencil }); g.drawImage(im, x, y, w, h, 0, 0, w, h);
      if (pencil) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let k = 0; k < p.length; k += 4) { p[k + 3] = p[k]; p[k] = 68; p[k + 1] = 65; p[k + 2] = 70; } g.putImageData(d, 0, 0); } return tex(c); };
    return [0, 1].map((k) => at[k] && { box: { x: at[k][4], y: at[k][5], w: at[k][6], h: at[k][7] }, ink: cut(at[k][0], at[k][1], at[k][2], at[k][3], false), pen: cut(at[k][0], at[k][1] + H, at[k][2], at[k][3], true) });
  },
  thumb(c, s, own) { const n = this.of[CAST[s].i][2]; c.getContext('2d').drawImage(this.small, n % 10 * 112, (Math.floor(n / 10) + (own ? 0 : this.rows)) * 112, 112, 112, 0, 0, c.width, c.height); },
  async proof(s) { this.credits ||= await (await fetch('drawn/credits.json')).json(); return this.credits[CAST[s].i]; },
};
/** The young stages and winter beds, drawn from photos of living ones (made by draw/young.py). `get` gives textures, null while the
 *  picture is on its way, or what `pen` draws when there is none or no signal. Only a year's worth is kept on the graphics chip. */
const Young = {
  of: {}, busy: new Set(), lost: new Set(), held: new Map(),
  async open() {
    const [a, b] = await Promise.all(['young/young.json', 'beds/beds.json'].map((f) => fetch(f).then((r) => (r.ok ? r.json() : null)).catch(() => null))); this.of = a || {}; Beds.d = b;
    if (b) for (const i in b.of) { const [, , , , , , , w, h, H] = b.of[i]; this.of[`${i}-bed`] = [H, [-w / 2, -h / 2, w, h]]; }                      // a sleeper without its surroundings (beds.js)
  },
  id: (s, stage) => `${CAST[s].i}-${stage}`,
  get(s, stage, pen) {
    const id = this.id(s, stage), had = this.held.get(id); if (had) { this.held.delete(id); this.held.set(id, had); return had; }
    const at = !this.lost.has(id) && this.of[id]; if (!at) { const a = pen(true), b = pen(false); return this.keep(id, { box: a.box, ink: tex(a.canvas), pen: tex(b.canvas) }); }
    if (!this.busy.has(id)) { this.busy.add(id); Drawn.image(`${stage === 'bed' ? 'beds' : 'young'}/${id}.webp`).then((im) => { const [H, b] = at; this.keep(id, Drawn.split(im, [H, [[0, 0, im.width, H, ...b]]])[0]); }, () => this.lost.add(id)).finally(() => { this.busy.delete(id); dirty = true; }); }
    return null;
  },
  keep(id, a) { this.held.set(id, a); for (const [old, t] of this.held) { if (this.held.size <= 20) break; if (t.used) continue; t.ink.dispose(); t.pen.dispose(); this.held.delete(old); } return a; },
  async proof(s, stage) { this.credits ||= await (await fetch('young/credits.json')).json(); return { young: this.credits[this.id(s, stage)] }; },
};
/** An insect's drawing as textures, or null while its picture is still on the way. */
function artOf(s) { if (!art.has(s) && Drawn.has(s)) { Drawn.fetch(s); return null; } if (!art.has(s)) { const a = drawInsect(CAST[s], true), b = drawInsect(CAST[s], false); art.set(s, ['body', 'wing'].map((k) => a[k] && { box: a[k].box, ink: tex(a[k].canvas), pen: tex(b[k].canvas) })); } return art.get(s); }
const inkMat = (inkT, pen, seed) => new THREE.ShaderMaterial({ uniforms: { uInkT: { value: inkT }, uPen: { value: pen }, uInk: { value: 0 }, uSeed: { value: seed }, uNight: U.uNight, uChalk: { value: 0 }, uA: { value: 1 }, uGlow: { value: 0 }, uSway: { value: 0 }, uFoot: { value: 0 }, uT: U.uT, uRise: { value: 1 } }, vertexShader: INK_VS, fragmentShader: INK_FS, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
const quad = (b) => { const g = new THREE.PlaneGeometry(b.w, b.h); g.translate(b.x + b.w / 2, b.y + b.h / 2, 0); return g; };
const plantArt = new Map();
/** One of a kind's three pictures (made by draw/burin/plants/plants.py), or null while it is on its way. Without a signal the pen kit draws it (plants.js). */
function plantOf(kind, n) {
  const key = kind + n; if (plantArt.has(key)) return plantArt.get(key); plantArt.set(key, null); const set = (box, im) => { plantArt.set(key, { box, tex: tex(im) }); dirty = true; };
  Drawn.image(`plants/${key}.webp`).then((im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); set({ x: -.42, y: -.02, w: .84, h: 1.06 }, c); }, () => { const p = drawPlant(kind, 31 * n + kind.length * 7 + 1); set(p.box, p.canvas); });
  return null;
}

class Insect {
  constructor(s, slot, home = patch) {
    this.home = home; this.s = s; this.sp = CAST[s]; this.slot = slot; this.seed = (s * .618) % 1 * 40; this.ink = 0; this.life = 0; this.gone = false; this.make(s);
    home.add(this.root); this.p = new THREE.Vector3();
  }
  make(s) {
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ';
    this.mats = []; this.fill();
    this.len = (this.sp.k === 'fly' ? innerWidth < innerHeight ? .2 : .235 : .215) * (this.sp.k === 'mantis' ? .82 : 1) * (Math.min(innerWidth, innerHeight * .56) < 385 ? .94 : 1) * (Math.min(this.sp.mm, 98) / 130) ** .27; // small ones are drawn larger than life
    this.face = (this.seed % 1 - .5) * 1.1;
    this.beat = this.sp.k === 'fly' ? (this.sp.mm > 60 ? 3.1 : 5.2) : 0;
  }
  /** Puts the drawing on, once it is here. Until then the insect has not arrived (its life stays at 0). */
  fill() {
    const a = artOf(this.s); if (!a) return; const [body, wing] = a, mk = (a) => new THREE.Mesh(quad(a.box), inkMat(a.ink, a.pen, this.seed));
    const add = (a) => { const m = mk(a); this.mats.push(m.material); return m; };
    if (wing) { this.R = add(wing); this.L = add(wing); this.L.scale.x = -1; this.root.add(this.R, this.L); }
    this.B = add(body); this.root.add(this.B); if (this.sp.k === 'cicada') this.root.children.reverse();
    this.root.children.forEach((m, k) => { m.renderOrder = 20 + this.s * 4 + k; });
  }
  step(dt, t, on, focusMe) {
    const near = 1 - Math.exp(-dt * 4); for (const k of [0, 1]) this.at[k] += (this.slot.p[k] - this.at[k]) * near;
    if (!this.mats.length) this.fill(); this.life = this.mats.length || this.gone ? clamp(this.life + (this.gone ? -dt * 1.6 : dt * 1.1)) : 0; this.ink += (on - this.ink) * (1 - Math.exp(-dt * 2.2));
    const a = ease(0, 1, this.life) * (this.air ?? U.uRise.value), [sx, sy] = this.at, w = this.slot.fly ? 1 : 0, k = focusMe ? .12 : 1, q = this.seed;
    const leave = this.gone ? (1 - this.life) ** 2 : (1 - ease(0, 1, this.life)) ** 2, side = this.side || (sx > 0 ? 1 : -1), still = calm ? 0 : 1;
    const wx = (Math.sin(t * .53 + q) * .014 + Math.sin(t * 1.31 + q * 2) * .006) * w * k * still, wy = (Math.sin(t * .71 + q * 3) * .014 + Math.sin(t * 1.9 + q) * .006) * w * k * still;
    this.p.set(sx + wx + leave * side * (this.side ? .8 : w * .9), sy + wy + (this.side ? 0 : leave * w * .6), .02 * (this.s % 9));
    this.root.position.copy(this.p); this.root.scale.setScalar(this.len * (w ? 1 : lerp(.3, 1, ease(0, 1, this.life))));
    if (this.sp.k === 'fly' && this.R) {
      const cyc = t * this.beat + q, glide = ease(.25, .75, .5 + .5 * Math.sin(t * .37 + q * 5)), amp = still * (focusMe ? .35 : lerp(1, .22, glide)), up = 1 - (this.flat = lerp(this.flat || 0, this.lying ? 1 : 0, 1 - Math.exp(-dt * (this.lying ? 18 : 5)))), fl = (.24 + amp * (.42 + .5 * Math.sin(cyc * 2.2))) * up;   // lying: wings spread flat, the pose in which it and its 3D body are one picture
      this.R.rotation.y = -fl; this.L.rotation.y = fl; this.root.rotation.set(focusMe ? -.18 * up : -.42 - .1 * Math.sin(cyc * 2.2), 0, focusMe ? 0 : this.face + Math.sin(t * .5 + q) * .16 * k);
      this.root.position.y += (focusMe ? .003 : .012) * Math.sin(cyc * 2.2 + 2.6) * amp;
    } else if (this.R) {
      const buzz = /dragon|damsel|cicada/.test(this.sp.k) ? .07 : .22; if (this.sp.k !== 'cicada') { const f = still * buzz * Math.sin(t * 31 + q); this.R.rotation.y = -.1 - f; this.L.rotation.y = .1 + f; }
      this.root.rotation.set(-.25, 0, focusMe ? 0 : this.face * (w ? 1 : .5) + Math.sin(t * .7 + q) * .08 * w);
    } else this.root.rotation.set(0, 0, focusMe ? 0 : this.sp.k === 'mantis' ? this.face * .2 : this.face * .7 + Math.sin(t * .4 + q) * .02);
    this.mats.forEach((m) => { m.uniforms.uInk.value = this.ink; m.uniforms.uA.value = a * (close && !focusMe ? 0 : 1) * (this.sp.glow && night > .5 ? .75 + .25 * Math.sin(t * 2 + q) : 1); });
  }
  free() { this.home.remove(this.root); this.root.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.label?.remove(); }
}

/** In winter each insect is where it really spends the cold: an egg on a twig, a pupa in the soil, an adult behind bark (winter.js). */
class Hide extends Insect {
  make() { this.root = new THREE.Group(); this.mats = []; this.len = .28; this.reach = .19; this.fill(); }
  fill() {
    const w = WINTER[this.sp.name], own = this.home !== patch, a = Young.get(this.s, 'winter', (ink) => drawHide(w.art || w.as, this.s * 7 + 3, ink, this.sp.name)); if (!a) return;
    const m = new THREE.Mesh(quad(a.box), inkMat(a.ink, a.pen, this.seed)); m.renderOrder = 20 + this.s * 4; this.mats = [m.material]; this.root.add(m); this.pic = a; if (own) m.scale.setScalar(1.12 / Math.max(a.box.w, a.box.h)); a.used = (a.used || 0) + 1;
  }
  free() { if (this.pic) this.pic.used--; super.free(); }
  step(dt, t, on, focusMe) {
    const near = 1 - Math.exp(-dt * 4); for (const k of [0, 1]) this.at[k] += (this.slot.p[k] - this.at[k]) * near;
    if (!this.mats.length) this.fill(); this.life = this.mats.length || this.gone ? clamp(this.life + (this.gone ? -dt * 1.6 : dt * 1.1)) : 0; this.ink += (on - this.ink) * (1 - Math.exp(-dt * 2.2)); const a = ease(0, 1, this.life), out = this.gone ? (1 - this.life) ** 2 : (1 - a) ** 2;
    this.p.set(this.at[0] + (this.side ? out * this.side * .8 : 0), this.at[1], .02 * (this.s % 9)); this.root.position.copy(this.p); this.root.scale.setScalar(this.len * lerp(.6, 1, a)); this.root.rotation.z = calm ? 0 : Math.sin(t * .6 + this.seed) * .012;
    this.mats.forEach((m) => { m.uniforms.uInk.value = this.ink; m.uniforms.uA.value = a * (this.air ?? U.uRise.value) * (close && !focusMe ? 0 : 1); });
  }
}

/** One animal's year (life.js): while an insect is open, the season line takes it through egg, young, pupa, adult and winter bed. The
 *  meadow's own drawing stands for 'adult' (or 'winter'); every other stage is a picture laid over it that fades in as it fades out. */
const shown = [];
/** Its stage today. The insect you opened stays as you found it until you move the season; from then on it lives its own year. */
const lived = (b) => { if (!b || !LIFE[b.sp.name]) return null; if (!live.on && Math.abs(day - live.from) > 1) live.on = true; if (!live.on) return null; const e = lifeAt(b.sp.name, day); return e.stage === 'winter' && snowOn(day) < .3 && BARE[b.sp.name] ? { ...e, stage: BARE[b.sp.name] } : e; };
/** The young stage or winter bed on show for it, or '' when it is the grown insect. */
const stageOf = (b) => { const e = lived(b), base = b instanceof Hide ? 'winter' : ''; return !e ? base : e.stage === 'adult' || e.stage === 'away' ? '' : e.stage; };
const BARE = { 'Black Swallowtail': 'pupabrown', 'Tiger Swallowtail': 'pupa', 'Cabbage White': 'pupa' };              // the winter bed once the snow has gone
function live(dt) {
  const e = lived(close), b = close, base = b instanceof Hide ? 'winter' : 'adult', key = !e || e.stage === base || e.stage === 'away' || e.stage === 'adult' ? '' : e.stage;
  if (b && (live.b !== b.s || live.key !== key)) { live.b = b.s; live.key = key; live.due = !!key; dirty = true; }
  if (b && live.due) {                                                                                        // the old picture stays until the new one is here
    const w = WINTER[b.sp.name], t = Young.get(b.s, key, (ink) => (key === 'winter' ? drawHide(w.art || w.as, b.s * 7 + 3, ink, b.sp.name) : drawStage(b.sp.name, key, ink)));
    if (t) { live.due = false; shown.forEach((o) => { o.going = true; }); const m = new THREE.Mesh(quad(t.box), inkMat(t.ink, t.pen, b.seed)); m.renderOrder = 900; patch.add(m); t.used = (t.used || 0) + 1; shown.push({ m, t, a: 0, b }); }
  } else if (b && !key) shown.forEach((o) => { o.going = true; });
  if (!b) { live.b = -1; live.key = ''; shown.forEach((o) => { o.going = true; }); }
  for (let k = shown.length - 1; k >= 0; k--) {
    const o = shown[k]; o.a = clamp(o.a + (o.going ? -dt * 3.2 : dt * 3.2)); if (o.going && !o.a) { o.t.used--; pull(o.m); shown.splice(k, 1); continue; }
    const u = o.m.material.uniforms, q = o.b === b || !b ? o.b : b; o.m.position.copy(q.p); o.m.scale.setScalar((q.reach || q.len) / .5 * lerp(.94, 1, ease(0, 1, o.a)) * .86); u.uA.value = ease(0, 1, o.a) * U.uRise.value; u.uInk.value = yours(q.s) || meadow.seen[q.s].length ? 1 : 0;
  }
  const top = shown.reduce((m, o) => Math.max(m, o.going ? 0 : o.a), 0), under = shown.some((o) => !o.going) ? 1 - top : 1; if (b) b.mats.forEach((m) => { m.uniforms.uA.value *= e && e.stage === 'away' ? .5 : under; }); document.body.classList.toggle('young', !!key);
}

// ------------------------------------------------------------------------------------------------ out of doors
const outside = {};
/** A far line of oaks and hedge, and what drifts in the air: snow, leaves, milkweed floss, fireflies. */
function outdoors() {
  const w = 2048, h = 170, c = document.createElement('canvas'), g = c.getContext('2d'), q = rng(77); c.width = w; c.height = h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  // red: trunks and twigs; green: leaves, denser towards each crown's middle; blue: the crown's pen line
  let x = -20; while (x < w + 20) {
    const oak = q() < .5, H = (oak ? 78 : 34) + q() * (oak ? 62 : 30), W = H * (oak ? .62 : .8), y = h - 4;
    const bough = (px, py, a, l, n) => { const ex = px + Math.cos(a) * l, ey = py - Math.sin(a) * l; g.strokeStyle = `rgba(255,0,0,${.35 + .1 * n})`; g.lineWidth = .6 + n * .75; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + ex) / 2 + (q() - .5) * l * .3, (py + ey) / 2, ex, ey); g.stroke(); if (n) for (let k = 0; k < 3; k++) bough(ex, ey, a + (q() - .5) * 1.7, l * (.55 + q() * .2), n - 1); };
    bough(x, y, Math.PI / 2 + (q() - .5) * .2, H * .36, 3);
    for (let k = 0; k < 15; k++) { const a = q() * 7, m = Math.sqrt(q()), cx = x + Math.cos(a) * W * .42 * m, cy = y - H * .62 + Math.sin(a) * H * .3 * m, r = H * (.12 + q() * .1); g.fillStyle = 'rgba(0,255,0,.34)'; g.beginPath(); g.ellipse(cx, cy, r * 1.2, r, 0, 0, 7); g.fill(); if (cy < y - H * .6 && q() < .8) { g.strokeStyle = 'rgba(0,0,255,.8)'; g.lineWidth = 1.1; g.beginPath(); g.arc(cx, cy, r, 3.5 + q() * .6, 5.4 + q() * .8); g.stroke(); } }
    x += W * (q() < .16 ? 1.9 : .55 + q() * .45);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(76, 32 * h / w), new THREE.ShaderMaterial({ uniforms: { ...U, uTree: { value: t } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform float uRise;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.y*=uRise;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform sampler2D uTree;uniform float uLeafy,uNight,uRise,uSnow,uSeed;uniform vec3 uLeafC;varying vec2 vU;${NOISE}
void main(){vec4 t=texture2D(uTree,vec2(vU.x*2.4+uSeed*.31,vU.y));float n=fbm(vU*vec2(560.,18.)),big=vn(vU*vec2(120.,3.)+uSeed);
 float lf=smoothstep(.0,.16,t.g-(1.-uLeafy)*(.75+.5*n))*step(.01,uLeafy);vec3 lc=mix(uLeafC,uLeafC*vec3(.78,.82,.86),big)*(.92+.2*n);
 float wood=t.r*(1.-.75*lf),pen=t.b*lf;vec3 c=mix(vec3(.40,.35,.35),lc,lf);c=mix(c,vec3(.2,.2,.24),pen*.7);c=mix(c,vec3(.93,.95,.985),(1.-lf)*uSnow*.35);
 float a=clamp(max(lf*.38,wood*.42)+pen*.2,0.,.55)*smoothstep(0.,.05,vU.y);c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07),uNight);gl_FragColor=vec4(c,a*uRise);}` }));
  m.geometry.translate(0, 16 * h / w, 0); m.position.set(0, -.02, -26); m.renderOrder = -6; patch.add(m); outside.trees = m;
  const N = 160, pos = new Float32Array(N * 4 * 3), id = new Float32Array(N * 4 * 3); for (let k = 0; k < N * 4; k++) { id[3 * k] = k / 4 | 0; id[3 * k] = ((k >> 2) + .5) / N; id[3 * k + 1] = k % 4; id[3 * k + 2] = q(); pos[3 * k] = q(); pos[3 * k + 1] = q(); pos[3 * k + 2] = q(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('id', new THREE.BufferAttribute(id, 3));
  // Fireflies are the Big Dipper kind: a yellow flash of half a second, drawn upwards in a J, about every six seconds.
  outside.air = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: U.uT, uNight: U.uNight, uRise: U.uRise, uMuch: { value: new THREE.Vector4() }, uPx: { value: 1 }, uW: { value: 1 }, uLeafC: U.uLeafC },
    vertexShader: `attribute vec3 id;uniform float uT,uPx,uW,uRise;uniform vec4 uMuch;varying float vK,vA,vR;void main(){float k=id.y,s=id.z;vK=k;vec3 p=position;float t=uT;vec3 q;float a=.9,z=1.;
      float much=k<.5?uMuch.x:k<1.5?uMuch.y:k<2.5?uMuch.z:uMuch.w;
      if(k<.5){float f=fract(p.y+t*(.045+.03*s));q=vec3((p.x-.5)*2.*uW+.12*sin(t*.7+s*40.)+.25*f,2.5-2.5*f,-1.6*p.z);z=5.+4.*s;}
      else if(k<1.5){float f=fract(p.y+t*(.05+.04*s));q=vec3((p.x-.5)*2.3*uW+.18*sin(t*1.1+s*40.)+.4*f,2.4-2.5*f,-1.2*p.z);z=9.+5.*s;}
      else if(k<2.5){float f=fract(p.x+t*(.018+.012*s));q=vec3((f-.5)*2.6*uW,.5+1.7*p.y+.12*sin(t*.5+s*30.),-1.*p.z);z=11.+5.*s;a=sin(f*3.14)*.95;}
      else{float P=5.4+1.6*s,ph=t/P+id.x*61.8,c=floor(ph),u=fract(ph)/.13;float j=fract(sin(c*12.9+s*78.)*43758.5);q=vec3((fract(p.x+j)-.5)*2.4*uW,.12+.75*p.y,-2.6*p.z);q.x+=.09*(1.-cos(u*2.6));q.y+=.13*u*u;a=u<1.?sin(u*3.14):0.;z=30.;}
      vA=a*uRise*step(id.x,much);vR=t*(1.+s)+s*40.;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=vA>.003?uPx*z:0.;}`,
    fragmentShader: `uniform vec3 uLeafC;uniform float uNight;varying float vK,vA,vR;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;vec3 c;float a;
      if(vK<.5){a=1.-smoothstep(.6,1.,r);c=mix(vec3(.80,.87,.96),vec3(1.),1.-smoothstep(.2,.8,r));}
      else if(vK<1.5){float s=sin(vR),k=cos(vR);p=mat2(k,-s,s,k)*p;p.y*=1.4+1.6*abs(sin(vR*.6));a=1.-smoothstep(.36,.44,length(p));c=mix(uLeafC,vec3(.25,.18,.12),smoothstep(.27,.40,length(p))*.7+.5*(1.-smoothstep(.0,.03,abs(p.y))));}
      else if(vK<2.5){float g=atan(p.y,p.x);float ray=smoothstep(.55,1.,abs(cos(g*6.+vR*.2)));a=(1.-smoothstep(.75,1.,r))*(ray*.75*step(-.2,p.y)+(1.-smoothstep(.08,.16,length(p+vec2(0.,-.3)))));c=mix(vec3(.62,.58,.54),vec3(.38,.25,.16),1.-smoothstep(.08,.16,length(p+vec2(0.,-.3))));}
      else{a=pow(max(0.,1.-r),2.2)*1.1+(1.-smoothstep(.06,.13,r));c=mix(vec3(.93,.95,.35),vec3(1.,1.,.82),1.-smoothstep(.05,.2,r));}
      gl_FragColor=vec4(mix(c,vK<2.9?c*vec3(.42,.48,.68):c,uNight),clamp(a,0.,1.)*vA);}` }));
  outside.air.frustumCulled = false; outside.air.renderOrder = 6; patch.add(outside.air);
}
/** Leaves on the far oaks by the day: out in early May, russet from mid October, down in November. */
function leafage() {
  const c = [[60, '#b9a184'], [118, '#c9cf74'], [140, '#8fb35e'], [200, '#5f9152'], [262, '#7f9a4e'], [285, '#c98a3c'], [305, '#a85f38'], [330, '#8d6248'], [424, '#8d6248']]; let q = 0; while (q < c.length - 2 && day > c[q + 1][0]) q++;
  U.uLeafC.value.set(mix(c[q][1], c[q + 1][1], clamp((day - c[q][0]) / (c[q + 1][0] - c[q][0])))); U.uLeafy.value = ease(112, 146, day) * (1 - .93 * ease(292, 324, day));
}
function weather() {
  const m = outside.air.material.uniforms, n = calm ? 0 : 1; m.uPx.value = ratio * Math.min(1.25, innerHeight / 844 + .1); m.uW.value = Math.max(1, 1.5 * innerWidth / innerHeight);
  const f = 60 / 160; m.uMuch.value.set(f * n * ease(344, 356, day) * (1 - ease(405, 420, day)), f * n * .5 * ease(278, 296, day) * (1 - ease(318, 332, day)), f * n * .3 * ease(268, 282, day) * (1 - ease(312, 326, day)), n * .8 * ease(152, 176, day) * (1 - ease(200, 222, day)) * ease(.35, .8, night));
}

// ------------------------------------------------------------------------------------------------ the meadow at one place
/** The grid for this screen, worked out in pixels: how many columns and rows fit with room for every wing and name. Flyers get the
 *  sky rows, crawlers the ground rows. One unit of the meadow is U pixels. */
function grid() {
  const w = innerWidth, h = innerHeight, half = 3.35 * Math.tan(FOV * Math.PI / 360), U = h / 2 / half, short = side0(), wide = w > h;
  const least = .4 * U + 16, cols = clamp(Math.floor((Math.min(w, 1180) - 10) / least), 2, 7), cw = Math.min((w - 10) / cols, least * 1.3);
  const top = $('sun').getBoundingClientRect().top + (short || wide ? 6 : 48), ground = h / 2 + EYE * U, room = Math.min(ground - (short ? 74 : .18 * h - 10), h - dockRoom() - (wide ? 8 : h < 700 ? 36 : 84)) - top, fp = .385 * U + 52, cp = .27 * U + 52;
  const [f, c] = [[2, 2], [2, 1], [1, 1]].find(([f, c]) => (!wide || c === 1) && (!short || f === 1) && (f * fp + c * cp) * (h < 700 ? .85 : .92) <= room) || [1, 1], air = clamp(room / (f * fp + c * cp), .7, 1.18), size = Math.min(1, (air * fp - 52) / (fp - 52));
  const rows = []; let y = top + Math.max(0, (room - (f * fp + c * cp) * air) * (wide ? .5 : 0)); for (let k = 0; k < f + c; k++) { const fly = k < f; rows.push({ fly, y: y + (fly ? .195 : .125) * U * Math.min(size * 1.02, 1) + (air > 1 ? (air - 1) * 30 : 0), n: cols, from: 0 }); y += (fly ? fp : cp) * air; }
  const X0 = (c) => (c - (cols - 1) / 2) * cw / U, Y0 = (y) => EYE + (h / 2 - y) / U; document.documentElement.style.setProperty('--cw', `${Math.round(cw - (wide ? 26 : 12))}px`);
  const cells = rows.flatMap((q) => Array.from({ length: q.n }, (_, c) => ({ p: [X0(c + q.from), Y0(q.y)] }))), room4 = (fly) => rows.filter((q) => q.fly === fly).reduce((t, q) => t + q.n, 0);
  return { rows, cells, size, cw: cw / U, name: (.2 * U * size + 54) / U, flyers: room4(true), crawlers: room4(false), X0, Y0, cols };
}
/** Where each of n insects goes: rows as even as they can be, each row centred, always the same distance apart. */
function places(fly, n) {
  const g = meadow.grid, rows = g.rows.filter((q) => q.fly === fly), out = [], count = rows.map(() => 0); let left = Math.min(n, rows.reduce((t, q) => t + q.n, 0));
  while (left) { let b = -1; rows.forEach((q, k) => { if (count[k] < q.n && (b < 0 || count[k] <= count[b])) b = k; }); count[b]++; left--; }
  rows.forEach((q, k) => { const full = q === g.rows[0], mid = full ? q.from + (q.n - 1) / 2 : (g.cols - 1) / 2; for (let c = 0; c < count[k]; c++) out.push([g.X0(mid + c - (count[k] - 1) / 2), g.Y0(q.y)]); });
  return out;
}
/** What a spot is called on the label: near the town it is at, or so many miles from it. */
function placeName(x, z) {
  let town = TOWNS[0], bd = 1e9; for (const t of TOWNS) { const d = Math.hypot(X(t[1]) - x, Z(t[2]) - z); if (d < bd) { bd = d; town = t; } }
  const mi = Math.round(bd * 69 / 5) * 5, dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'], dir = dirs[(Math.round(Math.atan2(z - Z(town[2]), x - X(town[1])) / (Math.PI / 4)) + 8) % 8];
  return mi < 5 ? `near ${town[0]}` : `${mi} mi ${dir} of ${town[0]}`;
}
function land(x, z) {
  const [cell] = cellAt(x, z); leaveMeadow(); at = { x, z }; U.uAt.value.set(x, z); patch.position.set(x, 0, z); patch.scale.setScalar(S);
  const km2 = (data.near_km / 111) ** 2, seen = CAST.map(() => []);
  for (let k = 0; k < data.n; k++) if ((data.px[k] - x) ** 2 + (data.pz[k] - z) ** 2 < km2) seen[data.sp[k]].push(data.doy[k]);
  const peak = CAST.map((_, s) => { let m = 0; for (const d of data.days) m = Math.max(m, share(s, cell, d)); return m; });
  meadow = { cell, seen, peak, all: seen.flat().sort((a, b) => a - b), place: placeName(x, z), grid: grid(), leaf: 0, F: [], C: [], insects: [], plants: [], grown: '', page: pageAt(x, z) }; U.uSeed.value = ((x * 7.3 + z * 11.7) % 6 + 6) % 6;
  gather(true); grow();
}
const group = (s) => { const c = CAST[s]; return c.k === 'damsel' ? 'dragon' : c.k === 'beetle' ? c.b : c.k === 'fly' ? c.body || c.w : c.k; };
const lately = (s) => { const l = meadow.seen[s]; let n = 0; for (const d of l) if (d <= day && d > day - data.lately) n++; return n; };
/** The notebook page (about 10 miles across) under a spot: insects nobody has recorded on it, with the chance that somebody does. */
function pageAt(x, z) {
  let p = null, bd = 1e9; for (const q of data.pages.pages) { const d = (X(q[1]) - x) ** 2 + (Z(q[0]) - z) ** 2; if (d < bd) { bd = d; p = q; } }
  const list = (l) => { const o = []; for (let k = 0; k < l.length; k += 2) { const [name, latin, taxon, s] = data.pages.species[l[k]]; o.push({ name: s >= 0 ? CAST[s].name : name, latin, taxon, s, chance: l[k + 1] / 100 }); } return o; };
  const near = bd < .03 && YEAR === THIS, likely = near ? list(p[3]) : [], rare = near ? list(p[4]) : [];
  const found = new Map((near ? data.pages.found : []).filter((f) => f[0] === p[0] && f[1] === p[1]).map((f) => [f[2], { chance: f[3] / 100, doy: f[4] }]));
  return { likely, rare, found, recorded: near ? p[2] : 0, first: new Map([...[...likely, ...rare].filter((o) => o.s >= 0).map((o) => [o.s, o.chance]), ...[...found].map(([s, f]) => [s, f.chance])]) };
}
/** Never recorded on this page, as of the day shown. A prediction that came true stops being one on the day of the photo. */
const unseen = (s) => meadow.page.first.has(s) && !(meadow.page.found.get(s)?.doy <= day);
const odds = (c) => (c > .94 ? 'almost certain' : c >= .15 ? `about ${Math.round(c * 10)} in 10` : `about 1 in ${Math.round(1 / c)}`);
const today = (ago = 0) => { const t = new Date(Date.now() - ago * 864e5), p = (n) => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`; }, dayOf = (on) => (new Date(on) - Date.UTC(2026, 0, 0)) / 864e5;      // the day where you are, not in Greenwich
const yours = (s) => YEAR === THIS && kept.mine.find((m) => m.i === CAST[s].i && (!meadow || Math.hypot(X(m.lng) - at.x, Z(m.lat) - at.z) < data.near_km / 111));
const inked = (s) => !!yours(s) || (meadow.page.found.has(s) ? !unseen(s) : meadow.cold ? meadow.seen[s].length > 0 && WINTER[CAST[s].name].as !== 'away' : lately(s) > 0 && !unseen(s));           // a first for the page stays in pencil, even if the next town has one
function gather(first) {
  if (!meadow) return; const { cell, peak, grid: g, page } = meadow, dk = nightTo > .5, cold = day >= COLD;
  if (meadow.cold !== undefined && meadow.cold !== cold) { if (close && !LIFE[close.sp.name]) unlook(); meadow.insects.forEach((b) => { b.gone = true; }); meadow.held = close; meadow.F = []; meadow.C = []; meadow.leaf = 0; } meadow.cold = cold;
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
  if (cold && Beds.ready()) return bedtime(first); meadow.beds = null; if (cold && Beds.coming) { meadow.here = []; meadow.leaves = 1; return; }
  const [F, C] = cold ? asleep() : [line(true, g.flyers), line(false, g.crawlers)];
  for (const [s, f] of page.found) if (cold || Math.abs(day - f.doy) < 12) { const l = [F, C].find((l) => l.includes(s)) || (flies(s) ? F : C); if (l.includes(s)) l.splice(l.indexOf(s), 1); l.unshift(s); } // a prediction that came true stands in front
  const w = meadow.woken; if (w && !cold && Math.abs(day - w.day) < 4 && !F.includes(w.s) && !C.includes(w.s)) (flies(w.s) ? F : C).unshift(w.s);           // the one just woken always has a place
  meadow.here = [...F, ...C]; meadow.leaves = Math.max(1, Math.ceil(F.length / g.flyers), Math.ceil(C.length / g.crawlers)); meadow.leaf = Math.min(meadow.leaf, meadow.leaves - 1);
  for (const [key, l, per, fly] of [['F', F, g.flyers, true], ['C', C, g.crawlers, false]]) {
    const want = l.slice(meadow.leaf * per, (meadow.leaf + 1) * per); const at0 = meadow.held || close; if (at0 && at0.slot.fly !== fly) { const i = want.indexOf(at0.s); if (i >= 0) want.splice(i, 1); } else if (at0 && (meadow.held || !at0.gone) && !want.includes(at0.s)) { if (want.length >= per) want.pop(); want.push(at0.s); }
    const add = want.filter((s) => !meadow[key].some((b) => b.s === s)), row = [];                       // a newcomer takes the place of one that left
    for (const b of meadow[key]) { if (want.includes(b.s)) row.push(b); else { b.gone = true; b.side = -meadow.way || 0; if (add.length) row.push(enter(add.shift(), fly, first)); } }
    while (add.length) row.push(enter(add.shift(), fly, first));
    meadow[key] = row; places(fly, row.length).forEach((p, k) => { row[k].slot.p = p; row[k].at ||= [...p]; });
  }
  if (meadow.held) { const o = meadow.held, b = [...meadow.F, ...meadow.C].find((b) => b.s === o.s); meadow.held = null; close = b; b.at = [...o.at]; b.life = 1; b.ink = o.ink; b.side = 0; o.life = 0; if (!hands.pinch && Rto < R_MEADOW * .8) Rto = closeR(); } // its bed and its body differ in size, so the camera moves with it; the open insect goes on through the turn of the season
}
/** Winter, in the scene of beds.js: everyone who sleeps here has a place in it, and keeps it. */
function bedtime(first) {
  if (meadow.beds) return; const [a, b] = asleep(), l = []; while (a.length || b.length) { if (a.length) l.push(a.shift()); if (b.length) l.push(b.shift()); } const held = meadow.held; meadow.held = null; if (held && !l.includes(held.s) && WINTER[held.sp.name].as !== 'away') l.unshift(held.s);
  for (const s of meadow.page.found.keys()) if (l.includes(s)) { l.splice(l.indexOf(s), 1); l.unshift(s); }
  meadow.insects.forEach((o) => { if (o !== held) o.gone = true; }); meadow.beds = Beds.settle(l); meadow.here = l; meadow.leaves = 1; meadow.leaf = 0; meadow.C = [];
  meadow.F = [...meadow.beds].map(([s, slot]) => { const o = enter(s, slot, first); o.at = [...slot.p]; return o; }); if (first) meadow.insects.forEach((o) => { o.wait = 0; o.life = 1; });
  const o = held && meadow.F.find((o) => o.s === held.s); if (o) { close = o; o.at = [...held.at]; o.life = 1; o.ink = held.ink; held.life = 0; Object.assign(Beds.at, Beds.hold({ x: o.slot.p[0], y: o.slot.p[1] })); if (!hands.pinch && Rto < R_MEADOW * .8) Rto = closeR(); } else Beds.enter();
}
/** Winter: twigs and bark go in the upper rows, soil, litter and water in the lower ones. Those that leave for the south are only counted. */
function asleep() {
  const up = /cocoon$|girdle|rolledleaf|egg(band|case|s|mass)$|twigcat|bark|crevice|wood|gallery|hive/, low = /leafcocoon|feltcocoon|soileggs|pondeggs/, l = [[], []], kinds = {}; meadow.away = 0;
  const form = (s) => { const w = WINTER[CAST[s].name].as; return w === 'crevice' ? 'bark' : /soil|pupa|cell|grub|burrow/.test(w) ? 'soil' : w; };
  CAST.map((_, s) => ({ s, v: meadow.peak[s] * (meadow.seen[s].length ? 1.6 : 1) })).filter((o) => o.v > 1 / 900).sort((a, b) => b.v - a.v).map((o) => { const f = form(o.s); kinds[f] = (kinds[f] || 0) + 1; return { ...o, v: o.v / kinds[f] ** 2 }; }).sort((a, b) => b.v - a.v)
    .forEach(({ s }) => { const w = WINTER[CAST[s].name].as; if (w === 'away') meadow.away++; else l[up.test(w) && !low.test(w) ? 0 : 1].push(s); });
  const n = Math.round((l[0].length + l[1].length) * meadow.grid.flyers / (meadow.grid.flyers + meadow.grid.crawlers)); if (l[1].length) while (l[0].length < n) l[0].push(l[1].splice(Math.min(l[1].length - 1, meadow.grid.crawlers), 1)[0]); while (l[0].length > n) l[1].push(l[0].pop()); // both run out together
  return l;
}
/** The day an insect is expected out again here, and the day butterflies start (the third photo of one near here in 2026, or when the first of the year is expected). */
const wakes = (s) => { const own = LIFE[CAST[s].name]?.find((e) => !/winter|away|egg|pupa|cocoon|bed/.test(e.stage)); if (own) return own.from; const v = data.days.map((d) => share(s, meadow.cell, d) * data.weeks[Math.min(47, d / 7 | 0)]), m = Math.max(...v), k = v.findIndex((q) => q > .12 * m); return m ? data.days[k] : 0; };
const firstWings = () => { const d = CAST.flatMap((c, s) => (c.k === 'fly' && !c.n ? meadow.seen[s] : [])).filter((d) => d >= 46).sort((a, b) => a - b); return Math.min(d[2] || 120, Math.max(75, wakes(CAST.findIndex((c) => c.name === 'Mourning Cloak')) || 120)); };
function enter(s, fly, first) {
  if (fly.p) { const b = new Bed(s, fly); b.label = document.createElement('button'); b.label.className = `tag bed ${/wood$|twig|stem/.test(fly.bed) && fly.bed !== 'leafwood' ? '' : fly.bed === 'pond' ? 'wet' : 'dark'}`; b.label.textContent = b.name = calledNow(s); b.label.onclick = () => look(b); $('tags').append(b.label); meadow.insects.push(b); return b; }
  const b = new ((meadow.cold || meadow.page.found.has(s) && day > 320) && WINTER[CAST[s].name].as !== 'away' ? Hide : Insect)(s, { p: [0, 0], fly }); b.len *= meadow.grid.size; if (b.sp.k === 'fly' && !meadow.cold) b.len = Math.min(b.len, meadow.grid.cw * .47); else if (!meadow.cold) b.len = Math.min(b.len * (/hopper|mantis|cicada/.test(b.sp.k) ? 1.1 : 1.32), meadow.grid.cw * .56);   // engraved bodies carry detail worth the room b.at = null; b.side = meadow.way || 0; if (first) { b.life = calm ? 1 : -.02 * meadow.insects.length; b.wait = first && intro && !intro.back ? 1.9 : 0; b.ink = inked(s) ? 1 : 0; }
  b.label = document.createElement('button'); b.label.className = 'tag'; b.label.textContent = b.name = calledNow(s); b.label.onclick = () => look(b); $('tags').append(b.label); meadow.insects.push(b); return b;
}
/** Walk along the meadow: the next screenful of the insects that are out here today. */
function walk(way) {
  if (!meadow || close || meadow.leaves < 2) return; intro = null; meadow.leaf = (meadow.leaf + way + meadow.leaves) % meadow.leaves; meadow.way = way; gather(); grow(); words(); meadow.way = 0; stop();
}
/** The meadow's plants stand in twelve drifts, each with its own year (GROWS, plants.js), so a day's step changes one drift and leaves
 *  the rest standing. Nothing grows over an insect or its name: a plant is kept only where its outline, from the camera, is clear. */
function grow() {
  if (!meadow) return; const kinds = GROWS(day), W = Math.max(1.1, 1.75 * innerWidth / innerHeight), key = kinds.join() + meadow.leaf; if (key === meadow.grown) return; const moved = meadow.grownLeaf !== meadow.leaf; meadow.grown = key; meadow.grownLeaf = meadow.leaf;
  if (!meadow.drifts || moved) {
    meadow.plants.forEach((m) => { m.userData.going = true; }); const r = rng(Math.round((at.x + 9) * 97 + (at.z + 9) * 13) + meadow.leaf * 7919);
    meadow.drifts = kinds.map((_, k) => {                                    // grass goes everywhere; flowers keep company, a drift in front and its echo further off
      const all = k < 3 || k === 8, m = k > 8 ? k - 4 : k - 3, cx = ((m + .5) / 8 * 2 - 1 + (r() - .5) * .16) * W * 1.02, back = (((m * 5) % 8 + .5) / 8 * 2 - 1) * W * 1.7;
      return { kind: '', spots: Array.from({ length: all ? 11 : 9 }, (_, n) => { const near = n < (all ? 8 : 6), z = near ? (innerHeight < 700 ? -.3 : .02) - r() * (all ? 1.1 : .8) : -1.2 - 6.5 * r(), g = (r() + r() + r()) / 1.5 - 1; return { x: all ? (r() - .5) * 2.3 * W * (1 - z * .3) : near ? cx + g * W * .3 : back + g * W * .8, z, f: .78 + r() * .5, n: k * 16 + n, near, flip: r() < .5 ? -1 : 1 }; }) };
    });
  }
  const D = R_MEADOW / S, clear = (x, z, h, wide) => { const q = D / (D - z), cx = x * q, hw = (wide ? .38 : .27) * h * q, lo = EYE - EYE * q, hi = EYE + (h - EYE) * q; return !meadow.grid.cells.some(({ p }) => Math.abs(p[0] - cx) < hw + meadow.grid.cw * .47 && lo < p[1] + .17 && hi > p[1] - meadow.grid.name); };
  meadow.drifts.forEach((q, k) => {
    if (q.kind === kinds[k]) return; const old = q.kind; q.kind = kinds[k]; if (old) meadow.plants.forEach((m) => { if (m.userData.drift === k) m.userData.going = true; });
    for (const o of q.spots) { const h = [1.12, 1, .88, .76, .66, .56, .47, .38].map((f) => Math.min(f * TALL[q.kind] * o.f, q.kind === 'compass' ? 1.5 : 1.05)).find((v) => clear(o.x, o.z, v, /grass|blue|copper|tuft|twigs/.test(q.kind))); if (h) sow.push({ ...o, h, kind: q.kind, drift: k, for: meadow }); }
  });
}
/** Plants come up a few a frame, as their pictures arrive, so neither a dive nor a scrub waits for them. */
const sow = [];
function sprout(ms = 6) {
  const t = performance.now(); for (let left = sow.length; left--;) {
    const o = sow.shift(), n = o.n % 3; if (o.for !== meadow || meadow.drifts[o.drift]?.kind !== o.kind) continue; const p = plantOf(o.kind, n); if (!p) { sow.push(o); continue; } const m = new THREE.Mesh(quad(p.box), inkMat(p.tex, p.tex, o.n)), u = m.material.uniforms;
    u.uInk.value = 1; u.uFoot.value = .085; u.uSway.value = calm ? 0 : .02; u.uRise = { value: 0 }; m.position.set(o.x, 0, o.z); m.scale.set(o.h * o.flip, o.h, o.h); m.renderOrder = Math.round(o.z * 4) - 1; Object.assign(m.userData, { n: o.n, drift: o.drift, up: calm ? 1 : 0, a: o.near ? .95 : lerp(.55, .3, -o.z / 8) }); patch.add(m); meadow.plants.push(m);
    if (performance.now() - t > ms) break;
  }
}
const pull = (m) => { patch.remove(m); m.geometry.dispose(); m.material.dispose(); };
function leaveMeadow() { if (!meadow) return; close = null; shown.splice(0).forEach((o) => pull(o.m)); live.b = -1; live.key = ''; meadow.insects.forEach((b) => b.free()); meadow.plants.forEach(pull); meadow = null; sow.length = 0;
  if (art.size > 34) { for (const [k, a] of art) { a.forEach((p) => p && (p.ink.dispose(), p.pen.dispose())); art.delete(k); } parade.forEach((b) => b.free()); parade.length = 0; }
  $('card').hidden = true; }

// ------------------------------------------------------------------------------------------------ going places
const stop = () => { playing = 0; hands.to = null; $('play').setAttribute('aria-label', 'Play the season'); $('play').classList.remove('on'); };
function play(to = D1, speed = 11) { hands.to = null; if (day >= to - 1) day = D0; playing = speed; play.to = to; $('play').classList.add('on'); $('play').setAttribute('aria-label', 'Pause'); }
function dive(x, z, guessed) {
  const [c, d] = cellAt(x, z); if (d > .55) return say('Hatch covers seven Midwest states.'); if (d > .33) [x, z] = data.cells[c];
  const s = followed; Nights.shut(); land(x, z); Rto = R_MEADOW; kept.home = [LNG(x), LAT(z)]; kept.guess = guessed ? 1 : 0; keep(); if (s >= 0 && s !== GUEST) seek(s);     // the insect on the label stays on it
}
function rise() { close = null; $('card').hidden = true; Rto = Rfit; dirty = true; }
function look(b) { close = b; if (b instanceof Bed) Beds.go(b.slot.p[0], b.slot.p[1]); live.from = day; live.on = false; $('card').classList.remove('open'); Rto = closeR(); stop(); card(b); words(); }
/** Where an insect is drawn on the screen: its middle, and its length in pixels. */
function whereOn(b) { const p = b.root.getWorldPosition(v3).project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, length: b.len * S * innerHeight / (2 * R * Math.tan(FOV * Math.PI / 360)) }; }
/** window.body3d, when a page supplies it (join.js), gives the open insect a body in three dimensions. It is called after every
 *  frame; while its `deep` is true it covers the meadow, which then rests. Without it the drawing stays a drawing. */
const deep = () => !!close && !!window.body3d?.deep;
const back = () => { if (Kin.back()) return; if (window.body3d?.back()) return; if (With.shut()) return; if (Kin.again()) return; if (Plan.shut()) return; if (Nights.shut()) Rto = Rfit; else if (close) unlook(); else if (Rto < 1) rise(); else if (followed >= 0) unfollow(); else Wait.shut(); };
/** The best day of the year for an insect here, or 0 where it is not expected at all. */
function bestDay(s, cell) { let m = 0, d = 0; for (const k of data.days) { const v = share(s, cell, k) * data.weeks[Math.min(51, k / 7 | 0)]; if (v > m) { m = v; d = k; } } return d; }
/** Find an insect in this meadow. If it is not out on this day, the line goes to its best day here. */
function seek(s) {
  if (followed >= 0) { followed = -1; ribbon(); } if (close && close.s === s && !meadow.cold) return; const find = () => { gather(); for (let k = 0; k < meadow.leaves; k++) { const b = [...meadow.F, ...meadow.C].find((b) => b.s === s && !b.gone); if (b) return b; meadow.leaf = (meadow.leaf + 1) % meadow.leaves; gather(); } return null; };
  stop(); close = null; if (day < COLD) nightTo = CAST[s].n ? 1 : 0; dirty = true; let b = find();
  if (!b) { const d = bestDay(s, meadow.cell); if (!d) { say(`${calledNow(s)} is not expected here.`); return unlook(); } day = d; nightTo = CAST[s].n ? 1 : 0; meadow.woken = { s, day }; b = find(); if (b) say(`Moved to ${dateOf(d)}, its peak here.`); }
  if (b) look(b); else unlook();
}
/** From its winter bed to its best day of the year, still open. */
function awake() { const s = close.s, d = bestDay(s, meadow.cell) || 200; stop(); close = null; day = d; meadow.woken = { s, day }; seek(s); }
function unlook() { close = null; dirty = true; $('card').hidden = true; Rto = R_MEADOW; }
function follow(s) { Nights.shut(); followed = s; if (s >= 0 && day < COLD) nightTo = who(s).n ? 1 : 0; rise(); ribbon(); }
function unfollow() { followed = -1; dirty = true; }
/** Write an insect on the label: here if we are in a meadow, across the Midwest if we are on the map. -1 is every insect. */
function choose(s) { Wait.open = false; arrive(); $('sheet').hidden = true; Nights.shut(); if (Rto < 1 && meadow) { if (s < 0) unlook(); else seek(s); } else if (s < 0) unfollow(); else follow(s); }
/** A passing message takes the place of the fact in the caption for a moment. It never lies over the drawing. */
let sayT; function say(t) { const on = (v) => { $('say').textContent = v; $('dock').classList.toggle('saying', !!v); }; on(t); clearTimeout(sayT); sayT = setTimeout(on, 3600, ''); }

function card(b) {
  const s = b.s, sp = CAST[s], e = share(s, meadow.cell, day), n = lately(s), row = data.species[s], year = meadow.seen[s].filter((d) => d <= day).length, first = meadow.seen[s].length ? Math.min(...meadow.seen[s]) : 0;
  $('card').setAttribute('aria-label', calledNow(s)); $('c-latin').textContent = row.latin; $('c-best').textContent = meadow.peak[s] ? `Peaks here around ${dateOf(bestDay(s, meadow.cell))}.` : ''; $('c-size').textContent = `${sp.k === 'fly' ? 'wingspan' : 'length'} ${sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`}`;
  const young = stageOf(b); $('c-proof').hidden = young ? !Young.of[Young.id(s, young)] : !window.body3d?.proof?.(s) && !Drawn.has(s);
  $('c-expect').textContent = '';
  $('c-seen').textContent = n ? `${n} photo${n > 1 ? 's' : ''} nearby in the last 3 weeks.` : year ? `Last photo nearby: ${dateOf(Math.max(...meadow.seen[s].filter((d) => d <= day)))}.` : first ? `First photo nearby: ${dateOf(first)}.` : `No photos nearby in ${YEAR}.`;
  const hit = meadow.page.found.get(s), chance = unseen(s) ? meadow.page.first.get(s) : 0; if (chance) $('c-seen').textContent = 'Never recorded here.';
  $('c-log').textContent = chance ? `Odds of a first record within two years: ${odds(chance)}.` : '';
  $('card').classList.toggle('pencil', !inked(s)); $('c-log').hidden = !chance || inked(s);
  const true1 = hit && !chance ? `First record here: ${dateOf(hit.doy)}. Hatch had put the odds at ${odds(hit.chance)}.` : '';
  if (meadow.cold) { const w = WINTER[sp.name], d = wakes(s); $('c-seen').textContent = w.say; $('c-expect').textContent = d ? `Out again around ${dateOf(d + 365)}.` : ''; $('c-log').hidden = true; }
  const now = lived(b); const tell = card.hint ? `${card.hint}.` : LIFE[sp.name] && !kept.lived ? 'Drag the timeline to see its life cycle.' : ''; $('c-life').textContent = tell; $('c-life').hidden = !tell; if (now) { if (now.stage === 'adult' && !meadow.cold) $('c-expect').textContent = now.say; else { $('c-seen').textContent = now.say; if (!meadow.cold) $('c-expect').textContent = ''; $('c-log').hidden = true; } }
  if (true1) { $('c-log').textContent = true1; $('c-log').hidden = false; }
  // a find of yours: what you saw, and how it becomes ink for everyone. The form opens with the insect and the day filled in; the place is left to your photo, because the meadow's middle is only near it
  const my = yours(s); $('c-mine').textContent = my ? 'Undo' : 'I saw one'; $('c-mine').classList.toggle('main', !my && !meadow.cold); $('c-wake').classList.toggle('main', !my && meadow.cold); $('c-inat').classList.toggle('main', !!my && !my.sent); $('c-inat').hidden = !my; $('c-mine').hidden = YEAR !== THIS; if (my) {
    $('c-seen').textContent = `You saw it ${dateOf(dayOf(my.on))}.${chance ? ' That would be a first here.' : ''}`; $('c-expect').textContent = my.sent ? 'It joins the map once others confirm it. Hatch checks on Mondays.' : 'Post a photo to add it to the map.'; $('c-log').hidden = true; $('c-life').hidden = true;
    $('c-inat').textContent = my.sent ? 'Open the form again' : 'Post on iNaturalist'; $('c-inat').href = `https://www.inaturalist.org/observations/new?${new URLSearchParams({ taxon_id: row.taxon, observed_on_string: my.on })}`; } $('b-page').hidden = !chance || meadow.cold; $('c-wait').textContent = Wait.word(s); $('c-wait').hidden = YEAR !== THIS; $('c-wait').classList.toggle('now', !meadow.cold ? !Kin.about(s) : true); $('c-more').textContent = $('card').classList.contains('open') ? 'Less' : 'More'; $('c-wake').hidden = !meadow.cold; $('c-taxon').href = `https://www.inaturalist.org/taxa/${row.taxon}`; $('c-with').textContent = With.word(s); $('c-with').hidden = !With.can(s) || With.s >= 0 || YEAR !== THIS; if (With.s >= 0) { $('c-seen').textContent = With.say(); for (const k of ['c-expect', 'c-life']) $(k).textContent = ''; $('c-log').hidden = true; } $('card').hidden = false; ribbon();
}

// ------------------------------------------------------------------------------------------------ the season ribbon
const rib = $('ribbon'), rc = rib.getContext('2d'); let ribW = 0;
const ribX = (d) => 14 + (ribW - 28) * (d - D0) / (D1 - D0);
function ribbon() {
  const w = rib.clientWidth, h = rib.clientHeight, dp = Math.min(devicePixelRatio, 2); if (!w || !data) return; if (rib.width !== Math.round(w * dp)) { rib.width = w * dp; rib.height = h * dp; } ribW = w;
  const g = rc, pale = nightTo > .5; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h); const base = h - 25, H = base - 9, s = Kin.open || Wait.on() ? -1 : close ? close.s : !meadow || Rto > 1 ? followed : -1, inkC = pale ? '#f1efe6' : '#29262c', warm = pale ? '#ffb27a' : '#b04a1c', pc = pale ? 'rgba(226,232,248,.75)' : 'rgba(66,62,68,.75)';
  const knob = (x) => { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, base); g.strokeStyle = inkC; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.arc(x, base - 1, hands.scrub ? 11.5 : 8.5, 0, 7); g.fillStyle = pale ? '#1d2440' : '#fffaf0'; g.fill(); g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(x, base - 1, 3, 0, 7); g.fillStyle = warm; g.fill(); };
  if (Nights.open) return knob(Nights.line(g, w, h, base, H, inkC));
  // pencil: expected; ink: photographed, up to today
  let want, have; const hist = (l) => { const o = new Float32Array(53); for (const d of l) o[d / 7 | 0]++; return o; };
  if (s >= 0) { const c = meadow && Rto < 1 ? meadow.cell : -1; want = data.days.map((d) => { if (c >= 0) return [d, share(s, c, d)]; let t = 0; for (let k = 0; k < data.cells.length; k += 9) t += share(s, k, d); return [d, t]; });
    if (c >= 0) have = hist(meadow.seen[s]); else { const l = []; if (s === GUEST) { if (YEAR === THIS) l.push(...All.now.doy); } else for (let k = 0; k < data.n; k++) if (data.sp[k] === s) l.push(data.doy[k]); have = hist(l); } }
  else if (Wait.on()) { have = new Float32Array(53); want = [[D0, 0], [D1, 0]]; }
  else if (Kin.open) { const all = new Set(Kin.d[Kin.open].all), low = meadow && Rto < 1, l = []; if (low) for (const k of all) l.push(...meadow.seen[k]); else for (let k = 0; k < data.n; k++) if (all.has(data.sp[k])) l.push(data.doy[k]); have = hist(l); }
  else if (Rare.open) { want = Array.from({ length: 183 }, (_, k) => [D0 + 2 * k, D0 + 2 * k < COLD && Rare.out(D0 + 2 * k) ? .55 : 0]); have = new Float32Array(53); if (Plan.can()) want = want.map(([d]) => [d, Plan.can().good(d)]); }   // only its months are known, or how well a search goes
  else { const low = meadow && Rto < 1;                                      // by night, the line is the night insects' year
    if (pale) { if (!data.dark) { data.dark = []; for (let k = 0; k < data.n; k++) if (CAST[data.sp[k]].n) data.dark.push(data.doy[k]); data.dark = hist(data.dark); } have = low ? hist(meadow.seen.flatMap((l, k) => (CAST[k].n ? l : []))) : data.dark.slice(); }
    else have = low ? hist(meadow.all) : Float32Array.from([...data.weeks, 0]); }
  const top = Math.max(...have, 1), at7 = (d) => { if (d > 336) return 0; const f = clamp((d - 4) / 7, 0, 51.9), k = f | 0; return lerp(have[k], have[k + 1] || 0, f - k); };
  for (let k = 0; k < 53; k++) if (k > 47) have[k] = 0; if (!want) want = Array.from({ length: 90 }, (_, k) => { const d = lerp(D0, D1, k / 89); return [d, at7(d)]; });
  if (s >= 0) want.push([COLD, 0], [D1, 0]); const wt = Math.max(...want.map((q) => q[1]), 1e-9);
  g.save(); g.beginPath(); g.moveTo(ribX(D0), base); for (const [d, v] of want) g.lineTo(ribX(d), base - H * (v / wt) ** .8); g.lineTo(ribX(D1), base); g.clip(); g.strokeStyle = pale ? 'rgba(226,232,248,.3)' : 'rgba(66,62,68,.3)'; g.lineWidth = .8; for (let x = -h; x < w + h; x += 5) { g.beginPath(); g.moveTo(x, base); g.lineTo(x + h * .8, base - h); g.stroke(); } g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, ribX(day), h); g.clip(); g.beginPath(); g.moveTo(ribX(D0), base); for (let k = 0; k <= 120; k++) { const d = lerp(D0, D1, k / 120); g.lineTo(ribX(d), base - H * (at7(d) / top) ** .8); } g.lineTo(ribX(D1), base); g.closePath();
  // engraved like a hill: the colour of each date, with strokes running down from the crest, heavier on the side away from the light
  const own = s >= 0 ? (dark(who(s).f) < .16 ? mix(who(s).f, '#a89a7a', .5) : who(s).f) : pale ? '#c39a4c' : '', up1 = (d) => H * (at7(d) / top) ** .8, tint = g.createLinearGradient(ribX(D0), 0, ribX(D1), 0); for (let k = 0; k <= 12; k++) { const d = lerp(D0, D1, k / 12); tint.addColorStop(k / 12, rgba(own || pigOf(d), pale ? .62 : .72)); }
  g.fillStyle = tint; g.fill(); g.save(); g.clip(); g.fillStyle = pale ? 'rgba(20,22,44,.62)' : 'rgba(38,30,26,.62)';
  for (let x = ribX(D0) + 1.5, k = 0; x < ribX(day); x += 2.6, k++) { const d = D0 + (x - 14) / (ribW - 28) * (D1 - D0), y = up1(d), fall = clamp(.45 + (up1(d - 4) - up1(d + 4)) * .16), len = y * (.42 + .5 * fall + .08 * Math.sin(k * 2.4)); if (y < 2) continue; const w1 = .25 + .75 * fall; g.beginPath(); g.moveTo(x - w1, base - y); g.lineTo(x + w1, base - y); g.lineTo(x + .1, base - y + len); g.lineTo(x - .1, base - y + len); g.fill(); }
  g.restore(); g.strokeStyle = inkC; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(); g.restore(); document.body.style.setProperty('--pig', pigOf(Math.min(day, 332)));
  g.strokeStyle = pc; g.lineWidth = 1; g.beginPath(); want.forEach(([d, v], k) => { const y = base - H * (v / wt) ** .8; k ? g.lineTo(ribX(d), y) : g.moveTo(ribX(d), y); }); g.stroke();
  g.strokeStyle = inkC; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ribX(D0) - 6, base + .5); g.lineTo(ribX(D1) + 6, base); g.stroke();
  const year = (m) => (Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 0)) / 864e5; g.fillStyle = inkC; g.textAlign = 'center';
  for (let m = 2; m < 14; m++) { const here = day >= year(m) - .5 && day < year(m + 1) - .5; g.font = `${w < 340 ? 14 : 16}px Instrument Serif, Georgia, serif`; g.globalAlpha = here ? 1 : .74; g.fillText(MONTHS[m % 12], (ribX(year(m)) + ribX(Math.min(D1, year(m + 1)))) / 2, h - 4); if (m > 2) { g.globalAlpha = .5; g.fillRect(ribX(year(m)) - .5, base, 1, 4); } } g.globalAlpha = 1;
  if (YEAR === THIS || Live.on) { const now = ribX(Live.on ? Live.today : TODAY); g.beginPath(); g.moveTo(now, base - 1); g.lineTo(now, base - 13); g.strokeStyle = warm; g.lineWidth = 2; g.stroke(); g.strokeStyle = inkC; }
  if (Wait.on()) Wait.onLine(g, base, inkC, ribX); knob(ribX(day));
  rib.setAttribute('aria-valuenow', Math.round(day)); rib.setAttribute('aria-valuetext', dateOf(day));
}

// ------------------------------------------------------------------------------------------------ words
const calledNow = (s) => (CAST[s].name === 'Isabella Tiger Moth' && (day >= COLD || close?.s === s && live.b === s && /^(young|winter)/.test(live.key)) ? 'Woolly Bear' : CAST[s].name);
const soon = (d) => { const n = d + 365 - TODAY; return TODAY >= COLD && n > 0 && n < 200 ? `in ${Math.round(n / 7)} weeks` : `around ${dateOf(d + 365)}`; };
/** The label: what, where, when. The title is its first two lines, the season line its third. */
function words() {
  const low = Rto < 1 && meadow, n = Nights.open, cl = document.body.classList, dark = nightTo > .5; cl.toggle('low', !!low); cl.toggle('close', !!close); cl.toggle('night', dark); cl.toggle('one', followed >= 0 && !low); cl.toggle('evening', !!n);
  const kin = Kin.open && Kin.d[Kin.open], wait = !low && Wait.on(), what = kin ? kin.name : wait ? (Wait.list().length ? `Waiting for ${Wait.list().length}` : 'Waiting list') : n ? 'Mayflies' : Rare.open ? Rare.open.name : close ? calledNow(close.s) : !low && followed >= 0 ? who(followed).name : dark ? 'Night insects' : 'All insects';
  $('where').textContent = what; cl.toggle('plan', !!(Plan.open || kin)); $('place').textContent = close && window.body3d?.deep ? window.body3d.credit : Plan.open ? Rare.town(Plan.a[0], Plan.a[1]) : n ? `near ${n.near}` : low ? meadow.place : wait ? placeName(...Wait.home()) : 'Midwest';
  $('where').style.fontSize = `${Math.min(innerHeight < 560 ? 24 : 28, (Math.min(innerWidth, 600) - 160) / what.length * 2.35).toFixed(1)}px`; $('back').hidden = !(kin || wait || low || followed >= 0 || n || Rare.open);
  if (!n) { const t = dateOf(day), y = YEAR === THIS ? '' : YEAR === NEXT ? `${NEXT} practice` : String(YEAR); if ($('date').firstChild?.data !== t || $('date').lastChild.textContent !== y) { const i = document.createElement('i'); i.textContent = y; $('date').replaceChildren(t, i); } } $('now').hidden = YEAR === THIS && nowish() || playing || !!intro || !!n; $('now').textContent = YEAR === THIS ? 'Today' : YEAR === NEXT ? 'End practice' : 'This year'; cl.toggle('past', YEAR !== THIS);
  // the key is part of the label: how much of what is expected has been photographed
  const l = low ? meadow.here : [], got = low ? l.filter(inked).length : 0; $('key').hidden = kin ? false : wait || !!close || !!n || !!Rare.open || (low ? meadow.cold || !l.length : day >= COLD);
  $('k-dot').hidden = !!kin || !!low || followed >= 0 || nightTo > .5; $('k-p').textContent = kin ? `${kin.all.length - Kin.count()} not out` : low ? `${l.length - got} expected` : 'expected'; $('k-i').textContent = kin ? `${Kin.count()} out` : low ? `${got} photographed` : 'photographed'; $('sure').hidden = !!kin || low || followed < 0 || !!intro || !!n;
  $('more').hidden = !!kin || !(low && meadow.leaves > 1 && !close); if (meadow) $('more-n').textContent = `${meadow.leaf + 1} of ${meadow.leaves}`;
  tip(); listen();
}
/** The one thing worth knowing on this screen, with at most one thing to do about it. For an open insect the card says it. */
function tip() {
  const t = $('tip'), low = Rto < 1 && meadow, act = (text, go) => { const b = document.createElement('button'); b.className = 'act'; b.textContent = text; b.onclick = go; return b; };
  let key = '', make = () => [];
  if (intro) { if (intro.say) { key = intro.say; make = () => [key]; } }          // words first, then what can be done about them
  else if (Kin.open) { const [t1, ...l] = Kin.note(); key = `k${Kin.open}${t1}`; make = () => [t1, ...l.map(([w, go]) => act(w, go))]; }
  else if (close) ;
  else if (Wait.on()) { const [t1, ...l] = Wait.note(); key = `w${t1}`; make = () => [t1, ...l.map(([w, go]) => act(w, go))]; }
  else if (Plan.open) { const [t1, ...l] = Plan.note(); key = `s${t1}`; make = () => [Object.assign(document.createElement('span'), { textContent: t1, className: l.length > 2 ? 'whole' : '' }), ...l.map(([w, go, href, main]) => { const b = act(w, go); if (main) b.classList.add('main'); if (!href) return b; const a = document.createElement('a'); a.className = b.className; a.textContent = w; a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; })]; }
  else if (Rare.open) { const t1 = Rare.note(), on = Rare.how; key = t1; make = () => [t1, ...(on ? [] : [...(Plan.can() ? [Object.assign(act('Search guide', () => Plan.show()), { className: 'act main' })] : []), act('Next', Rare.next)]), ...(Plan.can() && !on ? [] : [act(on ? 'Less' : 'Accuracy', () => { Rare.how = !on; tip(); })])]; }
  else if (Nights.open) { const n = Nights.open, how = Nights.how === n; key = `n${n.id}${how}`; make = () => [n.say + (how ? ` ${n.site} weather radar, NOAA. Mayflies are declining on ${n.down} (Stepanian et al., PNAS 2020).` : ''), act(how ? 'Less' : 'More', () => { Nights.how = how ? null : n; tip(); })]; }
  else if (low) {
    const l = meadow.here, fresh = news();
    if (fresh) { key = fresh; make = () => [fresh]; }
    else if (meadow.cold) { const t1 = `${l.length} species overwinter here. ${meadow.beds && !Beds.moved ? 'Drag to look around.' : `First butterflies ${soon(firstWings())}.`}`; key = t1; make = () => [t1]; }
    else if (!l.length) { key = nightTo > .5 ? 'No night insects yet.' : 'Few insects are out yet.'; const t1 = key; make = () => [t1]; }
    else { const p = picks(); key = 'p' + p.flat().join(); make = () => p.map(([say1, s]) => { const b = document.createElement('button'), i = document.createElement('span'); b.className = 'pick tag new'; i.textContent = `${say1}: `; b.append(i, CAST[s].name); b.onclick = () => seek(s); return b; }); }
    if (kept.guess) { const m = make, was = key; key = was + ' ?'; make = () => [...m(), act('Set your place', () => $('w-where').click())]; }
  }
  else if (followed >= 0) {
    const s = followed, was = Years.note(), n = was ? [was, Years.waves() ? 'Play' : '', () => Fronts.run(s)] : Fronts.note(s);
    if (n) { key = `n${s}${n[0]}`; make = () => [n[0], ...(n[1] ? [act(n[1], n[2])] : [])]; }
    else { let m = 0, at1 = 0; for (let c = 0; c < data.cells.length; c++) { const v = share(s, c, day); if (v > m) { m = v; at1 = c; } }
      const risk = s === GUEST && All.now.row[5], w = placeName(...data.cells[at1]);
      if (m > .12 * (s === GUEST ? 1 : Math.max(data.top[s], 1 / 480)) && !risk) { key = `f${s}${w}`; make = () => [`Most likely ${w}.`, act('Go there', () => dive(...data.cells[at1]))]; }
      else { let b = 0, d = 200; data.days.forEach((k) => { let v = 0; for (let c = 0; c < data.cells.length; c += 9) v += share(s, c, k); v *= data.weeks[Math.min(51, k / 7 | 0)]; if (v > b) { b = v; d = k; } }); const out = m > .12 * (s === GUEST ? 1 : data.top[s]); key = `s${s}${out}${m > .02 * (s === GUEST ? 1 : data.top[s])}`; make = () => [out ? `Peaks around ${dateOf(d)}.` : `${m > .02 * (s === GUEST ? 1 : data.top[s]) ? 'Few out' : 'Not out'} on this date. Peaks around ${dateOf(d)}.`, ...(out && Math.abs(d - day) < 9 ? [] : [act('Go to peak', () => { stop(); day = d; dirty = true; })])]; } }
  }
  else if (Years.note()) { key = Years.note() + (Live.on ? ' ' : ''); make = () => [key, ...(Live.on ? Live.names().filter((s) => Live.part(s)).map((s) => act(CAST[s].name, () => follow(s))) : [])]; }
  else { const n = CAST.filter((c) => WINTER[c.name].as !== 'away').length; key = nightTo > .5 ? 'Tap a mayfly night to replay it.' : day >= COLD ? `${n} species overwinter here. Tap a place.` : kept.home && !kept.guess ? '' : 'Tap a place to see what is out.'; make = () => (key ? [key] : []); }
  if (followed >= 0 && !low && !intro && !Kin.open && !Nights.open && !Rare.open && followed !== GUEST && YEAR === THIS && (Wait.has(followed) || Wait.state(followed) !== 'here')) { const s = followed, m = make; key += Wait.word(s); make = () => [...m(), act(Wait.word(s), () => Wait.toggle(s))]; }
  if (t.key === key) return; t.key = key; t.replaceChildren(...make().map((o) => (typeof o === 'string' ? Object.assign(document.createElement('span'), { textContent: o }) : o))); measure();
}
/** The insect most worth looking for in this meadow on this day: the likeliest that nobody has ever recorded here. */
function picks() {
  const c = meadow.cell, e = (s) => share(s, c, day), best = (l, v) => l.filter((s) => !yours(s)).reduce((a, s) => (a < 0 || v(s) > v(a) ? s : a), -1), l = meadow.here;
  return [['Never recorded here', best(l.filter(unseen), (s) => meadow.page.first.get(s) * e(s) / meadow.peak[s])]].filter((o) => o[1] >= 0);
}

// ------------------------------------------------------------------------------------------------ every frame
const v3 = new THREE.Vector3(); let lastT = 0, lastDay = -1, wordT = 0;
function place() {
  const tilt = 1 - ease(Math.log(.5), Math.log(R_TILT), Math.log(R)), near01 = 1 - ease(R_MEADOW * .98, R_MEADOW * 1.02, R), dive = 1 - ease(Math.log(R_MEADOW * 1.2), Math.log(1.6), Math.log(R));
  const el = lerp(Math.PI / 2, .035, tilt), land01 = 1 - ease(Math.log(R_TILT), Math.log(12), Math.log(Math.min(R, 12)));
  if (meadow) { focus.x = lerp(focus.x, at.x, land01); focus.z = lerp(focus.z, at.z, land01); }
  let fx = focus.x, fy = EYE * S * tilt, fz = focus.z;
  if (meadow && Beds.k) { const k = ease(0, 1, Beds.k) * tilt * U.uRise.value; fx += Beds.at.x * S * k; fy = lerp(fy, Beds.at.y * S, k); }
  if (close) { const k = 1 - ease(Math.log(closeR()), Math.log(R_MEADOW), Math.log(R)), p = close.p; const lift = -(R / S) * (innerHeight > innerWidth ? .17 + .06 * ease(0, 1, With.k) : .15 + .08 * ease(0, 1, With.k)); fx = lerp(fx, at.x + p.x * S, k); fy = lerp(fy, (p.y + lift) * S, k); fz = lerp(fz, at.z + p.z * S, k); place.last = [fx, fy, fz]; }
  camera.position.set(fx, fy + R * Math.sin(el), fz + R * Math.cos(el)); camera.rotation.set(-el, 0, 0); camera.updateMatrixWorld();
  U.uDive.value = dive; U.uRise.value = 1 - ease(Math.log(.42), Math.log(1.3), Math.log(R)); world.sky.visible = tilt > .3; U.uUp.value = ease(.86, .99, tilt); U.uFar.value = lerp(40, 7, tilt);
  world.drops.material.uniforms.uPx.value = ratio * clamp(2.2 * (30 / R) ** .6, 1.9, 9); world.drops.material.uniforms.uA.value = (1 - dive) * ease(.7, 1, U.uDraw.value) * (1 - ease(336, 346, day)); world.drops.visible = dive < .98 && !Nights.open && !Rare.open;
  patch.visible = !!meadow && R < 2; View.step(); return { dive, tilt };
}
const sun = $('sun');

// ------------------------------------------------------------------------------------------------ the opening, and the cast on the map
const REST = { x: .15, z: .1 }; let intro = null;
/** The opening is about the visitor's own place. A first visit: the pen draws the seven states, the year runs up to the best evening
 *  of the year there while the camera leans in and falls into that meadow, and then on to today. A later visit goes straight to the
 *  meadow and runs from the day of the last visit to today. Any touch skips to the end, which is the same meadow, today. */
const T = { draw: 2.2, sweep: [1.1, 4.7], stay: 4.2, run: 3 };
function opening(dt) {
  const t = (intro.t += dt), v = intro; if (!v.low) U.uDraw.value = ease(0, v.back ? 1.2 : T.draw, t);
  if (v.low && Rto > 1) return arrive(); if (v.low && close) { intro = null; dirty = true; return; }       // they went back up, or opened an insect of that evening
  if (!v.low) {
    const k = v.back ? 0 : ease(...T.sweep, t); R = Rto = Rfit * lerp(1, .66, k); focus.x = lerp(REST.x, v.at[0], k * .75); focus.z = lerp(REST.z, v.at[1], k * .75);
    if (!v.back) { day = lerp(D0, v.best, ease(...T.sweep, t)); if (t > T.sweep[1] - 1.1) nightTo = 1; v.say = t > .6 && t < T.sweep[1] - .4 ? 'Tap to skip' : ''; }
    if (t > (v.back ? 1.4 : T.sweep[1])) { U.uDraw.value = 1; day = v.back ? v.from : v.best; dive(...v.at, v.guess); v.low = true; v.t = 0; dirty = true; }
  } else if (!v.run) {
    if (!v.back && R < .6) v.say = `${dateOf(v.best)}${v.fire ? ', firefly season' : ', evening'}`;
    if (R > .42) v.t = 0; else if (v.back ? t > .9 : t > T.stay) { v.run = true; v.t = 0; v.say = ''; v.from = day; nightTo = 0; }
  } else {
    const n = Math.abs(stopAt() - v.from), long = Math.min(T.run, .8 + n / 40); day = lerp(v.from, stopAt(), ease(0, long, t)); if (t >= long) arrive();
  }
}
/** The opening is over, or was cut short: today, by day, on the map or in the meadow, wherever it had got to. */
function arrive() { if (!intro) return; const v = intro; intro = null; day = stopAt(); nightTo = 0; if (!v.low) { U.uDraw.value = 1; R = Rto = Rfit; Object.assign(focus, REST); } dirty = true; }
const skip = () => { const v = intro; arrive(); if (v && !v.low) dive(...v.at, v.guess); };
/** The evening the opening stops at: the height of firefly season in that place, or where none are expected, of its likeliest moth. */
function bestEvening(x, z) {
  const c = cellAt(x, z)[0], day1 = (l) => { let m = 0, best = 0; for (const s of l) { const d = bestDay(s, c), v = d && share(s, c, d); if (v > m) { m = v; best = d; } } return best; }, night1 = CAST.map((_, s) => s).filter((s) => CAST[s].n);
  const f = day1(night1.filter((s) => /Firefly/.test(CAST[s].name))); return { day: f || day1(night1) || 196, fire: !!f };
}
/** Where a first visit starts when nobody has said where they are: the clock's time zone, which the browser gives without asking. */
function guess() {
  let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* the default will do */ }
  const name = /Detroit/.test(z) ? 'Detroit, MI' : /Indiana/.test(z) ? 'Indianapolis, IN' : /New_York/.test(z) ? 'Columbus, OH' : /Chicago/.test(z) ? 'Chicago, IL' : 'Madison, WI', t = TOWNS.find((o) => o[0] === name) || TOWNS[0]; return [X(t[1]), Z(t[2])];
}
/** What is new in this meadow since the last visit: the first photos of the year near here, or how much closer spring is. */
let since = null;
$('again').onclick = () => { $('sheet').hidden = true; stop(); Nights.shut(); followed = -1; leaveMeadow(); nightTo = 0; R = Rto = Rfit; Object.assign(focus, REST); begin(true); };
function news() {
  if (!since || !meadow || YEAR !== THIS || !nowish()) return ''; const from = since.day, when = `Since ${dateOf(from)}`, l = CAST.map((_, s) => [s, Math.min(...meadow.seen[s])]).filter(([, d]) => d > from && d <= TODAY).sort((a, b) => b[1] - a[1]).map(([s]) => CAST[s].name);
  const came = Wait.came(from); if (came.length) return `${came.length > 2 ? `${came.length} of your waiting list` : came.join(' and ')} ${came.length > 1 ? 'are' : 'is'} due here by now.`;
  if (l.length) return `${when}, first photos of the year nearby: ${l.slice(0, 2).join(l.length > 2 ? ', ' : ' and ')}${l.length > 2 ? ` and ${l.length - 2} more` : ''}.`;
  if (meadow.cold) return from < COLD ? `Winter began since your last visit. First butterflies ${soon(firstWings())}.` : `First butterflies ${soon(firstWings())}.`;
  const n = meadow.seen.flat().filter((d) => d > from && d <= TODAY).length; return n ? `${when}: ${n} new photo${n > 1 ? 's' : ''} nearby.` : '';
}
/** Start: decide which opening this visitor gets. `again` plays the full one from the "How Hatch works" page. */
function begin(again) {
  const now = Date.now(), gap = kept.last ? Math.round((now - kept.last) / 864e5) : 0, first = again || !kept.opened, home = kept.home?.length ? [X(kept.home[0]), Z(kept.home[1])] : null, at0 = home || guess(), g = !home || !!kept.guess;
  if (!first && gap >= 3) since = { day: Math.max(D0, stopAt() - gap) }; kept.last = now; kept.opened = 1; keep(); day = first && !calm ? D0 : stopAt();
  if (calm) return dive(...at0, g); intro = { t: 0, back: !first, at: at0, guess: g, ...(({ day: best, fire }) => ({ best, fire }))(bestEvening(...at0)), from: since ? since.day : stopAt() }; U.uDraw.value = 0;
}
const stopAt = () => clamp(TODAY, D0, D1);
/** Three insects stand in for the season beside the map: whichever are at their height across the seven states on this day. */
const footGap = () => parseFloat(getComputedStyle($('dock')).paddingBottom) - 6;
/** How much of the screen's foot the caption takes, near enough: the drawing is laid out for this, and does not shift when a line more is written. */
const dockRoom = () => (innerWidth >= 700 ? (innerHeight < 560 ? 116 : 136) : 190) + footGap();
const foot = { y: innerHeight - 190 }, measure = () => { foot.y = $('dock').getBoundingClientRect().top; dirty = true; }; new ResizeObserver(measure).observe($('dock'), { box: 'border-box' }); addEventListener('resize', measure);      // where the note at the foot begins, whatever its length and the phone's own margin
const parade = [], stage = new THREE.Group(); camera.add(stage); scene.add(camera); stage.position.z = -1;
function cast(dt) {
  const tall = innerHeight > innerWidth, small = tall && innerHeight < 770, show = !meadow && R > Rfit * (intro ? .88 : .8) && (tall || innerWidth > 1000) && followed < 0 && !Wait.open && !Nights.open && !Rare.open; stage.visible = show || parade.some((b) => b.air > 0); if (!stage.visible) { parade.forEach((b) => b.label.classList.remove('on')); return; }
  const px = 2 * Math.tan(FOV * Math.PI / 360) / innerHeight, big = 300 * (small ? .7 : Math.min(1, innerHeight / 800)); stage.scale.setScalar(big * px); const cold = day >= COLD, dark = nightTo > .5;
  if (show && (Math.abs((cast.day ?? -99) - day) > 2 || cast.dark !== dark)) { cast.dark = dark;
    cast.day = day; const f = clamp((day - 60) / 8, 0, 34), v = (s) => { const y = data.regional[s]; return !cold && dark !== !!CAST[s].n ? 0 : cold ? { 3: 3, 47: 2, 71: 1 }[s] || 0 : day > 330 && !y[f | 0] ? 0 : y[f | 0] ** .42 * (y[f | 0] / Math.max(...y)) * (CAST[s].k === 'fly' ? 1.7 : CAST[s].k === 'beetle' || CAST[s].k === 'bug' ? .8 : 1); };
    for (const b of parade) if (!b.gone && (b.cold !== cold || v(b.s) < .62 * b.best)) b.gone = true; const kinds = new Set(parade.filter((b) => !b.gone).map((b) => CAST[b.s].k)), rank = CAST.map((_, s) => [v(s), s]).filter((o) => o[0] > 0 && !parade.some((b) => b.s === o[1])).sort((a, b) => b[0] - a[0]);
    for (let k = 0; k < (small ? 2 : 3); k++) if (!parade.some((b) => !b.gone && b.k === k)) {
      const n = Math.max(0, rank.findIndex(([, s]) => cold || !kinds.has(CAST[s].k) || CAST[s].k === 'fly' && kinds.size > 1)); const o = rank.splice(n, 1)[0]; if (!o) break; kinds.add(CAST[o[1]].k);
      const b = new (cold ? Hide : Insect)(o[1], { p: [0, 0], fly: true }, stage); Object.assign(b, { k, best: o[0], cold, air: 0, at: null }); b.label = document.createElement('button'); b.label.className = 'tag'; b.label.textContent = calledNow(b.s); b.label.onclick = () => meet(b); $('tags').append(b.label); parade.push(b);
    }
  }
  const low = innerHeight / 2 + 7.1 * innerHeight / (2 * Rfit * Math.tan(FOV * Math.PI / 360)) - (REST.z - .1) * innerHeight / (2 * Rfit * Math.tan(FOV * Math.PI / 360)), dock = foot.y;
  for (const b of parade) {
    const [x, y] = small ? [innerWidth * (b.k ? .87 : .16), dock - (cold ? 76 : 92)] : tall ? [innerWidth * (.18 + .32 * b.k), Math.min((low + dock) / 2 - 14, dock - 84)] : [Math.max(124, innerWidth / 2 - innerHeight * .78), foot.y * (.2 + .29 * b.k)]; b.slot.p = [(x - innerWidth / 2) / big, (innerHeight / 2 - y) / big]; b.xy = [x, y]; b.at ||= [...b.slot.p];
    b.air = clamp(b.air + (show ? dt * 2.4 : -dt * 4)); b.step(dt, clock, 1, false); b.label.classList.toggle('on', show && !b.gone && b.life > .5); b.label.style.setProperty('--cw', '122px'); b.label.style.transform = `translate(${clamp(x, 66, innerWidth - 66).toFixed(1)}px,${(y + (tall ? 44 : 56)).toFixed(1)}px) translate(-50%,0)`;
  }
  for (let k = parade.length - 1; k >= 0; k--) if (parade[k].gone && parade[k].life <= 0) { parade[k].free(); parade.splice(k, 1); }
}
const meet = (b) => { arrive(); follow(b.s); };
function tick(ms) {
  requestAnimationFrame(tick); tick.on = 1; const b3 = window.body3d;
  if (b3?.deep || b3?.up && Math.abs(R / Rto - 1) < .001 && !hands.scrub && (tick.odd = !tick.odd)) { if (b3.deep) { b3((ms - lastT) / 1000); lastT = ms; } return; }      // a living insect comes first: the meadow behind it moves at half speed, or rests
  if (still < 3 && !b3?.up) pace(ms - lastT); frame(Math.min(.05, (ms - lastT) / 1000 || 0)); lastT = ms;
}
let slow = 0, ratio = 0, still = 0;
function pace(ms) {                                                         // a phone that cannot keep up gets a softer picture, not a jerky one
  if (ms > 200) return; slow = slow * .95 + ms * .05; if (slow > 27 && ratio > 1) { ratio = Math.max(1, ratio - .35); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); slow = 16; still = 0; }
}
function frame(dt) {
  clock += dt; U.uT.value = clock;
  if (hands.to != null) { day = lerp(day, hands.to, 1 - Math.exp(-dt * 9)); if (Math.abs(day - hands.to) < .4) { day = hands.to; hands.to = null; } }
  if (playing) { day = Math.min(play.to, day + playing * dt); if (day >= play.to) stop(); }
  if (!intro || intro.low) R = Math.exp(lerp(Math.log(R), Math.log(Rto), hands.pinch ? 1 : 1 - Math.exp(-dt * (Rto < 1 !== R < 1 || Math.abs(Math.log(R / Rto)) > 1 ? 2.3 : 5)))); if (Math.abs(R / Rto - 1) < .001) R = Rto;
  night += clamp(nightTo - night, -dt * .42, dt * .42); U.uNight.value = night;
  const moved = Math.abs(day - lastDay) > .15; if (moved || dirty) { U.uDay.value = day; paint(); if (meadow) { if (!intro?.run || Math.abs(day - (intro.gathered ?? -99)) > 30) { if (intro) intro.gathered = day; gather(); } grow(); if (close) card(close); } ribbon(); words(); lastDay = day; dirty = false; }
  const one = onMap() >= 0 || Nights.open || Rare.open ? 1 : 0; U.uFollow.value += (one - U.uFollow.value) * (1 - Math.exp(-dt * 4)); if (Math.abs(U.uFollow.value - one) < .01) U.uFollow.value = one;
  Beds.step(dt); if (intro) opening(dt); const { dive } = place(); if (R > 1 && !intro) { const t = R * Math.tan(FOV * Math.PI / 360), d = t * dockRoom() / innerHeight; Atlas.near(focus.x, focus.z - d, t * innerWidth / innerHeight, t - d, dt); } Nights.step(dt, night * (1 - dive)); if (Nights.open && Rto > 1 && !hands.pts.size) { const k = 1 - Math.exp(-dt * 3), n = Nights.open; focus.x = lerp(focus.x, X(n.at[0]), k); focus.z = lerp(focus.z, Z(n.at[1]) + (innerHeight > innerWidth ? .5 : .25), k); } cast(dt); drawSun();
  if (meadow) {
    if (Rto > 1 && R > 2.4) { leaveMeadow(); if (nightTo > .5) dirty = true; words(); ribbon(); }
    else {
      for (const b of meadow.insects) { if (b.wait > 0) { b.wait -= dt; b.life = 0; } b.step(dt, clock, inked(b.s) ? 1 : 0, b === close); tagAt(b, dive); }
      if (meadow.beds) Beds.names();
      live(dt);
      meadow.insects = meadow.insects.filter((b) => { if (b.gone && b.life <= 0) { b.free(); return false; } return true; });
      sprout(); meadow.plants = meadow.plants.filter((m) => { const q = m.userData; q.up = clamp(q.up + (q.going ? -dt * 1.8 : dt * 1.3)); if (q.going && !q.up) { pull(m); return false; } return true; });
      meadow.plants.forEach((m) => { m.material.uniforms.uRise.value = clamp(U.uRise.value * 1.5 - (m.userData.n % 7) * .07) * ease(0, 1, m.userData.up); m.material.uniforms.uA.value = m.userData.a * (close ? .3 : 1); }); weather();
    }
  }
  Wait.step(dive); Fronts.draw(dive); cities(dive); Rare.step(dive); Plan.step(dt); Kin.step(dt); With.step(dt); ringed(dive); revealing(dt); glows(dive);
  if ((wordT += dt) > .5) { wordT = 0; words(); }
  if (Rto === Rfit && !hands.pts.size && !intro) { const k = 1 - Math.exp(-dt * 3); for (const a of ['x', 'z']) focus[a] = Math.abs(focus[a] - REST[a]) < .002 ? REST[a] : lerp(focus[a], REST[a], k); }
  const key = [R, focus.x, focus.z, U.uDay.value, U.uFollow.value, night, U.uDraw.value].join(); if (meadow || parade.length && !calm || key !== frame.key) still = 0; else still++; frame.key = key;
  window.body3d?.(dt);
  if ((still < 3 || !tick.on) && !(Kin.open && Kin.on === 1)) renderer.render(scene, camera);
}
function tagAt(b, dive) {
  const shown = dive > .92 && !b.gone && b.life > .6 && !close; b.label.classList.toggle('on', shown); b.label.classList.toggle('pencil', !inked(b.s)); const hit = meadow.page.found.get(b.s), sub = yours(b.s) ? 'you saw it' : hit && !unseen(b.s) ? `first here ${dateOf(hit.doy)}` : ''; b.label.classList.toggle('new', !meadow.cold && unseen(b.s)); if (b.sub !== sub) { b.sub = sub; if (sub) b.label.dataset.n = sub; else delete b.label.dataset.n; } if (!shown) { if (b.low) b.label.style.opacity = ''; return; }
  v3.set(b.at[0], b.at[1] - (b.low ? b.low + (b.hang || 0) - .005 : (b.slot.fly ? .185 : .16) * meadow.grid.size + .025), 0).multiplyScalar(S).add(patch.position).project(camera); b.label.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,${b.low ? -8 : -22}%)`;
  if (b.low) { const y = (1 - v3.y) / 2 * innerHeight; b.at2 = [(v3.x + 1) / 2 * innerWidth, y]; const a = Math.abs(v3.x) > 1.3 || y < -40 ? 0 : Math.min(Beds.clear((v3.x + 1) / 2 * innerWidth - 50, y + 4), b.xy ? Beds.clear(b.xy[0], b.xy[1] - 8) : 1, 1 - ease(foot.y - 34, foot.y - 14, y)); b.seen = a >= .5; }
}
let cityEls; function cities(dive) {
  if (!cityEls) cityEls = data.base.cities.filter((c) => !/St\. Paul|Warren|Sterling|Independence|Naperville|Joliet|Aurora/.test(c[0])).map(([n, a, b], k) => { const e = document.createElement('span'); e.textContent = n; e.className = 'city'; $('cities').append(e); return { e, x: X(a), z: Z(b), k }; });
  const show = dive < .05 && R > 2 && !intro; $('cities').style.opacity = show ? (nightTo > .5 && !Nights.open ? .45 : 1) : 0; if (!show) return; const cap = R > 22 ? 6 : R > 12 ? 14 : 40;
  const used = data.pages.found.filter((f) => day >= f[4] && followed < 0 && YEAR === THIS).map((f) => { v3.set(X(f[1]), 0, Z(f[0])).project(camera); return [(v3.x + 1) / 2 * innerWidth - 24, (1 - v3.y) / 2 * innerHeight]; }).concat(Fronts.boxes); for (const c of cityEls) { v3.set(c.x, 0, c.z).project(camera); const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight, on = c.k < cap && x > 0 && x < innerWidth - 12 - c.e.textContent.length * 7.4 && y > 24 && !(y < 64 && x > innerWidth - 150) && y < foot.y - 14 && !used.some(([a, b]) => Math.abs(a - x) < 74 && Math.abs(b - y) < 20); if (on) used.push([x, y]); c.e.style.opacity = on ? 1 : 0; c.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
}
function size() {
  const w = innerWidth, h = innerHeight; ratio ||= Math.min(devicePixelRatio, 2); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); still = 0; camera.aspect = w / h; camera.updateProjectionMatrix(); U.uAsp.value = w / h;
  const t = Math.tan(FOV * Math.PI / 360), was = Rfit; Rfit = Math.max(6.35 / (t * w / h), 6.9 / t / (1 - (dockRoom() + 14) / h)); if (Rto > 1 && (Rto === was || !size.done)) R = Rto = Rfit; Object.assign(REST, { x: .15, z: .1 + (dockRoom() / 2 - 8) * 2 * Rfit * t / h + (h > w && h >= 770 ? .6 : 0) }); if (!size.done) Object.assign(focus, REST); size.done = 1; if (meadow) { const p = at, c = close; land(p.x, p.z); if (c) unlook(); } dirty = true;
}

// ------------------------------------------------------------------------------------------------ hands
const hands = { pts: new Map(), pinch: false, scrub: false, moved: 0 };
function under(cx, cy) { v3.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(camera).sub(camera.position); const k = -camera.position.y / v3.y; return [camera.position.x + v3.x * k, camera.position.z + v3.z * k]; }
function insectAt(cx, cy) { let best = null, bd = 54; for (const b of meadow?.insects || []) { if (b.gone) continue; if (!close && b.label.classList.contains('on')) { const q = b.label.getBoundingClientRect(); if (cx > q.left && cx < q.right && cy > q.top && cy < q.bottom) return b; } b.root.getWorldPosition(v3).project(camera); const d = Math.hypot((v3.x + 1) / 2 * innerWidth - cx, (1 - v3.y) / 2 * innerHeight - cy); if (d < bd) { bd = d; best = b; } } return best; }
const view = $('view');
view.addEventListener('pointerdown', (e) => { since = null; hands.skip = false; if (intro && !(intro.low && !intro.run && insectAt(e.clientX, e.clientY))) { skip(); hands.skip = true; } view.setPointerCapture(e.pointerId); hands.pts.set(e.pointerId, [e.clientX, e.clientY]); if (hands.pts.size === 1) { hands.moved = 0; hands.at = [e.clientX, e.clientY]; } if (hands.pts.size === 2) { const [a, b] = [...hands.pts.values()]; hands.pinch = true; hands.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); hands.R0 = R; hands.from = close; hands.mid = under((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); hands.c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!meadow) stop(); } });
view.addEventListener('pointermove', (e) => {
  const p = hands.pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; hands.moved += Math.hypot(dx, dy);
  if (hands.pinch && hands.pts.size > 1) { const [a, b] = [...hands.pts.values()]; reach(hands.R0 * hands.d0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), hands.mid, hands.c); }
  else if (meadow?.beds && !close && Rto < 1 && hands.moved > 6) { Beds.drag(dx, dy, (e.timeStamp - (hands.t || 0)) / 1000); hands.t = e.timeStamp; }
  else if (!meadow && hands.pts.size === 1 && hands.moved > 6) { const u = 2 * R * Math.tan(FOV * Math.PI / 360) / innerHeight; focus.x = clamp(focus.x - dx * u, -6.6, 6.6); focus.z = clamp(focus.z - dy * u, -6.4, 6.6); }
});
/** Set the distance from a gesture; crossing the tilt line picks the landing spot. */
function reach(r, mid, c) {
  r = clamp(r, .05, Rfit * 1.05);
  if (r < R_TILT && !meadow) { if (Plan.can() && !Plan.open) Plan.show(Rare.nearest(...c)); if (Rare.open || cellAt(...mid)[1] > .55) r = R_TILT; else land(...mid); }
  if (r > R_TILT) { const k = 1 - r / R; if (!meadow && k > 0) { focus.x += (mid[0] - focus.x) * k; focus.z += (mid[1] - focus.z) * k; } else if (!meadow) { const back = ease(Rfit * .55, Rfit, r) * .15; focus.x = lerp(focus.x, REST.x, back); focus.z = lerp(focus.z, REST.z, back); } }
  if (r < R_MEADOW * .8 && meadow && !close) { const b = insectAt(...c); if (b) { close = b; live.from = day; live.on = false; card(b); } else r = R_MEADOW * .8; }
  if (close) r = Math.max(r, closeR() * .6);
  if (r > R_MEADOW * .95 && close) { close = null; $('card').hidden = true; }
  Rto = R = r;
}
/** Finish a pinch or a wheel turn in the direction it was going: outwards is up a level (portrait, meadow, map), inwards is down one. */
function settle() {
  const out = R / hands.R0; hands.pinch = false; hands.moved = 99; dirty = true;
  if (R > R_TILT) { if (out > 1.25 && Nights.shut()) Rto = Rfit; return; }
  if (out > 1.08) { if (hands.from && R < R_MEADOW * 1.6) unlook(); else rise(); }
  else if (meadow && followed >= 0 && followed !== GUEST && out < 1) seek(followed);
  else if (out < .92 || R < 1) Rto = close ? closeR() : meadow ? R_MEADOW : R_MIN_MAP;
  else Rto = meadow && R < 2 ? R_MEADOW : R_MIN_MAP;
}
const up = (e) => {
  const at0 = hands.at, had = hands.pts.delete(e.pointerId); if (hands.pinch) { if (hands.pts.size < 2) settle(); return; }
  if (meadow?.beds && e.timeStamp - (hands.t || 0) > 90) Beds.v.x = Beds.v.y = 0;                // held still before letting go: it stays there
  if (had && Rto < 1 && !close && !meadow?.beds && e.type === 'pointerup' && Math.abs(e.clientX - at0[0]) > 44 && Math.abs(e.clientX - at0[0]) > 1.4 * Math.abs(e.clientY - at0[1])) return walk(e.clientX < at0[0] ? 1 : -1);
  if (!had || hands.moved > 9 || e.type === 'pointercancel') return;
  if (Rto < 1) { const b = insectAt(e.clientX, e.clientY); if (!close) { if (b) look(b); } else if (b !== close) b ? look(b) : unlook(); } else if (!meadow) { const b = parade.find((b) => !b.gone && b.air > .5 && Math.hypot(b.xy[0] - e.clientX, b.xy[1] - e.clientY + 14) < 50); if (b) meet(b); else if (Rare.open && !Plan.open) Rare.tap(e.clientX, e.clientY); else if (!hands.skip) { const [x, z] = under(e.clientX, e.clientY), n = nightTo > .5 && !Nights.open && NIGHTS.find((n) => n.d && Math.hypot(X(n.d.lng) - x, Z(n.d.lat) - z) < .62); n ? Nights.show(n) : dive(x, z); } }
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // iOS: the drawing zooms, never the page
let wheelT; view.addEventListener('wheel', (e) => { e.preventDefault(); if (!wheelT) { hands.R0 = R; hands.from = close; } reach(R * Math.exp(clamp(e.deltaY, -90, 90) * (e.ctrlKey ? .012 : .0032)), under(e.clientX, e.clientY), [e.clientX, e.clientY]); clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; settle(); }, 220); }, { passive: false });
/** The line under a finger works like a video's: take hold anywhere and it moves from where it is, so the finger never has to cover the handle.
 *  Slowly, it goes day by day; quickly, it keeps up. A tap goes to that day. A mouse, which hides nothing, takes the handle to itself. */
const line = { get t() { const n = Nights.open; return n ? clamp(n.k / (n.d.amt.length - 1)) : (day - D0) / (D1 - D0); }, set t(v) { const n = Nights.open; if (n) n.k = clamp(v) * (n.d.amt.length - 1); else day = lerp(D0, D1, clamp(v)); }, under: (e) => { const r = rib.getBoundingClientRect(); return clamp((e.clientX - r.left - 14) / (r.width - 28)); } };
const grab = (e) => { if (e.button) return; const played = playing || Nights.open && Nights.run; arrive(); e.currentTarget.setPointerCapture(e.pointerId); stop(); Nights.run = false; hands.scrub = { x: e.clientX, x0: e.clientX, at: e.timeStamp, t0: e.timeStamp, v: 0, far: 0, played }; if (e.pointerType === 'mouse' && e.currentTarget === rib) line.t = line.under(e); dirty = true; };
const scrub = (e) => { const g = hands.scrub; if (!g) return; const dx = e.clientX - g.x; g.far = Math.max(g.far, Math.abs(e.clientX - g.x0)); if (e.pointerType === 'mouse' && e.currentTarget === rib) line.t = line.under(e);
  else if (g.far > 4) { g.v = lerp(g.v, Math.abs(dx) / Math.max(1, e.timeStamp - g.at), .5); line.t += dx / (rib.clientWidth - 28) * clamp(.3 + g.v * 2.6, .3, 1); } g.x = e.clientX; g.at = e.timeStamp;
  if (g.far > 4 && close && LIFE[close.sp.name] && !kept.lived) { kept.lived = 1; keep(); } };
const letgo = (e) => { const g = hands.scrub; if (!g) return; hands.scrub = false; dirty = true; if (e.type === 'pointercancel' || g.far > 4 || e.timeStamp - g.t0 > 500 || e.pointerType === 'mouse' && e.currentTarget === rib) return; if (e.currentTarget !== rib) { if (!Nights.open && !Plan.open && !Kin.open) Years.show(); return; } const t = line.under(e); if (Nights.open) line.t = t; else hands.to = Math.abs(t - (TODAY - D0) / (D1 - D0)) * rib.clientWidth < 12 ? stopAt() : lerp(D0, D1, t); };
for (const el of [rib, $('date')]) { el.addEventListener('pointerdown', grab); el.addEventListener('pointermove', scrub); el.addEventListener('pointerup', letgo); el.addEventListener('pointercancel', letgo); }
$('date').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!Nights.open && !Plan.open && !Kin.open) Years.show(); } });
const nudge = (n) => { arrive(); stop(); const v = Nights.open; if (v) { Nights.run = false; v.k = clamp(v.k + Math.sign(n), 0, v.d.amt.length - 1); return; } day = clamp(day + n, D0, D1); };
rib.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1, PageDown: -7, PageUp: 7 }[e.key]; if (k) { e.preventDefault(); nudge(k); } });
addEventListener('keydown', (e) => { if (!$('sheet').hidden || document.activeElement === rib) ; else if (Kin.open && /^Arrow/.test(e.key)) nudge(e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1); else if (Plan.open && /^Arrow/.test(e.key)) Plan.drag({ ArrowLeft: 90, ArrowRight: -90 }[e.key] || 0, { ArrowUp: 90, ArrowDown: -90 }[e.key] || 0); else if (meadow?.beds && !close && /^Arrow/.test(e.key)) { const a = Beds.to || Beds.at, w = Math.min(1.6, Beds.view().w * .6); Beds.go(a.x + ({ ArrowRight: w, ArrowLeft: -w }[e.key] || 0), a.y + ({ ArrowUp: .7, ArrowDown: -.7 }[e.key] || 0)); } else if (e.key === 'ArrowRight') walk(1); else if (e.key === 'ArrowLeft') walk(-1);
  if (e.key === 'Escape') { if (!$('sheet').hidden) $('sheet').hidden = true; else back(); } });
$('play').onclick = () => { arrive(); if (Nights.open) { Nights.run = !Nights.run; $('play').classList.toggle('on', Nights.run); return; } playing ? stop() : play(D1, meadow ? 9 : 16); }; $('back').onclick = back; $('c-wake').onclick = awake; $('c-more').onclick = () => { $('card').classList.toggle('open'); card(close); };
sun.onclick = () => { arrive(); if (Nights.open) { Nights.shut(); Rto = Rfit; } nightTo = nightTo > .5 ? 0 : 1; if (nightTo && followed >= 0 && !who(followed).n || !nightTo && followed >= 0 && who(followed).n) unfollow(); dirty = true; words(); sun.setAttribute('aria-label', nightTo ? 'Bring back the day' : 'Turn to night'); };
const wide = (p) => { arrive(); stop(); $('sheet').hidden = false; for (const k of ['find', 'about', 'page', 'mine', 'proof', 'when-s']) $(k).hidden = k !== p; $('page').parentNode.scrollTop = 0; };
/** The page as a list: what nobody has recorded here yet, the likely ones and the rare ones. */
function openPage() {
  const { likely, rare, recorded } = meadow.page, cell = meadow.cell; wide('page'); $('page').parentNode.scrollTop = 0;
  $('p-line').textContent = `${recorded.toLocaleString('en-US')} species are on record within about 5 miles. These are expected but missing.`;
  for (const [id, l] of [['p-likely', likely], ['p-rare', rare]]) { $(id).previousElementSibling.hidden = !l.length; $(id).className = l.some((o) => o.s >= 0) ? 'pics' : ''; $(id).replaceChildren(...l.map((o) => {
    const a = document.createElement(o.s >= 0 ? 'button' : 'a'), c = document.createElement('canvas'), t = document.createElement('span'), n = document.createElement('b'), i = document.createElement('i'), q = document.createElement('em');
    if (o.s >= 0) a.onclick = () => choose(o.s); else { a.href = `https://www.inaturalist.org/taxa/${o.taxon}`; a.target = '_blank'; a.rel = 'noopener'; } c.width = c.height = 112; n.textContent = o.name; q.textContent = odds(o.chance);
    if (o.s >= 0) { i.textContent = `peaks ${dateOf(bestDay(o.s, cell))}`; thumb(c, o.s); } else { i.textContent = o.latin === o.name ? 'no drawing' : o.latin; c.style.visibility = 'hidden'; }
    t.append(n, i); a.append(t, q, c); return a; })); }
}
function thumb(c, s, own) {
  if (Drawn.has(s)) return Drawn.thumb(c, s, own);
  const had = art.has(s), [body, wing] = artOf(s), z = c.width / 112, g = c.getContext('2d'), y0 = Math.min(body.box.y, wing ? wing.box.y : 9), y1 = Math.max(body.box.y + body.box.h, wing ? wing.box.y + wing.box.h : -9), w = Math.max(body.box.x + body.box.w, wing ? wing.box.x + wing.box.w : 0), u = 108 / Math.max(y1 - y0, 2 * w), my = (y0 + y1) / 2;
  const put = (p, f) => { g.save(); g.scale(z, z); g.translate(56, 56); if (f) g.scale(-1, 1); g.drawImage((own ? p.ink : p.pen).image, p.box.x * u, (my - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u); g.restore(); }; if (wing) { put(wing); put(wing, 1); } put(body); if (!had) { for (const p of art.get(s)) if (p) { p.ink.dispose(); p.pen.dispose(); } art.delete(s); }
}
$('b-page').onclick = openPage; $('sure').onclick = () => howSure(followed).catch(() => say('No signal. Try again.')); $('next').onclick = () => walk(1); $('prev').onclick = () => walk(-1);
$('w-where').onclick = () => { wide('find'); $('q').value = ''; list(''); $('all').hidden = !(Rto < 1 || Nights.open); if (matchMedia('(pointer: fine)').matches) $('q').focus(); };
$('w-what').onclick = () => { $('w').value = ''; wide('mine'); openWhat(); if (!Rare.list) Rare.ask().then((l) => l.length && openWhat()); if (matchMedia('(pointer: fine)').matches) $('w').focus(); }; $('w').oninput = () => openWhat(); $('every').onclick = () => choose(-1);
$('all').onclick = () => { $('sheet').hidden = true; if (Nights.shut()) Rto = Rfit; else if (close) follow(close.s); else rise(); };
$('near').onclick = () => { const say1 = (t) => { $('near').lastChild.textContent = t; }; if (!navigator.geolocation) return say1('Not available in this browser'); say1('Looking…'); navigator.geolocation.getCurrentPosition(({ coords: c }) => { say1(''); const x = X(c.longitude), z = Z(c.latitude); if (cellAt(x, z)[1] > .55) return say1('Outside the seven states Hatch covers'); go(x, z); }, () => say1('Location is off'), { timeout: 9000, maximumAge: 6e5 }); };
$('key').onclick = () => wide('about'); for (const e of document.querySelectorAll('.how')) e.onclick = () => wide('about'); $('sheet').onclick = (e) => { if (e.target === $('sheet') || e.target.closest('.x')) $('sheet').hidden = true; };
function list(q) { q = q.trim().toLowerCase(); $('towns').replaceChildren(...TOWNS.filter((t) => t[0].toLowerCase().includes(q)).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 60).map((t) => { const b = document.createElement('button'); b.textContent = t[0]; b.onclick = () => go(X(t[1]), Z(t[2])); return b; })); if (!$('towns').children.length) $('towns').textContent = 'No match. You can also tap the map.'; }
$('q').oninput = (e) => list(e.target.value);
/** A prediction that came true: go to its page a few days before the photo, and let the season run through that day. */
let cameTrue = -1; function reveal(k) {
  const [lat, lng, s, , doy] = data.pages.found[k]; cameTrue = k; arrive(); $('sheet').hidden = true; stop(); Nights.shut(); followed = -1; close = null; $('card').hidden = true; nightTo = 0; if (Rto < 1) R = Math.max(R, .9);
  day = calm ? doy : doy < COLD ? doy - 6 : Math.max(COLD, doy - 7); land(X(lng), Z(lat)); Rto = R_MEADOW; dirty = true; reveal.on = calm ? null : { s, doy, page: meadow, t: 0 }; if (calm) say(cheer(s));
}
const cheer = (s) => `First record here: ${CAST[s].name}. Hatch predicted it.`;
function revealing(dt) {
  const v = reveal.on; if (!v) return; if (meadow !== v.page || close || hands.scrub) { reveal.on = null; return; }
  if (!v.ran && R < .5 && (v.t += dt) > 1.3) { v.ran = true; play(v.doy < COLD ? Math.min(COLD - .5, v.doy + 1) : v.doy + 1, 2.4); }
  if (v.ran && day >= v.doy) { say(cheer(v.s)); reveal.on = null; }
}
/** Where predictions came true, ringed on the map once the season reaches the day. */
let rings; function ringed(dive) {
  if (!rings) rings = data.pages.found.map(([lat, lng, , , doy], k) => { const e = document.createElement('button'); e.className = 'ring'; e.setAttribute('aria-label', `A prediction that came true: ${CAST[data.pages.found[k][2]].name}`); e.onclick = () => reveal(k); $('cities').after(e); return { e, x: X(lng), z: Z(lat), doy }; });
  const show = dive < .05 && R > 2 && !intro && Rto > 1 && followed < 0 && !Wait.open && !Rare.open && nightTo < .5 && YEAR === THIS; for (const o of rings) { const on = show && day >= o.doy; o.e.classList.toggle('on', on); if (!on) continue; v3.set(o.x, 0, o.z).project(camera); o.e.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; }
}
/** The big nights, named on the night map. */
function glows(dive) {
  for (const n of NIGHTS) if (n.d) {
    if (!n.tag) { n.tag = document.createElement('button'); n.tag.className = 'glow'; n.tag.textContent = `Mayflies ${n.date.slice(-4)}`; n.tag.onclick = () => Nights.show(n); $('cities').after(n.tag); }
    const on = dive < .05 && R > 2 && !intro && Rto > 1 && night > .6 && !Nights.open && !Wait.open && followed < 0; n.tag.classList.toggle('on', on); if (!on) continue;
    v3.set(X(n.at[0]), 0, Z(n.at[1])).project(camera); n.tag.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-38px)`;
  }
}
$('hits').onclick = () => reveal((cameTrue + 1) % data.pages.found.length);
function go(x, z) { arrive(); $('sheet').hidden = true; if (close) followed = close.s; if (Rto < 1) R = Math.max(R, .9); dive(x, z); }
$('blank').onclick = () => { const C = data.cells.length, k = clamp(Math.round((day - data.days[0]) / 8), 0, data.days.length - 1), l = data.cells.map((_, c) => [data.seen[k * C + c] + Math.random() * 30, c]).sort((a, b) => a[0] - b[0]); go(...data.cells[(l.find(([, c]) => pageAt(...data.cells[c]).first.size > 3) || l[0])[1]]); };

/** The sun, or the moon as it really stood that night (new moon: 18 January 2026, then every 29.53 days). */
function drawSun() {
  const moon = night > .5, phase = (((day - 18.8) / 29.5306) % 1 + 1) % 1, key = moon ? Math.round(phase * 28) : 'sun'; if (key === drawSun.key) return; drawSun.key = key;
  const c = document.createElement('canvas'), g = c.getContext('2d'), T = 2 * Math.PI; c.width = c.height = 184; g.translate(92, 92); g.lineCap = 'round';
  // a pen stroke from a to b, thick in the middle or at its start
  const pen = (f, w, n = 22) => { const l = [], q = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = f(t), [u, v] = f(t + .01), m = Math.hypot(u - x, v - y) || 1, h = w(t) / 2; l.push([x - (v - y) / m * h, y + (u - x) / m * h]); q.unshift([x + (v - y) / m * h, y - (u - x) / m * h]); } g.beginPath(); [...l, ...q].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  if (moon) {
    // lines curve round the ball; they thin out toward the lit side and stop there
    const r = 58, sx = phase < .5 ? 1 : -1, lx = Math.sin(phase * T), lz = -Math.cos(phase * T), lit = (x, y) => (x * lx + Math.sqrt(Math.max(0, 1 - x * x - y * y)) * lz); g.beginPath(); g.arc(0, 0, r, 0, T); g.fillStyle = '#2c365f'; g.fill(); g.save(); g.clip();
    const d = g.getImageData(0, 0, 184, 184), p = d.data; for (let j = 0; j < 184; j++) for (let i = 0; i < 184; i++) { const x = (i - 91.5) / r, y = (j - 91.5) / r; if (x * x + y * y > 1) continue; const v = ease(-.02, .16, lit(x, y)), m = [[-.32, -.30, .30], [.18, -.36, .22], [.34, -.02, .20], [-.45, .10, .22], [-.10, .34, .13]].reduce((a, [u, w, q]) => a + .16 * ease(1.1, .75, Math.hypot(x - u, y - w) / q), 0), k = 4 * (j * 184 + i), t = [246 * (1 - m), 238 * (1 - m), 214 * (1 - m * .8)]; for (let e = 0; e < 3; e++) p[k + e] = lerp(p[k + e], t[e], v); } g.putImageData(d, 0, 0);
    for (let k = -11; k <= 11; k++) { const y0 = k / 11.5, w = Math.sqrt(1 - y0 * y0), at1 = (t) => [r * w * (2 * t - 1), r * (y0 + .10 * (1 - (2 * t - 1) ** 2) * (1 - y0 * y0))]; g.fillStyle = 'rgba(44,40,58,.8)'; pen(at1, (t) => { const [x, y] = at1(t), v = lit(x / r, y / r); return v < 0 ? 0 : 2.6 * ease(.55, .02, v); }, 44); g.fillStyle = 'rgba(148,162,206,.55)'; pen(at1, (t) => { const [x, y] = at1(t), v = lit(x / r, y / r); return v > 0 ? 0 : 1.1 + .8 * Math.max(0, -v * -sx); }, 44); }
    g.restore(); g.strokeStyle = '#c9cfe4'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, T); g.stroke();
  } else {
    // sixteen rays, straight and waving by turns, round a disc shaded with hoops
    const ink1 = '#3a2716'; for (let k = 0; k < 16; k++) { const a = k * T / 16 + .06, wave = k % 2, r0 = 50, r1 = wave ? 80 : 86, f = (o) => (t) => { const q = lerp(r0, r1, t), b = a + (wave ? .07 * Math.sin(t * 7) * (1 - t * .3) : 0) + o * (1 - t) / q; return [q * Math.cos(b), q * Math.sin(b)]; }; g.fillStyle = '#eeb04f'; pen(f(0), (t) => 11.5 * (1 - t) + .4); g.fillStyle = ink1; pen(f(5.6), (t) => 1.1 + .4 * (1 - t)); pen(f(-5.6), (t) => 2.2 * (1 - t * .5)); pen((t) => f(-1.6)(t * .7), (t) => 1.5 * (1 - t)); }
    g.beginPath(); g.arc(0, 0, 45, 0, T); g.fillStyle = '#f3b851'; g.fill(); const lg = g.createRadialGradient(-15, -17, 4, 0, 0, 46); lg.addColorStop(0, 'rgba(255,236,178,.95)'); lg.addColorStop(.6, 'rgba(255,214,120,.2)'); lg.addColorStop(1, 'rgba(206,116,34,.55)'); g.fillStyle = lg; g.fill();
    g.fillStyle = ink1; for (let k = 0; k < 9; k++) { const q = 43 - k * 4.1, m = 1.75 - k * .16; if (m > .1) pen((t) => { const b = .82 + (t - .5) * 2 * m; return [q * Math.cos(b), q * Math.sin(b)]; }, (t) => (2.5 - k * .17) * Math.sin(Math.PI * t), 40); }
    g.strokeStyle = ink1; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 45, 0, T); g.stroke();
  }
  $('sun-c').replaceChildren(c);
}

// ------------------------------------------------------------------------------------------------ sound, and your own journal
/** Who is singing here now. Crickets are not among the drawn insects, but every meadow has them. */
function listen() {
  const on = Rto < 1 && meadow; $('b-ear').hidden = !on; $('b-ear').classList.toggle('on', Chorus.playing); if (!Chorus.playing) return; if (!on) return Chorus.off();
  const here = (f) => clamp(meadow.here.filter((s) => f(CAST[s])).length / 3), pan = (k) => ((k * .618) % 1) * 1.4 - .7, singers = meadow.cold ? [] : [['katydid', meadow.peak[CAST.findIndex((c) => c.leaf)] > 1e-4 ? .7 : 0], ['treecricket', .6], ['fieldcricket', .6], ['cicada', meadow.peak[CAST.findIndex((c) => c.k === 'cicada')] > 1e-4 ? .5 : 0], ['grasshopper', here((c) => c.k === 'hopper')], ['bumblebee', here((c) => /Bumble|Carpenter/.test(c.name))], ['honeybee', here((c) => /Honey/.test(c.name)) * 1.5]].map(([kind, amount], k) => ({ kind, amount: Math.min(1, amount), pan: pan(k + 1) }));
  Chorus.scene({ day: (Math.round(day) - 1) % 365 + 1, night: nightTo > .5 ? .55 + .45 * night : .5 * night, singers });
}
$('b-ear').onclick = async () => { if (Chorus.playing) Chorus.off(); else await Chorus.on(); listen(); };
$('c-inat').addEventListener('click', () => { const m = yours(close.s); if (m) { m.sent = 1; keep(); setTimeout(() => close && card(close), 600); } });
$('c-mine').onclick = () => { const s = close.s, m = yours(s); if (m) kept.mine.splice(kept.mine.indexOf(m), 1); else kept.mine.push({ i: CAST[s].i, lng: LNG(at.x), lat: LAT(at.z), on: today(Math.max(0, Math.round(TODAY - day))) }); keep(); card(close); words(); };
/** Every insect, to write on the label. In ink: photographed lately (here, or anywhere in the Midwest from the map), or seen by you. */
const pics = new Map(), wanted = new Set(); let eye;
function openWhat() {
  const q = $('w').value.trim().toLowerCase(), here = Rto < 1 && meadow, cold = day >= COLD, mine = new Map(kept.mine.map((m) => [m.i, m])), lately1 = new Set();
  if (!here) for (let k = 0; k < data.n; k++) if (data.doy[k] <= day && (cold || data.doy[k] > day - data.lately)) lately1.add(data.sp[k]);
  const now = (s) => (cold ? 0 : here ? share(s, meadow.cell, day) / Math.max(1e-6, meadow.peak[s]) > .12 ? share(s, meadow.cell, day) : 0 : data.regional[s][clamp(Math.round((day - data.days[0]) / 8), 0, data.days.length - 1)]), dark = nightTo > .5, out = CAST.map((c, s) => now(s) * (!dark || c.n ? 1 : .01)), got = (s) => mine.has(CAST[s].i) || (here ? inked(s) : lately1.has(s));
  const rank = CAST.map((_, s) => s).filter((s) => !q || `${CAST[s].name} ${data.species[s].latin} ${All.of.get(CAST[s].i)?.[3] || ''}`.toLowerCase().includes(q)).sort((a, b) => mine.has(CAST[b].i) - mine.has(CAST[a].i) || out[b] - out[a] || CAST[a].name.localeCompare(CAST[b].name));
  const due = kept.mine.filter((m) => !m.sent).length; $('mine-n').textContent = mine.size ? `You have seen ${mine.size} of ${CAST.length}.${due ? ` ${due} not posted.` : ''}` : ''; $('mine-n').hidden = !mine.size; $('wait-b').hidden = $('kin-b').hidden = !!q; $('wait-b').textContent = kept.wait?.length ? `Waiting for ${kept.wait.length}` : 'Waiting list'; $('every').hidden = !!q || !Wait.open &&  !(close || followed >= 0 || Rare.open); $('firsts').hidden = !!q || !here || meadow.cold || !meadow.page.first.size; if (here) $('firsts').textContent = `Not yet seen ${meadow.place}`;
  eye ||= new IntersectionObserver((l) => l.forEach((e) => (e.isIntersecting ? wanted.add(e.target) : wanted.delete(e.target))), { root: $('page').parentNode, rootMargin: '200px' }); eye.disconnect(); wanted.clear();
  $('mine-l').replaceChildren(...rank.map((s) => { const c = CAST[s], d = document.createElement('button'), k = document.createElement('canvas'), n = document.createElement('span'), m = mine.get(c.i); k.width = k.height = 150; d.dataset.s = s; d.className = `${got(s) ? 'own' : ''} ${out[s] || cold ? '' : 'off'}`; n.textContent = c.name; d.append(k, n); if (m) { const i = document.createElement('i'); i.textContent = `you, ${dateOf(dayOf(m.on))}`; d.append(i); } d.onclick = () => choose(s); eye.observe(d); return d; }));
  const risk = Rare.list || [], hit = q ? risk.filter((o) => `${o.name} ${o.latin}`.toLowerCase().includes(q)) : []; $('rare').hidden = !!q || !risk.length; if (risk.length) $('rare').textContent = `At risk (${risk.length})`;
  $('rare-l').replaceChildren(...hit.map((o) => { const b = document.createElement('button'), i = document.createElement('small'); b.className = 'big'; i.textContent = SEARCH[o.id] ? 'At risk, with a search guide' : 'At risk'; b.append(o.name, i); b.onclick = () => Rare.show(o); return b; }));
  const more = others(q); if (!rank.length) $('mine-l').textContent = hit.length || more || !All.rest ? '' : 'No match.';
  const run = openWhat.run = {}, some = () => { if (openWhat.run !== run || $('mine').hidden || $('sheet').hidden) return; const t = performance.now(); for (const d of wanted) { wanted.delete(d); eye.unobserve(d); thumb(d.firstChild, +d.dataset.s, d.classList.contains('own')); if (performance.now() - t > 9) break; } setTimeout(some, 30); }; some();
}
$('wait-b').onclick = () => Wait.show(); $('c-wait').onclick = () => Wait.toggle(close.s); $('c-with').onclick = () => With.show(); $('kin-b').onclick = () => Kin.show(); $('c-kin').onclick = () => Kin.show(close.s); $('firsts').onclick = openPage; $('rare').onclick = () => Rare.show(Rare.list[0]);
/** How this animal's drawing was checked, and what in it is still an estimate. */
$('c-proof').onclick = async () => {
  const s = close.s, box = $('proof').lastElementChild, young = stageOf(close), get = window.body3d?.proof?.(s, young) || (young ? () => Young.proof(s, young) : null) || (() => Drawn.proof(s)), cap = (t) => t[0].toUpperCase() + t.slice(1); $('proof').firstElementChild.textContent = young ? 'Sources' : `Sources: ${CAST[s].name}`; box.textContent = 'Loading'; wide('proof');
  let e; try { e = await get(); } catch { box.textContent = 'No signal. Try again.'; return; } if (!close || close.s !== s) return; box.replaceChildren();
  const el = (t, x, href) => { const n = document.createElement(t); n.textContent = x; if (href) { n.href = href; n.target = '_blank'; n.rel = 'noopener'; } return n; }, tell = (h, ...kids) => { const p = el('p', ''); p.append(el('b', h), ' ', ...kids); box.append(p); }, links = (l) => l.flatMap((u, k) => [k ? ', ' : '', el('a', k + 1, u)]), of = (b) => [...new Set(e.parts.filter((p) => p.basis === b && !own.includes(p)).map((p) => p.what))].join(', ');
  if (e.young) {
    const y = e.young, by = (p) => el('a', `${p.who.replace(/^\(c\) |, (some|no) rights reserved.*$/g, '')}, ${p.lic}`, p.link), names = (p) => { const i = el('i', p.of.split(' ').length > 1 ? p.of : `${p.of} (not named more closely)`); return i; };
    y.photos.forEach((p) => (p.kin ? tell('Drawn from a related species:', names(p), ', because no open photo of this one was found. Photo: ', by(p), '.') : tell(y.hand ? 'Drawn from its anatomy, checked against a photo:' : 'Drawn from a photo:', by(p), '.')));
    if (y.own) tell('Animal:', 'the drawing of the adult.'); if (y.words) tell('Estimated:', 'drawn from written descriptions.'); if (y.adult) tell('Combined:', 'the empty case and the adult are two drawings.');
    if (y.place) tell('Setting:', ...(y.set ? ['drawn from photos by ', ...y.set.flatMap((p, k) => [k ? '; ' : '', by(p)]), '. '] : []), 'Not to scale.'); if (y.photos.some((p) => /SA$/.test(p.lic))) tell('License:', 'same as the photo.'); return;
  }
  if (!e.parts) {
    const a = e.credit && (e.link ? el('a', e.credit, e.link) : e.credit);
    if (e.from_ === 'marks') tell('Drawn from:', 'field marks. No open museum photo with spread wings was found.'); else tell(e.from_ === 'photo' ? 'Drawn from a photo of a living one:' : 'Drawn from a museum specimen:', a, e.sex ? `. A ${e.sex}.` : '.');
    if (e.colour) tell('Colours:', 'some adjusted by eye, because museum specimens fade.'); tell('Estimated:', `how it holds its ${e.posed || 'legs and feelers'}${e.wings ? `; its wings follow ${e.wings}` : ''}.`); return;
  }
  const alive = [...new Set(e.living)], src = [...new Set(e.parts.filter((p) => p.basis === 'sourced').flatMap((p) => p.links))], from = [e.specimen.place, e.specimen.date].filter(Boolean).join(', ');
  tell('Drawn from a museum specimen:', e.specimen.record ? el('a', e.specimen.credit, e.specimen.record) : e.specimen.credit, from ? `. ${from}.` : '.', ` ${e.form.replace(/\.?$/, '.')}`);
  tell('Colours checked', `against ${alive.length} photos of living ones: `, ...links(alive.slice(0, 8)), '.');
  // what was measured in this very insect or its genus, spelled out; the rest, from wider relatives, stays a list of parts and sources
  const own = e.parts.filter((p) => p.fact && /species|genus/.test(p.level) && p.fact !== 'none');
  if (own.length) tell('Measured:', ...own.flatMap((p, k) => [k ? '; ' : '', `${p.what}, ${p.fact} `, el('a', p.level === 'genus' ? '(its genus)' : '(this insect)', p.links[0])]), '.');
  if (src.length) tell('From published measurements:', of('sourced'), '. ', ...links(src.slice(0, 12)), '.'); if (of('estimated')) tell('Estimated:', of('estimated') + '.'); if (of('simplified')) tell('Simplified:', of('simplified') + '.'); if (e.notes?.length) tell('Known issues:', cap(e.notes.join('; ')).replace(/\.?$/, '.'));
  box.append(el('p', 'Photos: iNaturalist.'));
}; $('now').onclick = () => { arrive(); stop(); if (YEAR !== THIS) return Years.set(THIS); hands.to = stopAt(); dirty = true; };

(async () => {
  try {
    await Promise.all([load(), Drawn.open(), Young.open()]); data.top = CAST.map((_, s) => { let m = 0; const T = data.days.length, C = data.cells.length; for (let k = s * T * C; k < (s + 1) * T * C; k++) m = Math.max(m, data.expect[k]); return 10 ** (m / 255 * 5 - 5); });
    if (document.fonts) await Promise.race([document.fonts.load('400 19px "Instrument Serif"'), new Promise((r) => setTimeout(r, 1500))]);
    data.regional = CAST.map((_, s) => data.days.map((d) => { let t = 0; for (let c = 0; c < data.cells.length; c += 9) t += share(s, c, d); return t; }));
    $('load-n').textContent = 'Loading'; await new Promise((q) => setTimeout(q, 30)); build(); drawSun(); size(); addEventListener('resize', size); document.body.classList.add('ready');
    window.journal = { choose, go, look, unlook, awake, reveal, rise, follow, play, stop, dive, set: (d) => { arrive(); stop(); day = d; }, frame, state: () => ({ R, Rto, day, mine: kept.mine, home: kept.home, intro: !!intro, n: meadow?.insects.map((b) => [b.sp.name, lately(b.s)]) }), night: () => sun.onclick(), insects: () => meadow.insects, skip: arrive, begin, intro: () => intro };
    begin();
    if (!window.HOLD) requestAnimationFrame(tick);
  } catch (e) { console.error(e); $('load-n').textContent = 'Could not load. Please reload.'; }
})();
