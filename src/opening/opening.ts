import { smooth } from '../scene/motion';
import { createProgress, type Part } from './progress';

/** What a scene shows of itself while the page is loading. Lengths are in horizons: the distance from the top of the window to the waterline. */
export interface View {
  picture: HTMLCanvasElement | HTMLImageElement;
  /** Where the picture sits in the window. */
  box: DOMRect;
  /** Pixels from the top of the window to the waterline. */
  horizon: number;
  /** From the middle of the window and up from the waterline. */
  sun: [x: number, y: number];
  /** Where the painting of the clouds lies: its left and bottom edge, then its size. */
  clouds: Box;
  /** Where the page starts to fade into its own colour, as a share of the picture. */
  fades?: number;
}
export type Box = [x: number, y: number, width: number, height: number];

/** The same scene measured from `top`, a height in the window, instead of from the top of the window. */
export function measuredFrom(top: number, view: View): View {
  if (!top) return view;
  const { box, sun, clouds } = view;
  const horizon = view.horizon - top;
  const share = view.horizon / horizon;
  return { ...view, horizon, box: new DOMRect(box.left, box.top - top, box.width, box.height), sun: [sun[0] * share, sun[1] * share], clouds: clouds.map(value => value * share) as Box };
}

interface Audience {
  see(view: View): void;
  /** Takes the map of the clouds, stored bottom row first. */
  map(turns: ImageBitmap): void;
}

/** The shortest time it takes to paint a page, in seconds. */
const paintsFor = 4;
/** How long a page that is ready waits for the files of the others, in seconds from the start. */
const waitsFor = 6.5;
/** Seconds after the painting is finished at which the page takes over. */
export const leaves = 1.7;

const root = document.documentElement;
const progress = createProgress(paintsFor, waitsFor);
let hang = () => {};
const hung = new Promise<void>(resolve => { hang = resolve; });
let audience: Audience | null = null;

const playing = () => root.classList.contains('opening');

/** Between the loading page and the scene behind it. Neither knows the other. */
export const opening = {
  progress,
  /** Resolves once this page has drawn its scene, or has none to draw. */
  hung,
  /** Seconds since the painting was finished. */
  since: 0,
  /** Water that the loading page touches, in window pixels. */
  wake: null as { x: number; y: number } | null,
  get playing() { return playing(); },
  /** How fast a scene moves: a painting stands still until its last drop is dry. */
  get pace() { return playing() ? smooth(opening.since / leaves) : 1; },
  attend(newcomer: Audience) { audience = newcomer; },
  arrive(part: Part, picture?: ImageBitmap) {
    progress.arrive(part);
    if (part === 'hung') hang();
    if (part === 'flow' && picture && playing()) audience?.map(picture);
  },
  show(view: View) {
    if (playing()) audience?.see(view);
  },
  end() {
    root.classList.remove('opening');
    hang();
  },
};
