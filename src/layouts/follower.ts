import { onLeave } from '../crossing/lifetime';
import { boat } from '../scene/boat';
import { flow, follow, type Spring } from '../scene/motion';
import { createDrift } from './drift';
import { settled } from './settled';
import { onResize } from './steady';

const longestStep = 1 / 24;
const restAfter = 1.2;
const restless = .02;

const spring = (): Spring => ({ value: 0, velocity: 0 });
const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

interface Point { x: number; y: number }

/** Where the mouse is, also on pages without the boat. */
const pointer = { x: 0, y: 0, present: false };
addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
  if (pointerType === 'mouse') Object.assign(pointer, { x: clientX, y: clientY, present: true });
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.present = false; });

/** The top of the letters, or of a filled button, on the line under the pointer. */
function ledge(host: Element, near: Point) {
  if (host.matches('.painted-button')) {
    const { left, right, top } = host.getBoundingClientRect();
    return { left: left + 18, right: right - 18, y: top };
  }
  const words = host.querySelector('.label') ?? host;
  const range = document.createRange();
  range.selectNodeContents(words);
  const lines = [...range.getClientRects()].filter(({ width }) => width);
  const line = lines.find(({ top, bottom }) => near.y > top - 12 && near.y < bottom + 12);
  if (!line) return null;
  const middle = (line.top + line.bottom) / 2;
  const level = lines.filter(({ top, bottom }) => middle > top && middle < bottom);
  return {
    left: Math.min(...level.map(({ left }) => left)),
    right: Math.max(...level.map(({ right }) => right)),
    y: middle - parseFloat(getComputedStyle(words).fontSize) * .4 - 4,
  };
}

/** A small paper boat that sails behind the mouse and boards links. Without a mouse, scrolling carries it. */
export function setupFollower(box: HTMLElement, signal: AbortSignal) {
  const hull = box.querySelector<HTMLImageElement>('.hull')!;
  settled().then(() => { hull.loading = 'eager'; });
  const wake = document.querySelector<HTMLElement>('.wake')!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drift = createDrift(box);
  const [x, y, tilt, dip] = [spring(), spring(), spring(), spring()];
  const mouse: Point = { x: pointer.x, y: pointer.y };
  const heading: Point = { x: 0, y: 0 };
  let drifting = matchMedia('(hover: none)').matches;
  let gust = 0;
  let present = pointer.present;
  let over: Element | null = null;
  let host: Element | null = null;
  let shown = 0;
  let aboard = false;
  let dry = 1;
  let quietFor = 0;
  let elapsed = 0;
  let frame = 0;
  let last = 0;

  function touch(target: EventTarget | null) {
    over = target instanceof Element ? target : null;
    const link = over?.closest('a, button') ?? null;
    host = link?.closest('.prose') ? null : link;
  }

  function welcome() {
    if (drifting) return !drift.busy() && (quietFor < restAfter || !drift.covers({ x: x.value, y: y.value }));
    if (!present || over?.closest('input, textarea')) return false;
    return Boolean(host) || quietFor < restAfter || !over?.closest('p, li, .prose');
  }

  function sail(seconds: number) {
    const spot = !drifting && host?.isConnected ? ledge(host, mouse) : null;
    aboard = Boolean(spot);
    box.classList.toggle('aboard', aboard);
    const calm = Math.exp(-seconds * 3);
    heading.x *= calm;
    heading.y *= calm;
    const goal = drifting ? drift.goal() : spot
      ? { x: between(mouse.x, spot.left, spot.right), y: spot.y }
      : { x: mouse.x + 8 - heading.x * 26, y: mouse.y + 40 };
    const before = x.velocity;
    const rate = spot ? 10.5 : drifting ? 4.5 : 7;
    follow(x, goal.x, rate, seconds);
    follow(y, goal.y, rate, seconds);
    const lean = (before - x.velocity) / Math.max(seconds, .001) * .00012 + x.velocity * .0003 + gust * .00008;
    follow(tilt, between(lean, -.3, .3), 7, seconds);
    flow(dip, 0, 110, 9, seconds);
    dry += (Number(!boat.wet) - dry) * (1 - Math.exp(-seconds * 10));
    Object.assign(boat, { afloat: !aboard && shown > .5, wet: false, x: x.value, y: y.value });
  }

  function draw() {
    const pace = Math.min(1, Math.abs(x.velocity) / 260 + Math.abs(gust) / 900);
    const bob = Math.sin(elapsed * 1.8) * .8 + dip.value;
    box.style.transform = `translate(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px)`;
    box.style.opacity = shown.toFixed(3);
    hull.style.transform = `translateY(${bob.toFixed(2)}px) rotate(${(tilt.value + Math.sin(elapsed * 1.3) * .03).toFixed(4)}rad)`;
    wake.style.transform = `translate(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px) scaleX(${x.velocity + gust > 0 ? -1 : 1})`;
    wake.style.opacity = (pace * dry * shown).toFixed(3);
  }

  function tick(now: number) {
    const seconds = last ? Math.max(0, Math.min((now - last) / 1000, longestStep)) : 0;
    last = now;
    elapsed += seconds;
    quietFor += seconds;
    gust = drifting ? drift.advance(seconds) : 0;
    if (Math.abs(gust) > 20) quietFor = 0;
    const wanted = welcome();
    shown += (Number(wanted) - shown) * (1 - Math.exp(-seconds * 6));
    sail(seconds);
    draw();
    if (!wanted && shown < restless) stop();
    else frame = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = last = shown = 0;
    box.hidden = wake.hidden = true;
    boat.afloat = false;
  }
  function run() {
    if (frame || reduced.matches || signal.aborted) return;
    const start = drifting ? drift.goal() : { x: mouse.x + 8, y: mouse.y + 40 };
    Object.assign(x, { value: start.x, velocity: 0 });
    Object.assign(y, { value: start.y, velocity: 0 });
    box.hidden = wake.hidden = false;
    frame = requestAnimationFrame(tick);
  }

  /** Without motion the boat stays where the page opens, and scrolls away with it. */
  function moor() {
    if (drifting) drift.look();
    const still = drifting && reduced.matches;
    box.classList.toggle('moored', still);
    if (!still) return;
    stop();
    const { x: left, y: top } = drift.goal();
    box.style.transform = `translate(${left}px, ${top + scrollY}px)`;
    box.style.opacity = '1';
    hull.style.transform = '';
    box.hidden = false;
  }
  function drive(byTouch: boolean) {
    if (drifting === byTouch) return;
    drifting = byTouch;
    quietFor = 0;
    drift.release();
    moor();
  }
  function resume() {
    if (drifting && !frame && welcome()) run();
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    drive(false);
    const [across, down] = [event.clientX - mouse.x, event.clientY - mouse.y];
    const far = Math.hypot(across, down);
    if (present && far) {
      const share = Math.min(1, far / 60);
      heading.x += (across / far - heading.x) * share;
      heading.y += (down / far - heading.y) * share;
    }
    Object.assign(mouse, { x: event.clientX, y: event.clientY });
    present = true;
    quietFor = 0;
    touch(event.target);
    if (welcome()) run();
  }, { passive: true, signal });
  addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse') dip.velocity += 90;
  }, { passive: true, signal });
  addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') drive(true);
  }, { passive: true, signal });
  addEventListener('click', event => {
    if (!drifting) return;
    drift.call({ x: event.clientX, y: event.clientY }, event.target as Element);
    resume();
  }, { signal });
  addEventListener('focusout', () => requestAnimationFrame(resume), { signal });
  addEventListener('scroll', () => {
    drift.release();
    if (drifting) {
      drift.look();
      quietFor = 0;
    }
    resume();
    if (present) touch(document.elementFromPoint(mouse.x, mouse.y));
  }, { passive: true, signal });
  root.addEventListener('pointerleave', () => {
    present = false;
    touch(null);
  }, { signal });
  reduced.addEventListener('change', () => {
    stop();
    moor();
    resume();
  }, { signal });
  onResize(moor, signal);
  function arrive() {
    drift.arrive();
    quietFor = 0;
    moor();
    resume();
    if (drifting || !present) return;
    touch(document.elementFromPoint(mouse.x, mouse.y));
    if (welcome()) run();
  }
  document.addEventListener('astro:page-load', arrive, { signal });
  onLeave(signal, stop);
  arrive();
}
