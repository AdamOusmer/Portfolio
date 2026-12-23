const { sin, cos, min, max, round, PI } = Math;

const distance = 3.3;

/** The screen, and how much of it is above the water. */
export interface Room { wide: number; tall: number; air: number }
export interface Pose { x: number; bottom: number; width: number; depth: number; yaw: number }
export const slope = 1.6;

/** However many projects there are, no more than this many stand in the ring at once. */
const most = 5;
export const slots = (count: number) => min(count, most);
/** Radians between two projects. */
export const spacing = (count: number) => 2 * PI / slots(count);
/** With an even ring the front project stands to the left, so the one behind the flowers stays in view. */
const leaning = [0, -.5, -.5, 0, -.3, 0];
export const offset = (count: number) => leaning[slots(count)];

/** How many projects `index` is from the front, the short way around. The ring has turned by `at` projects, and never stops at an end. */
export const away = (index: number, at: number, count: number) => { const gap = index - at; return gap - count * round(gap / count); };
/** The turn that brings `index` to the front from `at`, the short way around. */
export const turnTo = (index: number, at: number, count: number) => index + count * round((at - index) / count);
export const facing = (at: number, count: number) => ((round(at) % count) + count) % count;

/** How far a project is out of the water: those that find no room in the ring change places behind the flowers. */
export function presence(gap: number, count: number) {
  if (count <= most) return 1;
  const t = max(0, min(1, (most / 2 - Math.abs(gap)) / .4));
  return t * t * (3 - 2 * t);
}

export const upright = ({ wide, tall }: Room) => wide < tall * .95;

/** Where a project stands on its way around: pixels from the middle and from the waterline. `depth` runs from -1, behind, to 1, in front. */
export function orbit(gap: number, count: number, room: Room): Pose {
  const { wide, air } = room;
  const angle = gap * spacing(count) + offset(count);
  const across = sin(angle), depth = cos(angle);
  const near = distance / (distance - depth);
  const width = upright(room) ? min(wide * .44, air * .74) : min(wide * .19, air * .5);
  const radius = upright(room) ? wide * .36 : min(wide * .36, air * 1.12);
  return { x: across * radius * near, bottom: air * (.17 - .125 * depth), width: width * near, depth, yaw: across * .5 };
}

/** Where a chosen project stands, with the flowers beside it or, on a tall screen, above it. */
export function forward(room: Room): Pose {
  const { wide, air } = room;
  const width = upright(room) ? min(wide * .86, air * .84) : min(wide * .56, (air - 84) * slope);
  return { x: upright(room) ? 0 : wide * .085, bottom: 0, width, depth: 1.2, yaw: 0 };
}

export function between(from: Pose, to: Pose, part: number): Pose {
  const mix = (a: number, b: number) => a + (b - a) * part;
  return { x: mix(from.x, to.x), bottom: mix(from.bottom, to.bottom), width: mix(from.width, to.width), depth: mix(from.depth, to.depth), yaw: mix(from.yaw, to.yaw) };
}

/** How the flowers stand: height of their picture, how much of it is under the ground, and how far they step aside for a chosen project. */
export function centre(rest: Room, open: Room, aside: number) {
  const { wide } = rest, stacked = upright(rest);
  const near = min(rest.air * 1.75, wide * (stacked ? 2.4 : 1.15)), away = min(open.air * 1.34, wide * (stacked ? 1.8 : 1.15));
  const tall = near + (away - near) * aside, buried = .245 - .015 * aside;
  if (stacked) return { x: 0, tall, buried };
  const { x, width } = forward(open);
  return { x: aside * max(-wide * .37, x - width / 2 - tall * .30), tall, buried };
}
