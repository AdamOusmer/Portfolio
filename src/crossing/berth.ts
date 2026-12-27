/** How the boat crosses, as in Crossing.astro: control points of its easing, seconds, and the way of its middle in window widths. */
const crossing = { across: [.4, .55], along: [.15, .9], lasts: 2.4, from: -.22, way: 1.88 };
/** Window widths before its berth at which the boat stops pushing and only glides. */
const glides = .4;
const steps = 60;
/** Time constants of the glide after which nobody sees it move. */
const still = 6;

const bezier = ([first, second]: number[], part: number) => 3 * (1 - part) ** 2 * part * first + 3 * (1 - part) * part ** 2 * second + part ** 3;

/** Tells the seconds since a voyage set off, or null before that. It reads the animation only until it has started, because each look makes the browser work out the styles of the page. */
export function clock(voyage: Animation | undefined) {
  let begun: number | null = null;
  return () => {
    begun ??= voyage?.startTime as number | null ?? null;
    return begun === null ? null : (Number(document.timeline.currentTime) - begun) / 1000;
  };
}

/** The share of its way that a crossing boat has covered, `time` in seconds after it set off. */
export function sailed(time: number) {
  const goal = Math.min(1, Math.max(0, time / crossing.lasts));
  let [low, high] = [0, 1];
  for (let halving = 0; halving < 20; halving++) {
    const middle = (low + high) / 2;
    if (bezier(crossing.across, middle) < goal) low = middle;
    else high = middle;
  }
  return bezier(crossing.along, high);
}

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

/** Where the boat is on its way to the berth, in window widths. */
export function whereabouts(path: Step[], time: number) {
  const last = path[path.length - 1];
  if (time >= last.time) return last.x;
  const next = Math.max(1, path.findIndex(step => step.time > time));
  const [from, to] = [path[next - 1], path[next]];
  return from.x + (to.x - from.x) * (time - from.time) / (to.time - from.time);
}

/** Gets a boat of the page ready to sail in from the water at `sea` to where it lies. Both its images move together. */
export function prepareBerth(boat: HTMLElement, mirrored: HTMLElement, sea: number, draft: number) {
  const { left, top, width, height } = boat.getBoundingClientRect();
  const wide = innerWidth;
  const berth = (left + width / 2) / wide;
  const drop = sea - (top + height * (1 - draft));
  const path = approach(berth);
  const { time: lasts } = path[path.length - 1];
  const sunk = (x: number) => drop * (berth - x) / (berth - path[0].x);
  const frames = path.map(({ time, x }) => ({
    offset: time / lasts,
    translate: `${((x - berth) * wide).toFixed(2)}px ${sunk(x).toFixed(2)}px`,
  }));
  const voyages = [boat, mirrored].map(image => {
    const voyage = image.animate(frames, { duration: lasts * 1000, fill: 'backwards' });
    voyage.pause();
    return voyage;
  });
  const time = clock(voyages[0]);
  return {
    sail: () => voyages.forEach(voyage => voyage.play()),
    spot() {
      const x = whereabouts(path, time() ?? 0);
      return { x: x * wide, y: top + height * (1 - draft) + sunk(x) };
    },
  };
}
