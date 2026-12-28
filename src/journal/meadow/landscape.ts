// The view behind the insects: an oak savanna with a stream, engraved once for each look of the year (scripts/take-drawings.mjs). It
// stands behind the meadow as one picture. While it loads, or without a signal, the painted ground and sky are there instead.
import { program, type Program, unitSquare, bind } from '../gl/gl.ts';
import { NOISE } from '../gl/noise.ts';
import { pictureTexture } from '../gl/picture.ts';
import { ease, follow, lerp } from '../rules/maths.ts';
import { BACK, LAND, type Look, looksOn, MIDDLE, nextLook, standsAt, stripFor } from '../rules/landscape.ts';
import { S } from '../rules/zoom.ts';
import { type Turn, turned } from '../bloom/turns.ts';
import type { View } from '../view.ts';

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;uniform vec3 uAt;uniform vec2 uSize;out vec2 vU;
void main(){vU=vec2(at.x,at.y*2.);gl_Position=uCam*vec4(uAt+vec3((at.x-.5)*uSize.x,(vU.y-.5)*uSize.y,0.),1.);}`; // twice as high as it is: above the drawing the sky is bare paper
const FRAGMENT = `uniform sampler2D uP,uQ;uniform float uMix,uSoft,uNight,uA,uVeil,uFlip,uGold,uMist,uT,uSide,uRain,uCloud,uPan,uTilt;in vec2 vU;${NOISE}
void main(){float Y=vU.y+uTilt;float two=0.;if(Y<0.){Y=mod(Y,.22);two=abs(Y/.11-1.);two=smoothstep(.35,.85,two);}else if(uTilt<0.)two=1.-smoothstep(0.,.07,Y); /* from above there is only grass, from below only sky */if(uTilt>0.)Y=mix(Y,.915+abs(mod(Y-.935,.04)-.02),step(.935,Y));
 float x=1.-abs(1.-mod(vU.x+uPan,2.));vec2 v=vec2(mix(x,1.-x,uFlip),1.-min(Y,1.));vec3 c;
 /* from one season to the next in patches */
 if(uMix<=0.)c=texture(uP,v).rgb;else if(uMix>=1.)c=texture(uQ,v).rgb;
 else{float n=.6*vn(v*vec2(60.,46.))+.4*vn(v*vec2(300.,230.));c=mix(texture(uP,v).rgb,texture(uQ,v).rgb,smoothstep(-uSoft,uSoft,uMix*(1.+2.*uSoft)-uSoft-n));}
 if(two>0.){vec2 o=vec2(fract(v.x*.83+.31),1.-mod(Y+.11,.22));c=mix(c,mix(texture(uP,o).rgb,texture(uQ,o).rgb,step(.5,uMix)),two);} /* one piece of it over the seams of the other */
 float up=Y-${(1 - LAND.horizon / LAND.h).toFixed(4)};c=mix(c,vec3(.972,.950,.902),clamp(uVeil*(.35+smoothstep(-.1,.42,Y))*(1.-1.2*max(uTilt,0.)),0.,1.));
 if(uCloud>0.){ /* a lid of cloud, ruled like the rest of the sky, and the colour gone out of the land */
  float g=dot(c,vec3(.3,.55,.15)),n=.5*vn(vec2(vU.x*2.2+uT*.010,vU.y*6.))+.32*vn(vec2(vU.x*6.+uT*.016,vU.y*15.))+.18*vn(vec2(vU.x*17.+uT*.02,vU.y*40.)),dim=.55*uCloud+.45*uRain;
  float y=vU.y*150.+1.6*vn(vec2(vU.x*9.,vU.y*5.)),w=fwidth(y),line=1.-smoothstep(0.,1.6*w,abs(fract(y)-.5)-.40*smoothstep(.36,.80,n)*dim),lid=smoothstep(.02,.16,up);
  c=mix(c,vec3(g)*vec3(.96,.99,1.04),.42*dim)*(1.-.12*dim);c=mix(c,vec3(.52,.575,.64),(.24+.26*uRain)*line*lid*smoothstep(.24,.46,n));
  c=mix(c,vec3(.80,.835,.86),uRain*.42*exp(-abs(up)*6.));}
 if(uGold>0.){ /* a cool sky above, rose and gold where the sun is, and its light raking over the grass */
  float side=uSide>0.?vU.x:1.-vU.x,by=length(vec2((side-.80)*1.5,up*2.1));
  vec3 sky=mix(vec3(.90,.915,.965),uSide>0.?vec3(1.,.80,.66):vec3(1.,.84,.80),smoothstep(.62,.02,up));sky=mix(sky,vec3(1.,.90,.62),.9*exp(-by*by*9.));
  vec3 land=mix(vec3(.90,.89,.93),vec3(1.05,.97,.78),smoothstep(.0,1.,side)*smoothstep(-.6,0.,up));
  c=mix(c,c*mix(land,sky*1.02,smoothstep(-.015,.03,up)),uGold);}
 if(uMist>0.){ /* lies in the hollows, thickest over the stream, and thins upwards */
  float n=.55*vn(vec2(vU.x*7.+uT*.03,vU.y*26.))+.45*vn(vec2(vU.x*19.-uT*.05,vU.y*60.));
  c=mix(c,vec3(.985,.945,.90),uMist*clamp(smoothstep(.20,-.02,up)*smoothstep(-.42,-.05,up)*(.35+1.1*n),0.,.92));}
 if(uNight>0.){
  vec3 d=c*vec3(.20,.25,.42)+vec3(.02,.03,.07);d+=vec3(.05,.07,.12)*smoothstep(.30,.06,up)*smoothstep(-.03,.10,up); /* the last light, over the trees and not cut off along the ground */
  vec2 q=vU*vec2(150.,78.),i=floor(q),f=fract(q)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);f-=vec2(fract(h*91.7)-.5,fract(h*47.3)-.5)*.7;
  d+=vec3(.75,.80,.92)*step(.90,h)*(1.-smoothstep(.03,.09+.05*fract(h*13.),length(f)))*smoothstep(.10,.34,up)*(1.-.94*smoothstep(.15,.8,uCloud));
  c=mix(c,d,uNight);c*=mix(vec3(1.),vec3(.86,.83,1.0),4.*uNight*(1.-uNight)*smoothstep(-.02,.06,up));c+=vec3(.30,.13,-.06)*uNight*(1.-uNight)*2.4*exp(-abs(up)*7.);
 }
 colour=vec4(c*uA,uA);}`;

const KEEP = 3; // pictures on the graphics card, 8 MB each on a phone
const AGAIN = 20_000; // ms, after one could not be had

export class Landscape {
  /** it hides the ground and the sky altogether, so they need not be drawn */
  covers = false;
  private readonly gl: WebGL2RenderingContext;
  private readonly noise: WebGLTexture;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly still: boolean;
  private readonly have = new Map<Look, { texture: WebGLTexture; used: number }>();
  private readonly busy = new Set<Look>();
  private readonly lost = new Map<Look, number>();
  private strip = 0;
  private shown: { p: WebGLTexture; q: WebGLTexture; mix: number; soft: number } | null = null;
  private here = 0;
  private veil = 0.34;
  private settled = 0;

  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture, still: boolean) {
    this.gl = gl;
    this.noise = noise;
    this.still = still;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
  }
  /** Ready before anyone goes down, so that the way there ends in this picture and not in plain paint. */
  warm(day: number): void {
    this.prog.use();
    if (!this.strip) return;
    const { from, to, mix } = looksOn(day);
    this.want(mix < 0.5 ? from : to);
  }

  /** The picture, asked for if it is not here. A phone keeps only the strip it can show. */
  want(look: Look): WebGLTexture | null {
    const have = this.have.get(look);
    if (have) {
      have.used = performance.now();
      return have.texture;
    }
    if (this.busy.has(look) || performance.now() < (this.lost.get(look) ?? 0)) return null;
    this.busy.add(look);
    const { strip } = this;
    pictureTexture(this.gl, `view/${look}${strip <= MIDDLE ? '-mid' : ''}.webp`, { middle: strip })
      .then(
        (texture) => {
          if (strip !== this.strip) return this.gl.deleteTexture(texture); // the screen has turned
          this.have.set(look, { texture, used: performance.now() });
          for (const [old, o] of [...this.have].sort((a, b) => a[1].used - b[1].used).slice(0, -KEEP)) {
            this.gl.deleteTexture(o.texture);
            this.have.delete(old);
          }
        },
        () => this.lost.set(look, performance.now() + AGAIN),
      )
      .finally(() => this.busy.delete(look));
    return null;
  }

  /** `fade`: 0-1, how far the meadow has stepped back for one insect. */
  step(dt: number, v: View, open: boolean, fade: number): void {
    const strip = stripFor(v);
    if (strip !== this.strip) {
      this.strip = strip;
      for (const o of this.have.values()) this.gl.deleteTexture(o.texture);
      this.have.clear();
      this.shown = null;
      this.here = 0;
    }
    this.covers = false;
    if (!open) {
      this.settled = 0;
      return;
    }
    const { from, to, mix } = looksOn(v.day);
    const p = mix < 1 ? this.want(from) : null;
    const q = mix > 0 ? this.want(to) : null;
    const soft = from === 'winter' || to === 'winter' ? 0.16 : 0.5; // snow has an edge
    if ((p || mix >= 1) && (q || mix <= 0)) this.shown = { p: (p ?? q)!, q: (q ?? p)!, mix, soft };
    else if (p || q) this.shown = { p: (p ?? q)!, q: (p ?? q)!, mix: 0, soft }; // the other is still coming; when both are, what is there stays
    const near = (a: number, b: number, t: number) => (this.still || Math.abs(b - a) < 0.004 ? b : lerp(a, b, follow(1 / t, dt)));
    this.here = near(this.here, Number(this.shown !== null), 0.25);
    this.veil = near(this.veil, v.night > 0.5 ? lerp(0.14, 0.08, fade) : lerp(0.34, 0.1, fade), 0.3);
    this.covers = this.alpha(v) > 0.995;
    if ((this.settled += dt) > 4 && this.settled - dt <= 4) this.want(nextLook(v.day)); // for the first turn of the season
  }
  private alpha = (v: View) => this.here * ease(0.1, 0.6, v.rise);

  /** `aside`: how far the view has moved along, metres; the picture goes with it, a little slower. `turn`: how far one has walked round the
   *  open insect. The land goes by behind it, there and back again in its mirror image, so that a whole round ends where it began;
   *  from below there is sky behind it, from above grass. `flat`: it lies on the ground, so one begins above it */
  draw(v: View, aside: number, turn: Turn | null = null, flat = false): void {
    const a = this.alpha(v);
    if (!this.shown || a <= 0.002) return;
    const { gl, prog } = this;
    const { p, q, mix, soft } = this.shown;
    const { wide, tall, middle } = standsAt(v, this.strip);
    if (a > 0.995) gl.disable(gl.BLEND);
    else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    prog.use();
    const pan = turn ? -(2 * Math.atan2(turn[flat ? 2 : 1], turn[3])) / Math.PI : 0;
    const up = turn ? turned(turn, flat ? [0, 0, 1] : [0, 1, 0]) : [0, 1, 0];
    const tilt = (up[2]! > 0 ? -0.8 : -0.6) * up[2]!; // the sine of how far down one looks
    prog.set({
      uCam: v.camera, uAt: [v.spot.x + 0.92 * aside * S, middle * S, v.spot.z - BACK * S], uSize: [wide * S, tall * S], uNight: v.night, uA: a, uMix: mix, uSoft: soft,
      uVeil: this.veil, uFlip: Number(v.seed > 3), uGold: v.gold, uMist: v.mist, uSide: v.side, uRain: v.rain, uCloud: v.cloud, uPan: pan, uTilt: tilt, uT: this.still ? 0 : v.time, uNoise: bind(gl, 0, this.noise), uP: bind(gl, 1, p), uQ: bind(gl, 2, q),
    });
    this.square.draw();
  }
}
