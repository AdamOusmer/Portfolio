import { gliding } from './gliding';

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

/** How long the menu takes to unfold or fold, in milliseconds. */
const morph = 450;

let covered = false;
let turned = -Infinity;
/** Tells the scenes that the open menu lies over them. */
export function cover(open: boolean) { [covered, turned] = [open, performance.now()]; }

let sailing = false;
/** Tells the scenes that the boat is crossing to their page. */
export function cross(sails: boolean) { sailing = sails; }
let posing = false;
/** Has the scenes draw in the next frame, whatever they wait for, because their picture is taken. */
export function pose(poses: boolean) { posing = poses; }
const morphing = () => performance.now() - turned < morph;

/** What one scene learns about the device holds for the whole visit. */
const judge = createJudge();
let shared = 1;

/** How finely a scene draws. `most` is its pixels on a computer; a phone gets fewer. Call `feel` with the time since the last frame: it calls `refit` when the scene should ask for its `scale` again. */
export function createFidelity(most: number, refit: () => void, handheld = phone) {
  const coarse = matchMedia('(pointer: coarse)');
  let used = shared;
  let skipped = false;
  return {
    /** On a phone the menu and the scrolling go first: a scene holds still while the menu unfolds, and draws every other frame while the menu is open or folds, the page scrolls or the boat crosses. Ask this first in a frame, and leave that frame alone when it is true. `follows` is for a scene that itself moves with the scrolling. */
    waits(follows = false) {
      if (!coarse.matches || posing) return false;
      if (covered && morphing()) return true;
      skipped = (covered || morphing() || sailing || gliding() && !follows) && !skipped;
      return skipped;
    },
    scale(wide: number, tall: number) {
      used = shared;
      return min(devicePixelRatio, sqrt((coarse.matches ? min(handheld, most) : most) * used / max(1, wide * tall)));
    },
    feel(seconds: number) {
      if (coarse.matches && (covered || morphing() || sailing || gliding())) return;
      shared = judge(seconds);
      if (shared !== used) refit();
    },
  };
}
