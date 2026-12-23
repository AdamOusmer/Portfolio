import { stride } from './shapes';

const steps = 10;
/** The farthest that fold.vert throws a scrap: sideways, upwards, and from its own middle. */
const thrown = { across: 1.03, up: .6, scrap: .08 };
const lag = { spread: .35, high: .25, tall: 2.2, pace: 1.6 };
const { ceil, floor, hypot, max, min, sin, sqrt, PI } = Math;
const clamp = (value: number) => max(0, min(1, value));

/** Four numbers for each piece: its middle, then the distance to its farthest corner. */
export type Pieces = Float32Array;

export function measure(packed: Float32Array): Pieces {
  const pieces = new Float32Array(packed.length / stride / 3 * 4);
  for (let piece = 0; piece < pieces.length / 4; piece++) {
    const at = piece * 3 * stride;
    const far = max(...[0, 1, 2].map(corner => hypot(...packed.subarray(at + corner * stride, at + corner * stride + 3))));
    pieces.set([...packed.subarray(at + 3, at + 6), far], piece * 4);
  }
  return pieces;
}

export interface Reach { across: number; up: number; down: number }

/** How much room the paper needs at each step of a fold, seen from `away` in front of it and `eye` above the water. The first and last steps are at rest. */
export function reachOf(from: Pieces, to: Pieces, away: number, eye: number): Reach[] {
  const reaches = Array.from({ length: steps + 2 }, () => ({ across: 0, up: 0, down: 0 }));
  const part = (fold: number, late: number) => {
    const t = clamp(fold * lag.pace - late);
    return t * t * (3 - 2 * t);
  };
  reaches.forEach((reach, step) => {
    const rest = step === 0 || step > steps;
    for (let i = 0; i < from.length; i += 4) {
      const early = lag.high * clamp(from[i + 1] / lag.tall);
      const [a, b] = rest ? [Number(step > 0), Number(step > 0)] : [part((step - 1) / steps, early + lag.spread), part(step / steps, early)];
      const loose = rest ? 0 : a < .5 && b > .5 ? 1 : max(sin(a * PI), sin(b * PI));
      const mix = (axis: number, share: number) => from[i + axis] * (1 - share) + to[i + axis] * share;
      const size = max(from[i + 3], to[i + 3], rest ? 0 : thrown.scrap);
      const radius = max(hypot(mix(0, a), mix(2, a)), hypot(mix(0, b), mix(2, b))) + size + thrown.across * loose;
      const height = max(mix(1, a), mix(1, b)) + size + thrown.up * loose;
      reach.across = max(reach.across, radius / sqrt(away * away - radius * radius));
      reach.up = max(reach.up, (height - eye) / (away - radius));
      reach.down = max(reach.down, eye / (away - radius));
    }
  });
  return reaches;
}

export const stepOf = (folded: number) => folded <= 0 ? 0 : folded >= 1 ? steps + 1 : min(steps, ceil(folded * steps));

/** Shares of the screen between which the paper stands. */
export function roomFor({ across, up, down }: Reach, { x, zoom, waterline, bob }: { x: number; zoom: number; waterline: number; bob: number }, aspect: number) {
  return {
    left: x - across * zoom / aspect / 2,
    right: x + across * zoom / aspect / 2,
    bottom: waterline - down * zoom / 2,
    top: waterline + (up + max(0, bob) / 4) * zoom / 2,
  };
}

/** The room in whole pixels of a picture of the scene. */
export const inPixels = (room: ReturnType<typeof roomFor>, width: number, height: number) => ({
  width,
  height,
  left: max(0, floor(room.left * width) - 2),
  right: min(width, ceil(room.right * width) + 2),
  bottom: max(0, floor(room.bottom * height) - 2),
  top: min(height, ceil(room.top * height) + 2),
});
