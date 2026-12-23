import { onLeave } from '../crossing/lifetime';

/** The small boat that follows the visitor, in window pixels. Water it floats on sets `wet` every frame. */
export const boat = { afloat: false, wet: false, x: 0, y: 0 };

type Holds = (point: { x: number; y: number }) => unknown;
/** Tells whether a point in the window is on a lake. Each lake adds its own. */
export const lakes = new Set<Holds>();
export function addLake(holds: Holds, signal: AbortSignal) {
  lakes.add(holds);
  onLeave(signal, () => lakes.delete(holds));
}

/** How tightly ripples hold to the hull, so they start under it and not behind it. */
export const hullGrip = 90;
