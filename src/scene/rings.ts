import { waterline } from './voyage';

/** A spot on the water: across in widths of the painting, and down from the horizon (0) to the near edge (1). */
export interface Spot { x: number; y: number }
/** `own` rings come back from the hull and leave it alone. `met` ones have reached it. */
interface Ring extends Spot { age: number; force: number; own: boolean; met: boolean }

export const most = 4;
const speed = .3;
const slant = 3.2;
const faintest = .02;

/** Lengths on the water, in heights of the painting. It is seen at a slant, so depth counts for more. */
const across = (from: number, to: number) => (from - to) * 16 / 9;
const away = (from: number, to: number) => (from - to) * waterline * slant;
const width = (age: number) => .045 + .02 * age;
const strength = ({ age, force }: Ring) => force * Math.exp(-age * .55) / Math.sqrt(1 + age * speed / .12);

/** Rings that spread from where something touches the water. `wash.glsl` draws them with the same numbers, so what floats moves when a ring is seen to reach it. */
export function createRings() {
  let rings: Ring[] = [];
  const packed = new Float32Array(most * 4);

  return {
    packed,
    drop({ x, y }: Spot, force = 1, own = false) {
      rings = [...rings, { x, y, age: 0, force, own, met: false }].slice(-most);
    },
    advance(seconds: number) {
      for (const ring of rings) ring.age += seconds;
      rings = rings.filter(ring => strength(ring) > faintest);
      packed.fill(0);
      rings.forEach((ring, index) => packed.set([ring.x, ring.y, ring.age, strength(ring)], index * 4));
    },
    /** What the rings do to a hull of `length`: a push to the side, a lift, and how hard a ring strikes that has just arrived. */
    reach(hull: Spot, length: number) {
      const felt = { side: 0, lift: 0, struck: 0 };
      for (const ring of rings) {
        if (ring.own) continue;
        const [x, z] = [across(ring.x, hull.x), away(ring.y, hull.y)];
        const gap = Math.hypot(Math.max(0, Math.abs(x) - length * .32), z) - ring.age * speed;
        const force = strength(ring) * Math.exp(-((gap / width(ring.age)) ** 2));
        felt.side -= force * x / (Math.hypot(x, z) + length * .08);
        felt.lift += force;
        if (ring.met || gap > 0) continue;
        ring.met = true;
        felt.struck = Math.max(felt.struck, strength(ring));
      }
      return felt;
    },
  };
}
