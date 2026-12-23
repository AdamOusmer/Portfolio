import { summit, type Mountain, type Point } from './mountain';

/** The canvas, in pixels. The view is composed for the part above `below`, which lies behind the browser's bar. */
export interface Room { wide: number; tall: number; below?: number }
export const seenOf = ({ tall, below = 0 }: Room) => tall - below;
/** Where the visitor stands: how far round the mountain, how far to the left of the spot they look at, how far out and how high that spot is, how far they are from it, and where it and the horizon sit on the screen, from the bottom left corner. */
export interface Stance { yaw: number; aside: number; out: number; y: number; away: number; across: number; up: number; horizon: number }

/** Focal length, in heights of the screen. */
export const focal = 2.1;
const lowest = .12;
const { PI, sin, cos, min, max, round, hypot } = Math;
export const upright = ({ wide, tall }: Room) => wide < tall * .95;

function whole(room: Room): Stance {
  const { wide } = room, tall = seenOf(room);
  if (upright(room)) return { yaw: 0, aside: PI * .4, out: 0, y: 0, away: max(focal * summit / .5, focal * 19.2 * tall / wide), across: .5, up: .23, horizon: .275 };
  return { yaw: 0, aside: PI * .4, out: 0, y: 0, away: max(focal * summit / .70, focal * 17 / .74 * tall / wide), across: .585, up: .2, horizon: .238 };
}

/** 0 is the whole mountain, then comes each stop, then the whole mountain again, beside the tools. The view goes round with the way. */
export function stanceAt(chapter: number, room: Room, { count, asides, placeOf, turnOf }: Mountain): Stance {
  const tall = upright(room);
  if (chapter <= 0) return { ...whole(room), yaw: -2 * PI };
  if (chapter > count) {
    const far = whole(room), yaw = 2 * PI * round((turnOf(count - 1) - asides[count - 1]) / (2 * PI));
    return tall ? { ...far, yaw } : { ...far, yaw, away: far.away * 1.14, across: .70 };
  }
  const [x, y, z] = placeOf(chapter - 1), aside = asides[chapter - 1], at = { yaw: turnOf(chapter - 1) - aside, aside, out: hypot(x, z), y: y + .5 };
  if (tall) {
    const short = max(0, min(1, (800 - seenOf(room)) / 130));
    return { ...at, away: 11 + 1.5 * short, across: .5, up: .74 + .05 * short, horizon: .40 };
  }
  return { ...at, away: 9, across: .44, up: .50, horizon: .20 - .084 * chapter / count };
}

/** Steps back from the rock while the view goes round it, from 0 at rest to 1 in full turn. */
export function stepBack(stance: Stance, breath: number): Stance {
  return { ...stance, away: stance.away * (1 + .42 * breath) };
}

export interface Camera { eye: Point; yaw: number; lens: [number, number, number, number] }

/** The horizon stays level: the lens shifts instead of tilting. */
export function cameraOf({ yaw, aside, out, y, away, across, up, horizon }: Stance, room: Room): Camera {
  const { wide, tall } = room, open = seenOf(room);
  const height = max(lowest, y - (up - horizon) * away / focal), turn = yaw + aside;
  return {
    eye: [sin(turn) * out + sin(yaw) * away, height, cos(turn) * out + cos(yaw) * away], yaw,
    lens: [2 * focal * open / wide, 2 * focal * open / tall, across * 2 - 1, (1 - (1 - up + (y - height) * focal / away) * open / tall) * 2 - 1],
  };
}

/** A spot on the mountain, in shares of the screen from its bottom left corner, and its distance. */
export function seen([x, y, z]: Point, { eye, yaw, lens }: Camera) {
  const [a, b, c] = [x - eye[0], y - eye[1], z - eye[2]], [s, k] = [sin(yaw), cos(yaw)];
  const away = -(s * a + k * c);
  return { across: ((k * a - s * c) * lens[0] / away + lens[2] + 1) / 2, up: (b * lens[1] / away + lens[3] + 1) / 2, away };
}
