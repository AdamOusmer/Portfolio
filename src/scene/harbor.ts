import { addLake, boat as follower, hullGrip } from './boat';
import breeze from './breeze.glsl?raw';
import { shapes, type Clouds, type Shape } from '../clouds';
import { onLeave, release, watch } from '../crossing/lifetime';
import { lakeside, sketchLake } from '../opening/lakeside';
import { opening } from '../opening/opening';
import { close, createClouds, loadClouds, viewOf, type Art } from './clouds';
import { cropTo, type Crop } from './crop';
import { createFidelity } from './fidelity';
import { rested } from './gliding';
import fragment from './harbor.frag?raw';
import { createHull } from './hull';
import { settle } from './motion';
import { linkAside } from './program';
import { createRings } from './rings';
import { createRipples } from './ripples';
import sunlight from './sunlight.glsl?raw';
import wash from './wash.glsl?raw';
import { createVoyage, waterline } from './voyage';

const vertex = `
  attribute vec2 position;
  uniform vec2 crop;
  varying vec2 at;
  void main() { at = position*.5+.5; at.x = crop.x+at.x*crop.y; gl_Position = vec4(position, 0., 1.); }
`;
const units = { surface: 1, boat: 3 };
const longestStep = 1 / 24;
/** Where the page starts to fade into its own colour, as in contact.astro. */
const fades = .74;

async function prepare(gl: WebGL2RenderingContext, box: HTMLElement, art: Art, twirl: boolean, boat: HTMLImageElement) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const water = await linkAside(gl, vertex, `precision highp float;\n#pragma palette\n${breeze}${sunlight}${wash}${fragment}`);
  const ripples = createRipples(gl);
  await rested();
  const clouds = createClouds(gl, { twirl, view: () => viewOf(box) });
  await rested();
  clouds.hang(art);
  close(art);
  await rested();

  gl.activeTexture(gl.TEXTURE0 + units.boat);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, boat);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  return { ...water, ripples, clouds };
}

/** Runs the lake with its paper boat. The page's own images open the scene and remain the fallback. */
export async function startHarbor(box: HTMLElement, shape: Shape, twirl: boolean, signal: AbortSignal) {
  const image = box.querySelector('img')!;
  const boat = box.querySelector<HTMLImageElement>('.boat')!;
  const opens = opening.playing && box.hasAttribute('first');
  if (opens) sketchLake(box, shape, fades).catch(console.error);
  await Promise.all([image.decode(), boat.decode()]);
  const art = await loadClouds(shape, image, opens ? opening.arrive : undefined);
  await rested();
  if (signal.aborted) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) return opens ? opening.end() : undefined;
  const gl = context;
  const { program, uniform, ripples, clouds } = await prepare(gl, box, art, twirl, boat);
  if (signal.aborted) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fidelity = createFidelity(2_000_000, fit);
  const draft = parseFloat(getComputedStyle(boat).getPropertyValue('--boat-draft'));
  const berth = { x: 0, depth: 0, length: 0 };
  const voyage = createVoyage(berth);
  const rings = createRings();
  const hull = createHull();
  let finger: { x: number; y: number } | null = null;
  let stirredBy = '';
  let passing: number | null = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let crop: Crop = [0, 1];

  function fit() {
    crop = cropTo(canvas, box);
    const scale = fidelity.scale(box.clientWidth, box.clientHeight);
    const [width, height] = [Math.round(box.clientWidth * crop[1] * scale), Math.round(box.clientHeight * scale)];
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    clouds.fit(height);
    const [wide, tall] = [box.clientWidth, box.clientHeight];
    berth.x = (boat.offsetLeft + boat.offsetWidth / 2) / wide;
    berth.depth = waterline - 1 + (boat.offsetTop + boat.offsetHeight * (1 - draft)) / tall;
    berth.length = boat.offsetWidth / tall;
    draw(0);
  }

  function place() {
    const spot = voyage.at(elapsed);
    const { x, y, roll } = hull.lies();
    return { ...spot, x: spot.x + x, y: spot.y + y, roll: spot.roll + roll };
  }

  function onWater({ x, y }: { x: number; y: number }) {
    const shown = box.getBoundingClientRect();
    const height = 1 - (y - shown.top) / shown.height;
    return height < waterline && height > 0 ? { x: (x - shown.left) / shown.width, y: (waterline - height) / waterline } : null;
  }

  addLake(onWater, signal);

  /** From the big boat to a spot on the water, in lengths of the boat. The water is seen at a slant, so depth counts for more. */
  function from({ x, y }: { x: number; y: number }) {
    const lies = place();
    const across = (x - lies.x) * 16 / 9 / lies.length;
    return { across, distance: Math.hypot(across, (waterline * (1 - y) - lies.y) * 3.4 / lies.length) };
  }

  /** The big boat gives way to whatever sails or strokes past it. */
  function jostle(seconds: number) {
    const spot = finger ?? (follower.afloat ? follower : null);
    const point = spot && onWater(spot);
    if (point && passing !== null && seconds && !voyage.sailing(elapsed)) hull.pass((point.x - passing) / seconds, from(point).distance, seconds);
    passing = point ? point.x : null;
  }

  /** The surface has one stirrer at a time: the lake's own boat while it sails, or else a finger or the boat that follows the visitor. */
  function stir(x: number, y: number) {
    const spot = opening.wake ?? finger ?? (follower.afloat ? follower : null);
    let point = spot && onWater(spot);
    let by = !point ? '' : opening.wake ? 'loading' : finger ? 'finger' : 'follower';
    if (!opening.playing && !box.classList.contains('moored')) {
      const [shown, own] = [box.getBoundingClientRect(), boat.getBoundingClientRect()];
      by = 'opening';
      point = { x: (own.left + own.width / 2 - shown.left) / shown.width, y: (waterline - y) / waterline };
    } else if (voyage.sailing(elapsed)) {
      by = 'boat';
      point = { x, y: (waterline - y) / waterline };
    }
    if (by !== stirredBy) ripples?.point(null);
    stirredBy = by;
    if (by === 'follower') follower.wet = true;
    ripples?.point(point, by === 'follower' ? hullGrip : undefined);
  }

  function draw(seconds: number) {
    jostle(seconds);
    rings.advance(seconds);
    const { x: near, y: level, length: size } = place();
    const keel = { x: near, y: (waterline - level) / waterline };
    const felt = voyage.sailing(elapsed) ? null : rings.reach(keel, size);
    if (felt) hull.ride(felt, seconds);
    if (felt && felt.struck > .12) rings.drop(keel, felt.struck * .5, true);
    hull.advance(seconds);
    const { x, y, length, opacity, roll } = place();
    stir(x, y);
    ripples?.advance(seconds, box.clientWidth / (box.clientHeight * waterline));
    clouds.paint(elapsed);

    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform('crop'), ...crop);
    gl.uniform1i(uniform('surface'), units.surface);
    gl.uniform1i(uniform('picture'), clouds.unit);
    gl.uniform1i(uniform('boat'), units.boat);
    gl.uniform1f(uniform('rippling'), ripples ? 1 : 0);
    gl.uniform1f(uniform('time'), elapsed);
    gl.uniform4fv(uniform('rings'), rings.packed);
    const strength = settle(elapsed, 1.6);
    gl.uniform1f(uniform('strength'), strength);
    gl.uniform1f(uniform('sun'), (shapes[shape] as Clouds).sun ?? .5);
    gl.uniform4f(uniform('berth'), x, y, length, opacity);
    gl.uniform1f(uniform('roll'), roll);
    gl.uniform1f(uniform('unrest'), hull.unrest());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (opens && opening.playing) opening.show(lakeside(box, shape, canvas, fades, crop));
  }

  function tick(now: number) {
    if (last && fidelity.waits()) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const seconds = last ? Math.max(0, Math.min((now - last) / 1000, longestStep)) : 0;
    last = now;
    elapsed += seconds * opening.pace;
    draw(seconds);
    fidelity.feel(seconds);
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    canvas.hidden = reduced.matches || gl.isContextLost();
    if (visible && !canvas.hidden) frame = requestAnimationFrame(tick);
  }

  addEventListener('pointermove', event => {
    const shown = box.getBoundingClientRect();
    const x = (event.clientX - shown.left) / shown.width;
    const y = 1 - (event.clientY - shown.top) / shown.height;
    finger = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY };
    const lies = place();
    if (finger || stirredBy === 'follower' || Math.abs(x - lies.x) * 16 / 9 > lies.length * .55 || Math.abs(y - lies.y) > lies.length * .45) return;
    hull.push(event.movementX / shown.width * 25);
  }, { passive: true, signal });
  addEventListener('pointerdown', event => {
    if (canvas.hidden) return;
    const mouse = event.pointerType === 'mouse';
    if (mouse ? !follower.afloat : (event.target as Element).closest('a, button')) return;
    const spot = onWater(mouse ? follower : { x: event.clientX, y: event.clientY });
    if (spot) rings.drop(spot);
  }, { passive: true, signal });
  const leave = () => { finger = null; };
  document.documentElement.addEventListener('pointerleave', leave, { signal });
  addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') leave(); }, { signal });
  addEventListener('pointercancel', leave, { signal });

  box.addEventListener('send', () => {
    if (canvas.hidden) return;
    const shown = box.getBoundingClientRect();
    voyage.send(elapsed, -shown.left / shown.width);
  });
  canvas.addEventListener('webglcontextlost', refresh, { signal });
  reduced.addEventListener('change', refresh, { signal });
  const sizes = new ResizeObserver(fit);
  watch(sizes, box, signal);
  watch(sizes, document.documentElement, signal);
  watch(new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }), box, signal);
  onLeave(signal, () => {
    cancelAnimationFrame(frame);
    release(gl);
  });
  fit();
  image.after(canvas);
  if (opens) opening.arrive('hung');

  await Promise.allSettled(boat.getAnimations().map(animation => animation.finished));
  voyage.moor(elapsed);
  box.classList.add('moored');
}
