import { opening } from '../opening/opening';

const patience = 2000;

/** Resolves once the page has loaded, its own scene is drawn and the browser has nothing better to do. The loading page may still be up: the files of the other pages arrive behind it. */
export async function settled() {
  if (document.readyState !== 'complete') await new Promise(resolve => addEventListener('load', resolve, { once: true }));
  if (opening.playing) await opening.hung;
  await new Promise<unknown>(resolve => 'requestIdleCallback' in window ? requestIdleCallback(resolve, { timeout: patience }) : setTimeout(resolve, 200));
}
