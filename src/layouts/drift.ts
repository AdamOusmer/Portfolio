import { lakes } from '../scene/boat';

const shoulder = 46;
const clearance = 16;
const room = 40;
const strongest = 2400;
const surge = .03;
/** Seconds between two looks at what the boat rests on. */
const glance = .25;
const unreadable = 'p, li, h2, h3, a, button, .prose';

export interface Block { top: number; bottom: number }

/** The height the boat sails at: near the bottom of the screen, or on top of any text in its way. */
export function lane(height: number, floor: number, blocks: Block[]) {
  const rest = height - floor - clearance;
  const inTheWay = blocks.filter(({ top, bottom }) => top < rest + clearance && bottom > rest - room);
  return Math.min(rest, ...inTheWay.map(({ top }) => top));
}

/** Where scrolling has carried the boat, from the left of the screen to the right. */
export function crossing(scrolled: number, span: number, width: number) {
  const share = span > 0 ? Math.max(0, Math.min(1, scrolled / span)) : 0;
  return shoulder + share * (width - 2 * shoulder);
}

/** Steers the boat without a mouse: scrolling carries it across the screen, and a tap on the water calls it over. */
export function createDrift(box: HTMLElement) {
  const root = document.documentElement;
  let blocks: Element[] = [];
  const menu = document.querySelector('.menu');
  let called: { x: number; y: number } | null = null;
  let gust = 0;
  let scrolled = scrollY;
  let place = { top: scrollY, width: 0, x: 0, y: 0 };
  let onText = false;
  let looked = glance;

  /** Reads the page once per scroll, when its layout is ready, and never between two frames. */
  function look() {
    const floor = parseFloat(getComputedStyle(box).getPropertyValue('--floor')) || 0;
    const [top, width] = [scrollY, root.clientWidth];
    place = { top, width, x: crossing(top, root.scrollHeight - innerHeight, width), y: lane(innerHeight, floor, blocks.map(block => block.getBoundingClientRect())) };
    looked = glance;
  }

  function goal() {
    if (called) return called;
    return { x: Math.max(shoulder, Math.min(place.width - shoulder, place.x + gust * surge)), y: place.y };
  }

  function arrive() {
    blocks = [...document.querySelectorAll('main nav, .onward, footer')];
    called = null;
    look();
    scrolled = place.top;
  }

  return {
    goal,
    look,
    /** Learns what is on the page that the boat has come to. */
    arrive,
    /** Moves on by one frame and returns how fast the page is scrolling, in pixels a second. */
    advance(seconds: number) {
      if (!seconds) return gust;
      const speed = Math.max(-strongest, Math.min(strongest, (place.top - scrolled) / seconds));
      scrolled = place.top;
      looked += seconds;
      gust += (speed - gust) * (1 - Math.exp(-seconds * 7));
      return gust;
    },
    busy: () => Boolean(menu?.classList.contains('open') || document.activeElement?.matches('input, textarea')),
    covers({ x, y }: { x: number; y: number }) {
      if (called) return false;
      if (looked < glance) return onText;
      looked = 0;
      return onText = Boolean(document.elementFromPoint(x, y - 8)?.closest(unreadable));
    },
    call(point: { x: number; y: number }, target: Element) {
      if (!target.closest('a, button, .menu') && [...lakes].some(holds => holds(point))) called = point;
    },
    release() { called = null; },
  };
}
