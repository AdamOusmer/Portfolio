const { abs, exp, sign } = Math;
/** Pixels of scrolling that turn the ring by one project: little to start, more to go on, so a flick never runs away. */
const first = 50;
const next = 190;
const pause = 220;
const leak = 1.5;

/** Counts endless scrolling in whole projects. `take` returns -1, 0 or 1. */
export function createStride() {
  let [owed, last, moving] = [0, -Infinity, false];
  return {
    take(pixels: number, now: number) {
      const quiet = now - last;
      if (quiet > pause || owed * pixels < 0) [owed, moving] = [0, false];
      else owed *= exp(-leak * quiet / 1000);
      last = now;
      owed += pixels;
      if (abs(owed) < (moving ? next : first)) return 0;
      const step = sign(owed);
      [owed, moving] = [0, true];
      return step;
    },
  };
}
