import matteSource from '../../assets/clouds/garden-matte.webp';
import openLake from '../../assets/home/open.webp';
import { onLeave, release, watch } from '../../crossing/lifetime';
import { enter, onPlace } from '../../crossing/places';
import { behind } from '../../layouts/steady';
import { opening } from '../../opening/opening';
import breeze from '../breeze.glsl?raw';
import { createClouds, loadClouds } from '../clouds';
import { download } from '../download';
import { createFidelity } from '../fidelity';
import leaning from '../lean.glsl?raw';
import sunlight from '../sunlight.glsl?raw';
import { follow, type Spring } from '../motion';
import { linkAside } from '../program';
import { createRipples } from '../ripples';
import { createStir } from '../stir';
import bankFragment from './bank.frag?raw';
import { away, between, centre, facing, forward, orbit, presence, slope, spacing, turnTo, upright, type Pose, type Room } from './carousel';
import { createFlower, flowerAspect } from './flower';
import haloFragment from './halo.frag?raw';
import lakeFragment from './lake.frag?raw';
import { leads } from './leads';
import panelFragment from './panel.frag?raw';
import panelVertex from './panel.vert?raw';
import { createLips, emerging } from './petals';
import { createGrains, createPollen } from './pollen';
import printFragment from './print.frag?raw';
import sheetVertex from './sheet.vert?raw';
import { createStride } from './stride';

const header = `#version 300 es\nprecision highp float;\n#pragma palette\n${breeze}`;
const budget = 3_200_000;
const longestStep = 1 / 24;
const waterline = .3111;
const rates = { turn: 2.7, lift: 3.6, aside: 3.1, open: 1.5, hover: 9, lean: 2.6 };
const units = { open: 0, matte: 1, picture: 8, stage: 9, flower: 10, depth: 11, scene: 12, glow: 13, halo: 14, surface: 15 };
/** How fast each flower follows the ring. They differ, so the three never turn as one. */
const spinRates = [2.5, 1.9, 2.2];
/** Seconds between two paintings of the flowers, while they turn and while they only sway. */
const repaint = { turning: 1 / 70, swaying: 1 / 30 };
/** Pixels under the waterline that the words leave to their margin and the names. */
const belowWords = 86;
/** How long the page waits for a lost graphics card before it stacks the projects, in milliseconds. */
const patience = 3000;
/** Height of the bank's painting next to the flowers'. */
const bankHeight = 1;
const { min, max, round, abs, hypot, sin } = Math;
const still = (value: number): Spring => ({ value, velocity: 0 });

async function picture(src: string) {
  return createImageBitmap(await download(src), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
}
async function shown(image: HTMLImageElement) {
  image.loading = 'eager';
  await image.decode();
  return createImageBitmap(image, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
}

async function start(works: HTMLElement, signal: AbortSignal) {
  const frame = works.querySelector<HTMLElement>('.frame')!;
  const canvas = works.querySelector('canvas')!;
  const articles = [...works.querySelectorAll<HTMLElement>('article')];
  const links = [...works.querySelectorAll<HTMLAnchorElement>('nav a')];
  const back = works.querySelector<HTMLAnchorElement>('.back')!;
  const count = articles.length;
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) throw new Error('WebGL is unavailable');
  const gl = context;
  onLeave(signal, () => release(gl));

  const nav = works.querySelector<HTMLElement>('nav')!;

  let [current, opened, hovered] = [-1, false, -1];
  /** The project the ring turns to, counted on without end, and the turn the flowers kept from skipped projects. */
  let [aim, kept] = [0, 0];
  let [time, pointer, dragged, ready] = [0, 0, 0, false];
  let art = [0, 0, 1, 1];
  let room: Room = { wide: 1, tall: 1, air: 1 };
  /** Depth of the water while the projects turn, and under each one once it is chosen. */
  let shallow = 1, deep: number[] = [];
  /** The part of the water that lies behind the browser's bar. */
  let below = 0;
  let [shoreline, unpainted] = [0, 1];
  let poses: Pose[] = [];
  let yaws: number[] = [];
  /** How far each project is out of the water, from 0 to 1. */
  const seen: number[] = [];
  const words = articles.map(article => article.querySelector<HTMLElement>('.words')!);
  const water = still(0), turn = still(0), aside = still(0), ajar = still(0), lean = still(0), stir = still(0), spins = spinRates.map(() => still(0));
  const lifts = articles.map(() => still(0)), rises = articles.map(() => still(0)), hovers = articles.map(() => still(0)), lively = still(0);

  /** Where a project stood when the ring skipped ahead: it sinks there, and comes up again in its new place. */
  const left: (number | undefined)[] = [];
  const stride = createStride();

  function choose(next: number) {
    if (next === current) return;
    current = next;
    if (deep.length) seat();
    articles.forEach((article, index) => article.classList.toggle('current', index === next));
    links.forEach((link, index) => index === next ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'));
    const { offsetLeft, offsetWidth } = links[next];
    nav.scrollTo({ left: offsetLeft - (nav.clientWidth - offsetWidth) / 2, behavior: ready ? 'smooth' : 'instant' });
    if (opened && location.hash !== links[next].hash) enter(links[next].hash, 'replace');
  }
  /** Turns to a project the short way. A far one comes up right away instead of after all those between. */
  function visit(index: number) {
    aim = turnTo(index, aim, count);
    choose(index);
    const gap = aim - turn.value;
    if (abs(gap) < 2.5) return;
    articles.forEach((_, i) => { if (i !== index) left[i] = away(i, turn.value, count); });
    rises[index].value = 0;
    const skipped = gap - Math.sign(gap);
    turn.value += skipped;
    kept -= skipped;
  }
  function step(by: number) {
    if (by && count > 1 && abs(aim + by - turn.value) < 2.4) visit(facing(aim + by, count));
  }
  function show(open: boolean) {
    opened = open;
    works.classList.toggle('opened', open);
  }
  function open(index: number) {
    if (!opened) enter(links[index].hash);
    show(true);
    visit(index);
  }
  function close() {
    if (!opened) return;
    show(false);
    enter(location.pathname);
  }
  function heed() {
    const index = links.findIndex(({ hash }) => hash === decodeURIComponent(location.hash));
    show(index >= 0);
    if (index >= 0) visit(index);
  }
  heed();
  if (current < 0) choose(0);
  onPlace(heed, signal);
  const plain = (event: MouseEvent) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
  links.forEach((link, index) => link.addEventListener('click', event => {
    if (!plain(event)) return;
    event.preventDefault();
    open(index);
  }, { signal }));
  articles.forEach((article, index) => article.querySelector('.open')!.addEventListener('click', () => {
    open(index);
    back.focus({ preventScroll: true });
  }, { signal }));
  back.addEventListener('click', event => {
    if (!plain(event)) return;
    event.preventDefault();
    close();
    articles[current].querySelector<HTMLElement>('.open')!.focus({ preventScroll: true });
  }, { signal });
  addEventListener('keydown', event => {
    if (document.querySelector('.menu.open') || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Escape') close();
    const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[event.key];
    if (!by || event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    step(by);
  }, { signal });
  frame.addEventListener('wheel', event => {
    const { deltaX, deltaY, deltaMode, ctrlKey } = event, sideways = abs(deltaX) > abs(deltaY);
    if (ctrlKey || !works.classList.contains('live') || sideways && nav.contains(event.target as Node)) return;
    event.preventDefault();
    step(stride.take((sideways ? deltaX : deltaY) * [1, 34, innerHeight][deltaMode], event.timeStamp));
  }, { passive: false, signal });

  /** The project under a point of the frame, the nearest one first. */
  function under(x: number, y: number) {
    const over = poses.map((pose, index) => ({ pose, index })).filter(({ pose, index }) => seen[index] > .6 &&
      abs(x - frame.clientWidth / 2 - pose.x) < pose.width / 2 && abs(frame.clientHeight - shoreline - pose.bottom - pose.width / slope / 2 - y) < pose.width / slope / 2);
    return over.sort((a, b) => b.pose.depth - a.pose.depth)[0]?.index ?? -1;
  }
  let grip: { id: number; x: number; y: number; from: number; turning: boolean; upwards: boolean } | undefined;
  frame.addEventListener('pointerdown', event => {
    const target = event.target as Element;
    if (event.button || grip || target !== canvas && (event.pointerType === 'mouse' || target.closest('a, button, label'))) return;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY, from: turn.value, turning: false, upwards: false };
  }, { signal });
  addEventListener('pointermove', event => {
    pointer = event.pointerType === 'mouse' ? event.clientX / innerWidth * 2 - 1 : 0;
    if (!grip) {
      hovered = event.pointerType === 'mouse' && event.target === canvas ? under(event.clientX, event.clientY - frame.getBoundingClientRect().top) : -1;
      canvas.style.cursor = hovered >= 0 && !(opened && hovered === current) ? 'pointer' : opened ? '' : 'grab';
      return;
    }
    if (event.pointerId !== grip.id) return;
    const [across, down] = [event.clientX - grip.x, event.clientY - grip.y];
    if (!grip.turning && hypot(across, down) > 8 && (event.pointerType !== 'mouse' || abs(across) > abs(down))) {
      grip.turning = true;
      grip.upwards = abs(down) > abs(across);
      frame.setPointerCapture(grip.id);
      canvas.style.cursor = opened ? '' : 'grabbing';
    }
    const reach = grip.upwards ? room.tall * .34 : room.wide * (upright(room) ? .62 : .42);
    if (grip.turning) dragged = grip.from - max(-1.6, min(1.6, (grip.upwards ? down : across) / reach));
  }, { passive: true, signal });
  function letGo(event: PointerEvent) {
    if (!grip || event.pointerId !== grip.id) return;
    const { turning, from, x, y } = grip;
    grip = undefined;
    canvas.style.cursor = '';
    if (turning && opened) return abs(dragged - from) > .12 ? step(Math.sign(dragged - from)) : undefined;
    if (turning && count > 1) {
      aim = round(turn.value + turn.velocity * .22);
      return choose(facing(aim, count));
    }
    if (turning || event.target !== canvas || event.type === 'pointercancel' || hypot(event.clientX - x, event.clientY - y) > 8) return;
    const index = under(event.clientX, event.clientY - frame.getBoundingClientRect().top);
    if (index >= 0 && !(opened && index === current)) open(index);
    else if (index < 0) close();
  }
  for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, letGo, { signal });

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const [panel, bank, print, halo, lakeside, flower, sprinkle] = await Promise.all([
    linkAside(gl, panelVertex, header + panelFragment),
    linkAside(gl, sheetVertex, header + bankFragment),
    linkAside(gl, sheetVertex, header + printFragment),
    linkAside(gl, sheetVertex, header + haloFragment),
    linkAside(gl, sheetVertex, header + sunlight + leaning + lakeFragment),
    createFlower(gl, { picture: units.flower, depth: units.depth, glow: units.glow, halo: units.halo }),
    createGrains(gl, units.depth),
  ]);
  const lips = createLips(flower.mesh, leads);
  const pollen = createPollen(lips);
  let grains = 0;

  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  function hang(image: ImageBitmap | null, unit: number) {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, image ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (!image) return texture;
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    image.close();
    return texture;
  }
  const prints: { front: WebGLTexture; stage?: WebGLTexture }[] = [];
  const load = async (index: number) => {
    const [front, stage] = [...articles[index].querySelectorAll<HTMLImageElement>('.picture > img')];
    return Promise.all([shown(front), stage && shown(stage)]);
  };
  const paste = ([front, stage]: Awaited<ReturnType<typeof load>>, index: number) => {
    prints[index] = { front: hang(front, units.picture), stage: stage && hang(stage, units.stage) };
  };
  const nearest = articles.map((_, index) => index).sort((a, b) => abs(away(a, aim, count)) - abs(away(b, aim, count)));
  const everything = nearest.slice(0, 5).map(load);
  const [lake, matte, garden] = await Promise.all([picture(openLake.src), picture(matteSource.src), loadClouds('garden', undefined, opening.arrive)]);
  hang(lake, units.open);
  hang(matte, units.matte);
  for (const [place, loading] of everything.entries()) paste(await loading, nearest[place]);
  const clouds = createClouds(gl, { twirl: false });
  clouds.hang(garden);
  for (const image of [garden.painting, garden.flow, garden.light]) image.close();
  const [sceneBuffer, sceneTexture] = [gl.createFramebuffer(), hang(null, units.scene)];
  gl.bindFramebuffer(gl.FRAMEBUFFER, sceneBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /** The place of the chosen project, for what the page itself puts there. */
  function seat() {
    const { wide, tall } = room, shore = deep[current], { x, bottom, width } = forward({ wide, tall, air: tall - shore });
    for (const [name, value] of Object.entries({ x: wide / 2 + x - width / 2, y: shore + bottom, width, height: width / slope })) frame.style.setProperty(`--stand-${name}`, `${value.toFixed(1)}px`);
  }
  /** Sets the height of the water, and lets the painting and the words follow it. */
  function settle(level: number) {
    if (Math.abs(level - shoreline) < .02) return;
    shoreline = level;
    const { wide, tall } = room, high = max(wide * .58, (tall - shallow) / (1 - waterline), (max(...deep) - below) * 2.6), broad = high * 16 / 9;
    art = [(wide - broad) / 2 / wide, (shoreline - high * waterline) / tall, broad / wide, high / tall];
    for (const block of words) block.style.translate = `0 ${(-shoreline).toFixed(2)}px`;
  }
  const ripples = createRipples(gl, units.surface);
  const stirWater = createStir(({ x, y }) => {
    const { left, bottom } = frame.getBoundingClientRect(), depth = 1 - (bottom - y) / shoreline;
    return shoreline > 1 && depth > 0 && depth < 1 ? { x: (x - left) / room.wide, y: depth } : null;
  }, signal);
  const view = (): Room => ({ ...room, air: room.tall - shoreline });

  let [scale, fitted] = [1, ''];
  const fidelity = createFidelity(budget, () => fit());
  function fit() {
    const [wide, tall] = [frame.clientWidth, frame.clientHeight];
    if (!wide || !tall) return;
    const under = (selector: string) => words.map(block => { const { offsetTop, offsetHeight } = block.querySelector<HTMLElement>(selector)!; return offsetTop + offsetHeight; });
    below = behind();
    const depthOf = (most: number) => round(min((tall - below) * .64, most + belowWords) + below);
    shallow = depthOf(max(...under('h2'), ...under('.glance')));
    deep = under('.more').map(depthOf);
    room = { wide, tall, air: tall - shallow };
    nav.classList.remove('long');
    nav.classList.toggle('long', nav.scrollWidth > nav.clientWidth + 1);
    water.value = opened ? deep[current] : shallow;
    water.velocity = 0;
    seat();
    scale = fidelity.scale(wide, tall);
    const [width_, height_] = [round(wide * scale), round(tall * scale)];
    if (fitted === `${width_}x${height_}`) return;
    fitted = `${width_}x${height_}`;
    Object.assign(canvas, { width: width_, height: height_ });
    gl.activeTexture(gl.TEXTURE0 + units.scene);
    gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width_, height_, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    unpainted = 1;
    const { tall: size } = centre(room, room, 0);
    flower.fit(min(1300, size * scale));
    clouds.fit(min(1100, size * bankHeight * scale));
  }

  type Program = typeof panel;
  function use({ program, uniform }: Program, numbers: Record<string, number | number[]>, samplers: Record<string, number>) {
    gl.useProgram(program);
    for (const [name, value] of Object.entries(numbers)) {
      const place = uniform(name);
      if (typeof value === 'number') gl.uniform1f(place, value);
      else if (value.length === 2) gl.uniform2fv(place, value);
      else gl.uniform4fv(place, value);
    }
    for (const [name, unit] of Object.entries(samplers)) gl.uniform1i(uniform(name), unit);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** The flowers light the edges that face them. */
  function towards(index: number) {
    const { x, bottom, width } = poses[index], { x: middle, tall } = centre(room, view(), aside.value);
    const [across, up] = [middle - x, tall * .52 - bottom - width / slope / 2], far = hypot(across, up) || 1;
    return [across / far, up / far];
  }
  function drawPanel(index: number) {
    const { x, bottom, width, depth, yaw } = poses[index], tall = width / slope;
    const { front, stage } = prints[index];
    gl.activeTexture(gl.TEXTURE0 + units.picture);
    gl.bindTexture(gl.TEXTURE_2D, front);
    gl.activeTexture(gl.TEXTURE0 + units.stage);
    gl.bindTexture(gl.TEXTURE_2D, stage ?? front);
    use(panel, {
      size: [canvas.width, canvas.height],
      pose: [(room.wide / 2 + x) * scale, (shoreline + bottom) * scale, width * scale, tall * scale],
      yaw, shore: shoreline * scale, corner: width * scale * .05,
      far: max(0, min(1, .5 - depth * .5)) * (1 - lifts[index].value),
      lively: stage ? lively.value : 0,
      glint: hovers[index].value,
      lamp: towards(index),
    }, { picture: units.picture, stage: units.stage });
  }

  /** Where the flowers' picture lies on the screen, in clip space. */
  function plot() {
    const { x, tall, buried } = centre(room, view(), aside.value), high = room.tall;
    const broad = tall * flowerAspect / room.wide * 2;
    return [x / room.wide * 2 - broad / 2, (shoreline - tall * buried) / high * 2 - 1, broad, tall / high * 2];
  }
  /** `fresh` paints everything that stands on the lake again. The lake itself moves in every frame. */
  function look(fresh: boolean) {
    const { x, tall } = centre(room, view(), aside.value), high = tall * bankHeight, broad = high * 16 / 9;
    if (fresh) stage(x, tall);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindVertexArray(quad);
    use(lakeside, { box: [-1, -1, 2, 2], size: [canvas.width, canvas.height], art, time, bank: [.5 + x / room.wide, broad * .2 / room.wide] }, { open: units.open, scene: units.scene, surface: units.surface });
    gl.bindVertexArray(null);
  }
  /** Paints the flowers, their cloud and the screens into the picture that the lake shows and mirrors. */
  function stage(x: number, tall: number) {
    const size = [canvas.width, canvas.height];
    const order = poses.map((_, index) => index).filter(index => seen[index] > .004).sort((a, b) => poses[a].depth - poses[b].depth);
    const shore = shoreline * scale;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneBuffer);
    gl.viewport(0, 0, size[0], size[1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(quad);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    order.filter(index => poses[index].depth <= 0).forEach(drawPanel);
    const box = plot();
    const high = tall * bankHeight, broad = high * 16 / 9;
    const stems = [...emerging(yaws).map(place => .5 + place * tall * flowerAspect / broad), 0];
    const billow = (front: number) => use(bank, { time, front, stir: stir.value * .011, stems, box: [
      (room.wide / 2 + x - broad / 2) / room.wide * 2 - 1, (shoreline - high * waterline) / room.tall * 2 - 1,
      broad / room.wide * 2, high / room.tall * 2,
    ] }, { clouds: clouds.unit, matte: units.matte });
    billow(0);
    use(halo, { shore, box }, { halo: units.halo });
    use(print, { shore, box, ground: tall * scale * .062 }, { picture: units.flower });
    billow(1);
    sprinkle(pollen.data, grains, box, shore, tall / 948 * scale);
    gl.bindVertexArray(quad);
    order.filter(index => poses[index].depth > 0).forEach(drawPanel);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Shows the loading page the lake, with the clouds of the bank. */
  function present() {
    const { left, top, width, height } = frame.getBoundingClientRect(), horizon = top + height - shoreline;
    const { x, tall } = centre(room, view(), 0), high = tall * bankHeight, broad = high * 16 / 9;
    opening.show({
      picture: canvas, box: new DOMRect(left, top, width, height), horizon, sun: [(art[0] + art[2] * .5 - .5) * width / horizon, .06],
      clouds: [(x - broad / 2) / horizon, -high * waterline / horizon, broad / horizon, high / horizon],
    });
    opening.arrive('hung');
  }

  function advance(seconds: number) {
    time += seconds;
    fidelity.feel(seconds);
    const held = grip?.turning && !opened && count > 1;
    follow(turn, held ? dragged : aim, held ? 14 : rates.turn, seconds);
    follow(aside, Number(opened), rates.aside, seconds);
    follow(water, opened ? deep[current] : shallow, rates.aside, seconds);
    settle(water.value);
    follow(ajar, 1, rates.open, seconds);
    follow(lean, pointer, rates.lean, seconds);
    poses = articles.map((_, index) => {
      const chosen = opened && index === current;
      follow(lifts[index], Number(chosen), rates.lift, seconds);
      const gap = left[index] ?? away(index, turn.value, count);
      const out = Number(!opened || chosen) * Number(left[index] === undefined && prints[index] !== undefined && time > .12 * nearest.indexOf(index));
      follow(rises[index], out, rates.lift, seconds);
      if (rises[index].value < .02) left[index] = undefined;
      const rise = rises[index].value * max(presence(gap, count), lifts[index].value);
      follow(hovers[index], Number(index === hovered && !chosen), rates.hover, seconds);
      const ring = orbit(gap, count, room);
      ring.x += centre(room, view(), aside.value).x * .4 + lean.value * room.wide * .006 * ring.depth;
      ring.bottom += sin(time * .7 + index * 1.7) * room.air * .006;
      ring.width *= 1 + .035 * hovers[index].value;
      const pose = between(ring, forward(view()), lifts[index].value);
      pose.bottom -= (1 - rise) * (pose.width / slope + pose.bottom + 12);
      seen[index] = rise;
      return pose;
    });
    const standing = opened && lifts[current].value > .992 && rises[current].value > .99 && abs(water.value - deep[current]) < .5;
    articles.forEach((article, index) => article.classList.toggle('arrived', standing && index === current));
    follow(lively, Number(standing), 12, seconds);
    unpainted += seconds;
    spins.forEach((spin, index) => follow(spin, (turn.value + kept) * spacing(count), spinRates[index], seconds));
    follow(stir, turn.velocity, 2.2, seconds);
    yaws = spins.map(({ value }, index) => value + .16 * lean.value + .05 * sin(time * .31 + index * 2.1));
    const moving = spins.some(({ velocity }) => abs(velocity) > .04) || abs(lean.velocity) > .1 || ajar.value < .995;
    const due = unpainted >= (moving ? repaint.turning : repaint.swaying) - .004;
    if (due) {
      unpainted = 0;
      flower.paint(time, yaws, ajar.value);
    }
    const carried = [turn, aside, water, ajar, lean, lively, ...spins, ...lifts, ...rises, ...hovers].some(({ velocity }) => abs(velocity) > .002);
    const stance = { time, yaws, ajar: ajar.value };
    grains = pollen.step(seconds, stance);
    stirWater(ripples);
    ripples?.advance(seconds, room.wide / shoreline);
    clouds.paint(time);
    look(due || carried);
    if (opening.playing) present();
    if (!ready && opening.since === 0 && opening.playing) return;
    if (!ready) {
      works.classList.add('ready');
      works.classList.remove('waiting');
    }
    ready = true;
  }

  let [request, last, visible] = [0, 0, false];
  function tick(now: number) {
    if (last && fidelity.waits()) {
      request = requestAnimationFrame(tick);
      return;
    }
    advance(last ? min((now - last) / 1000, longestStep) * opening.pace : 0);
    last = now;
    request = requestAnimationFrame(tick);
  }
  fit();
  watch(new ResizeObserver(fit), frame, signal);
  document.fonts.ready.then(fit);
  watch(new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(request);
    last = 0;
    if (visible) request = requestAnimationFrame(tick);
  }), frame, signal);
  onLeave(signal, () => cancelAnimationFrame(request));
  turn.value = aim - (count > 1 ? 1.8 : 0);
  for (const spin of spins) spin.value = turn.value * spacing(count);
  for (const index of nearest.slice(5)) {
    await new Promise(resolve => setTimeout(resolve, 400));
    if (signal.aborted) return;
    paste(await load(index), index);
  }
}

/** The projects turn around Luzir's flowers, which grow from a cloud on the lake. Without WebGL they stay stacked. */
export function startGarden(works: HTMLElement, signal: AbortSignal) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(min-height: 560px)').matches || !('WebGL2RenderingContext' in window)) return opening.end();
  const canvas = works.querySelector('canvas')!;
  let run: AbortController;
  let waiting = 0;
  const stack = () => {
    works.classList.remove('live', 'opened', 'ready', 'waiting');
    opening.end();
  };
  function begin() {
    const { signal: running } = run = new AbortController();
    works.classList.add('live');
    start(works, running).catch(error => {
      if (running.aborted) return;
      stack();
      console.error(error);
    });
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    run.abort();
    opening.end();
    works.classList.remove('ready');
    works.classList.add('waiting');
    waiting = window.setTimeout(stack, patience);
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(waiting);
    begin();
  }, { signal });
  begin();
  onLeave(signal, () => {
    clearTimeout(waiting);
    run.abort();
  });
}
