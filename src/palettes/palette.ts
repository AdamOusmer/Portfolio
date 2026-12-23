type Hex = `#${string}`;

/** Every colour on the site and in its paintings. After a change to `sky`, `cloud`, `letters`, `water` or `button`, run `bun run repaint`. */
export interface Palette {
  name: string;
  page: { paper: Hex; ink: Hex; quiet: Hex; accent: Hex; line: Hex };
  /** Text over the pale part of the sky, and links in it. */
  overhead: { ink: Hex; accent: Hex };
  /** The sheet that long articles are read on. */
  sheet: { paper: Hex; ink: Hex; quiet: Hex; accent: Hex; line: Hex; cool: Hex; warm: Hex; raised: Hex; strong: Hex; busy: Hex };
  sky: { high: Hex; low: Hex; haze: Hex; wide: Hex; near: Hex; streak: Hex; ridge: Hex; ridgeNear: Hex };
  cloud: { shade: Hex; dusk: Hex; turn: Hex; warm: Hex; lit: Hex; peak: Hex; eye: Hex };
  /** The paint inside the name, then the film and sunlight over it. */
  letters: { shade: Hex; dusk: Hex; turn: Hex; warm: Hex; lit: Hex; peak: Hex; film: Hex; sunny: Hex; lamp: Hex; mirrored: Hex; haloFar: Hex; haloNear: Hex };
  water: { deep: Hex; menuTop: Hex; menuDeep: Hex; tint: Hex; crest: Hex; glint: Hex };
  sun: { shine: Hex; low: Hex; high: Hex };
  bagel: { crust: Hex; gold: Hex; sesame: Hex; poppy: Hex };
  fold: { dark: Hex; dim: Hex; pale: Hex; lit: Hex; accentDark: Hex; accentDim: Hex; accentPale: Hex; accentLit: Hex; glow: Hex; print: Hex };
  /** How the large years differ from the sky behind them. */
  year: { gain: Hex; lift: Hex; cap: Hex };
  button: { ink: Hex; left: Hex; right: Hex; leftLit: Hex; rightLit: Hex };
}

export const rgb = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
