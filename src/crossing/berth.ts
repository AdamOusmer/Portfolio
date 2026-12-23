/** How the boat crosses, as in Crossing.astro: control points of its easing, seconds, and the way of its middle in window widths. */
const crossing = { across: [.4, .55], along: [.15, .9], lasts: 2.4, from: -.22, way: 1.88 };
/** Window widths before its berth at which the boat stops pushing and only glides. */
const glides = .4;
const steps = 60;
/** Time constants of the glide after which nobody sees it move. */
const still = 6;

const bezier = ([first, second]: number[], part: number) => 3 * (1 - part) ** 2 * part * first + 3 * (1 - part) * part ** 2 * second + part ** 3;

export interface Step { time: number; x: number }

/** The boat's way to a berth at `berth`, in seconds and window widths: it sails as everywhere, then the water slows it down. */
export function approach(berth: number): Step[] {
  const path: Step[] = [];
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    const next = { time: bezier(crossing.across, part) * crossing.lasts, x: crossing.from + bezier(crossing.along, part) * crossing.way };
    if (path.length > 1 && next.x > berth - glides) break;
    path.push(next);
  }
  const [before, last] = path.slice(-2);
  const left = berth - last.x;
  const end = Math.exp(-still);
  const slows = left * (last.time - before.time) / (last.x - before.x);
  for (let step = 1; step <= steps; step++) {
    const time = still * step / steps;
    path.push({ time: last.time + time * slows, x: berth - left * (Math.exp(-time) - end) / (1 - end) });
  }
  return path;
}

/** Gets a boat of the page ready to sail in from the water at `sea` to where it lies. Both its images move together. */
export function prepareBerth(boat: HTMLElement, mirrored: HTMLElement, sea: number, draft: number) {
  const { left, top, width, height } = boat.getBoundingClientRect();
  const berth = (left + width / 2) / innerWidth;
  const drop = sea - (top + height * (1 - draft));
  const path = approach(berth);
  const { time: lasts } = path[path.length - 1];
  const frames = path.map(({ time, x }) => ({
    offset: time / lasts,
    translate: `${((x - berth) * innerWidth).toFixed(2)}px ${(drop * (berth - x) / (berth - path[0].x)).toFixed(2)}px`,
  }));
  const voyages = [boat, mirrored].map(image => {
    const voyage = image.animate(frames, { duration: lasts * 1000, fill: 'backwards' });
    voyage.pause();
    return voyage;
  });
  return () => voyages.forEach(voyage => voyage.play());
}
