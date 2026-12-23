import type Lenis from 'lenis';
import { enter } from '../crossing/places';

let lenis: Lenis | undefined;
const glides = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

export function toPlace(top: number) {
  if (lenis) lenis.scrollTo(top);
  else scrollTo({ top, behavior: glides() });
}

export const toTop = () => toPlace(0);

function follow(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  if (link.hash === '#top') {
    event.preventDefault();
    return toTop();
  }
  const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== link.hash) enter(link.hash);
  target.tabIndex = -1;
  const land = () => target.focus({ preventScroll: true });
  if (lenis) return lenis.scrollTo(target, { onComplete: land });
  target.scrollIntoView({ behavior: glides() });
  land();
}

export function setupScrolling() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const off = () => reduced.matches || coarse.matches;
  /** Phones never load Lenis: its touch listeners make the browser wait for the page before it moves. */
  async function sync() {
    lenis?.destroy();
    lenis = undefined;
    if (off()) return;
    const { default: Lenis } = await import('lenis');
    if (!lenis && !off()) lenis = new Lenis({ autoRaf: true, lerp: .1, allowNestedScroll: true });
  }
  sync();
  for (const query of [reduced, coarse]) query.addEventListener('change', sync);
  document.addEventListener('astro:after-swap', sync);
  addEventListener('place', sync);
  document.documentElement.addEventListener('click', follow);
}
