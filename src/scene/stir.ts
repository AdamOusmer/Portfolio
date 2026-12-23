import { onLeave } from '../crossing/lifetime';
import { opening } from '../opening/opening';
import { addLake, boat, hullGrip } from './boat';
import type { Ripples } from './ripples';

interface Spot { x: number; y: number }

/** What stirs a lake, one at a time: the boat of the loading page, a finger, or the small boat that follows the visitor. `onWater` turns a point in the window into a spot on the water. Call the result on every frame. A click sends out one ring, or goes to `drop`. */
export function createStir(onWater: (point: Spot) => Spot | null, signal: AbortSignal, drop?: (spot: Spot) => void) {
  let finger: Spot | null = null;
  let fallen: Spot | null = null;
  let stirredBy: 'hand' | 'boat' | null = null;
  const lift = () => { finger = null; };
  addLake(onWater, signal);
  onLeave(signal, () => { boat.wet = false; });

  addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
    if (pointerType !== 'mouse') finger = { x: clientX, y: clientY };
  }, { passive: true, signal });
  addEventListener('pointerup', ({ pointerType }) => { if (pointerType !== 'mouse') lift(); }, { signal });
  addEventListener('pointercancel', lift, { signal });
  document.documentElement.addEventListener('pointerleave', lift, { signal });
  addEventListener('pointerdown', ({ pointerType, clientX, clientY, target }) => {
    const mouse = pointerType === 'mouse';
    if (mouse ? stirredBy !== 'boat' : (target as Element).closest('a, button')) return;
    fallen = onWater(mouse ? boat : { x: clientX, y: clientY });
  }, { passive: true, signal });

  return (ripples: Ripples) => {
    const hand = opening.wake ?? finger;
    const spot = hand ? onWater(hand) : boat.afloat ? onWater(boat) : null;
    const by = !spot ? null : hand ? 'hand' : 'boat';
    if (by === 'boat') boat.wet = true;
    if (by !== stirredBy) ripples?.point(null);
    stirredBy = by;
    if (spot) ripples?.point(spot, by === 'boat' ? hullGrip : undefined);
    if (fallen) drop ? drop(fallen) : ripples?.drop(fallen);
    fallen = null;
  };
}
