// The leaf under an insect that has the page to itself: common milkweed, green in summer and dry from October. Only for those that walk
// or settle (`rests`); butterflies and dragonflies keep the air. Drawn by draw/burin/perch.py.
import { reachOf } from '../art/pictures.ts';
import { bind, placeMatrix, program, type Program, unitSquare } from '../gl/gl.ts';
import { pictureTexture } from '../gl/picture.ts';
import { ease } from '../rules/maths.ts';
import { S } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import type { Insect } from './insect.ts';
import { VERTEX } from './painter.ts';

type Leaf = 'leaf' | 'leaf-dry';
const SHAPE = 1792 / 853; // the picture, height to width
const BLADE = 0.45; // the middle of the blade, from the top
const TILT = 0.13; // radians
const AGAIN = 20_000; // ms, after a picture could not be had

const STALK = 0.5; // of its height: how far its stalk runs on under the picture, out of sight

const FRAGMENT = `uniform sampler2D uG;uniform float uA,uNight;in vec2 vU;
void main(){vec4 c=texture(uG,vec2(vU.x,min((1.-vU.y)*${(1 + STALK).toFixed(2)},.985)));if(c.a<.004)discard;
 c.rgb=mix(c.rgb,vec3(.965,.953,.905)*c.a,.20*(1.-uNight)); // under paper, so that the insect stands out
 c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);colour=c*uA;}`;

export const rests = (b: Insect): boolean => !b.bed && !b.winter && b.sp.k !== 'fly' && b.sp.k !== 'dragon' && b.sp.k !== 'damsel';

export class Perch {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly have = new Map<Leaf, WebGLTexture | null>();

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
  }

  private get(leaf: Leaf): WebGLTexture | null {
    if (!this.have.has(leaf)) {
      this.have.set(leaf, null);
      pictureTexture(this.gl, `view/${leaf}.webp`, { alpha: true, small: true }).then(
        (t) => this.have.set(leaf, t),
        () => setTimeout(() => this.have.delete(leaf), AGAIN),
      );
    }
    return this.have.get(leaf)!;
  }

  /** Says whether the leaf is there, so that the insect can cast its shadow on it. */
  draw(v: View, b: Insect, alpha: number): boolean {
    const { gl, prog } = this;
    const texture = this.get(v.day > 278 || v.day < 118 ? 'leaf-dry' : 'leaf');
    if (!texture || alpha <= 0) return false;
    const { wide } = reachOf(b.sp.i);
    const width = Math.max(2.9 * wide * b.length, (1.75 * (b.high - b.low)) / SHAPE / 0.86);
    const height = width * SHAPE;
    const side = b.s % 2 ? 1 : -1;
    const { x, y } = b.aim;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    prog.set({
      uCam: v.camera, uModel: placeMatrix(v.spot.x + x * S, (y + (b.low + b.high) / 2) * S, v.spot.z, 0, 0, TILT * side, S, side),
      uBox: [-width / 2, -height * (1 - BLADE + STALK), width, height * (1 + STALK)], uSway: 0, uT: 0, uRise: 1, uA: ease(0, 1, alpha), uNight: v.night, uG: bind(gl, 0, texture),
    });
    this.square.draw();
    return true;
  }
}
