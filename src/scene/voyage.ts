import { settle } from './motion';

/** Where the boat of a page lies, and its length, in shares of the painting's width and height. */
export interface Berth { x: number; depth: number; length: number }
export const sun = .667;
export const waterline = .3111;
const farthest = .004;
const away = 9;
const gap = .4;
const arrival = .6;
const arrived = 16;

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Where the paper boat floats, in shares of the painting measured from its bottom left corner. */
export function createVoyage(berth: Berth) {
  let mooredAt = Infinity;
  let sentAt = -Infinity;
  let shore = 0;
  const sailing = (time: number) => time - sentAt < away + gap + arrived;

  return {
    sailing,
    /** Takes over from the opening, which leaves the boat still and level at its berth. */
    moor(time: number) {
      mooredAt = time;
    },
    /** Sends the boat to the horizon. The next one comes in from `edge`, the left side of the visible water. */
    send(time: number, edge: number) {
      if (time < mooredAt || sailing(time)) return;
      sentAt = time;
      shore = edge;
    },
    at(time: number) {
      const since = time - sentAt;
      const loose = settle(time - mooredAt, .8);
      const bob = Math.sin(time * .8) * .6 + Math.sin(time * 1.25 + 1) * .4;
      let { x, depth } = berth;
      let opacity = time < mooredAt ? 0 : 1;
      if (since < away) {
        const t = ease(since / away);
        // Even speed over water looks slower with distance, so depth shrinks by ratio.
        depth = berth.depth * (farthest / berth.depth) ** t;
        x += (sun - berth.x) * (1 - depth / berth.depth);
        opacity = 1 - Math.max(0, (t - .85) / .15);
      } else if (sailing(time)) {
        const start = shore - berth.length * .35;
        x = start + (berth.x - start) * settle(since - away - gap, arrival);
      }
      const scale = depth / berth.depth;
      return {
        x,
        y: waterline - depth + bob * .005 * scale * loose,
        length: berth.length * scale,
        opacity,
        roll: (Math.sin(time * .6) * .035 + Math.sin(time * 1.02 + 2) * .014) * loose,
      };
    },
  };
}
