import { bagel } from './drawings/bagel';
import { cap } from './drawings/cap';
import { envelope } from './drawings/envelope';
import { lock } from './drawings/lock';
import { network } from './drawings/network';
import { rocket } from './drawings/rocket';
import { trophy } from './drawings/trophy';
import { mix, type Model, type Point, type Triangle } from './folding';

export type { Triangle };

const { hypot } = Math;

/** Every paper drawing, by the name that `shape` uses in `cv.ts` and in the steps of the path. */
export const shapes = { network, rocket, bagel, envelope, trophy, lock, cap };
export type Shape = keyof typeof shapes;

const area = ([a, b, c]: Triangle) => {
  const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
};
const distance = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function halved([a, b, c]: Triangle): [Triangle, Triangle] {
  const [ab, bc, ca] = [distance(a, b), distance(b, c), distance(c, a)];
  if (ab >= bc && ab >= ca) return [[a, mix(a, b, .5), c], [mix(a, b, .5), b, c]];
  if (bc >= ca) return [[a, b, mix(b, c, .5)], [a, mix(b, c, .5), c]];
  return [[a, b, mix(c, a, .5)], [mix(c, a, .5), b, c]];
}

interface Piece { triangle: Triangle; tint: number }

/** Cuts a shape into an exact number of pieces, so that every shape can fold into any other. */
export function cut({ plain, gilt = [] }: Model, pieces: number): Piece[] {
  const mesh = [...plain, ...gilt];
  if (mesh.length > pieces) throw new Error(`A shape has ${mesh.length} triangles, more than ${pieces}`);
  const parts = mesh.map((triangle, facet) => ({ triangle, tint: (facet * .618034) % .9 + (facet < plain.length ? 0 : 1), size: area(triangle) }));
  while (parts.length < pieces) {
    let widest = 0;
    for (let index = 1; index < parts.length; index++) if (parts[index].size > parts[widest].size) widest = index;
    const { triangle, tint, size } = parts[widest];
    const [first, second] = halved(triangle);
    parts[widest] = { triangle: first, tint, size: size / 2 };
    parts.push({ triangle: second, tint, size: size / 2 });
  }
  const order = ({ triangle: [a, b, c] }: Piece) =>
    Math.floor((a[1] + b[1] + c[1]) * 1.6) * 10 + Math.atan2(a[0] + b[0] + c[0], a[2] + b[2] + c[2]);
  return parts.sort((one, other) => order(one) - order(other));
}

export const stride = 7;

/** Per corner: its offset from the middle of its triangle, that middle and its tint (1 or more for champagne paper). */
export function pack(parts: Piece[]) {
  const packed = new Float32Array(parts.length * 3 * stride);
  let at = 0;
  for (const { triangle, tint } of parts) {
    const middle = [0, 1, 2].map(axis => (triangle[0][axis] + triangle[1][axis] + triangle[2][axis]) / 3);
    for (const corner of triangle) {
      packed.set([corner[0] - middle[0], corner[1] - middle[1], corner[2] - middle[2], ...middle, tint], at);
      at += stride;
    }
  }
  return packed;
}
