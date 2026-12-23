import coat from '../assets/button/paint.webp';
import { shapes } from '../clouds';
import { createClouds, loadClouds } from './clouds';
import fragment from './cove.frag?raw';
import { download } from './download';
import { createFidelity } from './fidelity';
import { follow, type Spring } from './motion';
import type { Edges, Shape } from './pane';
import { linkAside } from './program';

const vertex = '#version 300 es\nin vec2 position; void main() { gl_Position = vec4(position, 0., 1.); }';
const lookingUp = .42;
const rates = { pan: 4.6, rise: 5.6, sink: 9, sway: 4, light: 5 };
const clearWater = .3;
const firstRise = .3;
const layer = 400;
const mostDrawings = 8;
const resting = { x: -.55, y: -.83 };
/** How far the shadow of the glass reaches, in pixels. */
const shadow = 80;

const spring = (value: number): Spring => ({ value, velocity: 0 });

async function picture(src: string) {
  return createImageBitmap(await download(src), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
}

/** A drawing on a square layer, standing on its waterline, with what its component says about how it moves. */
async function figure(drawing: HTMLImageElement) {
  const style = getComputedStyle(drawing);
  const [draft, ...habit] = ['--draft', '--bob', '--rock', '--lamp-x', '--lamp-y'].map(name => parseFloat(style.getPropertyValue(name)) || 0);
  const image = await picture(drawing.src);
  const square = document.createElement('canvas');
  square.width = square.height = layer;
  const height = layer * image.height / image.width;
  square.getContext('2d')!.drawImage(image, 0, -height * draft, layer, height);
  return { square, habit };
}

/** Downloads the pictures and keeps them, so that opening the menu needs no connection. */
export function fetchCove(drawings: HTMLImageElement[]) {
  const { painting, flow, light } = shapes.menu;
  return Promise.allSettled([painting, flow, light, coat, ...drawings].map(({ src }) => download(src)));
}

/** The painted lake seen through the glass. Each link has a drawing that rises from the water when the link is pointed at. */
export async function createCove(canvas: HTMLCanvasElement, drawings: HTMLImageElement[]) {
  const coarse = matchMedia('(pointer: coarse)');
  const context = canvas.getContext('webgl2', { antialias: false, depth: false });
  if (!context) return null;
  const gl = context;
  const [backdrop, paint, figures] = await Promise.all([loadClouds('menu'), picture(coat.src), Promise.all(drawings.slice(0, mostDrawings).map(figure))]);
  const pan = spring(1);
  const sway = spring(0);
  const light = { x: spring(resting.x), y: spring(resting.y) };
  const rises = figures.map(() => spring(0));
  const water = await prepare();
  let open = false;
  let openFor = 0;
  let elapsed = 0;
  let current = 0;
  let pointed: number | null = null;
  let toward = resting;
  let skyHeight = 0;
  let metrics = { pad: 0, shore: 0, density: 1, origin: [0, 0] };
  const fidelity = createFidelity(Infinity, () => {});

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const { pad, shore } = metrics;
    const density = Math.min(coarse.matches ? 2 : 2.5, fidelity.scale(clientWidth, clientHeight));
    const [width, height] = [clientWidth, clientHeight].map(value => Math.round(value * density));
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    skyHeight = Math.round(Math.min((clientWidth - pad * 2) * 1.08 * .643, shore * 1.28) * density);
    metrics.density = density;
  }

  function texture(unit: number, kind: GLenum, upload: () => void) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, gl.createTexture());
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    upload();
    gl.generateMipmap(kind);
  }

  async function prepare() {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const clouds = createClouds(gl, { twirl: false });
    clouds.hang(backdrop);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    texture(1, gl.TEXTURE_2D_ARRAY, () => {
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, layer, layer, figures.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      figures.forEach(({ square }, index) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, index, layer, layer, 1, gl.RGBA, gl.UNSIGNED_BYTE, square));
    });
    texture(0, gl.TEXTURE_2D, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint));
    return { ...await linkAside(gl, vertex, fragment), clouds };
  }

  function advance(seconds: number) {
    openFor += seconds;
    elapsed += seconds;
    const shown = pointed ?? current;
    const clear = rises.every(({ value }, index) => index === shown || value < clearWater);
    follow(pan, open ? 0 : 1, rates.pan, seconds);
    follow(sway, open ? toward.x : 0, rates.sway, seconds);
    follow(light.x, toward.x, rates.light, seconds);
    follow(light.y, toward.y, rates.light, seconds);
    rises.forEach((rise, index) => {
      const up = open && index === shown && clear && openFor > firstRise;
      follow(rise, Number(up), up ? rates.rise : rates.sink, seconds);
    });
  }

  function settle() {
    const shown = pointed ?? current;
    Object.assign(pan, spring(open ? 0 : 1));
    rises.forEach((rise, index) => Object.assign(rise, spring(Number(open && index === shown))));
  }

  function draw({ left, top, right, bottom, radius, roundness, waist, belly }: Shape, opened: number) {
    const { program, uniform, clouds } = water;
    const { pad, shore, density, origin } = metrics;
    const length = Math.hypot(light.x.value, light.y.value) || 1;
    clouds.fit(skyHeight);
    clouds.paint(elapsed);
    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(uniform('sky'), clouds.unit);
    gl.uniform1i(uniform('painted'), 1);
    gl.uniform1i(uniform('coat'), 0);
    gl.uniform2f(uniform('origin'), origin[0], origin[1]);
    gl.uniform2f(uniform('size'), canvas.width / density - pad * 2, canvas.height / density - pad * 2);
    gl.uniform1f(uniform('density'), density);
    gl.uniform1f(uniform('pad'), pad);
    gl.uniform4f(uniform('edges'), left, top, right, bottom);
    gl.uniform3f(uniform('bend'), radius, waist, belly);
    gl.uniform1f(uniform('roundness'), roundness);
    gl.uniform1f(uniform('opened'), opened);
    gl.uniform2f(uniform('light'), light.x.value / length, light.y.value / length);
    gl.uniform1f(uniform('shore'), shore);
    gl.uniform1f(uniform('pan'), pan.value * lookingUp * shore);
    gl.uniform1f(uniform('time'), elapsed);
    gl.uniform1f(uniform('sway'), sway.value);
    gl.uniform1f(uniform('splash'), Math.min(1, rises.reduce((sum, { velocity }) => sum + Math.abs(velocity), 0) * .4));
    gl.uniform1i(uniform('figures'), figures.length);
    gl.uniform1fv(uniform('rise'), rises.map(({ value }) => value));
    gl.uniform4fv(uniform('habit'), figures.flatMap(({ habit }) => habit));
    const [x, y] = [Math.floor((left - shadow) * density), Math.floor(canvas.height - (bottom + shadow) * density)];
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, Math.ceil((right + shadow) * density) - x, Math.ceil(canvas.height - (top - shadow) * density) - y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  return {
    advance,
    settle,
    draw,
    still: () => !open && pan.value > .998 && rises.every(({ value }) => value < .002)
      && Math.hypot(light.x.value - toward.x, light.y.value - toward.y) < .01,
    fit(pad: number, shore: number, button: Edges) {
      metrics = { ...metrics, pad, shore, origin: [(button.left + button.right) / 2, (button.top + button.bottom) / 2] };
      resize();
    },
    turn(opening: boolean) {
      if (opening) resize();
      open = opening;
      openFor = 0;
      pointed = null;
    },
    /** The link of the page on screen, whose drawing shows when no link is pointed at. */
    stand(index: number) { current = Math.max(0, index); },
    point(index: number | null) { pointed = index; },
    shine(direction: { x: number; y: number } | null) { toward = direction ?? resting; },
  };
}
