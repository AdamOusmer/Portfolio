import Lenis from 'lenis';
import { enter } from '../crossing/places';

let lenis: Lenis | undefined;

export function toPlace(top: number) {
  if (lenis) lenis.scrollTo(top);
  else scrollTo(0, top);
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
  target.scrollIntoView();
  land();
}

export function setupScrolling() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function sync() {
    lenis?.destroy();
    lenis = reduced.matches ? undefined : new Lenis({ autoRaf: true, lerp: .1, allowNestedScroll: true });
  }
  sync();
  reduced.addEventListener('change', sync);
  document.addEventListener('astro:after-swap', sync);
  addEventListener('place', sync);
  document.documentElement.addEventListener('click', follow);
}
