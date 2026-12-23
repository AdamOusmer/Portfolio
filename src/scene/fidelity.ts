const { min, max, sqrt } = Math;
/** Most pixels on a phone. A scene with fine outlines may ask for more. */
const phone = 1_100_000;
/** Frames in one judgement, and the time between two frames, in seconds, that counts as slow. */
const sitting = 45, slow = .022;
/** A frame this long is a pause of the browser, not the cost of a scene. */
const pause = .15;
const least = .3, cut = .65;

/** Watches the time between frames and returns the share of the pixels worth drawing. A cut that does not help is undone for good: then the browser itself holds the frames back, to save energy for example. */
export function createJudge() {
  let [share, before, trying, done] = [1, 0, false, false];
  let gaps: number[] = [];
  return (seconds: number) => {
    if (done || !seconds || seconds > pause) return share;
    gaps.push(seconds);
    if (gaps.length < sitting) return share;
    const middle = gaps.sort((a, b) => a - b)[sitting >> 1];
    gaps = [];
    if (trying && middle > before * .88) {
      [share, done] = [share / cut, true];
      return share;
    }
    trying = middle > slow && share * cut >= least;
    if (trying) [share, before] = [share * cut, middle];
    return share;
  };
}

let covered = false;
/** Tells the scenes that the open menu lies over them. */
export function cover(open: boolean) { covered = open; }

/** What one scene learns about the device holds for the whole visit. */
const judge = createJudge();
let shared = 1;

/** How finely a scene draws. `most` is its pixels on a computer; a phone gets fewer. Call `feel` with the time since the last frame: it calls `refit` when the scene should ask for its `scale` again. */
export function createFidelity(most: number, refit: () => void, handheld = phone) {
  const coarse = matchMedia('(pointer: coarse)');
  let used = shared;
  let skipped = false;
  return {
    /** On a phone the scene behind the open menu draws every other frame, so that the menu itself stays smooth. Ask this first in a frame, and leave that frame alone when it is true. */
    waits() {
      skipped = covered && coarse.matches && !skipped;
      return skipped;
    },
    scale(wide: number, tall: number) {
      used = shared;
      return min(devicePixelRatio, sqrt((coarse.matches ? min(handheld, most) : most) * used / max(1, wide * tall)));
    },
    feel(seconds: number) {
      if (covered && coarse.matches) return;
      shared = judge(seconds);
      if (shared !== used) refit();
    },
  };
}
