import type { Lang } from '../i18n';

/** When the boat comes in and when it has left, in shares of the painting. */
export const ferry = { from: .1, to: .84, spare: .2 };

const words: Record<Lang, readonly (readonly [number, string])[]> = {
  en: [
    [0, 'Starting from a blank page.'],
    [.13, 'A boat needs a lake.'],
    [.46, 'Clouds take their time.'],
    [.74, 'Careful, the paint is still wet.'],
    [1, 'Good morning.'],
  ],
  fr: [
    [0, 'On part d’une page blanche.'],
    [.13, 'Un bateau, ça prend un lac.'],
    [.46, 'Les nuages prennent leur temps.'],
    [.74, 'Attention, la peinture est encore humide.'],
    [1, 'Bonjour.'],
  ],
};
const stalled: Record<Lang, string> = { en: 'Short bagel break.', fr: 'Petite pause bagel.' };
const patience = 1.6;
const fades = 220;

export function wordsAt(value: number, waited: number, lang: Lang = 'en') {
  if (waited > patience && value < 1) return stalled[lang];
  return words[lang].findLast(([from]) => value >= from)![1];
}

export interface Moment {
  /** How much of the scene is painted. */
  value: number;
  /** How far the count has sunk into the lake, from 0 to 1. */
  under: number;
  /** The page's own words are about to take over. */
  leaving: boolean;
  seconds: number;
  width: number;
  horizon: number;
}

/** What plays in front of the painting while it is made: the count, a few words, and the boat that brings the lake. */
export function createShow(layer: HTMLElement) {
  const lang: Lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
  const count = layer.querySelector<HTMLElement>('.count')!;
  const line = layer.querySelector<HTMLElement>('.aside')!;
  const boat = layer.querySelector<HTMLElement>('.ferry')!;
  let [before, waited, clock, across] = [0, 0, 0, 0];
  let said: string = words[lang][0][1];

  function say(next: string) {
    if (next === said) return;
    said = next;
    line.style.opacity = '0';
    setTimeout(() => {
      line.textContent = said;
      if (said) line.style.opacity = '';
    }, fades);
  }

  return {
    /** Where the boat is on the screen, from 0 to 1. */
    get across() { return across; },
    play({ value, under, leaving, seconds, width, horizon }: Moment) {
      waited = value === before ? waited + seconds : 0;
      before = value;
      clock += seconds;
      count.textContent = `${Math.floor(value * 100)}%`;
      count.style.transform = under > 0 ? `translateY(${(Math.min(1, under) ** 2 * 100).toFixed(2)}%)` : '';
      say(leaving ? '' : wordsAt(value, waited, lang));
      const reach = width / horizon / 2 + ferry.spare;
      const x = reach * (2 * (value - ferry.from) / (ferry.to - ferry.from) - 1);
      across = .5 + x * horizon / width;
      const bob = Math.sin(clock * 2.1) * .03;
      const rock = Math.sin(clock * 1.5 + 1) * 2.6;
      boat.style.transform = `translate3d(${(across * width).toFixed(1)}px, 0, 0) translate(-50%, ${(bob * 100).toFixed(2)}%) rotate(${rock.toFixed(2)}deg)`;
      boat.style.visibility = Math.abs(x) < reach ? 'visible' : 'hidden';
    },
  };
}
