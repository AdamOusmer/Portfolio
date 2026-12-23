import { createRings } from './rings';
import { createRipples } from './ripples';
import { createStir } from './stir';
import { waterline } from './voyage';

/** Lets the small boat, a finger or a click stir a painted lake that fills `box`. Call the result on every frame: it returns the rings to draw. */
export function createWash(gl: WebGL2RenderingContext, box: HTMLElement, unit: number, signal: AbortSignal) {
  const ripples = createRipples(gl, unit);
  if (!ripples) return null;
  const rings = createRings();
  const stir = createStir(({ x, y }) => {
    const shown = box.getBoundingClientRect();
    const height = 1 - (y - shown.top) / shown.height;
    return height < waterline && height > 0 ? { x: (x - shown.left) / shown.width, y: (waterline - height) / waterline } : null;
  }, signal, rings.drop);
  return (seconds: number) => {
    stir(ripples);
    ripples.advance(seconds, box.clientWidth / (box.clientHeight * waterline));
    rings.advance(seconds);
    return rings.packed;
  };
}
