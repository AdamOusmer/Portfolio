import type { Spring } from './motion';

const strongest = 2.2;

/** How the big paper boat takes what happens on the water around it. Distances are in lengths of the boat. */
export function createHull() {
  const sway: Spring = { value: 0, velocity: 0 };
  const heave: Spring = { value: 0, velocity: 0 };

  function push(sideways: number, down = 0) {
    sway.velocity = Math.max(-strongest, Math.min(strongest, sway.velocity + sideways));
    heave.velocity = Math.max(-1, Math.min(1, heave.velocity - down));
  }

  return {
    push,
    /** A boat or finger moves past at `speed`, in widths of the painting a second. */
    pass(speed: number, distance: number, seconds: number) {
      const near = Math.max(0, Math.min(1, (1 - distance) / .45));
      push(speed * near * seconds * 7, Math.abs(speed) * near * seconds * 2);
    },
    /** The rings of `rings.ts` push and lift the boat for as long as they pass under it. */
    ride({ side, lift }: { side: number; lift: number }, seconds: number) {
      push(side * seconds * 16, -lift * seconds * 9);
    },
    advance(seconds: number) {
      sway.velocity -= (9 * sway.value + 1.2 * sway.velocity) * seconds;
      sway.value += sway.velocity * seconds;
      heave.velocity -= (16 * heave.value + 2.2 * heave.velocity) * seconds;
      heave.value += heave.velocity * seconds;
    },
    lies: () => ({ x: sway.value * .03, y: heave.value * .07, roll: -sway.value * .22 }),
    /** How much the boat stirs the water around it, from 0 when it rests. */
    unrest: () => Math.min(1, Math.hypot(sway.value * 3, sway.velocity) * .6 + Math.hypot(heave.value * 4, heave.velocity) * .8),
  };
}
