export interface Spot { x: number; y: number }
export interface Gleam { from: Spot; to: Spot; reach: number; peak: number; born: number; life: number }

export const most = 3;
const cell = .075;
const life = [11, 16] as const;
const pause = [1, 2.6] as const;
const bright = 2;
const fading = .58;
const glide = .2;
const clearance = .16;

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** Shares the edges out by area, so every part of the clouds gets its turn before any repeats. */
export function createGleams(edges: Spot[], random = Math.random) {
  const between = ([low, high]: readonly [number, number]) => low + random() * (high - low);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const areas = [...Map.groupBy(edges, ({ x, y }) => `${Math.floor(x / cell)} ${Math.floor(y / cell)}`).values()];
  let waiting: Spot[][] = [];
  let gleams: Gleam[] = [];
  let next = 0;

  function draw(shown: (spot: Spot) => boolean) {
    const open = (area: Spot[]) => area.some(shown);
    if (!waiting.some(open)) waiting = [...areas];
    const free = waiting.filter(open).filter(area => gleams.every(({ from, to }) => Math.min(apart(area[0], from), apart(area[0], to)) > clearance));
    const area = pick(free);
    if (!area) return;
    waiting = waiting.filter(other => other !== area);
    const from = pick(area.filter(shown));
    const near = edges.filter(spot => shown(spot) && apart(spot, from) > glide * .5 && apart(spot, from) < glide);
    return { from, to: pick(near) ?? from };
  }

  return {
    advance(now: number, view: () => (spot: Spot) => boolean) {
      gleams = gleams.filter(({ born, life }) => now < born + life);
      const steady = gleams.filter(({ born, life }) => now < born + life * fading).length;
      if (now >= next && steady < bright && gleams.length < most) {
        const path = draw(view());
        if (path) gleams.push({ ...path, reach: between([.07, .11]), peak: between([.85, 1]), born: now, life: between(life) });
        next = now + between(pause);
      }
      return gleams;
    },
  };
}

export function glow({ from, to, reach, peak, born, life }: Gleam, now: number) {
  const age = Math.max(0, Math.min(1, (now - born) / life));
  const along = smooth(age);
  const lit = smooth(age / .26) * (1 - smooth((age - fading) / (1 - fading)));
  return [from.x + (to.x - from.x) * along, from.y + (to.y - from.y) * along, reach, peak * lit];
}
