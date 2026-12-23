import { shapes, type Shape } from '../clouds';

const skies = {
  wide: { shape: 'owl-wide', from: 'right' },
  square: { shape: 'owl-square', from: 'right' },
  tall: { shape: 'owl-tall', from: 'right' },
  // Short phones have no room for the owl beside the text, so they get the open side of the sky.
  open: { shape: 'owl-wide', from: 'left' },
} satisfies Record<string, { shape: Shape; from: 'left' | 'right' }>;

/** Widths of the sky, in horizons, at which the next painting takes over. */
const [square, wide] = [.8, 1.8];
/** `--horizon` in Hero.astro, for upright and for other screens. */
const horizons = { upright: .68, other: .66 };
/** `--short` in tokens.css. */
const shortPhone = '(max-aspect-ratio: 4/5) and (max-height: 700px)';

/** The painting for a sky that is `across` horizons wide. */
export function skyFor(across: number) {
  if (Number(getComputedStyle(document.documentElement).getPropertyValue('--short'))) return skies.open;
  return across < square ? skies.tall : across < wide ? skies.square : skies.wide;
}

export const filesOf = (shape: Shape) => [shapes[shape].painting.src, shapes[shape].flow.src, shapes[shape].light.src];

/** The same choice as media queries, so that the sky can load along with the page. */
export const preloads = [
  { media: `(aspect-ratio < ${square * horizons.upright}) and (min-height: 701px)`, files: filesOf('owl-tall') },
  { media: `(aspect-ratio >= ${square * horizons.upright}) and (max-aspect-ratio: 4/5) and (min-height: 701px), (aspect-ratio > 4/5) and (aspect-ratio < ${wide * horizons.other})`, files: filesOf('owl-square') },
  { media: `${shortPhone}, (aspect-ratio >= ${wide * horizons.other})`, files: filesOf('owl-wide') },
];
