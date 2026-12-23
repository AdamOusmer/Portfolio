import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';
import wake from '../assets/crossing/wake.webp';
import { canon } from '../i18n';
import { settled } from '../layouts/settled';
import { opening } from '../opening/opening';
import { prepareBerth } from './berth';
import { leaveTrail, type Spot } from './trail';

declare global { interface Window { crossing?: Promise<void> } }

/** Share of the painted boat under water, as `--boat-draft` in Boat.astro. */
const draft = .3;
/** How long a new page may take to paint its scene before the boat sails, in milliseconds. */
const patience = 700;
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

/** Names only what is on screen: anything further away would fly across the page. */
function name(content: 'leaving' | 'arriving', here: URL, { from, to, navigationType }: Journey) {
  const shared = navigationType === 'traverse' ? post(from) ?? post(to) : post(to) ?? post(from);
  const cover = shared ? find(shared === here.pathname ? '.top .cover' : `a[href="${shared}"] .cover`) : null;
  const [sky, page] = [find('.lake'), find('.content')];
  if (cover && inView(cover)) cover.style.viewTransitionName = 'cover';
  if (sky && !inView(sky)) sky.style.viewTransitionName = 'none';
  if (page) page.style.viewTransitionName = content;
  return () => { for (const box of [cover, sky, page]) if (box) box.style.viewTransitionName = ''; };
}

/** Where the water meets the sky, in pixels from the top of the window. */
function horizon() {
  const scene = find('.hero, .works > .frame, main');
  const tilt = parseFloat(scene?.style.getPropertyValue('--tilt') ?? '') || 0;
  const line = (scene?.getBoundingClientRect().top ?? 0) + find('.crossing-shore')!.offsetHeight + tilt;
  return line > innerHeight * .2 && line < innerHeight * .92 ? line : innerHeight * .62;
}

function painted() {
  if (find('.hero')) return root.classList.contains('scene-live');
  if (find('.works.live, .walk.live')) return Boolean(find('.works.ready, .walk.ready'));
  const lake = find('main painted-clouds');
  return !lake || !inView(lake) || Boolean(lake.querySelector('canvas:not([hidden])'));
}
async function drawn() {
  const late = performance.now() + patience;
  while (!painted() && performance.now() < late) await frame();
  await frame();
  await frame();
}

function decode(image: HTMLImageElement) {
  image.loading = 'eager';
  return image.decode();
}
const boats = () => Promise.all([...document.querySelectorAll<HTMLImageElement>('.crossing-boat img, .harbor .boat')].map(decode));
let art: Promise<unknown> | undefined;
const fetchArt = () => art ??= Promise.all([boats(), decode(Object.assign(new Image(), { src: wake.src }))]).catch(() => { art = undefined; });

/** The colour of the page at a height of the window, where `dark` names the parts that are not pale. */
function groundAt(y: number, dark: string) {
  const style = getComputedStyle(root);
  const pale = !document.elementFromPoint(innerWidth / 2, y)?.closest(dark);
  return pale && style.getPropertyValue('--morning') || style.getPropertyValue('--paper');
}
/** Behind the clock an iPhone shows the colour of the root, until the page is scrolled under it. */
const overhead = () => scrollY < 4 ? getComputedStyle(root).backgroundColor : groundAt(1, 'footer');
interface Farewell { '--from': string; '--was': string; '--under': string }
/** What the next page has to know about the last one: how far it was scrolled, and its colours behind the clock and the bar. */
const farewell = (): Farewell => ({ '--from': `${scrollY}px`, '--was': overhead(), '--under': groundAt(innerHeight - 1, 'footer, .hero') });
function follow(traits: Partial<Farewell>) {
  root.classList.add('turning');
  for (const [name, value] of Object.entries(traits)) root.style.setProperty(name, value);
}
function settle() {
  root.classList.remove('departing', 'turning');
  for (const trait of ['--from', '--was', '--under']) root.style.removeProperty(trait);
}

function dress(sea: number) {
  root.classList.add('passing');
  root.style.setProperty('--sea', `${sea}px`);
}
function undress() {
  root.classList.remove('passing', 'holding', 'berthing');
  for (const trait of ['--sea', '--shift']) root.style.removeProperty(trait);
  settle();
}

/** The boat that crosses, and how it sets off. Contact has a boat of its own, which sails in and stays. */
function board(sea: number): { hull: number; spot: Spot; sail?: () => void } {
  const [own, mirrored] = document.querySelectorAll<HTMLElement>('.harbor .boat');
  if (own && mirrored && inView(own)) {
    root.classList.add('berthing');
    return {
      hull: own.offsetWidth,
      sail: prepareBerth(own, mirrored, sea + innerHeight * .03, draft),
      spot() {
        const { left, top, width, height } = own.getBoundingClientRect();
        return { x: left + width / 2, y: top + height * (1 - draft) };
      },
    };
  }
  const boat = find('.crossing-boat')!;
  boat.hidden = false;
  const { offsetWidth: hull, offsetHeight } = boat;
  return {
    hull,
    spot() {
      const { transform } = getComputedStyle(root, '::view-transition-group(boat)');
      if (!transform.startsWith('matrix')) return null;
      const { m41, m42 } = new DOMMatrix(transform);
      return { x: m41 + hull / 2, y: m42 + offsetHeight / 2 };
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
  let last: Partial<Farewell> = {};
  let wipeTrail = () => {};

  document.addEventListener('astro:before-preparation', event => {
    const journey = ++latest;
    const load = event.loader;
    wipeTrail();
    if (reduced.matches) return;
    if (withinBlog(event)) {
      event.loader = async () => {
        await load();
        if (journey !== latest) return;
        name('leaving', event.from, event);
        last = farewell();
        root.classList.add('departing');
      };
      return;
    }
    event.loader = async () => {
      await Promise.all([load(), fetchArt()]);
      if (journey !== latest || event.defaultPrevented) return;
      undress();
      find('.crossing-boat')!.hidden = true;
      sea = horizon();
      last = farewell();
      dress(sea);
      root.classList.add('departing');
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
        follow(last);
        const unname = name('arriving', event.to, event);
        window.crossing = viewTransition.finished.finally(() => {
          unname();
          if (journey === latest) settle();
        }).catch(() => {});
      }, { once: true });
      return;
    }
    let boat: ReturnType<typeof board>;
    document.addEventListener('astro:after-swap', () => {
      window.crossing = undefined;
      dress(sea);
      follow(last);
      root.classList.add('holding');
      document.body.classList.add('after-boat');
      find('.crossing-trail')!.hidden = false;
      boat = board(sea);
    }, { once: true });
    document.addEventListener('astro:page-load', async () => {
      await Promise.all([drawn(), boats().catch(() => {})]);
      if (journey !== latest) return;
      root.style.setProperty('--shift', `${horizon() - sea}px`);
      root.classList.remove('holding');
      boat.sail?.();
      wipeTrail = leaveTrail(find('.crossing-trail') as HTMLCanvasElement, boat.hull, room(), boat.spot);
    }, { once: true });
    viewTransition.finished.finally(() => {
      if (journey !== latest) return;
      find('.crossing-boat')!.hidden = true;
      undress();
    }).catch(() => {});
  });

  settled().then(() => opening.progress.count(fetchArt()));
}
