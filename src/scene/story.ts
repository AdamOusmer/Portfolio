import { watch } from '../crossing/lifetime';
import { toPlace } from '../layouts/scroll';
import { onResize, steadyHeight } from '../layouts/steady';
import { follow, type Spring } from './motion';
import { away, createSheet, type Sheet } from './paper/sheet';
import type { Shape } from './paper/shapes';
import type { Outlook } from './views';

const folding = 1.15;
const hurried = .45;
const gone = .015;
const { abs, max, min, round, sin } = Math;
const clamp = (value: number) => min(1, max(0, value));
const smooth = (part: number) => part * part * (3 - 2 * part);
const spring = (value = 0): Spring => ({ value, velocity: 0 });

export interface Chapter {
  /** What stands on the waterline: the name, a year, or nothing. */
  word: HTMLElement | null;
  /** What the paper folds into. */
  paper?: Shape;
  outlook: Outlook;
  /** The text of this chapter, when several chapters share one. */
  text?: HTMLElement;
}

/** `horizon` is the height of the sky at rest, `line` is where the waterline is now. */
export interface Stage { width: number; height: number; horizon: number; line: number }

const shortScreen = 700;
const drifting = 2.1;

interface Extras {
  /** Where each chapter starts and ends, in pixels scrolled from the top of the section. Evenly spread when left out. */
  places?: (height: number) => [start: number, end: number][];
  /** Where the paper stands on a wide screen, as a share of its width. */
  stand?: number;
  /** Called with the chapter in view. */
  onShow?: (index: number) => void;
  signal: AbortSignal;
}

/** Turns a scroll position into a place in the story: whole numbers inside a chapter, fractions between two. */
export function placeIn(places: [start: number, end: number][], scrolled: number) {
  const next = places.findIndex(([start]) => start > scrolled);
  if (next === 0) return 0;
  if (next < 0) return places.length - 1;
  const [end, start] = [places[next - 1][1], places[next][0]];
  return next - 1 + (scrolled <= end ? 0 : (scrolled - end) / (start - end));
}

/** The part of the name still above the water while the visitor starts to scroll. */
export const lifted = (place: number) => 1 - .5 * smooth(clamp((place - .06) / .5));

/** Scrolling only picks a chapter, with some slack so that it does not flicker between two. */
export const pick = (place: number, current: number) => abs(place - current) > .56 ? round(place) : current;

async function prepareSheet(gl: WebGL2RenderingContext) {
  const sheet = await createSheet(gl);
  // Drawn once out of sight, so the first fold does not stop the scene while the graphics card gets ready.
  sheet.paint({ from: 'network', to: 'network', folded: 1, turn: 0, bob: -9, x: .5, waterline: .3, zoom: 3, night: 0, lit: 0 });
  return sheet;
}

/** Tells the page as one scene: the lake stays, and what stands in it changes. */
export function createStory(section: HTMLElement, chapters: Chapter[], { places, stand = .76, onShow, signal }: Extras) {
  const written = [...section.querySelectorAll<HTMLElement>('.chapter')];
  /** Chapters that share a text do not have one of their own in the page. */
  let own = 0;
  const texts = chapters.map(({ text }) => {
    if (text) own = written.indexOf(text) + 1;
    return text ?? written[own++];
  });
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('.markers button')];
  const last = chapters.length - 1;
  const rise = spring(1);
  const paper = spring();
  const lean = spring();

  /** Where the section sits in the document, read once and kept, so that scrolling never forces a layout. */
  let [docTop, docHeight] = [0, 0];
  function resync() {
    const rect = section.getBoundingClientRect();
    [docTop, docHeight] = [rect.top + scrollY, rect.height];
  }
  resync();
  let current = round(place());
  let scrolled = current;
  const outlook = Object.fromEntries(Object.entries(chapters[current].outlook).map(([key, value]) => [key, spring(value)])) as Record<keyof Outlook, Spring>;
  let word = chapters[current].word;
  let [from, to, folded]: [Shape | null, Shape | null, number] = [null, null, 1];
  let sheet: Sheet | null = null;
  let pointer = 0;
  let time = 0;
  let standsAt = .76;

  function place() {
    const top = docTop - scrollY;
    return places ? placeIn(places(steadyHeight()), -top) : clamp(-top / (docHeight - steadyHeight())) * last;
  }
  function show(next: number) {
    current = next;
    written.forEach(text => text.classList.toggle('current', text === texts[next]));
    buttons.forEach((button, index) => {
      if (index === next) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    section.classList.toggle('started', next > 0);
    section.classList.toggle('ending', next === last);
    section.classList.toggle('dark', chapters[next].outlook.night > .5);
    onShow?.(next);
  }
  function go(index: number) {
    const { top, height } = section.getBoundingClientRect();
    toPlace(scrollY + top + (places ? places(steadyHeight())[index][0] : (height - steadyHeight()) * index / last));
  }
  const wide = ({ width, height }: Stage) => width > height;
  /** Short screens have no room above the word to move the waterline up. */
  const tiltOf = ({ tilt }: Outlook) => tilt < 0 && steadyHeight() < shortScreen ? 0 : tilt;

  /** Finishes one fold before the next, except when the visitor is already further on. */
  function fold(wanted: Shape | null, seconds: number) {
    if (!wanted) return;
    if (!to || paper.value < gone) [from, to, folded] = [wanted, wanted, 1];
    if (to !== wanted && from === wanted) [from, to, folded] = [to, from, 1 - folded];
    folded = min(1, folded + seconds / (to === wanted ? folding : hurried));
    if (folded === 1 && to !== wanted) [from, to, folded] = [to, wanted, 0];
  }

  function pose(stage: Stage) {
    const { width, height, line } = stage;
    const aspect = width / height;
    const size = (tall: number, across: number) => min(tall * 2 * away / 2.2, across * 2 * away * aspect / 2.7) * (wide(stage) ? outlook.stature.value : 1);
    return {
      from: from!, to: to!, folded, zoom: wide(stage) ? size(.37, .42) : size(.23, .46),
      x: standsAt,
      waterline: 1 - line / height,
      turn: (sin(time * .45) * .14 + lean.value * .3) + (from === to ? 0 : (folded - round(folded)) * .8),
      bob: sin(time * 1.1) * .018 - (1 - paper.value) * 2.3,
      night: outlook.night.value,
      lit: outlook.night.value ** 2 * (.95 + .05 * sin(time * 2.3) * sin(time * 1.31)),
    };
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => go(index)));
  written.forEach(text => text.addEventListener('focusin', () => { if (text !== texts[current]) go(texts.indexOf(text)); }));
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', event => {
    pointer = event.clientX / innerWidth * 2 - 1;
  }, { passive: true, signal });
  section.classList.add('live');
  show(current);
  resync();
  onResize(resync, signal);
  watch(new ResizeObserver(resync), document.body, signal);

  return {
    /** Shows another chapter without scrolling, until the visitor scrolls on. */
    peek(index: number) { if (index !== current) show(index); },
    get word() { return word; },
    get rise() { return rise.value; },
    get moving() { return abs(rise.velocity) > .01; },
    look: (part: keyof Outlook) => outlook[part].value,
    get standing() { return sheet !== null && to !== null && paper.value > gone; },
    get frames() { return sheet?.frames; },
    async prepare(gl: WebGL2RenderingContext) {
      sheet = null;
      if (chapters.some(({ paper }) => paper)) sheet = await prepareSheet(gl);
    },
    /** The graphics card lost everything it held; `prepare` makes the paper again. */
    drop() { sheet = null; },
    advance(seconds: number, stage: Stage) {
      const at = place();
      time += seconds;
      const next = pick(at, scrolled);
      if (next !== scrolled) {
        scrolled = next;
        show(next);
      }
      const wanted = chapters[current].word;
      if (word !== wanted && rise.value < gone) {
        word = wanted;
        Object.assign(rise, spring());
      }
      const target = word !== wanted || !word ? 0 : word === chapters[0].word ? lifted(at) : 1;
      follow(rise, target, word === wanted ? word === chapters[0].word ? 9 : 4.6 : 8.5, seconds);
      const wantedOutlook = { ...chapters[current].outlook, tilt: tiltOf(chapters[current].outlook) };
      for (const key of Object.keys(outlook) as (keyof Outlook)[]) follow(outlook[key], wantedOutlook[key], drifting, seconds);
      standsAt = wide(stage) ? stand : .75;
      follow(lean, pointer, 3, seconds);

      const shape = chapters[current].paper ?? null;
      fold(shape, seconds);
      follow(paper, sheet && shape ? 1 : 0, shape ? 4.2 : 6, seconds);
    },
    paint(stage: Stage) {
      if (!sheet || !to || paper.value <= gone) return;
      sheet.paint(pose(stage));
    },
  };
}

export type Story = ReturnType<typeof createStory>;
