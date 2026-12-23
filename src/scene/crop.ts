/** The part of a painting that the window shows: where it starts and how wide it is, in shares of the painting. */
export type Crop = [from: number, part: number];

/** What the window shows of a painting wider than itself. */
export function cropOf(left: number, width: number, window: number): Crop {
  if (width <= window) return [0, 1];
  const from = Math.max(0, -left), to = Math.min(width, window - left);
  return to - from < 1 ? [0, 1] : [from / width, (to - from) / width];
}

/** Lays the canvas over only that part of its box, so that nothing is drawn beside the screen. */
export function cropTo(canvas: HTMLCanvasElement, box: Element): Crop {
  const { left, width } = box.getBoundingClientRect();
  const [from, part] = cropOf(left, width, document.documentElement.clientWidth);
  Object.assign(canvas.style, { left: `${from * 100}%`, right: 'auto', width: `${part * 100}%` });
  return [from, part];
}
