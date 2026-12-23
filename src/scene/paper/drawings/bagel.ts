import { gem, moved, pitched, posed, quad, rolled, shifted, turned, type Model, type Point, type Triangle } from '../folding';

const { sin, cos, PI } = Math;

export function bagel(): Model {
  const [around, across] = [18, 10];
  const at = (u: number, v: number): Point => {
    const [a, b] = [u / around * 2 * PI, v / across * 2 * PI];
    const wide = .6 + .4 * cos(b);
    return [wide * cos(a), wide * sin(a), .33 * sin(b)];
  };
  const mesh: Triangle[] = [];
  for (let u = 0; u < around; u++) for (let v = 0; v < across; v++) mesh.push(...quad(at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)));
  const seeds: Triangle[] = [];
  for (let seed = 0; seed < 46; seed++) {
    const [u, v] = [seed * 2.399 / (2 * PI) * around, (.1 + .26 * ((seed * .7548) % 1)) * across];
    const [x, y, z] = at(u, v);
    seeds.push(...shifted(rolled(moved(gem(1), p => [p[0] * .058, p[1] * .027, p[2] * .03]), seed * 1.7), x * 1.01, y * 1.01, z + .012));
  }
  return posed({ plain: seeds, gilt: mesh }, part => shifted(pitched(turned(part, .3), -.1), 0, .93));
}
