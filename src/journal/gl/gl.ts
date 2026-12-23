// The little of WebGL2 this page needs, in place of a 600 KB 3D library: programs, textures, a unit square, matrices.

export type Value = number | readonly number[] | Float32Array;
export interface Program {
  use(): void;
  /** Set uniforms by name. A name the shader does not use is skipped. */
  set(values: Record<string, Value>): void;
  attribute(name: string): number;
}

const VERSION = '#version 300 es\n';
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const p = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, `${VERSION}${vertex}`],
    [gl.FRAGMENT_SHADER, `${VERSION}precision highp float;precision highp int;out vec4 colour;\n${fragment}`],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  // Asked only on first use: until then the browser may compile in the background, several shaders at once.
  let uniforms: Map<string, { at: WebGLUniformLocation; type: number }> | undefined;
  const ready = () => {
    if (uniforms) return uniforms;
    uniforms = new Map();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (gl.isContextLost()) return uniforms;
      const logs = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s));
      throw new Error(`shader: ${gl.getProgramInfoLog(p)} ${logs.join(' ')}`);
    }
    for (let k = 0; k < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); k++) {
      const u = gl.getActiveUniform(p, k)!;
      uniforms.set(u.name, { at: gl.getUniformLocation(p, u.name)!, type: u.type });
    }
    return uniforms;
  };
  return {
    use() {
      ready();
      gl.useProgram(p);
    },
    attribute: (name) => gl.getAttribLocation(p, name),
    set(values) {
      const known = ready();
      for (const name in values) {
        const u = known.get(name);
        if (!u) continue;
        const v = values[name]!;
        if (typeof v === 'number') {
          if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
          else gl.uniform1i(u.at, v);
        } else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
        else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
        else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v);
        else gl.uniformMatrix4fv(u.at, false, v);
      }
    },
  };
}

/** Put a texture on a numbered slot, ready for `set({ uName: slot })`. */
export function bind(gl: WebGL2RenderingContext, slot: number, t: WebGLTexture): number {
  gl.activeTexture(gl.TEXTURE0 + slot);
  gl.bindTexture(gl.TEXTURE_2D, t);
  return slot;
}

/** A drawing as a texture, with smaller copies for when it is drawn small. `mask`: keep only red and green (a quarter to a half of
 *  the memory). */
export function drawingTexture(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, mask = false): WebGLTexture {
  const t = gl.createTexture();
  bind(gl, 0, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !mask);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !mask);
  if (mask) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, canvas);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  canvas.width = canvas.height = 0; // Safari counts a canvas's memory until it is collected, and allows a phone only so much
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}

/** A square from (0, 0) to (1, 1), as attribute 0 of whatever program is in use. */
export function unitSquare(gl: WebGL2RenderingContext): { draw(): void } {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return {
    draw() {
      gl.bindVertexArray(array);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

// ---- 4x4 matrices, by columns, as the graphics card reads them ----
export type Mat4 = Float32Array;
export function multiply(a: Mat4, b: Mat4, out: Mat4 = new Float32Array(16)): Mat4 {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let v = 0;
      for (let k = 0; k < 4; k++) v += a[k * 4 + r]! * b[c * 4 + k]!;
      out[c * 4 + r] = v;
    }
  return out;
}
/** A perspective camera at (x, y, z), looking north (-z) and tipped down by `pitch`. */
export function cameraMatrix(fov: number, aspect: number, near: number, far: number, at: { x: number; y: number; z: number; pitch: number }): Mat4 {
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  const lens = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  const c = Math.cos(at.pitch);
  const s = Math.sin(at.pitch);
  const { x, y, z } = at;
  const view = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -x, -(c * y - s * z), -(s * y + c * z), 1]);
  return multiply(lens, view);
}
/** Turn about the vertical, then tip, then roll; scale (sx mirrors a wing); then move to (x, y, z). */
export function placeMatrix(x: number, y: number, z: number, turn: number, tip: number, roll: number, scale: number, sx = 1): Mat4 {
  const [cy, sy, cx, sx1, cz, sz] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip), Math.cos(roll), Math.sin(roll)];
  const a = scale * sx;
  return new Float32Array([
    a * (cy * cz + sy * sx1 * sz), a * cx * sz, a * (cy * sx1 * sz - sy * cz), 0,
    scale * (sy * sx1 * cz - cy * sz), scale * cx * cz, scale * (cy * sx1 * cz + sy * sz), 0,
    scale * sy * cx, scale * -sx1, scale * cy * cx, 0,
    x, y, z, 1,
  ]);
}
/** Where a point lands on the screen, in pixels, and how far in front of the camera it is. */
export function project(m: Mat4, x: number, y: number, z: number, w: number, h: number): { x: number; y: number; depth: number } {
  const d = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  return {
    x: (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / d + 1) / 2) * w,
    y: ((1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / d) / 2) * h,
    depth: d,
  };
}
