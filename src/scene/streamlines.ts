export interface Flow {
  width: number;
  height: number;
  /** RGBA bytes, top row first: direction in red and green, the owl in blue. */
  pixels: Uint8ClampedArray;
}

export const points = 32;
/** One header texel (width, laps per second, offset, span) followed by the path, whose third channel marks open sky. */
export const texels = points + 1;

const sizes = [
  { width: .028, span: .19, travel: .36, coverage: 2.6 },
  { width: .015, span: .15, travel: .32, coverage: 2 },
];
const skySizes = [
  { width: .022, span: .22, travel: .5, coverage: .9 },
  { width: .011, span: .18, travel: .42, coverage: .8 },
  { width: .005, span: .14, travel: .36, coverage: .4 },
];
const speed = .012;
const skySpeed = .011;
const skyline = .08;
const clearance = .02;
const edge = .4;

const fract = (value: number) => value - Math.floor(value);

function hash(x: number, y: number) {
  const [a, b, c] = [fract(x * .1031), fract(y * .1030), fract(x * .0973)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  return fract((a + b + 2 * d) * (c + d));
}

function noise(x: number, y: number) {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const [u, v] = [ease(x - column), ease(y - row)];
  const low = hash(column, row) * (1 - u) + hash(column + 1, row) * u;
  const high = hash(column, row + 1) * (1 - u) + hash(column + 1, row + 1) * u;
  return low * (1 - v) + high * v;
}

/** The direction the sky was brushed in. Matches `wind` in studio/sky/paint.js, so moving strokes follow the painted ones. */
function wind(x: number, y: number) {
  const angle = .34 + .6 * (noise(x * 2.6, y * 2.6) - .5);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Current = (x: number, y: number) => { x: number; y: number } | null;

/** Traces the paths that brush strips follow around the clouds. Distances are in painting heights, y up. */
export function streamlines({ width, height, pixels }: Flow, { sky = false } = {}) {
  const read = (x: number, y: number) => {
    const column = Math.floor(x * height);
    const row = Math.floor((1 - y) * height);
    if (column < 0 || row < 0 || column >= width || row >= height) return null;
    const i = (row * width + column) * 4;
    const across = pixels[i] / 127.5 - 1;
    const up = pixels[i + 1] / 127.5 - 1;
    const strength = Math.hypot(across, up);
    return strength < edge ? null : { x: across / strength, y: up / strength, owl: pixels[i + 2] > 127 };
  };

  function open(x: number, y: number) {
    const column = Math.floor(x * height);
    const row = Math.floor((1 - y) * height);
    if (y < skyline || column < 0 || row < 0 || column >= width || row >= height) return false;
    const i = (row * width + column) * 4;
    return Math.hypot(pixels[i] / 127.5 - 1, pixels[i + 1] / 127.5 - 1) < .1 && pixels[i + 2] < 60;
  }
  const breeze = (x: number, y: number) =>
    open(x, y) && open(x + clearance, y - clearance) && open(x - clearance, y + clearance) ? wind(x, y) : null;

  const cloud: number[] = [];
  const air: number[] = [];
  for (let row = 0; row < height; row += 2) {
    for (let column = 0; column < width; column += 2) {
      const x = (column + .5) / height;
      const y = 1 - (row + .5) / height;
      const here = read(x, y);
      if (here && !here.owl) cloud.push(x, y);
      if (sky && breeze(x, y)) air.push(x, y);
    }
  }

  function trace(read: Current, x: number, y: number, step: number, steps: number) {
    const path: number[] = [];
    let heading = read(x, y)!;
    for (let i = 0; i < steps; i++) {
      const here = read(x, y);
      if (!here) break;
      const dx = heading.x * .6 + here.x * .4;
      const dy = heading.y * .6 + here.y * .4;
      const length = Math.hypot(dx, dy) || 1;
      heading = { x: dx / length, y: dy / length };
      x += heading.x * step;
      y += heading.y * step;
      path.push(x, y);
    }
    return path;
  }

  const strips: number[] = [];
  function lay(size: typeof sizes[number], ground: number[], read: Current, speed: number, mark: number, next: () => number) {
    const area = ground.length / 2 * 4 / (height * height);
    const count = Math.round(area * size.coverage / (size.width * size.span));
    const step = size.travel / (points - 1);
    for (let i = 0; i < count; i++) {
      const pick = Math.floor(next() * ground.length / 2) * 2;
      const [x, y] = [ground[pick], ground[pick + 1]];
      const before = trace(read, x, y, -step, points >> 1);
      const path = [x, y, ...trace(read, x, y, step, (points >> 1) - 1)];
      for (let j = 0; j < before.length; j += 2) path.unshift(before[j], before[j + 1]);
      const found = path.length / 2;
      if (found < 8) continue;

      const length = (found - 1) * step;
      const span = size.span * (.7 + .6 * next()) * Math.min(1, length / size.travel + .2) / length;
      strips.push(size.width * (.65 + .7 * next()), speed * (.75 + .5 * next()) / (length * (1 + span)), next(), span);
      for (let j = 0; j < points; j++) {
        const place = j / (points - 1) * (found - 1);
        const k = Math.min(Math.floor(place), found - 2);
        const t = place - k;
        strips.push(
          path[k * 2] * (1 - t) + path[k * 2 + 2] * t,
          path[k * 2 + 1] * (1 - t) + path[k * 2 + 3] * t,
          mark, 0,
        );
      }
    }
  }
  const [gusts, turns] = [random(31), random(12)];
  for (const size of sky ? skySizes : []) lay(size, air, breeze, skySpeed, 1, gusts);
  for (const size of sizes) lay(size, cloud, read, speed, 0, turns);
  return { count: strips.length / 4 / texels, data: new Float32Array(strips) };
}
