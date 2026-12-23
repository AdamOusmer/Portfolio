import { smooth } from './motion';

const word = 'bagel';
/** Seconds the old one takes to go under, and the new one to come up. */
const sets = 1.1;
const rises = 1.7;
/** Pixels around the sun that still count as pressing it, for fingers. */
const reach = 26;
const steady = 10;

/** What hangs over the lake: the sun, or a bagel. */
export function createDisc() {
  let bagel = false;
  let since = Infinity;
  return {
    /** Sends down what is there and brings up the other, unless one is on its way. */
    swap(still = false) {
      if (since < sets + rises) return;
      bagel = !bagel;
      since = still ? Infinity : 0;
    },
    advance(seconds: number) { since += seconds; },
    get bagel() { return since < sets ? !bagel : bagel; },
    /** 0 at rest, 1 under the waterline. */
    get sunk() { return since < sets ? smooth(since / sets) : 1 - smooth((since - sets) / rises); },
  };
}

interface Sun { x: number; y: number; radius: number }

/** Calls `found` when a visitor presses the sun or types the word. */
export function hideBagel(hero: HTMLElement, sun: () => Sun | null, found: () => void, signal: AbortSignal) {
  let from: { x: number; y: number } | null = null;
  let typed = '';

  hero.addEventListener('pointerdown', ({ clientX: x, clientY: y, target }) => {
    const over = sun();
    const near = over && Math.hypot(x - over.x, y - over.y) < Math.max(reach, over.radius * 1.5);
    from = near && !(target as Element).closest('a, button') ? { x, y } : null;
  }, { passive: true, signal });
  hero.addEventListener('pointerup', ({ clientX: x, clientY: y }) => {
    if (from && Math.hypot(x - from.x, y - from.y) < steady) found();
    from = null;
  }, { signal });
  addEventListener('keydown', ({ key }) => {
    if (key.length > 1) return;
    typed = (typed + key.toLowerCase()).slice(-word.length);
    if (typed !== word) return;
    typed = '';
    if (sun()) found();
  }, { signal });
}
