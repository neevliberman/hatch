// The paper, the washes, the pencil hatching and, close in, the meadow's own ground: one large square, all in its shader.
import { NOISE } from '../gl/noise.ts';
import { bind, drawingTexture, program, type Program, unitSquare } from '../gl/gl.ts';
import { haze } from '../rules/outdoors.ts';
import { type Point, xOf, zOf } from '../rules/space.ts';
import { S } from '../rules/zoom.ts';
import type { View } from '../view.ts';

type Ring = [lng: number, lat: number][];
export interface BaseMap {
  core: Ring[];
  near: Ring[];
  water: Ring[];
  rivers: Ring[];
  cities: [name: string, lng: number, lat: number, ...rest: unknown[]][];
}

/** The map picture's side, degrees, centred on the origin. */
const MAP = 14.6;
const FIELD = 112; // the washes' grid
const REACH = Math.sqrt(2.5); // how far a cell's wash runs
const GROUND = 90; // the paper runs on well past the map

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;out vec2 vW;
void main(){vW=(at-.5)*${GROUND}.;gl_Position=uCam*vec4(vW.x,0.,vW.y,1.);}`;

const FRAGMENT = `
uniform sampler2D uLand,uField;uniform float uDive,uNight,uFollow,uFar,uSnow,uDraw;uniform vec2 uAt;uniform vec3 uPig,uHaze;in vec2 vW;${NOISE}
/* pencil strokes a steady width on screen at any zoom: two spacings, one fading into the next */
float hatch(vec2 p,float px){float per=px*7.,l=log2(per),f=fract(l),a=exp2(floor(l)),b=a*2.;
 float w=vn(p/a*.35)*.5;float u=p.x*.8+p.y*.6;
 float la=abs(fract(u/a+w*.3)-.5)*a,lb=abs(fract(u/b+w*.3)-.5)*b;
 return mix(1.-smoothstep(px*.35,px*1.1,la),1.-smoothstep(px*.35,px*1.1,lb),smoothstep(.55,.95,f));}
void main(){
 vec2 w=vW,uv=w/${MAP.toFixed(1)}+.5;float px=length(fwidth(w))*.7+1e-6;
 float lamp=0.;vec3 paper=vec3(.972,.950,.902)+(.5-fbm(w*9.))*.022;vec3 c=paper;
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
  /* lakes: a cool wash, deeper off the shore */
  float wv=b.y*(1.-smoothstep(6.05,6.55,w.x));c=mix(c,vec3(.63,.75,.88),wet*wv*(.34+.34*n+wash(fbm(w*1.3+7.),.5)*.2));
  float ink=F.r*(1.-uFollow);
  /* pencil: hatching where insects are expected; none beyond a meadow or under snow */
  float bare=pencil*(1.-uDive)*(1.-uSnow);
  if(bare>0.){
   float want=mix(.8,F.g,uFollow);
   float ht=hatch(w,px)*smoothstep(.06,.5,want)+hatch(vec2(w.x,-w.y)*1.02+3.,px)*smoothstep(.55,.9,want)*uFollow;
   c=mix(c,vec3(.33,.32,.36),bare*land*ht*(.5-.36*smoothstep(.2,.8,ink))*(.5+.6*n2)*mix(1.,.3+1.5*F.g,uFollow));
  }
  /* ink: washes laid one over another as more of what is expected is photographed */
  float v=ink+(n-.5)*.34+(n2-.5)*.1;vec3 p2=mix(uPig,uPig*uPig,.55);
  float L=wash(v,.16)*.26+wash(v,.36)*.24+wash(v,.56)*.26+wash(v,.76)*.3;
  c=mix(c,c*mix(vec3(1.),mix(uPig,p2,clamp(L-.35,0.,1.)),clamp(L*1.35,0.,1.)*pencil),land);lamp=clamp(L,0.,1.)*land*pencil*(1.-uSnow)*(1.-uDive);
  /* snow: from the north, in patches with a dried edge, blue in its hollows; ice on the lakes */
  if(uSnow>0.){
   float lies=smoothstep(-.05,.05,uSnow*1.7-.45*(w.y+7.)/14.-.12-n*.75-n2*.3)*pencil;
   vec3 white=mix(vec3(.985,.985,.99),vec3(.80,.86,.95),clamp(wash(fbm(w*3.3+30.),.56)*.4+wash(fbm(w*8.+3.),.62)*.22,0.,1.));
   c=mix(c,white,land*lies*.92);c=mix(c,vec3(.90,.94,.98),wet*wv*uSnow*.5*smoothstep(.54,.56,n));
  }
 }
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
 c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07)+vec3(.38,.27,.10)*lamp,uNight);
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

  draw(v: View): void {
    const { gl } = this;
    gl.disable(gl.BLEND);
    this.prog.use();
    this.prog.set({
      uCam: v.camera, uDive: v.dive, uNight: v.night, uFollow: v.following, uFar: v.horizon, uAt: [v.spot.x, v.spot.z], uPig: v.pigment,
      uSnow: v.snow, uDraw: v.drawn, uHaze: haze(v.night),
      uNoise: bind(gl, 0, this.noise), uLand: bind(gl, 1, this.land), uField: bind(gl, 2, this.field),
    });
    this.square.draw();
  }
}
