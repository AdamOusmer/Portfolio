/** What follows the height of the window, all set in tokens.css and edges.css. */
const heights = ['--svh', '--low', '--short', '--behind'];
/** The most that the bars of a phone's browser take from the window, in pixels. */
const bars = 160;
/** How long the bars stand still before the page answers them, in milliseconds. */
const calm = 200;

interface Size { width: number; height: number }

/** Whether the window itself changed, and not only the bars around it. */
export const turned = (before: Size, now: Size) => now.width !== before.width || Math.abs(now.height - before.height) > bars;

const isPhone = () => matchMedia('(pointer: coarse)').matches;
const size = () => ({ width: innerWidth, height: innerHeight });
let steady = 0;

/** How far a scene goes on below the window, in pixels. */
export const behind = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--behind')) || 0;

/** The height of the window for a scene. Unlike `innerHeight` it does not follow the browser's bars while a phone scrolls. */
export const steadyHeight = () => steady || innerHeight;

/** Answers a new window size. iOS reports every step of its sliding bars, so those are answered once, when they stand still. */
export function onResize(answer: () => void, signal?: AbortSignal) {
  let seen = size();
  let wait: ReturnType<typeof setTimeout> | undefined;
  addEventListener('resize', () => {
    clearTimeout(wait);
    if (isPhone() && !turned(seen, size())) {
      wait = setTimeout(() => { if (!signal?.aborted) answer(); }, calm);
      return;
    }
    seen = size();
    answer();
  }, { passive: true, signal });
}

/** Holds the page at its present height from the first touch on, because some browsers resize it all the way while their bars slide. */
export function setupSteady() {
  const root = document.documentElement;
  let held = size();

  function hold() {
    if (steady || !isPhone() || root.scrollHeight <= innerHeight) return;
    const style = getComputedStyle(root);
    const values = heights.map(name => style.getPropertyValue(name));
    // Without `@property` the length stays `1svh`, which cannot be held.
    if (!values[0].endsWith('px')) return;
    held = size();
    steady = parseFloat(values[0]) * 100;
    heights.forEach((name, index) => root.style.setProperty(name, values[index]));
  }
  function free() {
    steady = 0;
    heights.forEach(name => root.style.removeProperty(name));
  }

  addEventListener('pointerdown', hold, { passive: true, capture: true });
  addEventListener('resize', () => { if (steady && turned(held, size())) free(); }, { passive: true });
  document.addEventListener('astro:after-swap', free);
}
