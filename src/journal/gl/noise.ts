// The paper's grain and the blotches of a wash: soft random noise, looked up from a small texture. Working it out in the shader took
// four random numbers per octave per pixel; here each pixel of the texture holds the four corners of its square, so one look does.
export const NOISE = `
uniform sampler2D uNoise;
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=texelFetch(uNoise,ivec2(i)&255,0);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
/* one layer of a wash: a patch with a crisp, slightly darker dried edge */
float wash(float v,float t){float e=fwidth(v)*.9+.0012;return smoothstep(t-e,t+e,v)*(1.+.55*(1.-smoothstep(0.,.05,v-t)));}
`;

export function noiseTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const n = 256;
  // the same field every visit, so a blot stays where it was
  let seed = 20260620;
  const value = new Uint8Array(n * n).map(() => {
    seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
    return (seed >>> 16) & 255;
  });
  const at = (x: number, y: number) => value[(y & 255) * n + (x & 255)]!;
  const px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.set([at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)], (y * n + x) * 4);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  return t;
}
