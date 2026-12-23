import { shapes, type Shape } from '../clouds';
import { download } from './download';
import { once } from './once';
import { createGleams, glow, most, type Spot } from './gleams';
import shine from './light.frag?raw';
import { linkEarly } from './program';
import { texels, type streamlines } from './streamlines';
import fragment from './strips.frag?raw';
import vertex from './strips.vert?raw';
import type { Order } from './tracer';

const corners = 30;
const sampled = 240;
const faintest = 105;
/** Strokes and light move less than a third of a pixel between two of these. */
const repaints = 30;
/** Seconds in which the strokes come in once their paths are known. */
const joining = 1.2;
/** How far beyond the screen the painting is kept up to date, in shares of it. */
const beyond = .08;
const units = { picture: 2, original: 4, flow: 5, paths: 6, light: 7 };

const copyVertex = `#version 300 es
  in vec2 position;
  out vec2 at;
  void main() { at = position*.5+.5; gl_Position = vec4(position, 0., 1.); }
`;
const copyFragment = `#version 300 es
  precision highp float;
  in vec2 at;
  uniform sampler2D original;
  out vec4 color;
  void main() { color = texture(original, at); }
`;

export interface Art { shape: Shape; size: { width: number; height: number }; painting: ImageBitmap; flow: ImageBitmap; light: ImageBitmap }
/** The part of the painting on screen, as shares of it, y up. */
export interface View { left: number; right: number; bottom: number; top: number }

const whole: View = { left: 0, right: 1, bottom: 0, top: 1 };

export async function flipped(src: string | HTMLImageElement) {
  const file = typeof src === 'string' ? download(src) : download(src.currentSrc || src.src, { cache: 'force-cache' }).catch(() => src);
  return createImageBitmap(await file, { imageOrientation: 'flipY' });
}

/** Loads a cloud shape. `src` can be the page's own picture of its painting, so that it is not fetched twice. */
export async function loadClouds(shape: Shape, src: string | HTMLImageElement = shapes[shape].painting.src, arrive: (part: 'painting' | 'flow' | 'light', picture: ImageBitmap) => void = () => {}): Promise<Art> {
  const sources = { painting: src, flow: shapes[shape].flow.src, light: shapes[shape].light.src };
  const [painting, flow, light] = await Promise.all((['painting', 'flow', 'light'] as const).map(async part => {
    const picture = await flipped(sources[part]);
    arrive(part, picture);
    return picture;
  }));
  return { shape, size: { width: painting.width, height: painting.height }, painting, flow, light };
}

function read(image: ImageBitmap, width = image.width, height = image.height) {
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0, width, height);
  return pen.getImageData(0, 0, width, height);
}

/** Turns a picture stored bottom row first the right way up. */
function upright({ width, height, data }: ImageData) {
  const pixels = new Uint8ClampedArray(data.length);
  for (let row = 0; row < height; row++) pixels.set(data.subarray(row * width * 4, (row + 1) * width * 4), (height - 1 - row) * width * 4);
  return { width, height, pixels };
}

function findEdges(light: ImageBitmap): Spot[] {
  const { width, height, data } = read(light, sampled, Math.round(sampled * light.height / light.width));
  return Array.from({ length: width * height }, (_, i) => i)
    .filter(i => data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] > faintest)
    .map(i => ({ x: (i % width + .5) / width, y: (Math.floor(i / width) + .5) / width }));
}

/** The lines and edges found in each painting. They are the same on every page. */
type Lines = ReturnType<typeof streamlines>;
const studied = once((_: Shape) => ({}) as { edges?: Spot[]; lines?: Promise<Lines>; skyLines?: Promise<Lines> });

/** Follows the paths of the strokes away from the page's own thread. */
function trace(order: Order) {
  return new Promise<Lines>((resolve, reject) => {
    const worker = new Worker(new URL('./tracer.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', ({ data }) => resolve(data));
    worker.addEventListener('error', reject);
    worker.postMessage(order, [order.flow.pixels.buffer]);
  });
}

interface Motion {
  /** Whether brush strokes turn around the clouds. */
  twirl?: boolean;
  /** Whether strokes also climb the open sky. */
  sky?: boolean;
  view?: () => View;
}

/** Every cloud on the site: a painting whose brush strokes can turn around its balls, with light passing between them. The result is a texture on `unit`. */
export function createClouds(gl: WebGL2RenderingContext, { twirl = true, sky = false, view = () => whole }: Motion = {}) {
  const copying = linkEarly(gl, copyVertex, copyFragment);
  const stroking = twirl ? linkEarly(gl, vertex, fragment) : null;
  const shining = linkEarly(gl, copyVertex, `#version 300 es\n#define SPOTS ${most}\n${shine}`);
  const square = gl.createVertexArray();
  const noAttributes = gl.createVertexArray();
  const buffer = gl.createFramebuffer();

  gl.bindVertexArray(square);
  const corner = gl.createBuffer();
  const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
  gl.bindBuffer(gl.ARRAY_BUFFER, corner);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, held);

  function texture(unit: number, minify: number, wrap: number = gl.CLAMP_TO_EDGE) {
    const handle = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minify);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return handle;
  }
  const picture = texture(units.picture, gl.LINEAR_MIPMAP_LINEAR, gl.MIRRORED_REPEAT);
  const original = texture(units.original, gl.LINEAR_MIPMAP_LINEAR);
  texture(units.flow, gl.LINEAR);
  texture(units.light, gl.LINEAR_MIPMAP_LINEAR);
  texture(units.paths, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE0);

  gl.activeTexture(gl.TEXTURE0 + units.flow);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255]));
  gl.activeTexture(gl.TEXTURE0);

  let source = { width: 1, height: 1 };
  let painted = -Infinity;
  let shore = 0;
  let spread = 1;
  let strength = 1;
  let width = 0;
  let height = 0;
  let count = 0;
  let joined = 0;
  let hung = 0;
  let gleams = createGleams([]);

  function upload(unit: number, image: ImageBitmap) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  function turn(time: number) {
    const strips = stroking!();
    joined ||= time;
    gl.useProgram(strips.program);
    gl.uniform1i(strips.uniform('original'), units.original);
    gl.uniform1i(strips.uniform('flow'), units.flow);
    gl.uniform1i(strips.uniform('paths'), units.paths);
    gl.uniform1f(strips.uniform('time'), time);
    gl.uniform1f(strips.uniform('joined'), Math.min(1, (time - joined) / joining));
    gl.uniform1f(strips.uniform('aspect'), source.width / source.height);
    gl.uniform2f(strips.uniform('size'), width, height);
    gl.bindVertexArray(noAttributes);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, corners, count);
  }

  function shineOn(time: number) {
    const tall = source.height / source.width;
    const inView = () => {
      const { left, right, bottom, top } = view();
      return ({ x, y }: Spot) => x > left && x < right && y / tall > bottom && y / tall < top;
    };
    const lit = gleams.advance(time, inView);
    if (!lit.length) return;
    const spots = Array.from({ length: most }, (_, i) => {
      if (!lit[i]) return [0, 0, 1, 0];
      const [x, y, reach, power] = glow(lit[i], time);
      return [x, y / tall, reach * spread, power * strength];
    });
    const beams = shining();
    gl.useProgram(beams.program);
    gl.bindVertexArray(square);
    gl.uniform1i(beams.uniform('edges'), units.light);
    gl.uniform1i(beams.uniform('flow'), units.flow);
    gl.uniform1f(beams.uniform('tall'), tall);
    gl.uniform1f(beams.uniform('shore'), shore);
    gl.uniform4fv(beams.uniform('gleams'), spots.flat());
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    unit: units.picture,
    /** Shows a tiny copy of the painting until the real one is hung. */
    sketch(image: ImageBitmap) {
      upload(units.picture, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
    },
    /** `known` is the painting when it is already on the graphics card. The pictures can be closed afterwards. */
    hang({ shape, size, painting, flow, light }: Art, known?: WebGLTexture) {
      source = size;
      ({ shore, spread, glow: strength } = shapes[shape]);
      gl.activeTexture(gl.TEXTURE0 + units.original);
      gl.bindTexture(gl.TEXTURE_2D, known ?? original);
      if (!known) {
        upload(units.original, painting);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      upload(units.flow, flow);
      upload(units.light, light);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (twirl) {
        const turn = ++hung;
        const known = studied(shape), name = sky ? 'skyLines' : 'lines';
        const lines = known[name] ??= trace({ flow: upright(read(flow)), sky });
        lines.then(traced => {
          if (turn !== hung || gl.isContextLost()) return;
          gl.activeTexture(gl.TEXTURE0 + units.paths);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, texels, traced.count, 0, gl.RGBA, gl.FLOAT, traced.data);
          gl.activeTexture(gl.TEXTURE0);
          [count, joined] = [traced.count, 0];
        }).catch(error => {
          delete known[name];
          console.error(error);
        });
      }
      gl.activeTexture(gl.TEXTURE0);
      gleams = createGleams(studied(shape).edges ??= findEdges(light));
      width = 0;
    },
    /** `shown` is the height, in device pixels, at which the whole painting appears on screen. */
    fit(shown: number) {
      const scale = Math.min(1, shown / source.height);
      const wanted = [Math.round(source.width * scale), Math.round(source.height * scale)];
      if (wanted[0] === width && wanted[1] === height) return;
      [width, height] = wanted;
      painted = -Infinity;
      gl.activeTexture(gl.TEXTURE0 + units.picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    paint(time: number) {
      if (!width) return;
      if (Math.abs(time - painted) < 1 / repaints - .004) return;
      const { left, right, bottom, top } = painted < 0 ? whole : view();
      const [a, c] = [left - beyond, right + beyond].map(edge => Math.round(Math.max(0, Math.min(1, edge)) * width));
      const [b, d] = [bottom - beyond, top + beyond].map(edge => Math.round(Math.max(0, Math.min(1, edge)) * height));
      if (c <= a || d <= b) return;
      painted = time;
      const copy = copying();
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(a, b, c - a, d - b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, width, height);
      gl.useProgram(copy.program);
      gl.bindVertexArray(square);
      gl.uniform1i(copy.uniform('original'), units.original);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      if (count) turn(time);
      shineOn(time);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      gl.activeTexture(gl.TEXTURE0 + units.picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}

export function close({ painting, flow, light }: Art) {
  for (const picture of [painting, flow, light]) picture.close();
}

/** The part of a painting on screen when it fills `box`. */
export function viewOf(box: Element): View {
  const { left, top, width, height } = box.getBoundingClientRect();
  return { left: -left / width, right: (innerWidth - left) / width, bottom: 1 - (innerHeight - top) / height, top: 1 + top / height };
}
