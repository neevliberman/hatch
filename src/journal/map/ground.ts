// The paper, the engraved land and lakes (or, until those are here, washes and pencil hatching) and, close in, the meadow's own ground:
// one large square, all in its shader.
import { NOISE } from '../gl/noise.ts';
import { bind, drawingTexture, program, type Program, unitSquare } from '../gl/gl.ts';
import { haze } from '../rules/outdoors.ts';
import { MAP } from '../rules/sheets.ts';
import { type Point, xOf, zOf } from '../rules/space.ts';
import { S } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import type { Sheets } from './sheets.ts';

type Ring = [lng: number, lat: number][];
export interface BaseMap {
  core: Ring[];
  near: Ring[];
  water: Ring[];
  rivers: Ring[];
  cities: [name: string, lng: number, lat: number, ...rest: unknown[]][];
}

const FIELD = 112; // the washes' grid
const REACH = Math.sqrt(2.5); // how far a cell's wash runs
const GROUND = 90; // the paper runs on well past the map

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;out vec2 vW;
void main(){vW=(at-.5)*${GROUND}.;gl_Position=uCam*vec4(vW.x,0.,vW.y,1.);}`;

const FRAGMENT = `
uniform sampler2D uLand,uField,uPenT,uF0,uF1,uF2,uF3,uF4,uF5;uniform vec3 uTile0,uTile1,uTile2,uTile3,uTile4,uTile5;uniform sampler2D uTableA,uTableB;uniform float uNeed,uDots;uniform float uUse[5];uniform vec3 uFlower[5];uniform float uAtlas,uFine,uDive,uNight,uFollow,uFar,uSnow,uDraw;uniform vec2 uAt;uniform vec3 uPig,uHaze;in vec2 vW;${NOISE}
/* pencil strokes a steady width on screen at any zoom: two spacings, one fading into the next */
float hatch(vec2 p,float px){float per=px*7.,l=log2(per),f=fract(l),a=exp2(floor(l)),b=a*2.;
 float w=vn(p/a*.35)*.5;float u=p.x*.8+p.y*.6;
 float la=abs(fract(u/a+w*.3)-.5)*a,lb=abs(fract(u/b+w*.3)-.5)*b;
 return mix(1.-smoothstep(px*.35,px*1.1,la),1.-smoothstep(px*.35,px*1.1,lb),smoothstep(.55,.95,f));}
/* What an insect needs (rules/needs.ts), one flower to each patch of country: of the patches where people have looked, as many bear a plant's
   color as have that plant photographed near by. */
vec4 strew(vec2 w,mat2 turn,float size,float dot_){
 vec2 p=turn*w,cell=floor(p/size);vec4 r=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9)),dot(cell,vec2(97.3,57.1))))*43758.5453);
 vec2 at=(cell+.5+(r.xy-.5)*.7)*size;vec2 uv=at*turn/${MAP.toFixed(1)}+.5;float blur=max(0.,log2(size/.018));
 vec4 a=textureLod(uTableA,uv,blur);vec2 b=textureLod(uTableB,uv,blur).rg;if(b.g<.12)return vec4(0.);
 float has[5]=float[5](a.r,a.g,a.b,a.a,b.r),most=1e-4,so=0.;vec3 c=vec3(-1.);
 for(int i=0;i<5;i++)most+=uUse[i];
 for(int i=0;i<5;i++){float to=so+uUse[i]*min(1.,has[i]/b.g)/max(most,1.);if(r.z>=so&&r.z<to)c=uFlower[i];so=to;}
 if(c.r<0.)return vec4(0.);
 float wide=dot_*(1.15+.75*r.w),d=length(p-at);float o=1.-smoothstep(wide-dot_*.45,wide+dot_*.45,d);return vec4(mix(c,c*c,.35+.4*smoothstep(0.,wide,d)),1.)*o;}
/* one sheet of the finer drawing: its place, and how far it is here (z) */
void sheet(sampler2D t,vec3 at,vec2 q,inout vec3 e){if(at.z<=0.)return;vec2 p=q-at.xy;vec3 f=texture(t,p,-.6).rgb;e=mix(e,f,at.z*step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.));}
void main(){
 vec2 w=vW,uv=w/${MAP.toFixed(1)}+.5;float px=length(fwidth(w))*.7+1e-6;
 float lamp=0.;vec3 chalk=vec3(0.),paper=vec3(.972,.950,.902)+(.5-fbm(w*9.))*.022;vec3 c=paper;
 vec2 m=(w-uAt)/${S.toFixed(2)};float g=fbm(m*vec2(.5,1.1)+3.)+.22*fbm(m*2.3),far=smoothstep(7.,26.,length(m*vec2(1.,.8))+g*6.);
 /* the map shows until the meadow has covered it, and beyond the meadow, out to the horizon */
 if((uDive<1.||far>0.)&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
  /* x: land, y: water. Sharpened back to about a pixel, however far the drawing is blown up */
  vec2 b=texture(uLand,uv).rg;vec2 e=clamp(fwidth(b),.02,.5);b=smoothstep(.5-e,.5+e,b);
  float n=fbm(w*2.6),n2=fbm(w*9.+4.);
  vec2 wob=(vec2(fbm(w*1.7),fbm(w*1.7+9.))-.5)*.02;
  vec2 F=texture(uField,uv+wob).rg;
  float land=b.x*(1.-b.y);
  /* the opening: the lakes fill in behind the pen (pen.ts), then pencil comes up from the south */
  float wet=1.,pencil=1.;
  if(uDraw<1.){float from=length((w-vec2(1.3,-.2))*vec2(.85,1.));wet=1.-smoothstep(-.9,.2,from+2.4*(vn(w*.9)-.5)*min(1.,from*.5)-(uDraw-.16)*17.);pencil=1.-smoothstep(-.8,.2,7.-w.y+1.6*(n-.5)-(uDraw-.42)*30.);}
  float wv=b.y*(1.-smoothstep(6.05,6.55,w.x)),ink=F.r*(1.-uFollow);vec3 d=c;
  if(uAtlas<1.){
  /* lakes: a cool wash, deeper off the shore */
  d=mix(d,vec3(.63,.75,.88),wet*wv*(.34+.34*n+wash(fbm(w*1.3+7.),.5)*.2));
  /* pencil: hatching where insects are expected; none beyond a meadow or under snow */
  float bare=pencil*(1.-uDive)*(1.-uSnow);
  if(bare>0.){
   float want=mix(.8,F.g,uFollow);
   float ht=hatch(w,px)*smoothstep(.06,.5,want)+hatch(vec2(w.x,-w.y)*1.02+3.,px)*smoothstep(.55,.9,want)*uFollow;
   d=mix(d,vec3(.33,.32,.36),bare*land*ht*(.5-.36*smoothstep(.2,.8,ink))*(.5+.6*n2)*mix(1.,.3+1.5*F.g,uFollow));
  }
  /* ink: washes laid one over another as more of what is expected is photographed */
  float v=ink+(n-.5)*.34+(n2-.5)*.1;vec3 p2=mix(uPig,uPig*uPig,.55);
  float L=wash(v,.16)*.26+wash(v,.36)*.24+wash(v,.56)*.26+wash(v,.76)*.3;
  d=mix(d,d*mix(vec3(1.),mix(uPig,p2,clamp(L-.35,0.,1.)),clamp(L*1.35,0.,1.)*pencil),land);lamp=clamp(L,0.,1.)*land*pencil*(1.-uSnow)*(1.-uDive);
  /* snow: from the north, in patches with a dried edge, blue in its hollows; ice on the lakes */
  if(uSnow>0.){
   float lies=smoothstep(-.05,.05,uSnow*1.7-.45*(w.y+7.)/14.-.12-n*.75-n2*.3)*pencil;
   vec3 white=mix(vec3(.985,.985,.99),vec3(.80,.86,.95),clamp(wash(fbm(w*3.3+30.),.56)*.4+wash(fbm(w*8.+3.),.62)*.22,0.,1.));
   d=mix(d,white,land*lies*.92);d=mix(d,vec3(.90,.94,.98),wet*wv*uSnow*.5*smoothstep(.54,.56,n));
  }
  }
  if(uAtlas>0.){
   vec3 k=c,e=texture(uPenT,uv,-.6).rgb;
   if(uFine>0.){vec2 q=uv*4.;vec3 g=e;sheet(uF0,uTile0,q,g);sheet(uF1,uTile1,q,g);sheet(uF2,uTile2,q,g);sheet(uF3,uTile3,q,g);sheet(uF4,uTile4,q,g);sheet(uF5,uTile5,q,g);e=mix(e,g,uFine);}
   float tree=smoothstep(.06,.16,e.b)*land,ever=tree*(1.-smoothstep(.33,.45,e.b)),leafy=tree-ever,own=clamp((e.b-.5)*2.,0.,1.);
   float here=smoothstep(.06,.62,ink+(n-.5)*.10),fall=smoothstep(.02,.30,uPig.r-uPig.g); /* autumn, by the color of the day */
   /* what one insect needs: flowers strewn over a pencil map, and hardly a line where nobody has looked */
   float follow=uFollow*(1.-uNeed),told=1.;vec4 flowers=vec4(0.);
   if(uNeed>0.){
    float l=log2(px*uDots*3.6),f=smoothstep(.3,.7,fract(l)),step_=exp2(floor(l));
    flowers=strew(w,mat2(.91,.41,-.41,.91),step_,px*uDots)*(1.-f)+strew(w,mat2(.8,.6,-.6,.8),step_*2.,px*uDots)*f;flowers*=uNeed*land*(1.-uSnow);
    told=mix(1.,smoothstep(.02,.4,textureLod(uTableB,uv+wob*.5,3.).g),uNeed);here*=1.-uNeed;ever*=1.-uNeed;leafy=tree-ever;
   }
   vec3 pig=uPig*mix(vec3(1.16,1.02,.80),vec3(1.05,1.06,1.),fall),deep=pig*pig*vec3(.95,.86,.72);
   /* lakes: clear near the shore, blue lines that follow it */
   k=mix(k,vec3(.80,.875,.93),wet*wv*(.55+.25*n));k=mix(k,vec3(.90,.94,.97),wv*uSnow*.6);
   /* color where they have been photographed: the ground a little, each tree its own */
   vec3 g0=mix(vec3(1.),pig,.5*here);
   vec3 turned=own<.36?vec3(1.02,.80,.28):own<.7?vec3(.86,.36,.16):own<.86?vec3(.72,.20,.14):vec3(.62,.66,.34);
   vec3 gt=mix(vec3(1.),mix(pig,mix(mix(pig*vec3(1.08,1.04,.78),deep*1.3,own),turned/g0,fall*.9),.92),here*leafy);
   gt=mix(gt,mix(vec3(1.),vec3(.44,.56,.46),max(.35+.65*here,uSnow)),ever);
   k=mix(k,k*g0*mix(vec3(1.),gt,tree*(1.-uSnow*(1.-ever))),land*pencil);
   k=mix(k,vec3(.985,.988,.992),land*uSnow*pencil*(1.-.9*ever));
   /* one insect: the pencil shades the country where it is expected */
   k=mix(k,k*vec3(.80,.79,.80),land*follow*pencil*smoothstep(.04,.9,F.g)*.75*(1.-uSnow));
   float line=e.r*pencil*(1.-uDive);vec3 lead=mix(vec3(.40,.385,.40),mix(vec3(.16,.13,.11),deep*.40,.6),here);lead=mix(lead,vec3(.36,.39,.47),uSnow);
   k=mix(k,lead,line*land*mix(mix(.66,.95,here),.18+.62*smoothstep(0.,.8,F.g),follow*(1.-uSnow))*mix(.34,1.,told));
   k=mix(k,vec3(.20,.35,.50),e.g*wv*wet*(1.-uDive)*mix(.95,.5,uSnow));
   k=mix(k,flowers.rgb/max(flowers.a,1e-4),flowers.a*.92);
   /* by night the pen is chalk, warm where they have been photographed, on dark country and darker water */
   chalk=(mix(vec3(.50,.58,.80),vec3(.98,.78,.42),here*.75)*line*land*mix(.42+.30*here,.14+.5*F.g,follow)+vec3(.34,.48,.78)*e.g*wv*wet*(1.-uDive)*.55)*uAtlas;
   vec3 dark=mix(vec3(.105,.135,.25),vec3(.075,.105,.225),wv)*mix(1.,.86,tree)*(1.-.35*line*land);
   k=mix(k,(dark-vec3(.02,.03,.07))/vec3(.20,.25,.42),uNight*(1.-uDive));
   c=mix(d,k,uAtlas);lamp=mix(lamp,here*(.10+.28*leafy)*land*pencil*(1.-uSnow)*(1.-uDive),uAtlas);
  }else c=d;
 }else if(uDive<1.)c=mix(c,vec3(.425,.42,.4286),uAtlas*uNight*(1.-uDive)); /* the same dark paper beyond the drawing's edge */
 if(uDive>0.){
  /* the meadow's own ground takes over close in */
  vec3 gg=mix(uPig,vec3(.62,.74,.42),.35);
  vec3 gr=paper*mix(vec3(1.),gg,.75*clamp((wash(g,.53)*.42+wash(g,.63)*.36+wash(g,.76)*.34)*(1.-.55*smoothstep(.1,1.1,m.y)),0.,1.));
  if(uSnow>0.){
   vec3 white=mix(vec3(.985),vec3(.74,.82,.94),clamp(wash(fbm(m*vec2(.6,1.7)+9.),.5)*.34+wash(fbm(m*vec2(1.1,2.6)),.62)*.3,0.,1.));
   gr=mix(gr,white,smoothstep(-.04,.04,uSnow*1.25-g*.72-.18)*.96);
  }
  c=mix(c,gr,uDive*(1.-far));
 }
 /* night: the map's ink is lamplight */
 c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07)+vec3(.38,.27,.10)*lamp+chalk,uNight);
 if(uDive>0.)c=mix(c,uHaze,smoothstep(uFar*.25,uFar,length(w-uAt))*uDive);
 colour=vec4(c,1.);}`;

/** Twice the area a ring goes round, negative for a lake's shore and positive for an island's. */
const turns = (r: Ring) => r.reduce((t, [x, y], k) => t + (r[(k || r.length) - 1]![0] * y - x * r[(k || r.length) - 1]![1]), 0);

/** Land in red, water in green. The pen lines go on top as real lines (pen.ts), so this can stay small. */
function landPicture(gl: WebGL2RenderingContext, base: BaseMap): WebGLTexture {
  const k = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = k;
  const g = canvas.getContext('2d', { alpha: false })!;
  g.fillRect(0, 0, k, k);
  g.globalCompositeOperation = 'lighter';
  const outline = (rings: Ring[]) => {
    const path = new Path2D();
    for (const ring of rings) ring.forEach(([lng, lat], n) => path[n ? 'lineTo' : 'moveTo']((xOf(lng) / MAP + 0.5) * k, (zOf(lat) / MAP + 0.5) * k));
    return path;
  };
  const fill = (rings: Ring[], colour: string) => {
    g.fillStyle = colour;
    for (const ring of rings) g.fill(outline([ring]));
  };
  fill(base.core, '#f00');
  // the borders are drawn more coarsely than the shores: a little extra land leaves no bare paper between the two
  g.strokeStyle = '#f00';
  g.lineWidth = (0.07 / MAP) * k;
  g.stroke(outline(base.core));
  fill(base.water.filter((r) => turns(r) < 0), '#0f0');
  g.globalCompositeOperation = 'multiply'; // islands, listed among the waters but going round the other way
  fill(base.water.filter((r) => turns(r) >= 0), '#f00');
  return drawingTexture(gl, canvas);
}

export class Ground {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly land: WebGLTexture;
  private readonly field: WebGLTexture;
  private readonly noise: WebGLTexture;
  /** what the followed insect needs, once it is asked for: where each was photographed (data/needs.ts), and its color */
  private table: { a: WebGLTexture; b: WebGLTexture; flowers: number[] } | null = null;
  /** 0-1: how far the map is about that; and how much each plant counts on the day */
  need = 0;
  use: readonly number[] = [0, 0, 0, 0, 0];
  private readonly texels = new Uint8Array(FIELD * FIELD * 2);
  /** each field texel's five nearest cells and their weights, or none far from all */
  private readonly near: { texel: number; cells: number[]; weights: number[] }[] = [];

  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture, base: BaseMap, cells: readonly Point[]) {
    this.gl = gl;
    this.noise = noise;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
    this.land = landPicture(gl, base);
    this.field = gl.createTexture();
    bind(gl, 0, this.field);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, FIELD, FIELD);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.findNeighbours(cells);
  }

  private findNeighbours(cells: readonly Point[]): void {
    // only the cells in the squares around a texel are measured: a tenth of the time
    const square = (x: number, z: number) => Math.floor(x / REACH) * 1000 + Math.floor(z / REACH);
    const squares = new Map<number, number[]>();
    cells.forEach(({ x, z }, k) => {
      const at = square(x, z);
      squares.set(at, [...(squares.get(at) ?? []), k]);
    });
    for (let j = 0; j < FIELD; j++)
      for (let i = 0; i < FIELD; i++) {
        const x = ((i + 0.5) / FIELD - 0.5) * MAP;
        const z = ((j + 0.5) / FIELD - 0.5) * MAP;
        // the five nearest, nearest first
        const close: [distance: number, cell: number][] = [];
        for (let r = -1; r <= 1; r++)
          for (let c = -1; c <= 1; c++)
            for (const k of squares.get(square(x + c * REACH, z + r * REACH)) ?? []) {
              const d = (cells[k]!.x - x) ** 2 + (cells[k]!.z - z) ** 2;
              if (d >= REACH ** 2 || (close.length === 5 && d >= close[4]![0])) continue;
              const at = close.findIndex(([other]) => d < other);
              close.splice(at < 0 ? close.length : at, 0, [d, k]);
              close.length = Math.min(5, close.length);
            }
        if (!close.length || close[0]![0] > 0.5) continue;
        const w = close.map(([d]) => 1 / (d + 0.012));
        const total = w.reduce((a, b) => a + b);
        this.near.push({ texel: j * FIELD + i, cells: close.map(([, k]) => k), weights: w.map((v) => v / total) });
      }
  }

  /** Lay the table: `one` and `two` are data/needs.ts pictures(), `across` squares wide. */
  lay(across: number, one: Uint8Array, two: Uint8Array, flowers: readonly (readonly number[])[]): void {
    const { gl } = this;
    const picture = (texels: Uint8Array, inside: number, format: number) => {
      const t = gl.createTexture();
      bind(gl, 0, t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, inside, across, across, 0, format, gl.UNSIGNED_BYTE, texels);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    for (const t of this.table ? [this.table.a, this.table.b] : []) gl.deleteTexture(t);
    this.table = { a: picture(one, gl.RGBA8, gl.RGBA), b: picture(two, gl.RG8, gl.RG), flowers: flowers.flat() };
  }

  /** The washes for a day. Per cell, 0-255: how much of what is expected was photographed, and how much of the followed insect is
   *  expected. */
  paint(seen: Float32Array, expected: Float32Array): void {
    for (const { texel, cells, weights } of this.near) {
      let a = 0;
      let b = 0;
      for (let k = 0; k < cells.length; k++) {
        a += seen[cells[k]!]! * weights[k]!;
        b += expected[cells[k]!]! * weights[k]!;
      }
      this.texels[2 * texel] = a;
      this.texels[2 * texel + 1] = b;
    }
    const { gl } = this;
    bind(gl, 0, this.field);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FIELD, FIELD, gl.RG, gl.UNSIGNED_BYTE, this.texels);
  }

  draw(v: View, sheets: Sheets): void {
    const { gl } = this;
    gl.disable(gl.BLEND);
    this.prog.use();
    this.prog.set({
      uCam: v.camera, uDive: v.dive, uNight: v.night, uFollow: v.following, uFar: v.horizon, uAt: [v.spot.x, v.spot.z], uPig: v.pigment,
      uSnow: v.snow, uDraw: v.drawn, uHaze: haze(v.night),
      uNoise: bind(gl, 0, this.noise), uLand: bind(gl, 1, this.land), uField: bind(gl, 2, this.field), ...sheets.uniforms(3),
      uNeed: this.table ? this.need : 0,
    });
    if (this.table && this.need > 0) this.prog.set({ uTableA: bind(gl, 10, this.table.a), uTableB: bind(gl, 11, this.table.b), uDots: v.ratio, 'uUse[0]': this.use, 'uFlower[0]': this.table.flowers });
    this.square.draw();
  }
}
