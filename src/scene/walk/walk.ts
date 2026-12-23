import matteSource from '../../assets/clouds/drifts-matte.webp';
import openLake from '../../assets/home/open.webp';
import { onLeave, release, watch } from '../../crossing/lifetime';
import { enter, onPlace } from '../../crossing/places';
import { behind } from '../../layouts/steady';
import { opening } from '../../opening/opening';
import breeze from '../breeze.glsl?raw';
import { close, createClouds, loadClouds } from '../clouds';
import { download } from '../download';
import { createFidelity } from '../fidelity';
import sheetVertex from '../garden/sheet.vert?raw';
import { follow, smooth as ease, type Spring } from '../motion';
import { shapes, type Shape, type Triangle } from '../paper/shapes';
import leaning from '../lean.glsl?raw';
import { linkAside } from '../program';
import { createRipples } from '../ripples';
import { createStir } from '../stir';
import sunlight from '../sunlight.glsl?raw';
import { createClimb } from './climb';
import driftFragment from './drift.frag?raw';
import lakeFragment from './lake.frag?raw';
import { mountainOf, type Point } from './mountain';
import printFragment from './print.frag?raw';
import { aim, attributes, createSlope, header, type Program } from './slope';
import { cameraOf, focal, seen, seenOf, stanceAt, stepBack, upright, type Camera, type Room, type Stance } from './stance';
import thingFragment from './thing.frag?raw';
import thingVertex from './thing.vert?raw';
import view from './view.glsl?raw';

const budget = 3_200_000, handheld = 2_200_000;
/** Most pixels of the pictures of the mountain and its papers. They are soft, so they need fewer than the screen. */
const layerBudget = 2_000_000;
/** The mountain is painted this much smaller while the view turns, and in full once it rests. */
const rough = .7;
const longestStep = 1 / 24;
const waterline = .3111;
/** Where the sun is across the painted sky. Half a turn round the mountain shows the sky mirrored, so it stays near the middle. */
const sunAt = .5375;
/** Shortest time between two steps while a key is held down, in milliseconds. */
const restful = 900;
/** Shortest time between two pictures of the papers while they only sway, in seconds. */
const swaying = 1 / 30;
const rates = { travel: 2.2, breath: 3, lean: 2.6, wake: 4, rise: 5 };
/** Turning speed at which the view stands back in full, in radians a second. */
const brisk = 2.4;
const units = { open: 0, matte: 1, picture: 8, depth: 9, things: 10, mirrored: 11, surface: 12 };
/** Height over width of the painting of the clouds. */
const sheetSlope = 1000 / 2400;
/** The painting holds the bank in its lower part and the small clouds above this height. */
const half = .5;
type Part = [left: number, bottom: number, width: number, height: number];
const [trail, heap, bank]: Part[] = [[.1375, .66, .375, .29], [.53, .62, .47, .34], [0, 0, 1, .40]];
/** Clouds around the mountain: where they are, how wide, and which part of the painting they show. */
const drifts: { at: Point; wide: number; part: Part }[] = [
  { at: [6, 10.3, -3.5], wide: 4.2, part: heap },
  { at: [.7, 8.35, 2], wide: 3.5, part: trail },
];
const { min, max, round, floor, abs, sqrt, sin, cos, hypot, PI } = Math;
const still = (value: number): Spring => ({ value, velocity: 0 });

/** Tells the loading page about the two clouds beside the summit, and leaves out the bank below them. */
async function arrive(part: 'painting' | 'flow' | 'light', image: ImageBitmap) {
  const cut = Math.round(image.height * half);
  opening.arrive(part, part === 'flow' ? await createImageBitmap(image, 0, cut, image.width, image.height - cut) : undefined);
}
async function picture(src: string) {
  return createImageBitmap(await download(src), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
}

function facets(shape: Shape) {
  const { plain, gilt = [] } = shapes[shape]();
  return new Float32Array([...plain, ...gilt].flatMap(([a, b, c]: Triangle, index) => {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], long = hypot(...normal) || 1;
    const tint = index * .618034 % .9 + (index < plain.length ? 0 : 1);
    return [a, b, c].flatMap(corner => [...corner, ...normal.map(n => n / long), tint]);
  }));
}

async function start(walk: HTMLElement, signal: AbortSignal) {
  const frame = walk.querySelector<HTMLElement>('.frame')!;
  const canvas = walk.querySelector('canvas')!;
  const chapters = [...walk.querySelectorAll<HTMLElement>('.chapter')];
  const papers = [...walk.querySelectorAll('article')].map(({ classList }) => (Object.keys(shapes) as Shape[]).find(name => classList.contains(name))!);
  const mountain = mountainOf(papers.length), last = papers.length + 1;
  const { paper, stops, placeOf, turnOf } = mountain;
  const sideOf = (index: number) => sin(turnOf(index));
  const marks = [...walk.querySelectorAll<HTMLAnchorElement>('.marks a')];
  const links = [...walk.querySelectorAll<HTMLAnchorElement>('nav a')];
  const addresses = [location.pathname, ...chapters.slice(1).map(({ id }) => `#${id}`)];
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) throw new Error('WebGL is unavailable');
  const gl = context;
  onLeave(signal, () => release(gl));

  let [current, hovered, time, pointer, dawn, swayed] = [-1, -1, 0, 0, 0, 0];
  let [ready, scale] = [false, 1];
  let room: Room = { wide: 1, tall: 1 };
  let camera!: Camera;
  /** Pixels at the foot of the screen that the clouds keep free for the words of each step, and now. */
  let berths: number[] = [];
  const berth = still(0);
  let layer: [wide: number, tall: number] = [1, 1];
  const fidelity = createFidelity(budget, fit, handheld);
  const places = Object.fromEntries(Object.entries(stanceAt(0, { wide: 16, tall: 10 }, mountain)).map(([name, value]) => [name, still(value)])) as Record<keyof Stance, Spring>;
  /** The way round to look from. It keeps its whole turns, so that the view never spins back. */
  let heading = 0;
  const walked = still(0), lean = still(0), breath = still(0), above = still(0), wakes = papers.map(() => still(0)), risen = papers.map(() => still(1));

  const climbing = () => current > 0 && current < last;
  function choose(next: number) {
    if (next === current) return;
    const [from, to] = [current, next].map(chapter => stanceAt(chapter, room, mountain).yaw), turn = to - from;
    heading += abs(next - current) === 1 ? turn : turn - 2 * PI * round(turn / (2 * PI));
    current = next;
    walk.classList.toggle('whole', !next);
    walk.classList.toggle('climbing', climbing());
    chapters.forEach((chapter, index) => chapter.classList.toggle('current', index === next));
    links.forEach((link, index) => index === next - 1 ? link.setAttribute('aria-current', 'step') : link.removeAttribute('aria-current'));
    const names = links[0].parentElement!, name = links[climbing() ? next - 1 : 0];
    names.scrollTo({ left: name.offsetLeft - (names.clientWidth - name.offsetWidth) / 2, behavior: ready ? 'smooth' : 'instant' });
  }
  /** Goes to a chapter. Steps share one place in the history, so that Back leaves the climb. */
  function visit(chapter: number) {
    if (chapter === current) return;
    enter(addresses[chapter], current && chapter ? 'replace' : 'push');
    choose(chapter);
  }
  const step = (by: number) => { if (by) visit(max(0, min(last, current + by))); };
  const heed = () => choose(max(0, addresses.indexOf(decodeURIComponent(location.hash))));
  heed();
  onPlace(heed, signal);
  walk.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('.marks a, nav a, .back');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    visit(max(0, addresses.indexOf(link.hash)));
  });
  let pressed = 0;
  addEventListener('keydown', event => {
    if (document.querySelector('.menu.open') || event.metaKey || event.ctrlKey || event.altKey) return;
    const by = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[event.key];
    if (event.key === 'Escape') visit(0);
    if (!by) return;
    event.preventDefault();
    if (!event.repeat || event.timeStamp - pressed > restful) {
      pressed = event.timeStamp;
      step(by);
    }
  }, { signal });
  const climb = createClimb();
  frame.addEventListener('wheel', event => {
    const { deltaX, deltaY, deltaMode, ctrlKey } = event;
    if (ctrlKey || !walk.classList.contains('live')) return;
    event.preventDefault();
    step(climb.take((abs(deltaX) > abs(deltaY) ? deltaX : deltaY) * [1, 34, innerHeight][deltaMode], event.timeStamp));
  }, { passive: false });

  /** The step whose paper is under a point of the screen. */
  function pointed(x: number, y: number) {
    return papers.findIndex((_, index) => {
      if (cos(camera.yaw - turnOf(index)) < -.25 || risen[index].value < .5) return false;
      const [a, b, c] = placeOf(index), { across, up, away } = seen([a, b + .5, c], camera);
      const reach = max(26, .62 * focal * seenOf(room) / away);
      return away > 0 && hypot(across * room.wide - x, (1 - up) * room.tall - y) < reach;
    });
  }
  let grip: { id: number; x: number; y: number } | undefined;
  frame.addEventListener('pointerdown', event => {
    const target = event.target as Element;
    if (event.button || grip || target.closest('a, button')) return;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointer = event.clientX / innerWidth * 2 - 1;
    hovered = ready && event.target === canvas ? pointed(event.clientX, event.clientY) : -1;
    canvas.style.cursor = hovered >= 0 && hovered !== current - 1 ? 'pointer' : '';
  }, { passive: true, signal });
  addEventListener('pointerup', event => {
    if (event.pointerId !== grip?.id) return;
    const [across, down] = [event.clientX - grip.x, event.clientY - grip.y];
    grip = undefined;
    if (hypot(across, down) > 36) return event.pointerType === 'mouse' ? undefined : step(-Math.sign(abs(down) > abs(across) ? down : across));
    const index = ready && event.target === canvas ? pointed(event.clientX, event.clientY) : -1;
    if (index >= 0) visit(index + 1);
  }, { signal });
  addEventListener('pointercancel', () => { grip = undefined; }, { signal });

  const quad = attributes(gl, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [2]);
  gl.bindVertexArray(null);

  const [slope, thing, print, drift, lakeside] = await Promise.all([
    createSlope(gl, { picture: units.picture, depth: units.depth }, mountain),
    linkAside(gl, header + view + thingVertex, header + breeze + thingFragment),
    linkAside(gl, sheetVertex, header + printFragment),
    linkAside(gl, sheetVertex, header + breeze + driftFragment),
    linkAside(gl, sheetVertex, header + breeze + sunlight + leaning + lakeFragment),
  ]);
  if (signal.aborted) return;
  const folded = papers.map(shape => {
    const data = facets(shape);
    return { array: attributes(gl, data, [3, 4]), count: data.length / 7 };
  });
  const reaches = papers.map(shape => { const { plain, gilt = [] } = shapes[shape](); return max(...[...plain, ...gilt].flat().map(([x]) => abs(x))); });
  gl.bindVertexArray(null);

  function surface(unit: number, filter: number = gl.LINEAR) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    return texture;
  }
  function hang(image: ImageBitmap, unit: number) {
    surface(unit, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    image.close();
  }
  const [lake, matte, painting] = await Promise.all([picture(openLake.src), picture(matteSource.src), loadClouds('drifts', undefined, arrive)]);
  if (signal.aborted) return;
  hang(lake, units.open);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  hang(matte, units.matte);
  const clouds = createClouds(gl, { twirl: false });
  clouds.hang(painting);
  close(painting);

  const [printed, reflection] = [surface(units.things), surface(units.mirrored)];
  const [smooth, plainly, under] = Array.from({ length: 3 }, () => gl.createFramebuffer());
  const [tone, hollow, shallow] = Array.from({ length: 3 }, () => gl.createRenderbuffer());

  function fit() {
    const [wide, tall] = [frame.clientWidth, frame.clientHeight];
    if (!wide || !tall) return;
    const fresh = room.wide === 1;
    room = { wide, tall, below: behind() };
    scale = fidelity.scale(wide, tall);
    const [w, h] = [round(wide * scale), round(tall * scale)];
    berths = chapters.map(({ offsetTop }) => upright(room) ? tall - offsetTop + 34 : 120);
    if (fresh) settleAt(current);
    if (canvas.width === w && canvas.height === h) return;
    Object.assign(canvas, { width: w, height: h });
    const [halfWide, halfTall] = [w >> 1, h >> 1];
    const coarse = min(1, sqrt(layerBudget / (w * h)));
    layer = [round(w * coarse), round(h * coarse)];
    slope.fit(...layer);
    for (const [unit, handle, a, b] of [[units.things, printed, ...layer], [units.mirrored, reflection, halfWide, halfTall]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    const [flat, deep] = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT];
    const onto = (buffer: WebGLFramebuffer, colour: WebGLTexture) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, flat, gl.TEXTURE_2D, colour, 0);
    };
    onto(plainly, printed);
    onto(under, reflection);
    gl.bindRenderbuffer(gl.RENDERBUFFER, shallow);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, halfWide, halfTall);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, deep, gl.RENDERBUFFER, shallow);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.bindRenderbuffer(gl.RENDERBUFFER, tone);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, ...layer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, flat, gl.RENDERBUFFER, tone);
    gl.bindRenderbuffer(gl.RENDERBUFFER, hollow);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, ...layer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, deep, gl.RENDERBUFFER, hollow);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    clouds.fit(1000);
    stale = [0, 0, 1, 1];
    unpainted = true;
  }

  const walkedAt = (chapter: number) => stops[chapter && chapter < last ? chapter - 1 : stops.length - 1] + .008;
  function settleAt(chapter: number) {
    for (const [name, value] of Object.entries(stanceAt(chapter, room, mountain))) Object.assign(places[name as keyof Stance], still(value));
    heading = places.yaw.value;
    Object.assign(berth, still(berths[chapter]));
    walked.value = walkedAt(chapter);
    risen.forEach((rise, index) => Object.assign(rise, still(Number(!climbing() || index < chapter))));
  }

  function sheet({ program, uniform }: Program, numbers: Record<string, number | number[]>, samplers: Record<string, number>) {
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
  let unpainted = true;
  let share = 1;
  /** The mountain and its reflection. Only needed again when the view has moved. */
  function paintGround() {
    slope.paint(camera, walked.value, share);
    gl.bindFramebuffer(gl.FRAMEBUFFER, under);
    gl.viewport(0, 0, canvas.width >> 1, canvas.height >> 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    slope.body(camera, walked.value, -1);
    gl.disable(gl.DEPTH_TEST);
  }
  type Area = [left: number, bottom: number, right: number, top: number];
  /** The part of the screen that holds things, in shares of it, now and in the picture before. */
  let [occupied, stale]: Area[] = [[0, 0, 1, 1], [0, 0, 1, 1]];
  const join = (a: Area, b: Area): Area => [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])];
  const standing = (index: number) => risen[index].value >= .01;
  function areaOfThings() {
    let area: Area = [1, 1, 0, 0];
    papers.forEach((_, index) => {
      const [x, y, z] = placeOf(index), { across, up, away } = seen([x, y + .5, z], camera);
      if (!standing(index) || away < 1) return;
      const tall = 1.1 * focal * seenOf(room) / room.tall / away, wide = tall * room.tall / room.wide;
      if (across + wide < 0 || across - wide > 1 || up + tall < 0 || up - tall > 1) return;
      area = join(area, [across - wide, up - tall, across + wide, up + tall]);
    });
    return area.map(edge => min(1, max(0, edge))) as Area;
  }
  /** Limits drawing to an area. Returns its corners in pixels, or nothing when it is empty. */
  function within([left, bottom, right, top]: Area, width: number, height: number) {
    const [a, b, c, d] = [floor(left * width), floor(bottom * height), Math.ceil(right * width), Math.ceil(top * height)];
    if (c <= a || d <= b) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(a, b, c - a, d - b);
    return [a, b, c, d] as const;
  }
  /** The paper things, smoothed, behind whatever part of the mountain is in front of them. */
  function paintThings() {
    const [width, height] = layer;
    occupied = areaOfThings();
    const corners = within(join(occupied, stale), width, height);
    stale = occupied;
    if (!corners) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    aim(gl, thing, camera);
    gl.uniform1i(thing.uniform('depths'), units.depth);
    gl.uniform2f(thing.uniform('size'), width, height);
    gl.uniform1f(thing.uniform('part'), share);
    folded.forEach(({ array, count }, index) => {
      const [x, y, z] = placeOf(index), wake = wakes[index].value;
      if (!standing(index)) return;
      gl.uniform4f(thing.uniform('stand'), x, y, z, paper * risen[index].value * (1 + .06 * wake));
      gl.uniform2f(thing.uniform('pose'), camera.yaw - .25 + .4 * sin(turnOf(index) - camera.yaw - 1.38) + wake * .16 * sin(time * .7), wake * .035 * (1 + sin(time * 1.1)));
      gl.bindVertexArray(array);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    });
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plainly);
    gl.blitFramebuffer(...corners, ...corners, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.SCISSOR_TEST);
  }

  function drawDrifts(front: boolean) {
    const { width, height } = canvas, axis = seen([0, 0, 0], camera).away;
    for (const [index, { at: [x, y, z], wide, part }] of drifts.entries()) {
      const { across, up, away } = seen([x + .3 * sin(time * .06 + index * 2), y, z], camera);
      const before = min(1, max(0, (axis - away + 1) / 2));
      if (away < 1 || (front && !before)) continue;
      const w = wide * focal * seenOf(room) / away / room.wide, h = w * part[3] / part[2] * sheetSlope * room.wide / room.tall;
      sheet(drift, { box: [(across - w / 2) * 2 - 1, up * 2 - 1, w * 2, h * 2], part, time, there: min(1, max(0, (away - 9) / 6)) * (front ? before : 1), calm: 0, rank: [width, height, away, Number(front)], share, ...sunny() }, { clouds: clouds.unit, matte: units.matte, depths: units.depth });
    }
  }
  /** While someone climbs, clouds lie below them, under the names of the steps. */
  function drawBank() {
    if (above.value < .004) return;
    const w = max(1.34 * room.wide, 1500), painted = w * bank[3] * sheetSlope, under = max(0, berth.value - painted * .48);
    const span = room.wide / w, h = painted + under, down = under / (w * sheetSlope);
    sheet(drift, {
      box: [-1, h * (above.value - 1.05) / room.tall * 2 - 1, 2, h / room.tall * 2],
      part: [.468 - span / 2 + camera.yaw / PI - .008 * sin(time * .07), -down, span, bank[3] + down], time, there: 1, calm: 1, rank: [1, 1, 0, 0], share, ...sunny(),
    }, { clouds: clouds.unit, matte: units.matte, depths: units.depth });
  }
  /** Height of the horizon on the screen. */
  const level = () => (camera.lens[3] + 1) / 2;
  const ripples = createRipples(gl, units.surface);
  const stirWater = createStir(({ x, y }) => {
    if (!ready || above.value > .5) return null;
    const { left, bottom } = frame.getBoundingClientRect(), shore = level() * room.tall, depth = 1 - (bottom - y) / shore;
    return shore > 1 && depth > 0 && depth < 1 ? { x: (x - left) / room.wide, y: depth } : null;
  }, signal);
  /** Where the sun is across the screen, whichever way round the sky is. */
  function sunAcross() {
    const tile = floor((.5 - art[0]) / art[2]);
    return art[0] + art[2] * (tile + (tile % 2 ? 1 - sunAt : sunAt));
  }
  let art = [0, 0, 1, 1];
  /** Tells the clouds where the sun is, so that they catch its light. */
  const sunny = () => ({ sun: [sunAcross(), level() + art[3] * (1 - waterline) * .06, .26, room.wide / room.tall], size: [canvas.width, canvas.height] });
  function compose() {
    const { width, height } = canvas, { wide, tall } = room;
    const horizon = level();
    const high = max(wide * .60, tall * (1 - .06) / (1 - waterline)), broad = high * 16 / 9;
    art = [.5 + broad / wide * (camera.yaw / PI - .5) - lean.value * .004, horizon - high * waterline / tall, broad / wide, high / tall];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.bindVertexArray(quad);
    const all = [-1, -1, 2, 2];
    sheet(lakeside, { box: all, size: [width, height], art, time, sun: sunAt, light: dawn, share }, { picture: units.picture, open: units.open, mirrored: units.mirrored, surface: units.surface });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawDrifts(false);
    sheet(print, { box: all, share }, { picture: units.picture });
    if (within(occupied, width, height)) sheet(print, { box: all, share: 1 }, { picture: units.things });
    gl.disable(gl.SCISSOR_TEST);
    drawDrifts(true);
    drawBank();
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
  function present() {
    const { left, top, width, height } = frame.getBoundingClientRect(), horizon = top + height * (1 - level());
    const { at, wide, part } = drifts[1], { across, up, away } = seen(at, camera);
    const w = wide * focal * seenOf(room) / away / part[2], h = w * sheetSlope;
    opening.show({
      picture: canvas, box: new DOMRect(left, top, width, height), horizon, sun: [(sunAcross() - .5) * width / horizon, .02],
      clouds: [((across - .5) * width - w * (part[0] + part[2] / 2)) / horizon, ((up - level()) * height - h * (part[1] - half)) / horizon, w / horizon, h * (1 - half) / horizon],
    });
    opening.arrive('hung');
  }
  function label() {
    marks.forEach((mark, index) => {
      const { across, up, away } = seen(placeOf(index), camera), beside = sideOf(index) * reaches[index] * paper * focal * seenOf(room) / away;
      mark.style.translate = `${(across * room.wide + beside).toFixed(1)}px ${((1 - up) * room.tall).toFixed(1)}px`;
    });
  }

  function advance(seconds: number) {
    time += seconds;
    let moving = 0;
    for (const [name, value] of Object.entries({ ...stanceAt(current, room, mountain), yaw: heading })) {
      const spring = places[name as keyof Stance];
      follow(spring, value, rates.travel, seconds);
      moving = max(moving, abs(spring.velocity));
    }
    follow(walked, walkedAt(current), rates.travel, seconds);
    follow(above, Number(climbing()), rates.travel, seconds);
    if (climbing()) follow(berth, berths[current], rates.travel, seconds);
    follow(lean, pointer, rates.lean, seconds);
    dawn = ease(time / 2.4);
    follow(breath, Number(climbing()) * min(1, abs(places.yaw.velocity) / brisk), rates.breath, seconds);
    const stance = stepBack(Object.fromEntries(Object.entries(places).map(([name, { value }]) => [name, value])) as unknown as Stance, breath.value);
    stance.yaw += lean.value * .035;
    camera = cameraOf(stance, room);
    const moved = unpainted || moving > .002 || abs(breath.velocity) > .002 || abs(lean.velocity) > .002 || abs(walked.velocity) > .0004;
    const wanted = moved && moving > .05 ? rough : 1, finer = wanted > share;
    if (moved || finer) {
      share = wanted;
      unpainted = false;
      paintGround();
      label();
    }
    wakes.forEach((wake, index) => follow(wake, Number(index === current - 1 || index === hovered), rates.wake, seconds));
    risen.forEach((rise, index) => follow(rise, Number(!climbing() || index < current), rates.rise, seconds));
    swayed += seconds;
    if (moved || finer || risen.some(({ velocity }) => abs(velocity) > .002) || (swayed > swaying - .004 && wakes.some(({ value }) => value > .001))) {
      swayed = 0;
      paintThings();
    }
    stirWater(ripples);
    ripples?.advance(seconds, room.wide / max(1, level() * room.tall));
    clouds.paint(time);
    compose();
    if (opening.playing) present();
    if (!ready && opening.since === 0 && opening.playing) return;
    if (!ready) walk.classList.add('ready');
    ready = true;
  }

  let [request, before] = [0, 0];
  function tick(now: number) {
    if (before && fidelity.waits()) {
      request = requestAnimationFrame(tick);
      return;
    }
    const seconds = before ? (now - before) / 1000 : 0;
    fidelity.feel(seconds);
    advance(min(seconds, longestStep) * opening.pace);
    before = now;
    request = requestAnimationFrame(tick);
  }
  fit();
  watch(new ResizeObserver(fit), frame, signal);
  document.fonts.ready.then(fit);
  request = requestAnimationFrame(tick);
  onLeave(signal, () => cancelAnimationFrame(request));
}

/** The way up a painted mountain, one stop at a time. Without WebGL the steps stay one under another. */
export function startWalk(walk: HTMLElement, signal: AbortSignal) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(min-height: 480px)').matches || !('WebGL2RenderingContext' in window)) return opening.end();
  const flat = () => {
    walk.classList.remove('live');
    opening.end();
  };
  walk.classList.add('live');
  walk.querySelector('canvas')!.addEventListener('webglcontextlost', flat, { signal });
  start(walk, signal).catch(error => {
    if (signal.aborted) return;
    flat();
    console.error(error);
  });
}
