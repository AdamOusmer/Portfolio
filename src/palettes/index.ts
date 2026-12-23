import { firstlight as palette } from './firstlight';
import { rgb } from './palette';

export { palette };

const { overhead, page, sheet, sky, cloud, letters, water, sun, bagel, fold, year, button } = palette;

const variables: Record<string, string> = {
  ...page,
  'sky-ink': overhead.ink,
  'sky-accent': overhead.accent,
  'sky-high': sky.high,
  'sky-near': sky.near,
  'fade-in': `${page.paper} 9%, ${sky.haze} 27%, ${sky.low}99 41%, ${sky.low}00 58%`,
  'reading-veil': `linear-gradient(100deg, ${water.deep}c7 20%, ${water.deep}80 48%, ${water.deep}00 72%)`,
  shine: `0 0 .06em ${letters.lamp}66, 0 0 .28em ${letters.haloNear}5e, 0 0 .8em ${letters.haloFar}5e`,
  aura: `0 0 28px ${letters.haloNear}40, 0 0 110px ${letters.haloFar}59`,
  bloom: `drop-shadow(0 0 .05em ${letters.haloNear}73) drop-shadow(0 0 .3em ${letters.haloFar}66)`,
  still: `linear-gradient(${sky.high}, ${sky.low} 42%, ${sky.haze} var(--waterline), ${water.deep} var(--waterline), ${page.paper})`,
  ...Object.fromEntries(Object.entries(sheet).map(([name, value]) => [`sheet-${name}`, value])),
  'name-film': letters.film,
  'name-sunny': letters.sunny,
  'name-lamp': letters.lamp,
  'button-ink': button.ink,
  'menu-deep': water.menuDeep,
};
export const css = `:root{color-scheme:dark;${Object.entries(variables).map(([name, value]) => `--${name}:${value}`).join(';')}}`;

const colours: Record<string, string> = {
  paper: page.paper, blank: sheet.paper, eye: cloud.eye,
  sunlit: sun.shine, sunLow: sun.low, sunHigh: sun.high,
  crust: bagel.crust, baked: bagel.gold, sesame: bagel.sesame, poppy: bagel.poppy,
  horizonFar: sky.haze, horizonNear: sky.near,
  haloFar: letters.haloFar, haloNear: letters.haloNear, nameMirrored: letters.mirrored,
  deep: water.deep, menuTop: water.menuTop, menuDeep: water.menuDeep, waterTint: water.tint, crestTone: water.crest, glintTone: water.glint,
  petalFold: cloud.shade, petalTurn: cloud.turn, petalLit: cloud.lit, petalDeep: sky.wide, stemDark: sky.ridge,
  strokeLight: cloud.peak, strokeCloud: cloud.warm, strokeShade: cloud.dusk,
  foldDark: fold.dark, foldDim: fold.dim, foldPale: fold.pale, foldLit: fold.lit,
  accentDark: fold.accentDark, accentDim: fold.accentDim, accentPale: fold.accentPale, accentLit: fold.accentLit,
  foldGlow: fold.glow, printed: fold.print,
  yearGain: year.gain, yearLift: year.lift, yearCap: year.cap,
};

/** The colours as constants, for shaders that ask for them with `#pragma palette`. */
export const glsl = Object.entries(colours)
  .map(([name, hex]) => `const vec3 ${name}_ = vec3(${rgb(hex).map(value => value.toFixed(4)).join()});`)
  .join('\n');

const { film, sunny, lamp, mirrored, haloFar, haloNear, ...inked } = letters;
const paints = (tones: Record<string, string>) => Object.fromEntries(Object.entries(tones).map(([name, hex]) => [name, rgb(hex)]));
export const paintings = {
  scene: paints({ ...sky, ...cloud }),
  letters: paints({ ...sky, ...cloud, ...inked }),
};

const veil = (hex: string, amount: number) => `${hex}${Math.round(amount * 255).toString(16).padStart(2, '0')}`;
/** Darkens a painted reflection from the waterline down. */
export const depths = (near: number, middle: number) => [veil(water.deep, near), veil(water.deep, middle), veil(page.paper, .94)];
