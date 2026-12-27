import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';
import pane from '../assets/crossing/pane.webp';
import { canon } from '../i18n';
import { settled } from '../layouts/settled';
import { opening } from '../opening/opening';
import { cross } from '../scene/fidelity';
import { clock, prepareBerth, sailed } from './berth';
import { letSail } from './page';
import { lakeAt, skyAt, takeStrip } from './strip';
import { leaveTrail, type Spot } from './trail';

declare global { interface Window { crossing?: Promise<void> } }

/** Share of the painted boat under water, as `--boat-draft` in Boat.astro. */
const draft = .3;
/** The longest that a page change waits for a picture of the next page, in milliseconds. */
const patience = 300;
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const frame = () => new Promise(requestAnimationFrame);
const find = (selector: string) => document.querySelector<HTMLElement>(selector);
/** An article never has a French address, so this matches it the same from either side of /fr. */
const post = ({ pathname }: URL) => /^\/blog\/[^/]+\/$/.exec(canon(pathname))?.[0];

type Journey = Pick<TransitionBeforePreparationEvent, 'from' | 'to' | 'navigationType'>;
/** The French hub counts as a blog page too, so it keeps the same calmer crossing to and from an article. */
const withinBlog = ({ from, to }: Journey) => [from, to].every(({ pathname }) => canon(pathname).startsWith('/blog/'));

function inView(box: Element) {
  const { top, bottom } = box.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
}

/** The cover of the post that opens or closes, as this page shows it. One that is off screen would fly across the page. */
function coverOn(here: URL, { from, to, navigationType }: Journey) {
  const shared = navigationType === 'traverse' ? post(from) ?? post(to) : post(to) ?? post(from);
  const cover = shared ? find(shared === here.pathname ? '.top .cover' : `a[href="${shared}"] .cover`) : null;
  return cover && inView(cover) ? cover : null;
}

/** Where the water meets the sky, in pixels from the top of the window. */
function horizon() {
  const scene = find('.hero, .works > .frame, main');
  const tilt = parseFloat(scene?.style.getPropertyValue('--tilt') ?? '') || 0;
  const line = (scene?.getBoundingClientRect().top ?? 0) + find('.crossing-shore')!.offsetHeight + tilt;
  return line > innerHeight * .2 && line < innerHeight * .92 ? line : innerHeight * .62;
}

function decode(image: HTMLImageElement) {
  image.loading = 'eager';
  return image.decode();
}
const boats = () => Promise.all([...document.querySelectorAll<HTMLImageElement>('.crossing-boat img, .harbor .boat')].map(decode));
const waited = () => new Promise(resolve => setTimeout(resolve, patience));
/** The boat of the next page has to be there when it sails in. */
const moored = (page: Document) => Promise.race([
  Promise.all([...page.querySelectorAll<HTMLImageElement>('.harbor .boat')].map(boat => decode(document.importNode(boat)))).catch(() => {}),
  waited(),
]);
/** The pictures of a blog page that a visitor sees first. */
const pictures = (page: Document) => [...page.querySelectorAll<HTMLImageElement>('main :is(.lake, .cover) img')].slice(0, 3);
/** Loads the pictures of the next page before it comes, and returns what puts them in. A picture of its own would still be empty when the page change takes its first look. */
async function hang(page: Document) {
  const ready = pictures(page).map(picture => document.importNode(picture));
  await Promise.race([Promise.all(ready.map(decode)).catch(() => {}), waited()]);
  return () => pictures(document).forEach((picture, index) => {
    const own = ready[index];
    if (!own?.complete || !own.naturalWidth || own.src !== picture.src) return;
    own.decoding = 'sync';
    picture.replaceWith(own);
  });
}
let art: Promise<unknown> | undefined;
const fetchArt = () => art ??= Promise.all([boats(), decode(Object.assign(new Image(), { src: pane.src }))]).catch(() => { art = undefined; });

/** The colour of the page at a height of the window, where `dark` names the parts that are not pale. */
function groundAt(y: number, dark: string) {
  const style = getComputedStyle(root);
  const pale = !document.elementFromPoint(innerWidth / 2, y)?.closest(dark);
  return pale && (skyAt(y) ?? style.getPropertyValue('--morning')) || style.getPropertyValue('--paper');
}
/** Behind the clock an iPhone shows the colour of the root, until the page is scrolled under it. */
const overhead = () => scrollY < 4 ? getComputedStyle(root).backgroundColor : lakeAt(1) ?? groundAt(1, 'footer');
interface Farewell { '--was': string; '--under': string }
/** What the next page has to know about the last one: its colours behind the clock and the bar. */
const farewell = (): Farewell => ({ '--was': overhead(), '--under': groundAt(innerHeight - 1, 'footer, .hero') });
/** How the cover lies when it sets off, seen from where it arrives. */
function voyageOf(from: DOMRect, to: DOMRect) {
  const sized = from.width / to.width;
  return { '--set-off': `${from.left - sized * to.left}px ${from.top - sized * to.top}px`, '--sized': `${sized}` };
}
function mark(traits: Record<string, string>) {
  for (const [name, value] of Object.entries(traits)) root.style.setProperty(name, value);
}
/** Marks what lies below the window. Safari would paint it too, although the picture does not show it. */
function hideBeyond(box: Element) {
  const end = innerHeight + 240;
  const parts = [...box.children].map(part => ({ part, box: part.getBoundingClientRect() })).filter(({ box }) => box.height);
  for (const { part, box } of parts) {
    if (box.top > end) part.classList.add('beyond');
    else if (box.bottom > end) hideBeyond(part);
  }
}
/** Gets the last page ready for its picture. On an iPhone `body` takes over the scrolling for that moment, see Crossing.astro. */
function depart() {
  const { scrollY: from } = window;
  const last = farewell();
  mark({ ...last, '--from': `${from}px`, '--rest': `${document.body.offsetHeight - from}px` });
  hideBeyond(document.body);
  root.classList.add('departing');
  document.body.scrollTop = from;
  return last;
}
function follow(last: Farewell) {
  root.classList.add('turning');
  mark({ ...last, '--at': `${scrollY}px` });
}
function settle() {
  root.classList.remove('departing', 'turning', 'folding');
  for (const trait of ['--from', '--rest', '--was', '--under', '--at', '--set-off', '--sized']) root.style.removeProperty(trait);
}

function dress(sea: number) {
  root.classList.add('passing');
  root.style.setProperty('--sea', `${sea}px`);
}
/** Takes away what a crossing has set up, also when a visitor moves on before the boat has arrived. */
function clear() {
  find('.crossing-boat')!.hidden = true;
  find('.crossing-foot > div')!.replaceChildren();
  root.classList.remove('passing', 'berthing');
  for (const trait of ['--sea', '--shift']) root.style.removeProperty(trait);
  cross(false);
  settle();
}

/** The boat that crosses, and how it sets off. Contact has a boat of its own, which sails in and stays. */
function board(sea: number): { hull: number; sail: (shift: number) => Spot } {
  const [own, mirrored] = document.querySelectorAll<HTMLElement>('.harbor .boat');
  if (own && mirrored && inView(own)) {
    root.classList.add('berthing');
    own.decoding = mirrored.decoding = 'sync';
    const berth = prepareBerth(own, mirrored, sea + innerHeight * .03, draft);
    return {
      hull: own.offsetWidth,
      sail() {
        berth.sail();
        return berth.spot;
      },
    };
  }
  const boat = find('.crossing-boat')!;
  boat.hidden = false;
  const { offsetWidth: hull, offsetHeight } = boat;
  return {
    hull,
    /** Follows the clock of `cross` in Crossing.astro: asking the browser for the place of the boat makes it work out the whole page again. */
    sail(shift) {
      const voyage = document.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'cross');
      const { m42 } = new DOMMatrix(getComputedStyle(root, '::view-transition-group(boat)').transform);
      const time = clock(voyage);
      const wide = innerWidth;
      const first = Math.min(-.34 * wide, -hull - .04 * wide);
      return () => {
        const since = time();
        if (since === null) return null;
        const part = sailed(since);
        return { x: first + (1.54 * wide - first) * part + hull / 2, y: m42 + shift * part + offsetHeight / 2 };
      };
    },
  };
}

/** How far down the trail may spread before it runs under the words. */
function room() {
  const words = find('.address, article.current h2')?.getBoundingClientRect();
  const water = horizon() + innerHeight * .03;
  return Math.max(innerHeight * .035, words && words.top > water ? words.top + words.height * .1 - water : Infinity);
}

/** Between pages a paper boat sails across and draws the next one behind it. The blog keeps to its own, calmer way. */
export function setupCrossing() {
  let latest = 0;
  let sea = 0;
  let last: Farewell;
  let strip: HTMLCanvasElement | null = null;
  let quay: DOMRect | undefined;
  let folds = false;
  let hangPictures = () => {};
  let wipeTrail = () => {};

  document.addEventListener('astro:before-preparation', event => {
    const journey = ++latest;
    const load = event.loader;
    wipeTrail();
    cross(false);
    if (reduced.matches) return;
    if (withinBlog(event)) {
      event.loader = async () => {
        await load();
        if (journey !== latest || event.defaultPrevented) return;
        hangPictures = await hang(event.newDocument);
        if (journey !== latest) return;
        strip = await takeStrip().catch(() => null);
        if (journey !== latest) return;
        clear();
        const cover = coverOn(event.from, event);
        quay = cover?.getBoundingClientRect();
        cover?.classList.add('travelling');
        last = depart();
        folds = !!find('.menu.open');
      };
      return;
    }
    event.loader = async () => {
      await Promise.all([load(), fetchArt()]);
      if (journey !== latest || event.defaultPrevented) return;
      await moored(event.newDocument);
      if (journey !== latest) return;
      strip = await takeStrip().catch(() => null);
      if (journey !== latest) return;
      clear();
      sea = horizon();
      dress(sea);
      last = depart();
    };
  });

  document.addEventListener('astro:before-swap', event => {
    const { viewTransition } = event;
    if (!('ViewTransition' in window) || !(viewTransition instanceof ViewTransition)) return;
    if (reduced.matches) {
      viewTransition.ready.catch(() => {});
      return viewTransition.skipTransition();
    }
    const journey = latest;
    if (withinBlog(event)) {
      document.addEventListener('astro:after-swap', () => {
        root.classList.add('crossed');
        root.classList.toggle('folding', folds);
        follow(last);
        find('.crossing-foot > div')!.replaceChildren(...strip ? [strip] : []);
        for (const words of document.querySelectorAll('main :is(.surface, .page > *, .content > section)')) words.classList.toggle('rising', inView(words));
        hangPictures();
        const cover = quay ? coverOn(event.to, event) : null;
        if (quay && cover) {
          cover.classList.add('travelling');
          mark(voyageOf(quay, cover.getBoundingClientRect()));
        }
        window.crossing = viewTransition.finished.finally(() => {
          cover?.classList.remove('travelling');
          if (journey === latest) clear();
        }).catch(() => {});
      }, { once: true });
      return;
    }
    let set: { boat: ReturnType<typeof board>; shift: number; below: number };
    document.addEventListener('astro:after-swap', () => {
      window.crossing = undefined;
      dress(sea);
      follow(last);
      find('.crossing-foot > div')!.replaceChildren(...strip ? [strip] : []);
      document.body.classList.add('after-boat');
      find('.crossing-trail')!.hidden = false;
      const shift = horizon() - sea;
      mark({ '--shift': `${shift}px` });
      set = { shift, below: room(), boat: board(sea) };
      cross(true);
    }, { once: true });
    const sails = viewTransition.ready.then(async () => {
      if (journey !== latest) return;
      const { boat, shift, below } = set;
      const water = sea + innerHeight * .03;
      wipeTrail = leaveTrail(find('.crossing-trail') as HTMLCanvasElement, boat.hull, below, [water, water + shift], boat.sail(shift));
      await frame();
      await frame();
    });
    letSail(sails.catch(() => {}));
    viewTransition.finished.finally(() => {
      if (journey !== latest) return;
      clear();
    }).catch(() => {});
  });

  settled().then(() => opening.progress.count(fetchArt()));
}
