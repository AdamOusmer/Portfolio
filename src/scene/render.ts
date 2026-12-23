import { shapes, type Shape } from '../clouds';
import { onLeave, release, watch } from '../crossing/lifetime';
import { createDisc, hideBagel } from './bagel';
import { close, createClouds, flipped, loadClouds, type Art, type View } from './clouds';
import { createFidelity } from './fidelity';
import { createHalo } from './halo';
import fragment from './water.frag?raw';
import { follow, settle, smooth, type Spring } from './motion';
import { leaves, opening, type Box } from '../opening/opening';
import { sketches } from '../opening/sketches';
import { sheetUnits } from './paper/sheet';
import { link } from './program';
import { createRipples } from './ripples';
import { createStir } from './stir';
import { skyFor } from './skies';
import type { Story } from './story';

const vertex = '#version 300 es\nin vec2 position; void main() { gl_Position = vec4(position, 0., 1.); }';
/** Seconds after the loading page has finished painting. */
const sunrise = { lights: 1.4, rises: .85, flares: 1.15, ends: 4.4 };
const sunRadius = .03;
const sunHeight = .06;
/** A bagel is wider than the sun, so that its seeds show. */
const bagelRadius = 1.5;
const longestStep = 1 / 24;

interface Elements {
  hero: HTMLElement;
  canvas: HTMLCanvasElement;
  title: HTMLElement;
  story: Story | null;
  signal: AbortSignal;
}

function prepare(gl: WebGL2RenderingContext, view: () => View) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const water = link(gl, vertex, fragment);
  const ripples = createRipples(gl);
  const name = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, name);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const clouds = createClouds(gl, { sky: true, view });
  const halo = createHalo(gl);
  gl.activeTexture(gl.TEXTURE0);
  return { ...water, ripples, clouds, halo };
}

export function startScene({ hero, canvas, title, story, signal }: Elements) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) return false;
  const gl = context;
  let { program, uniform, ripples, clouds, halo } = prepare(gl, view);

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ink = document.createElement('canvas');
  const fidelity = createFidelity(2_000_000, () => fit(true));
  let width = 0;
  let height = 0;
  let horizon = 0;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let visible = true;
  let ready = false;
  let opened = opening.playing ? 0 : sunrise.ends;
  let sun = [0, 0, 0];
  const disc = createDisc();
  const lamp: Record<'x' | 'y' | 'power', Spring> = {
    x: { value: 0, velocity: 0 },
    y: { value: .2, velocity: 0 },
    power: { value: 0, velocity: 0 },
  };
  let aimed: { x: number; y: number } | null = null;
  let aspect = 1;
  let standing = title;
  let sunAt = 0;
  /** How far the waterline has moved down, in pixels. */
  let tilted = 0;
  let folding = false;

  let hung: Shape | null = null;
  const loaded = new Map<Shape, Promise<Art>>();

  function load(shape: Shape) {
    if (!loaded.has(shape)) loaded.set(shape, loadClouds(shape, undefined, (part, picture) => { if (shape === choose().shape) opening.arrive(part, picture); }));
    return loaded.get(shape)!;
  }

  const choose = () => skyFor(canvas.clientWidth / (horizonShare() * canvas.clientHeight));
  function framing(near = 1) {
    const across = width / horizon;
    const zoom = Math.max(1, across / aspect) * near;
    // Beyond the edge of the painting the sky would repeat.
    const pan = Math.min(story?.look('pan') ?? 0, aspect * zoom - across);
    return { zoom, inset: choose().from === 'left' ? aspect * zoom - across - pan : pan };
  }
  function view(): View {
    const { zoom, inset } = framing(story?.look('near'));
    const right = 1 - inset / (aspect * zoom);
    return { left: right - width / horizon / (aspect * zoom), right, bottom: 0, top: Math.min(1, (1 + tilted / horizon) / zoom) };
  }
  const horizonShare = () => parseFloat(getComputedStyle(hero).getPropertyValue('--horizon')) / 100;

  async function sketch() {
    const { shape } = choose();
    const image = await flipped(sketches[shape]!);
    if (hung || signal.aborted) return;
    clouds.sketch(image);
    aspect = shapes[shape].painting.width / shapes[shape].painting.height;
    ready = true;
    fit(true);
  }

  async function hang() {
    const { shape } = choose();
    if (opening.playing && !hung) sketch().catch(console.error);
    const art = await load(shape);
    if (signal.aborted) return;
    if (shape !== choose().shape) return hang();
    if (hung !== shape) {
      hung = shape;
      clouds.hang(art);
      aspect = art.size.width / art.size.height;
      close(art);
      loaded.delete(shape);
      opening.arrive('hung');
    }
    ready = true;
    fit(true);
  }

  /** The page still works without the paper, so a failure here leaves the lake running. */
  function fold() {
    folding = true;
    story?.prepare(gl).catch(console.error);
  }

  function giveUp() {
    if (signal.aborted) return;
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    opening.end();
    root.classList.remove('scene-live');
  }

  function placeSun(lines: { left: number; right: number; baseline: number }[]) {
    const [first, last] = [lines[0], lines[lines.length - 1]];
    const stacked = last.baseline > first.baseline + 1;
    const x = (first.right + (stacked ? last.right : last.left)) / 2;
    const gap = (stacked ? last.right : last.left) - first.right;
    const radius = Math.min(sunRadius, gap * .42 / horizon);
    const height = stacked ? 1 - first.baseline / horizon + radius : sunHeight;
    sun = [(x - width / 2) / horizon, height, radius];
    sunAt = x;
  }

  function drawTitle() {
    ink.width = Math.round(width);
    ink.height = Math.round(height);
    const pen = ink.getContext('2d')!;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, ink.width, ink.height);
    pen.fillStyle = '#fff';
    placeSun(write(title, standing === title ? pen : null));
    if (standing !== title) write(standing, pen);
    standing.style.setProperty('--sun', `${(sunAt - standing.offsetLeft).toFixed(1)}px`);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
    gl.generateMipmap(gl.TEXTURE_2D);
    halo.spoil();
  }

  /** Measures the lines of a word where they rest, and draws them when given a pen. */
  function write(word: HTMLElement, pen: CanvasRenderingContext2D | null) {
    const style = getComputedStyle(word);
    const origin = canvas.getBoundingClientRect();
    const ruler = pen ?? new OffscreenCanvas(1, 1).getContext('2d')!;
    ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in ruler) ruler.letterSpacing = style.letterSpacing;
    const shift = word.style.transform;
    const shown = tilted;
    word.style.transform = 'none';
    const lines = [...word.querySelectorAll('span')].map(line => {
      const glyphs = document.createRange();
      glyphs.selectNodeContents(line);
      const box = glyphs.getBoundingClientRect();
      const { fontBoundingBoxDescent } = ruler.measureText(line.textContent!);
      const left = box.left - origin.left;
      const baseline = box.bottom - origin.top - fontBoundingBoxDescent - shown;
      pen?.fillText(line.textContent!, left, baseline);
      return { left, right: box.right - origin.left, baseline };
    });
    word.style.transform = shift;
    return lines;
  }

  function stand(word: HTMLElement) {
    if (word === standing) return;
    standing.classList.remove('up');
    standing = word;
    standing.classList.add('up');
    drawTitle();
  }

  function fit(force = false) {
    const { clientWidth, clientHeight } = canvas;
    if (!ready || !clientWidth || !clientHeight) return;
    if (!force && clientWidth === width && clientHeight === height) return;
    width = clientWidth;
    height = clientHeight;
    horizon = horizonShare() * height;
    const scale = fidelity.scale(width, height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    if (hung) clouds.fit(horizon * framing().zoom * scale);
    root.classList.add('scene-live');
    drawTitle();
    cancelAnimationFrame(frame);
    tick(performance.now());
  }

  /** The scene as the loading page needs it. */
  function pose() {
    const { zoom, inset } = framing(story?.look('near'));
    const { left, top } = canvas.getBoundingClientRect();
    const across = width / horizon;
    const clouds: Box = [across / 2 + inset - aspect * zoom, 0, aspect * zoom, zoom];
    return { picture: canvas, box: new DOMRect(left, top, width, height), horizon, sun: [sun[0], sun[1]] as [number, number], clouds };
  }

  function moveLamp(seconds: number) {
    follow(lamp.power, aimed ? 1 : 0, 4, seconds);
    if (aimed) {
      follow(lamp.x, aimed.x, 7, seconds);
      follow(lamp.y, aimed.y, 7, seconds);
    }
    if (lamp.power.value < .002 && !aimed) return;
    standing.style.setProperty('--lamp', `${(lamp.x.value * horizon + width / 2 - standing.offsetLeft).toFixed(1)}px`);
    standing.style.setProperty('--lamp-power', lamp.power.value.toFixed(3));
  }

  function onWater({ x, y }: { x: number; y: number }) {
    const { left, top } = canvas.getBoundingClientRect();
    const depth = (y - top - horizon - tilted) / (height - horizon - tilted);
    return depth > 0 && y < hero.getBoundingClientRect().bottom ? { x: (x - left) / width, y: depth } : null;
  }

  const stir = createStir(onWater, signal);

  function paint(seconds: number) {
    moveLamp(seconds);
    stir(ripples);
    const settling = opened < sunrise.ends;
    const before = { width, height, horizon, line: horizon + tilted };
    story?.advance(seconds, before);
    tilted = (story?.look('tilt') ?? 0) * height;
    hero.style.setProperty('--tilt', `${tilted.toFixed(2)}px`);
    const stage = { ...before, line: horizon + tilted };
    const night = story?.look('night') ?? 0;
    if (story?.word) stand(story.word);
    const rise = (settling ? settle(opened - sunrise.rises, 4.8) : 1) * (story?.rise ?? 1);

    ripples?.advance(seconds, width / (height - stage.line));
    clouds.paint(elapsed);
    story?.paint(stage);
    halo.paint({ width: canvas.width, height: canvas.height, horizon: horizon / height * canvas.height, rise, sun });

    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(uniform('title'), 0);
    gl.uniform1i(uniform('surface'), 1);
    gl.uniform1i(uniform('picture'), clouds.unit);
    gl.uniform1i(uniform('halo'), halo.unit);
    gl.uniform3fv(uniform('laid'), halo.laid);
    const { zoom, inset } = framing(story?.look('near'));
    gl.uniform3f(uniform('painting'), aspect, 1 / zoom, inset);
    gl.uniform1f(uniform('rippling'), ripples ? 1 : 0);
    gl.uniform1i(uniform('figure'), sheetUnits.figure);
    gl.uniform1i(uniform('mirrored'), sheetUnits.mirrored);
    gl.uniform1f(uniform('folded'), story?.standing ? 1 : 0);
    const [figure, mirrored] = story?.frames ?? [];
    if (figure) gl.uniform4fv(uniform('figureFrame'), figure);
    if (mirrored) gl.uniform4fv(uniform('mirroredFrame'), mirrored);
    gl.uniform2f(uniform('size'), canvas.width, canvas.height);
    gl.uniform1f(uniform('horizonLine'), horizon / height * canvas.height);
    gl.uniform1f(uniform('line'), stage.line / height * canvas.height);
    gl.uniform2f(uniform('mood'), night, story?.look('dawn') ?? 0);
    gl.uniform1f(uniform('mist'), story?.look('mist') ?? 0);
    gl.uniform1f(uniform('time'), elapsed);
    const light = settling ? smooth(opened / sunrise.lights) : 1;
    gl.uniform1f(uniform('light'), light);
    const set = story?.look('set') ?? 0;
    disc.advance(seconds);
    const radius = sun[2] * (disc.bagel ? bagelRadius : 1);
    gl.uniform3f(uniform('sun'), sun[0], sun[1] * (1 - Math.min(1, set)) - Math.max(0, set - 1) * .12 - disc.sunk * (sun[1] + radius * 1.2), radius);
    gl.uniform1f(uniform('bagel'), disc.bagel ? 1 : 0);
    gl.uniform1f(uniform('rise'), rise);
    gl.uniform3f(uniform('lamp'), lamp.x.value, lamp.y.value, lamp.power.value);
    gl.uniform1f(uniform('flare'), settling ? smooth((opened - sunrise.flares) / .8) * (1 - smooth((opened - sunrise.flares - .8) / 1.6)) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    hero.classList.toggle('sinking', rise < 1);
    standing.style.transform = rise < 1 ? `translate3d(0, ${((1 - rise) * height * .34).toFixed(3)}px, 0)` : '';
    if (opening.playing) opening.show(pose());
  }

  function tick(now: number) {
    if (!visible || document.hidden || gl.isContextLost()) return;
    if (last && fidelity.waits(story?.moving)) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const seconds = last ? Math.max(0, Math.min((now - last) / 1000, longestStep)) : 0;
    last = now;
    elapsed += seconds * opening.pace;
    if (opening.playing) opened = opening.since;
    // The loading page was cut short, so the sun is already up.
    else opened = opening.since < leaves ? sunrise.ends : opened + seconds;
    paint(seconds);
    if (reduced.matches) return;
    frame = requestAnimationFrame(tick);
    if (opened < sunrise.ends) return;
    if (!folding) fold();
    fidelity.feel(seconds);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    if (width) frame = requestAnimationFrame(tick);
  }

  addEventListener('pointermove', event => {
    if (reduced.matches || !height) return;
    const box = canvas.getBoundingClientRect();
    if (event.pointerType !== 'mouse') return;
    const near = event.clientY - box.top < horizon * 1.15 + tilted;
    const spot = { x: (event.clientX - box.left - width / 2) / horizon, y: 1 - (event.clientY - box.top - tilted) / horizon };
    if (near && !aimed && lamp.power.value < .05) {
      Object.assign(lamp.x, { value: spot.x, velocity: 0 });
      Object.assign(lamp.y, { value: spot.y, velocity: 0 });
    }
    aimed = near ? spot : null;
  }, { passive: true, signal });
  root.addEventListener('pointerleave', () => { aimed = null; }, { signal });
  hideBagel(hero, () => {
    if (!height || opened < sunrise.ends || (story?.look('set') ?? 0) > .1) return null;
    const { left, top } = canvas.getBoundingClientRect();
    return { x: left + sunAt, y: top + tilted + (1 - sun[1]) * horizon, radius: sun[2] * horizon };
  }, () => {
    disc.swap(reduced.matches);
    if (reduced.matches) refresh();
  }, signal);
  watch(new ResizeObserver(() => {
    if (ready && choose().shape !== hung) hang().catch(giveUp);
    else fit();
  }), canvas, signal);
  watch(new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }), canvas, signal);
  document.addEventListener('visibilitychange', refresh, { signal });
  reduced.addEventListener('change', refresh, { signal });
  document.fonts.ready.then(hang).catch(giveUp);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    story?.drop();
    opening.end();
    opened = sunrise.ends;
    canvas.hidden = true;
    root.classList.remove('scene-live');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.hidden = false;
    folding = false;
    ({ program, uniform, ripples, clouds, halo } = prepare(gl, view));
    hung = null;
    hang().catch(giveUp);
  }, { signal });
  onLeave(signal, () => {
    cancelAnimationFrame(frame);
    release(gl);
  });

  return true;
}
