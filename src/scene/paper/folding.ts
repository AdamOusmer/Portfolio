export type Point = [x: number, y: number, z: number];
export type Triangle = [Point, Point, Point];
/** Plain paper, and the parts folded from champagne paper. */
export interface Model { plain: Triangle[]; gilt?: Triangle[] }

const { sin, cos, PI, hypot, max } = Math;

export const quad = (a: Point, b: Point, c: Point, d: Point): Triangle[] => [[a, b, c], [a, c, d]];
export const mix = (a: Point, b: Point, part: number): Point => [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part];
export const moved = (mesh: Triangle[], change: (point: Point) => Point) => mesh.map(triangle => triangle.map(change) as Triangle);

export const shifted = (mesh: Triangle[], x: number, y: number, z = 0) => moved(mesh, p => [p[0] + x, p[1] + y, p[2] + z]);
export const pitched = (mesh: Triangle[], angle: number) => moved(mesh, ([x, y, z]) => [x, y * cos(angle) - z * sin(angle), y * sin(angle) + z * cos(angle)]);
export const turned = (mesh: Triangle[], angle: number) => moved(mesh, ([x, y, z]) => [x * cos(angle) + z * sin(angle), y, z * cos(angle) - x * sin(angle)]);
export const posed = ({ plain, gilt = [] }: Model, pose: (mesh: Triangle[]) => Triangle[]): Model => ({ plain: pose(plain), gilt: pose(gilt) });
export const rolled = (mesh: Triangle[], angle: number) => moved(mesh, ([x, y, z]) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z]);

export function lathe(profile: [radius: number, height: number][], sides: number) {
  const ring = ([radius, height]: [number, number], side: number): Point => [radius * cos(side / sides * 2 * PI), height, radius * sin(side / sides * 2 * PI)];
  const mesh: Triangle[] = [];
  for (let level = 1; level < profile.length; level++) {
    for (let side = 0; side < sides; side++) {
      const [low, high] = [profile[level - 1], profile[level]];
      if (high[0] === 0) mesh.push([ring(low, side), ring(high, side), ring(low, side + 1)]);
      else if (low[0] === 0) mesh.push([ring(low, side), ring(high, side), ring(high, side + 1)]);
      else mesh.push(...quad(ring(low, side), ring(high, side), ring(high, side + 1), ring(low, side + 1)));
    }
  }
  return mesh;
}

export function tube(spine: Point[], radius: number, sides: number) {
  const rings = spine.map((at, index) => {
    const [from, to] = [spine[max(0, index - 1)], spine[Math.min(spine.length - 1, index + 1)]];
    const length = hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length, (to[2] - from[2]) / length];
    const flat = hypot(along[0], along[1]) || 1;
    const across: Point = [-along[1] / flat, along[0] / flat, 0];
    const over: Point = [
      along[1] * across[2] - along[2] * across[1],
      along[2] * across[0] - along[0] * across[2],
      along[0] * across[1] - along[1] * across[0],
    ];
    return Array.from({ length: sides }, (_, side): Point => {
      const [c, s] = [cos(side / sides * 2 * PI) * radius, sin(side / sides * 2 * PI) * radius];
      return [at[0] + across[0] * c + over[0] * s, at[1] + across[1] * c + over[1] * s, at[2] + across[2] * c + over[2] * s];
    });
  });
  return rings.slice(1).flatMap((ring, index) => ring.flatMap((_, side) =>
    quad(rings[index][side], ring[side], ring[(side + 1) % sides], rings[index][(side + 1) % sides])));
}

export function gem(radius: number): Triangle[] {
  const g = (1 + Math.sqrt(5)) / 2;
  const size = radius / hypot(1, g);
  const corners = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as Point[])
    .map(([x, y, z]): Point => [x * size, y * size, z * size]);
  return [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
    .map(([a, b, c]) => [corners[a], corners[b], corners[c]]);
}
