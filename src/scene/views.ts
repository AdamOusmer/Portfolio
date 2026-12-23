/** How the lake looks from one chapter: the time of day, and where the visitor looks. */
export interface Outlook {
  night: number;
  dawn: number;
  /** 0 is the painted sunset, 1 is a sun on the waterline, more is a sun below it. */
  set: number;
  near: number;
  /** How far the view has moved along the shore, in heights of sky. */
  pan: number;
  /** Share of the screen by which the waterline moves down, as when the visitor looks up. */
  tilt: number;
  /** Morning mist that brightens the sky behind text. */
  mist: number;
  /** Size of the folded paper, next to its usual size. */
  stature: number;
}

const sunset: Outlook = { night: 0, dawn: 0, set: 0, near: 1, pan: 0, tilt: 0, mist: 0, stature: 1 };

/** The home page: the whole lake, then the part of it that stays in a frame beside the text. */
export const landing = {
  opening: sunset,
  beside: sunset,
  shown: { ...sunset, near: 1.1, mist: .25, stature: .82 },
} satisfies Record<string, Outlook>;
