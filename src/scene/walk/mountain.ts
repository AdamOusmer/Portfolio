import { once } from '../once';

export type Point = [x: number, y: number, z: number];

const { sin, cos, abs, min, max, hypot, sqrt, floor, round, atan2, PI } = Math;
const mix = (a: number, b: number, part: number) => a + (b - a) * part;
const ease = (from: number, to: number, x: number) => { const t = max(0, min(1, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = ([x, y, z]: Point): Point => { const long = hypot(x, y, z) || 1; return [x / long, y / long, z / long]; };

export const summit = 10;
const foot = 8.4;

function hash(x: number, y: number) {
  const n = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - floor(n);
}
function noise(x: number, y: number) {
  const [i, j] = [floor(x), floor(y)], [u, v] = [x - i, y - j].map(f => f * f * (3 - 2 * f));
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const crease = (value: number) => 1 - abs(2 * value - 1);

/** Turns the rock so that ridges, not hollows, lie under the stops on both sides. */
const quarter = 5.8;
/** The bare rock: steep at the top, spread at the foot, with ridges running down from the summit. x right, y up, z towards the viewer. */
export function rock(east: number, south: number) {
  const [x, z] = [east * cos(quarter) - south * sin(quarter), east * sin(quarter) + south * cos(quarter)];
  const far = hypot(x, z), [a, b] = far ? [x / far, z / far] : [0, 1];
  const reach = foot * (.90 + .24 * noise(a * 1.7 + 4, b * 1.7 + 9) + (a < 0 ? -.10 * a : 0));
  const away = far / reach;
  if (away >= 1) return (1 - away) * 5;
  const bulk = summit * (.9 * (1 - away) ** 1.75 + .1 * (1 - away));
  const wander = .55 * noise(x * .34 + 3, z * .34) + .2 * noise(x * .9, z * .9 + 5);
  const ribs = crease(noise(a * 2.3 + wander + 11, b * 2.3 - wander + 2)) - .5;
  const spurs = crease(noise(a * 5.2 + wander * 1.4 + 31, b * 5.2 - wander + 12)) - .5;
  const cracks = crease(noise(x * .8 + 20, z * .8 + 7)) - .5;
  const middle = away ** .7 * (1 - away) * 2.6;
  const tip = .7 * max(0, 1 - far / 1.1);
  return max(.02, tip + bulk + middle * (3.5 * ribs + 1.5 * spurs + .5 * cracks));
}

/** Samples of the way for each half turn. */
const fine = 90;
/** Half turns before the first stop, and after the last one. */
const lead = .6, rest = 1.7;
const low = .5, high = 8.7;
/** How far the stops are moved from the sides towards the front, so that all of them show from there. */
const forward = .36;
const asideRange = { from: PI * .47, to: PI * .25, step: PI * .02 };
const narrow = .20;
/** Each stop is a ledge that stands out from the rock, so that nothing on it is cut off: how far out, how wide, how much of the way it takes, and how gently it falls off. */
const ledge = { out: .42, wide: .62, flat: .3, reach: 1.6, fall: 1.05 };
/** How gently the way itself falls off. */
const brink = .40;
/** How deep the way is cut between two stops, where it lies on the slope. */
const shallow = .45;

const columns = 200, rows = 200;
const span = { left: -9.6, right: 9.6, back: -9.6, front: 9.6 };
/** position, normal */
export const vertexSize = 6;
export interface Mesh { vertices: Float32Array; indices: Uint32Array }

/** Loose coats first, then finer ones: strokes per unit of area, their length and width. */
const coats = [
  { density: 3.6, length: 1.7, width: .60 },
  { density: 8, length: 1.15, width: .32 },
  { density: 23, length: .70, width: .16 },
];
/** Strokes for each part of the way, painted along it. */
const trail = { each: 4, length: .62, width: .10, spill: .045 };
/** position, normal, direction of the stroke, how far along the way or -1 beside it, length, width, three chances */
export const dabSize = 15;
/** Strokes around the mountain, sorted by where they stand, so that a turn only has to draw the ones that could be facing out. */
export const sectorCount = 16;
const sectorOf = (x: number, z: number) => ((floor((atan2(x, z) / (2 * PI) + .5) * sectorCount) % sectorCount) + sectorCount) % sectorCount;
export interface Strokes { data: Float32Array; sectors: number[] }

export type Mountain = ReturnType<typeof createMountain>;

/** A mountain with one way winding up around it, always the same way round. Each stop is half a turn after the one before, so from the front they stand left and right in turn. */
export function createMountain(count: number) {
  /** Height of the papers at the stops. They shrink when more than six stops share the rock, so that none touches the way above it. */
  const paper = .5 * min(1, 6 / count) ** 1.3;
  const halves = lead + count - 1 + rest, samples = round(halves * fine);
  const turnAt = (along: number) => { const half = along * halves - lead; return PI * (half - .5) + forward * cos(PI * half); };

  let far = 0;
  const route: Point[] = Array.from({ length: samples + 1 }, (_, index) => {
    const along = index / samples, turn = turnAt(along), y = mix(low, high, along ** .94);
    const under = (reach: number) => rock(sin(turn) * reach, cos(turn) * reach) > y;
    for (far = max(0, far - .4); far && !under(far);) far = max(0, far - .1);
    while (far < foot * 1.2 && under(far)) far += .02;
    return [sin(turn) * far, y, cos(turn) * far];
  });
  for (let pass = 0; pass < 16; pass++) for (let i = 1; i < samples; i++) for (const axis of [0, 2]) route[i][axis] = (route[i - 1][axis] + 2 * route[i][axis] + route[i + 1][axis]) / 4;

  /** Where the stops are along the way. */
  const stops = Array.from({ length: count }, (_, stop) => (lead + stop) / halves);
  /** 1 on a ledge, 0 on the open way. */
  const ledges = route.map(([x, , z]) => max(...stops.map(stop => {
    const [a, , b] = route[round(stop * samples)];
    return 1 - ease(ledge.flat, ledge.reach, hypot(x - a, z - b));
  })));
  route.forEach((spot, index) => {
    const out = 1 + ledge.out * ledges[index] / hypot(spot[0], spot[2]);
    [spot[0], spot[2]] = [spot[0] * out, spot[2] * out];
  });
  const placeOf = (stop: number): Point => route[round(stops[stop] * samples)];
  /** How far round the mountain a stop is, from the front. It keeps growing with every turn. */
  const turnOf = (stop: number) => turnAt(stops[stop]);
  const wide = ledges.map(part => mix(narrow, ledge.wide, part));
  const firm = ledges.map(part => mix(shallow, 1, part));
  const falls = ledges.map(part => mix(brink, ledge.fall, part));

  /** The parts of the way that pass near each square of the map, so that a spot is only compared with those. */
  const near = new Map<string, number[]>();
  for (let i = 0; i <= samples; i += 2) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
    const square = `${floor(route[i][0]) + a} ${floor(route[i][2]) + b}`;
    near.set(square, [...near.get(square) ?? [], i]);
  }
  /** The ground with the way cut into it. */
  function ground(x: number, z: number) {
    const bare = rock(x, z);
    let [nearest, best] = [Infinity, 0];
    for (const i of near.get(`${floor(x)} ${floor(z)}`) ?? []) {
      const [a, y, b] = route[i], [p, q, r] = [a - x, b - z, (y - bare) * .3], far = sqrt(p * p + q * q + r * r) - wide[i];
      if (far < nearest) [nearest, best] = [far, i];
    }
    return mix(bare, route[best][1], firm[best] * (1 - ease(0, falls[best], nearest)));
  }

  function growMesh(): Mesh {
    const spots = Array.from({ length: (columns + 1) * (rows + 1) }, (_, k) => {
      const [i, j] = [k % (columns + 1), floor(k / (columns + 1))];
      const x = mix(span.left, span.right, i / columns), z = mix(span.back, span.front, j / rows);
      return { x, y: ground(x, z), z };
    });
    const at = (i: number, j: number) => spots[max(0, min(rows, j)) * (columns + 1) + max(0, min(columns, i))];
    const vertices = new Float32Array(spots.length * vertexSize), indices: number[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
      const k = j * (columns + 1) + i, { x, y, z } = spots[k];
      const [l, r, b, f] = [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)];
      const normal = unit(cross([f.x - b.x, f.y - b.y, f.z - b.z], [r.x - l.x, r.y - l.y, r.z - l.z]));
      vertices.set([x, y, z, ...normal], k * vertexSize);
      if (!i || !j) continue;
      const [p, q] = [k - 1, k - columns - 1];
      if (max(spots[k].y, spots[p].y, spots[q].y, spots[q - 1].y) < -.3) continue;
      indices.push(q - 1, p, k, q - 1, k, q);
    }
    return { vertices, indices: new Uint32Array(indices) };
  }

  /** Brush strokes fixed to the ground: they run down the slopes, then along the way. `broader` strokes are for a mountain that is shown small. */
  function layDabs({ vertices, indices }: Mesh, next: () => number, broader = 1): Strokes {
    const dabs: number[] = [];
    const corner = (k: number) => vertices.subarray(k * vertexSize, (k + 1) * vertexSize);
    const faces = Array.from({ length: indices.length / 3 }, (_, i) => [0, 1, 2].map(k => corner(indices[i * 3 + k])));
    const areas = faces.map(([a, b, c]) => hypot(...cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) / 2);
    const chances = () => [next(), next(), next()];
    for (const { density, length, width } of coats) faces.forEach(([a, b, c], index) => {
      if (a[1] < -.2) return;
      for (let count = floor(areas[index] * density / broader ** 2 + next()); count > 0; count--) {
        let [u, v] = [next(), next()];
        if (u + v > 1) [u, v] = [1 - u, 1 - v];
        const [x, y, z, ...slope] = Array.from({ length: 6 }, (_, k) => a[k] + u * (b[k] - a[k]) + v * (c[k] - a[k]));
        const normal = unit(slope as Point);
        const down = unit([normal[0] * normal[1], normal[1] ** 2 - 1, normal[2] * normal[1]]);
        dabs.push(x, y, z, ...normal, ...down, -1, broader * length * (.6 + .8 * next()), broader * width * (.7 + .6 * next()), ...chances());
      }
    });
    for (let i = 1; i < samples; i++) for (let count = 0; count < trail.each; count++) {
      const [x, y, z] = route[i], outward = unit([x, 0, z]);
      const ahead = unit([0, 1, 2].map(axis => route[i + 1][axis] - route[i - 1][axis]) as Point);
      const [spill, thin] = [(next() - .5) * 2 * trail.spill, 1 - .45 * i / samples];
      dabs.push(x + outward[0] * .06, y + spill, z + outward[2] * .06, ...unit([outward[0], .6, outward[2]]), ...ahead, i / samples, trail.length * (.7 + .6 * next()), broader * trail.width * thin * (.7 + .6 * next()), ...chances());
    }
    const records = dabs.length / dabSize;
    const bucket = new Uint8Array(records), counts = new Array(sectorCount).fill(0);
    for (let r = 0; r < records; r++) counts[bucket[r] = sectorOf(dabs[r * dabSize], dabs[r * dabSize + 2])]++;
    const sectors = [0];
    for (const count of counts) sectors.push(sectors[sectors.length - 1] + count);
    const cursor = sectors.slice(0, sectorCount), data = new Float32Array(dabs.length);
    for (let r = 0; r < records; r++) {
      const at = cursor[bucket[r]]++;
      for (let k = 0; k < dabSize; k++) data[at * dabSize + k] = dabs[r * dabSize + k];
    }
    return { data, sectors };
  }

  /** How far to the left of a stop to stand, to see it on the edge of the mountain with nothing in front of it. */
  const asides = stops.map((_, stop) => {
    const [x, y, z] = placeOf(stop), turn = turnOf(stop), { from, to, step } = asideRange;
    for (let aside = from; aside > to; aside -= step) {
      const yaw = turn - aside, [across, along] = [[cos(yaw), -sin(yaw)], [sin(yaw), cos(yaw)]];
      const clear = [-.45, 0, .45].every(side => [.15, .6].every(up => {
        for (let far = .5; far < 6; far += .1) if (ground(x + across[0] * side + along[0] * far, z + across[1] * side + along[1] * far) > y + up - far * .1) return false;
        return true;
      }));
      if (clear) return aside;
    }
    return to;
  });

  /** Grows the mesh and lays its strokes away from this thread, so that arriving never blocks it. */
  const grow = once((detail: number) => new Promise<{ mesh: Mesh; strokes: Strokes }>((resolve, reject) => {
    const worker = new Worker(new URL('./grow.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', ({ data }) => resolve(data));
    worker.addEventListener('error', reject);
    worker.postMessage({ count, detail });
  }));

  return { count, paper, route, stops, asides, placeOf, turnOf, ground, growMesh, layDabs, grow };
}

export const mountainOf = once(createMountain);

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
