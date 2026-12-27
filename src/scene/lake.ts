import breeze from './breeze.glsl?raw';
import { shapes, type Clouds, type Shape } from '../clouds';
import { onLeave, release, watch } from '../crossing/lifetime';
import { cropTo, type Crop } from './crop';
import { download } from './download';
import { lakeside, sketchLake } from '../opening/lakeside';
import { settled } from '../layouts/settled';
import { opening } from '../opening/opening';
import { close, createClouds, loadClouds, viewOf } from './clouds';
import { createFidelity } from './fidelity';
import { rested, turn } from './gliding';
import fragment from './lake.frag?raw';
import { settle } from './motion';
import { createPassage } from './passage';
import { linkAside } from './program';
import sunlight from './sunlight.glsl?raw';
import type { createWash } from './wash';
import wash from './wash.glsl?raw';

const vertex = `
  attribute vec2 position;
  uniform vec2 crop;
  varying vec2 at;
  void main() { at = position*.5+.5; at.x = crop.x+at.x*crop.y; gl_Position = vec4(position, 0., 1.); }
`;
const units = { stand: 1, surface: 3 };
const most = 2_000_000;
/** Most pixels across the whole painting, also when only a part of it is on the screen. */
const widest = 1800;
const longestStep = 1 / 24;
/** Where the page starts to fade into its own colour, as in Lake.astro. */
const fades = .72;

const upright = (image: HTMLImageElement) =>
  download(image.currentSrc || image.src).then(blob => createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }));

/** Sets a painted cover in motion. The image below the canvas remains the fallback. */
export async function startLake(box: HTMLElement, shape: Shape, twirl: boolean, signal: AbortSignal) {
  await window.crossing;
  const opens = opening.playing && box.hasAttribute('first');
  if (opens) sketchLake(box, shape, fades).catch(console.error);
  const image = box.querySelector('img')!;
  const stand = box.querySelector<HTMLElement>('.stand');
  const standing = stand?.querySelector<HTMLImageElement>(':scope > img');
  await Promise.all([image.decode(), standing?.decode()]);
  const [painting, figure] = await Promise.all([loadClouds(shape, image, opens ? opening.arrive : undefined), standing && upright(standing)]);
  await (opens ? rested() : turn());
  if (signal.aborted) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return opens ? opening.end() : undefined;
  onLeave(signal, () => release(gl));

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const clouds = createClouds(gl, { twirl, view: () => viewOf(box) });
  clouds.hang(painting);
  close(painting);
  const { program, uniform } = await linkAside(gl, vertex, `precision highp float;\n#pragma palette\n${breeze}${sunlight}${wash}${fragment}`);
  if (signal.aborted) return;
  gl.useProgram(program);
  function hang(unit: number, picture: ImageBitmap) {
    if (!gl) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    picture.close();
  }
  if (figure) hang(units.stand, figure);
  const { sun } = shapes[shape] as Clouds;
  gl.uniform1i(uniform('picture'), clouds.unit);
  gl.uniform1i(uniform('stand'), units.stand);
  gl.uniform1i(uniform('surface'), units.surface);
  gl.uniform1f(uniform('sun'), sun ?? 0);

  let stir: ReturnType<typeof createWash> = null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  const passage = stand && createPassage(box, stand);
  let step = { rise: 1, drift: 0, near: 1 };
  let berth = [0, 0, 0, 0];
  let crop: Crop = [0, 1];
  const fidelity = createFidelity(most, fit);

  function fit() {
    crop = cropTo(canvas, box);
    const shown = box.clientWidth * crop[1];
    const scale = Math.min(widest / box.clientWidth, fidelity.scale(shown, box.clientHeight));
    const [width, height] = [Math.round(shown * scale), Math.round(box.clientHeight * scale)];
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    clouds.fit(height);
    moor();
    draw();
  }
  function moor() {
    if (!stand || !standing) return;
    const tall = standing.offsetHeight / box.clientHeight;
    const base = 1 - (stand.offsetTop + stand.offsetHeight) / box.clientHeight;
    berth = [stand.offsetLeft / box.clientWidth, base, stand.offsetWidth / box.clientWidth, tall];
    gl!.useProgram(program);
    gl!.uniform1f(uniform('foot'), 1 - stand.offsetHeight / standing.offsetHeight);
  }
  function draw(seconds = 0) {
    const rings = stir?.(seconds);
    clouds.paint(elapsed);
    gl!.useProgram(program);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(uniform('crop'), ...crop);
    gl!.uniform1f(uniform('time'), elapsed);
    gl!.uniform1f(uniform('rippling'), stir ? 1 : 0);
    if (rings) gl!.uniform4fv(uniform('rings'), rings);
    const strength = settle(elapsed, 1.6);
    gl!.uniform1f(uniform('strength'), strength);
    gl!.uniform1f(uniform('light'), sun ? strength : 0);
    gl!.uniform1f(uniform('rise'), step.rise);
    gl!.uniform1f(uniform('near'), 1 + (step.near - 1) * strength);
    gl!.uniform4f(uniform('berth'), berth[0] + step.drift, berth[1], berth[2], berth[3]);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (opens && opening.playing) opening.show(lakeside(box, shape, canvas, fades, crop));
  }
  function tick(now: number) {
    if (last && fidelity.waits()) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const seconds = last ? Math.min((now - last) / 1000, longestStep) : 0;
    elapsed += seconds * opening.pace;
    last = now;
    if (passage) step = passage.advance(seconds);
    draw(seconds);
    fidelity.feel(seconds);
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    canvas.hidden = reduced.matches || gl!.isContextLost();
    if (canvas.hidden) passage?.rest();
    else if (visible) frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('webglcontextlost', refresh, { signal });
  reduced.addEventListener('change', refresh, { signal });
  const sizes = new ResizeObserver(fit);
  watch(sizes, box, signal);
  watch(sizes, document.documentElement, signal);
  watch(new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }), box, signal);
  onLeave(signal, () => cancelAnimationFrame(frame));
  if (passage && !reduced.matches) step = passage.advance(0);
  fit();
  image.after(canvas);
  if (opens) opening.arrive('hung');
  if (shape !== 'lake') return;
  await settled();
  const { createWash } = await import('./wash');
  if (!signal.aborted && !gl.isContextLost()) stir = createWash(gl, box, units.surface, signal);
}
