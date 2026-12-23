import { pitched, posed, quad, rolled, shifted, turned, type Model, type Point, type Triangle } from '../folding';

export function envelope(): Model {
  const [wide, high] = [1.12, .74];
  const corner = (x: number, y: number, z: number): Point => [x * wide, y * high, z];
  const back = quad(corner(-1, -1, -.22), corner(1, -1, -.22), corner(1, 1, -.22), corner(-1, 1, -.22));
  const sides = [-1, 1].map((side): Triangle => [corner(side, 1, .02), corner(side, -1, .02), [0, 0, -.2]]);
  const pocket: Triangle = [corner(-1, -1, .03), corner(1, -1, .03), [0, .1, .26]];
  const flap: Triangle = [corner(-1, 1, .03), corner(1, 1, .03), [0, -.14, .5]];
  return posed({ plain: [...back, ...sides, pocket], gilt: [flap] }, mesh => shifted(rolled(pitched(turned(mesh, .5), .12), .1), 0, 1.12));
}
