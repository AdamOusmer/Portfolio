import { parts, plants, stemAt, vertexSize, type Mesh } from './flowers';

export type Point = [x: number, y: number, z: number];
export interface Stance { time: number; yaws: number[]; ajar: number }

const { sin, cos, atan2, hypot, max } = Math;
/** `foot` in view.glsl. */
const foot = [-92, 0, 85];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function turned([x, y, z]: Point, yaw: number): Point {
  return [cos(yaw) * x - sin(yaw) * z, y, sin(yaw) * x + cos(yaw) * z];
}

/** Height at which the stems come out of the cloud. */
const crest = 150;
const crests = plants.map(plant => stemAt(plant, crest));
/** Where each stem comes out of the cloud, from the middle of the flowers' picture, in shares of its width. */
export const emerging = (yaws: number[]) => crests.map(([x, y, z], id) => {
  const [px, pz] = plants[id].stand, [across, , near] = turned([x - px, y, z - pz], yaws[id]);
  return (across + px - foot[0]) / 1000 / (1 - (near + pz - foot[2]) / 1450);
});

/** The points along the lips, where grains come loose. */
export function createLips({ vertices }: Mesh, leads: number[]) {
  const lips: number[] = [];
  for (let i = 0; i < vertices.length; i += vertexSize) if (vertices[i + 11] < parts.stem && vertices[i + 10] < 1 && vertices[i + 9] > 110) lips.push(i);

  /** Follows `unfurl` in flower.glsl, so whatever sits on a petal moves with it. */
  function place(lip: number, { time, yaws, ajar }: Stance): Point {
    const i = lips[lip], [along, , part, id] = vertices.subarray(i + 9, i + 13);
    const { at, size, axis, supple, delay, stand } = plants[id], pivot = [stand[0], 0, stand[1]];
    const p = vertices.subarray(i, i + 3), n = vertices.subarray(i + 3, i + 6), lead = leads.slice(id * 4, id * 4 + 3);
    const clock = time - delay, height = dot(p, axis);
    let outward = axis.map((k, j) => p[j] - height * k);
    const radius = max(hypot(...outward), 1);
    outward = outward.map(x => x / radius);
    const loose = supple * (.4 + .6 * smooth(-.7, .5, dot(outward, lead)));
    const open = ((.1 * (.5 + .5 * sin(clock * .42)) + .02 * sin(.7 * clock - .7 * part)) * loose - .42 * (1 - ajar)) * smooth(40, 240, along);
    const wide = cos(open) * radius + sin(open) * height, tall = cos(open) * height - sin(open) * radius;
    const wave = loose * smooth(110, 270, along) * 7 * sin(2 * atan2(outward[2], outward[0]) - .8 * clock + 1.4 * part);
    const [x, y, z] = axis.map((k, j) => at[j] + size * (wide * outward[j] + tall * k + wave * n[j]) - pivot[j]);
    return turned([x, y, z], yaws[id]).map((c, j) => c + pivot[j] - foot[j]) as Point;
  }
  return { count: lips.length, place };
}
export type Lips = ReturnType<typeof createLips>;
