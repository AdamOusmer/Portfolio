import { addr, canon, langOf, other, otherAddress } from '../i18n';
import { pages } from '../links';
import { opening } from '../opening/opening';
import { createCove, fetchCove } from '../scene/cove';
import { cover } from '../scene/fidelity';
import { createPane, outline, type Shape } from '../scene/pane';
import { toTop } from './scroll';
import { settled } from './settled';

const strayed = 160;
const lens = { size: 160, strength: 46, spare: 14 };
const longestStep = 1 / 24;
/** The button's own paint gives way to the same paint drawn on the glass before the menu has opened this far. */
const handover = .05;
/** How long the open menu waits before it tries again to get its lake, in milliseconds. */
const anew = 3000;
/** How long a click waits for the lake, in milliseconds, before the menu opens with plain glass. */
const patience = 300;

/** Colours that tell the browser how far to bend what is behind the glass: red sideways, green up and down. */
function lensMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = lens.size;
  const pen = canvas.getContext('2d')!;
  const image = pen.createImageData(lens.size, lens.size);
  for (let i = 0; i < lens.size ** 2; i++) {
    const x = (i % lens.size + .5) / lens.size * 2 - 1;
    const y = (Math.floor(i / lens.size) + .5) / lens.size * 2 - 1;
    const out = Math.min(1, (Math.abs(x) ** 5 + Math.abs(y) ** 5) ** .2);
    const bend = out ** 4 * .5;
    image.data.set([(.5 - x * bend) * 255, (.5 - y * bend) * 255, 128, 255], i * 4);
  }
  pen.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** The outline of the glass for an element whose top left corner is at `x`, `y`. */
const polygon = (shape: Shape, x: number, y: number) =>
  `polygon(${outline(shape).map(([px, py]) => `${(px - x).toFixed(1)}px ${(py - y).toFixed(1)}px`).join()})`;

/** Runs once per visit: the router carries the menu, with its lake, from page to page. */
export function setupMenu(header: HTMLElement) {
  const toggle = header.querySelector('button')!;
  const paint = toggle.querySelector<HTMLElement>('.painted')!;
  const menu = header.querySelector('nav')!;
  const glass = header.querySelector<HTMLElement>('.glass')!;
  const map = header.querySelector('feImage')!;
  const canvas = header.querySelector('canvas')!;
  const drawings = [...header.querySelectorAll<HTMLImageElement>('.drawings img')];
  const links = [...menu.querySelectorAll<HTMLAnchorElement>('a:not(.language)')];
  const language = menu.querySelector<HTMLAnchorElement>('a.language')!;
  const close = toggle.querySelector('.roll')!.lastElementChild as HTMLElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOpen = () => header.classList.contains('open');
  let cove: Awaited<ReturnType<typeof createCove>> = null;
  /** Whether the elements already have the shape the glass rests in. */
  let dressed = false;
  let places = { button: { left: 0, top: 0, right: 0, bottom: 0 }, pad: 0, list: 0 };
  let pane = measure();
  let openedAt = 0;
  let frame = 0;
  let last = 0;

  function measure() {
    const pad = menu.offsetLeft;
    const closed = { left: toggle.offsetLeft, top: toggle.offsetTop, right: toggle.offsetLeft + toggle.offsetWidth, bottom: toggle.offsetTop + toggle.offsetHeight };
    const full = { left: pad, top: pad, right: header.offsetWidth - pad, bottom: header.offsetHeight - pad };
    const shore = parseFloat(getComputedStyle(header).getPropertyValue('--shore'));
    cove?.fit(pad, shore, closed);
    places = { button: closed, pad, list: menu.offsetTop };
    dressed = false;
    return createPane(closed, full);
  }

  /** Keeps the button's paint on the glass until the glass can take over. */
  function coat(shape: Shape) {
    const opened = pane.opened();
    const part = Math.min(1, opened / handover);
    const spare = part ? Math.ceil(Math.max(0, shape.belly) + Math.max(0, -shape.waist)) : 0;
    const [left, top] = [shape.left - spare, shape.top - spare];
    const { button, pad, list } = places;
    const [right, bottom] = [button.right - shape.right - spare, button.bottom - shape.bottom - spare];
    paint.style.inset = [top - button.top, right, bottom, left - button.left].map(side => `${side.toFixed(1)}px`).join(' ');
    paint.style.borderRadius = part ? '0' : `${shape.radius.toFixed(1)}px`;
    paint.style.clipPath = part ? polygon(shape, left, top) : '';
    paint.style.opacity = (1 - part).toFixed(3);
    toggle.style.setProperty('--opened', opened.toFixed(3));
    menu.style.clipPath = polygon(shape, pad, list);
    glass.style.visibility = canvas.style.visibility = part ? '' : 'hidden';
  }

  function draw() {
    const shape = pane.shape();
    const still = pane.still();
    if (!still || !dressed) dress(shape);
    dressed = still;
    cove?.draw(shape, pane.opened());
  }

  function dress(shape: Shape) {
    coat(shape);
    const spare = lens.spare;
    const [x, y] = [Math.floor(shape.left - spare), Math.floor(shape.top - spare)];
    const [width, height] = [Math.ceil(shape.right + spare) - x, Math.ceil(shape.bottom + spare + 6) - y];
    Object.assign(glass.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`, clipPath: polygon(shape, x, y) });
    const box = { x: shape.left - x, y: shape.top - y, width: shape.right - shape.left, height: shape.bottom - shape.top };
    for (const [name, value] of Object.entries(box)) map.setAttribute(name, value.toFixed(1));
  }

  function tick(now: number) {
    frame = 0;
    if (document.hidden) return;
    const seconds = last ? Math.max(0, Math.min((now - last) / 1000, longestStep)) : 1 / 120;
    last = now;
    if (reduced.matches) {
      pane.settle();
      cove?.settle();
    } else {
      pane.advance(seconds);
      // Exactly closed, the glass is hidden, and no longer blurs the page that scrolls below it.
      if (pane.still()) pane.settle();
      cove?.advance(seconds);
    }
    draw();
    if (reduced.matches || (pane.still() && (cove?.still() ?? true))) last = 0;
    else frame = requestAnimationFrame(tick);
  }
  function run() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  let waking: Promise<void> | undefined;
  /** Few visits open the menu, so its lake is only made at the first sign that someone will. */
  function wake() {
    return waking ??= attempt();
  }
  function attempt() {
    return createCove(canvas, drawings).then(started => {
      if (!started) return;
      cove = started;
      cove.stand(place());
      cove.turn(isOpen());
      header.classList.add('live');
      resize();
    }).catch(error => {
      console.error(error);
      waking = undefined;
      if (isOpen()) setTimeout(() => { if (isOpen()) wake(); }, anew);
    });
  }

  function turn(open: boolean) {
    if (open === isOpen()) return;
    header.classList.toggle('open', open);
    cover(open);
    toggle.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
    openedAt = scrollY;
    dressed = false;
    pane.turn(open);
    cove?.turn(open);
    cove?.shine(null);
    run();
  }
  const place = () => links.findIndex(link => link.hasAttribute('aria-current'));
  /** On a new page the menu is closed at once, because the picture of the page that leaves shows it closing. */
  function arrive() {
    const lang = langOf(location.pathname);
    const here = canon(location.pathname);
    links.forEach((link, index) => {
      const { href, name } = pages[index];
      link.href = addr(lang, href);
      link.querySelector('.label')!.textContent = name[lang];
      if (href === here) link.setAttribute('aria-current', 'page');
      else if (href !== '/' && here.startsWith(href)) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    const twin = other(lang);
    language.href = otherAddress(location.pathname, lang);
    language.lang = twin;
    language.setAttribute('hreflang', twin);
    language.querySelector('.label')!.textContent = twin === 'fr' ? 'Français' : 'English';
    close.textContent = lang === 'fr' ? 'Fermer' : 'Close';
    if (menu.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    turn(false);
    pane.settle();
    cove?.stand(place());
    cove?.point(null);
    cove?.settle();
    draw();
  }
  function point(index: number | null) {
    cove?.point(index);
    run();
  }

  menu.inert = true;
  toggle.addEventListener('click', () => {
    if (cove || isOpen()) return turn(!isOpen());
    Promise.race([wake(), new Promise(resolve => setTimeout(resolve, patience))]).then(() => turn(true));
  });
  for (const sign of ['pointerenter', 'pointerdown', 'focus']) toggle.addEventListener(sign, wake);
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target as Node)) turn(false);
  });
  document.addEventListener('astro:before-preparation', ({ sourceElement }) => {
    if (!header.contains(sourceElement ?? null)) turn(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget as Node)) turn(false);
  });
  addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    toggle.focus({ preventScroll: true });
    turn(false);
  });
  addEventListener('scroll', () => {
    if (isOpen() && Math.abs(scrollY - openedAt) > strayed) turn(false);
  }, { passive: true });
  addEventListener('pageshow', event => { if (event.persisted) turn(false); });

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !isOpen()) return;
    const box = header.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    cove?.shine({ x: (x / box.width - .5) * 2, y: (y / box.height - .5) * 2 - .35 });
  }, { passive: true });

  links.forEach((link, index) => {
    link.addEventListener('pointerenter', () => point(index));
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) point(index); });
    link.addEventListener('blur', () => point(null));
    link.addEventListener('click', event => {
      if (link.pathname !== location.pathname || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      toggle.focus({ preventScroll: true });
      turn(false);
      toTop();
    });
  });
  menu.addEventListener('pointerleave', () => point(null));

  function resize() {
    pane = measure();
    pane.turn(isOpen());
    pane.settle();
    draw();
    run();
  }

  map.setAttribute('href', lensMap());
  if ('userAgentData' in navigator && matchMedia('(pointer: fine)').matches) header.classList.add('lens');
  new ResizeObserver(resize).observe(header);
  document.addEventListener('astro:after-swap', arrive);
  document.fonts.ready.then(resize);
  document.addEventListener('visibilitychange', () => { last = 0; run(); });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cove = null;
    header.classList.remove('live');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    waking = undefined;
    wake();
  });

  settled().then(() => opening.progress.count(fetchCove(drawings)));
}
