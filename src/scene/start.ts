import { resume } from '../crossing/places';
import { opening } from '../opening/opening';
import type { Story } from './story';

interface Page {
  section: HTMLElement;
  title: HTMLElement;
  /** The word on the waterline that reads `text`. */
  find: (text: string) => HTMLElement;
}

/** Runs a page as one scene. Without WebGL, or with reduced motion, the page stays a plain column of text. */
export async function startStory(section: HTMLElement, signal: AbortSignal, tell: (page: Page) => Story) {
  const hero = section.querySelector<HTMLElement>('.hero')!;
  const canvas = hero.querySelector('canvas')!;
  const title = hero.querySelector('h1')!;
  const find = (text: string) => [...hero.querySelectorAll<HTMLElement>('.word')].find(word => word.textContent!.trim() === text)!;
  let started = false;
  try {
    const { startScene } = await import('./render');
    if (signal.aborted) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !('WebGL2RenderingContext' in window);
    const story = still ? null : tell({ section, title, find });
    resume();
    started = startScene({ hero, canvas, title, story, signal });
  } catch (error) {
    console.error(error);
  }
  if (started) return;
  section.classList.remove('live');
  opening.end();
  canvas.hidden = true;
}
