type Vector = readonly number[];
interface Spathe { tip: number; length: number; throat: number; bend: number; curl: number; root: number; phase: number; point?: number }
interface Plant { at: Vector; /** Where it turns, seen from above: under the middle of its cup. */ stand: Vector; size: number; axis: Vector; bend: Vector; foot: Vector; spathes: Spathe[]; spadix: number; detail: [number, number]; supple: number; delay: number }

const { sin, cos, exp, sqrt, abs, min, max, hypot, PI } = Math;
const degree = PI / 180;
const add = (a: Vector, b: Vector, k = 1) => a.map((x, i) => x + k * b[i]);
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vector) => a.map(x => x / (sqrt(dot(a, a)) || 1));
const cross = (a: Vector, b: Vector) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (a: number, b: number, x: number) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bezier = (points: Vector[], t: number) => points[0].map((_, i) =>
  (1 - t) ** 3 * points[0][i] + 3 * (1 - t) ** 2 * t * points[1][i] + 3 * (1 - t) * t * t * points[2][i] + t ** 3 * points[3][i]);

/** The three flowers of Luzir's contact page: open, half open and a bud, each on a stem that ends under its own cup, so it can turn in place and the cloud always covers its foot. x right, y down, z towards the viewer. */
export const plants: Plant[] = [
  {
    at: [0, 0, 0], stand: [-92, 85], size: 1, axis: unit([-.36, -.72, .60]), bend: [34, 250, -10], foot: [-78, 437, 66],
    spathes: [
      { tip: 164, length: 336, throat: 15, bend: 64, curl: 1, root: 7.5, phase: 2.6 },
      { tip: 170, length: 254, throat: 9, bend: 48, curl: 1, root: 6.5, phase: 3.4 },
      { tip: 182, length: 212, throat: 4, bend: 34, curl: 1, root: 5.5, phase: 4.2 },
    ],
    spadix: 138, detail: [96, 40], supple: 1, delay: 0,
  },
  {
    at: [150, 22, -110], stand: [160, -52], size: .7, axis: unit([.20, -.76, .62]), bend: [140, 230, -58], foot: [148, 450, -50],
    spathes: [
      { tip: 28, length: 262, throat: 13, bend: 46, curl: .8, root: 7.5, phase: 1.2 },
      { tip: 18, length: 196, throat: 6, bend: 28, curl: .6, root: 6, phase: 2.2 },
    ],
    spadix: 112, detail: [72, 32], supple: .7, delay: 1.5,
  },
  {
    at: [-150, 66, -50], stand: [-172, -28], size: .74, axis: unit([-.26, -.93, .26]), bend: [-132, 260, -10], foot: [-150, 460, 10],
    spathes: [{ tip: 120, length: 200, throat: 9, bend: -34, curl: 0, point: .13, root: 7.5, phase: 2 }],
    spadix: 0, detail: [64, 32], supple: .25, delay: 2.4,
  },
];
/** The point of a plant's stem at a height, counted down from the open flower. */
export function stemAt({ at, axis, size, bend, foot }: Plant, height: number) {
  const stem = [at, add(at, axis, -120 * size), bend, foot];
  let [low, high] = [0, 1];
  for (let i = 0; i < 20; i++) { const middle = (low + high) / 2; if (bezier(stem, middle)[1] < height) low = middle; else high = middle; }
  return bezier(stem, low);
}
export const parts = { stem: 3, spadix: 4 };

const wrap = 1.16 * PI;
const opened = 250;
const pointed = (turn: number) => exp(.2 - sqrt(.04 + (turn / .32) ** 2));

function reach({ length, phase, point = .28 }: Spathe, turn: number) {
  const sweep = cos(turn * PI / (2 * wrap));
  return max(10, length * (.77 * sweep ** .62 + point * pointed(turn)) * (1 + .03 * sin(3 * turn + phase)));
}

/** From the throat to the lip: a tube, a cup, then an edge that rolls over. */
function meridian(shape: Spathe, turn: number, steps: number) {
  const length = reach(shape, turn), step = length / steps;
  const tip = pointed(turn), side = smooth(2.8, 1.2, abs(turn));
  const wave = shape.curl * side * (1 - tip) * 13 * sin(2.6 * turn + shape.phase);
  const roll = shape.curl * side * (1 - .8 * tip) * (32 - 14 * sin(turn));
  const points = [];
  let radius = shape.root, height = 0;
  for (let i = 0; i <= steps; i++) {
    const along = i * step;
    points.push({ radius, height, along, rest: length - along });
    const d = along + step / 2, swell = d / 22;
    const angle = degree * (shape.throat * smooth(0, 30, d) + 27 * swell ** 2 * exp(2 - 2 * swell)
      + (shape.bend + wave) * (max(0, d - 70) / (opened - 70)) ** 2 + roll * max(0, 1 - (length - d) / 80) ** 2);
    radius += step * sin(angle);
    height += step * cos(angle);
  }
  return points;
}

/** position, normal, direction of growth, (along, rest, part), plant */
export const vertexSize = 13;
export interface Mesh { vertices: Float32Array; indices: Uint32Array }

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function growMesh(): Mesh {
  const vertices: number[] = [], indices: number[] = [];

  plants.forEach((plant, id) => {
    const { axis, size, at, spathes, spadix, detail: [columns, rows] } = plant;
    const front = unit(add([0, 1, 0], axis, -axis[1])), side = cross(front, axis);
    const around = (radius: number, azimuth: number, height: number) => axis.map((k, i) => radius * (cos(azimuth) * side[i] + sin(azimuth) * front[i]) + height * k);
    const local = (p: Vector) => p.map((x, i) => (x - at[i]) / size);
    const stem = [[0, 0, 0], axis.map(k => -120 * k), local(plant.bend), local(plant.foot)];

    function sheet(columns: number, rows: number, part: number, point: (u: number, j: number) => { at: Vector; along: number; rest: number }) {
      const start = vertices.length / vertexSize;
      const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => point(i / columns, j)));
      for (let i = 0; i <= columns; i++) for (let j = 0; j <= rows; j++) {
        const { at, along, rest } = grid[i][j];
        const grow = unit(add(grid[i][min(rows, j + 1)].at, grid[i][max(0, j - 1)].at, -1));
        const across = add(grid[min(columns, i + 1)][j].at, grid[max(0, i - 1)][j].at, -1);
        vertices.push(...at, ...unit(cross(across, grow)), ...grow, along, rest, part, id);
        if (!i || !j) continue;
        const k = start + i * (rows + 1) + j, left = k - rows - 1;
        indices.push(left - 1, k - 1, k, left - 1, k, left);
      }
    }

    spathes.forEach((shape, part) => {
      const lines = new Map<number, ReturnType<typeof meridian>>();
      sheet(columns, rows, part, (u, j) => {
        const turn = wrap * (2 * u - 1);
        if (!lines.has(u)) lines.set(u, meridian(shape, turn, rows));
        const { radius, height, along, rest } = lines.get(u)![j];
        const lap = 1 + .04 * (turn / PI) * smooth(0, 40, along);
        const swirl = .22 * smooth(80, 320, along);
        return { at: around(radius * lap, shape.tip * degree + turn + swirl, height), along, rest: min(rest, (wrap - abs(turn)) * radius) };
      });
    });
    sheet(12, 60, parts.stem, (u, j) => {
      const t = j / 60, tangent = unit(add(bezier(stem, t + 1e-3), bezier(stem, t - 1e-3), -1));
      const x = unit(add(side, tangent, -dot(side, tangent))), y = cross(tangent, x), a = 2 * PI * u;
      const radius = 5.5 + 2 * (1 - smooth(0, .3, t)) + 2 * t;
      return { at: bezier(stem, t).map((c, i) => c + radius * (cos(a) * x[i] + sin(a) * y[i])), along: t, rest: 0 };
    });
    if (spadix) sheet(16, 24, parts.spadix, (u, j) => {
      const v = j / 24, radius = 9 * (1 - .25 * v) * smooth(-.04, .14, v) * sqrt(max(0, 1 - smooth(.86, 1, v) ** 2));
      return { at: around(radius, 2 * PI * u, 8 + spadix * v), along: v, rest: 0 };
    });
  });
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

/** Loose coats first, then finer ones, then the lips: strokes per unit of area, length and width. */
const coats = [
  { density: .008, length: 92, width: 38 },
  { density: .012, length: 72, width: 23 },
  { density: .012, length: 50, width: 13 },
  { density: .07, length: 96, width: 11, lip: 8 },
];
/** the vertex it lies on, then length (negative along a lip), width and three chances */
export const dabSize = vertexSize + 5;

/** Brush strokes fixed to the petals, so they turn with them. */
export function layDabs({ vertices, indices }: Mesh, next: () => number) {
  const corner = (k: number) => vertices.subarray(k * vertexSize, (k + 1) * vertexSize);
  const triangles = indices.length / 3;
  const dabs: number[] = [];
  for (const { density, length, width, lip } of coats) {
    const upTo = new Float64Array(triangles);
    let total = 0;
    for (let i = 0; i < triangles; i++) {
      const [a, b, c] = [0, 1, 2].map(k => corner(indices[i * 3 + k]));
      const { size } = plants[a[12]];
      const face = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      const petal = a[11] < parts.stem;
      const weight = lip ? Number(petal && min(a[9], b[9], c[9]) > 40 && min(a[10], b[10], c[10]) < lip) : petal ? 1 : 3;
      upTo[i] = total += hypot(...face) / 2 * size * size * weight;
    }
    for (let count = Math.round(total * density); count; count--) {
      const goal = next() * total;
      let [low, high] = [0, triangles - 1];
      while (low < high) { const middle = (low + high) >> 1; if (upTo[middle] < goal) low = middle + 1; else high = middle; }
      let [u, v] = [next(), next()];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const [a, b, c] = [0, 1, 2].map(k => corner(indices[low * 3 + k]));
      const spot = Array.from({ length: vertexSize }, (_, k) => k > 10 ? a[k] : a[k] + u * (b[k] - a[k]) + v * (c[k] - a[k]));
      if (lip) {
        const [first, second] = [b, c].map(p => add([p[0], p[1], p[2]], [a[0], a[1], a[2]], -1));
        spot.splice(6, 3, ...unit(first.map((x, k) => x * (c[10] - a[10]) - second[k] * (b[10] - a[10]))));
      }
      const thin = a[11] === parts.stem ? .30 : a[11] === parts.spadix ? .34 : 1;
      dabs.push(...spot, length * (.65 + .7 * next()) * (lip ? -1 : thin < 1 ? .9 : 1), width * (.75 + .5 * next()) * thin, next(), next(), next());
    }
  }
  return new Float32Array(dabs);
}
