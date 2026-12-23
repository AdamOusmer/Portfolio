const { abs, exp, max, sign } = Math;
/** Pixels of scrolling that ask for a step. */
const enough = 24;
/** Shortest time between two steps, and how long someone has to keep scrolling for the next one, in milliseconds. */
const dwell = 700, steady = 1400;
/** The same when someone turns back. */
const turning = 250;
/** Silence that ends a push, in milliseconds. */
const pause = 160;

/** Turns scrolling into single steps: one push is one step, however hard it is, and the glide after it adds none. `take` returns -1, 0 or 1. */
export function createClimb() {
  let [owed, last, stepped, way, pace, peak, spent] = [0, -Infinity, -Infinity, 0, 0, 0, false];
  return {
    take(pixels: number, now: number) {
      const quiet = now - last, size = abs(pixels), since = now - stepped, back = sign(pixels) === -way;
      last = now;
      const again = size > pace * 1.5 + 8, kept = since > steady && pace > peak * .6;
      if (quiet > pause || back || (since > dwell && (again || kept))) [spent, peak, pace] = [false, 0, size];
      owed = owed * pixels < 0 ? 0 : owed * exp(-quiet / 700);
      pace += (size - pace) * .3;
      peak = max(peak, pace);
      if (spent) return 0;
      owed += pixels;
      if (abs(owed) < enough || since < (back ? turning : dwell)) return 0;
      [owed, stepped, spent, way] = [0, now, true, sign(pixels)];
      return way;
    },
  };
}
