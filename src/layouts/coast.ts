import { onLeave } from '../crossing/lifetime';
import { follow, type Spring } from '../scene/motion';
import { crossing } from './drift';
import { onResize } from './steady';

const wave = 62;

/** Sails the boat down the right edge of the window as the page scrolls. */
export function setupCoaster(boat: HTMLElement, signal: AbortSignal) {
  const hull = boat.querySelector<HTMLElement>('.hull')!;
  const water = boat.querySelector<HTMLElement>('.water')!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const goal = () => crossing(scrollY, root.scrollHeight - innerHeight, innerHeight);
  const y: Spring = { value: goal(), velocity: 0 };
  const lean: Spring = { value: 0, velocity: 0 };
  let frame = 0;
  let last = 0;

  function draw() {
    boat.style.transform = `translateY(${y.value.toFixed(2)}px) rotate(-90deg)`;
    water.style.transform = `translateX(${(y.value % wave).toFixed(2)}px)`;
    hull.style.transform = `rotate(${lean.value.toFixed(4)}rad)`;
  }

  function tick(now: number) {
    const seconds = last ? Math.min((now - last) / 1000, 1 / 24) : 0;
    last = now;
    const target = goal();
    follow(y, target, 5, seconds);
    follow(lean, Math.max(-.2, Math.min(.2, y.velocity * -.0009)), 6, seconds);
    draw();
    const settled = seconds && Math.abs(target - y.value) < .05 && Math.abs(y.velocity) < .5 && Math.abs(lean.value) < .001;
    frame = settled ? 0 : requestAnimationFrame(tick);
  }

  function sail() {
    if (frame) return;
    if (reduced.matches) {
      Object.assign(y, { value: goal(), velocity: 0 });
      return draw();
    }
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  addEventListener('scroll', sail, { passive: true, signal });
  onResize(sail, signal);
  onLeave(signal, () => cancelAnimationFrame(frame));
  draw();
  boat.hidden = false;
}
