// Pictures from the site, straight onto the graphics card. The browser unpacks them beside the page, not in its way; a large one is
// then laid in a strip a frame, since the whole of it at once would hold the drawing up.
import { fileUrl } from '../../core/files.ts';
import { bind } from './gl.ts';

const STRIP = 512; // rows

/** `alpha`: it has clear parts (color already times alpha). `small`: smaller copies for when it is drawn small. `middle`: only this many
 *  pixels of its width. Rows run from the top down, so a shader reads it upside down. */
export async function pictureTexture(gl: WebGL2RenderingContext, path: string, o: { alpha?: boolean; small?: boolean; middle?: number; repeat?: boolean } = {}): Promise<WebGLTexture> {
  const got = await fetch(fileUrl(`journal/${path}`));
  if (!got.ok) throw new Error(`${got.status} ${path}`);
  const how: ImageBitmapOptions = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' };
  const image = await createImageBitmap(await got.blob(), how);
  const w = Math.min(o.middle ?? image.width, image.width);
  const h = image.height;
  const left = Math.round((image.width - w) / 2);
  const t = gl.createTexture();
  bind(gl, 0, t);
  gl.texStorage2D(gl.TEXTURE_2D, o.small ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, o.alpha ? gl.RGBA8 : gl.RGB8, w, h);
  const format = o.alpha ? gl.RGBA : gl.RGB;
  for (let y = 0; y < h; y += STRIP) {
    const strip = w * h > 2e6 || left ? await createImageBitmap(image, left, y, w, Math.min(STRIP, h - y), how) : image;
    if (y) await new Promise(requestAnimationFrame);
    bind(gl, 0, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, format, gl.UNSIGNED_BYTE, strip);
    if (strip === image) break;
    strip.close();
  }
  image.close();
  if (o.small) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  return t;
}

/** One black pixel, for a picture that is not here yet. */
export function noPicture(gl: WebGL2RenderingContext): WebGLTexture {
  const t = gl.createTexture();
  bind(gl, 0, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
  return t;
}
