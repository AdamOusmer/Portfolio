import driftsMatte from '../assets/clouds/drifts-matte.webp';
import matte from '../assets/clouds/garden-matte.webp';
import openLake from '../assets/home/open.webp';
import { shapes, type Shape } from '../clouds';
import { canon } from '../i18n';
import { download } from '../scene/download';
import { opening } from '../opening/opening';
import { filesOf, skyFor } from '../scene/skies';
import { settled } from './settled';

interface Scene {
  code: () => Promise<unknown>;
  /** Paintings that the scene fetches itself. Those in the page's own HTML come with it. */
  paintings: () => string[];
}
const maps = (shape: Shape) => [shapes[shape].flow.src, shapes[shape].light.src];
const story: Scene = {
  code: () => import('../scene/render'),
  paintings: () => filesOf(skyFor(innerWidth / (innerHeight * .66)).shape),
};
const scenes: Record<string, Scene> = {
  '/': story,
  '/journey/': { code: () => import('../scene/walk/walk'), paintings: () => [...filesOf('drifts'), openLake.src, driftsMatte.src] },
  '/projects/': { code: () => import('../scene/garden/garden'), paintings: () => [...filesOf('garden'), openLake.src, matte.src] },
  '/contact/': { code: () => import('../scene/harbor'), paintings: () => maps('lake') },
  '/blog/': { code: () => import('../scene/lake'), paintings: () => maps('lake') },
};
/** Where visitors go next, in the order to get ready for. Together about 700 KB, most of it for the projects and the journey. */
const likely = ['/contact/', '/blog/', '/projects/', '/journey/'];

const ready = new Set([canon(location.pathname)]);

async function prepare(rawPath: string) {
  const path = canon(rawPath);
  const scene = scenes[path];
  if (!scene || ready.has(path)) return;
  ready.add(path);
  await Promise.allSettled([scene.code(), ...scene.paintings().map(src => download(src, { priority: 'low' }))]);
}

function sparing() {
  const { connection } = navigator as Navigator & { connection?: { saveData: boolean; effectiveType: string } };
  return !!connection && (connection.saveData || /2g/.test(connection.effectiveType));
}

/** Gets the scenes of other pages ready: the one a visitor points at first, the likely ones once this page is drawn, while the loading page is still up. Astro prefetches their HTML. */
export function setupAhead() {
  if (sparing()) return opening.progress.waive();
  for (const sign of ['pointerover', 'focusin', 'touchstart']) {
    addEventListener(sign, ({ target }) => {
      const link = target instanceof Element && target.closest('a');
      if (link && link.origin === location.origin) prepare(link.pathname);
    }, { passive: true });
  }
  settled().then(() => {
    let before = Promise.resolve();
    for (const path of likely) {
      before = before.then(() => prepare(path));
      opening.progress.count(before);
    }
  });
}
