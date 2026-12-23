import { lathe, posed, tube, turned, type Model, type Point } from '../folding';

const { sin, cos, PI } = Math;

export function trophy(): Model {
  const cup = lathe([[0, .72], [.12, .74], [.34, .92], [.5, 1.22], [.55, 1.6], [.58, 1.78], [.52, 1.78], [.44, 1.26], [0, 1]], 10);
  const stem = lathe([[.1, .74], [.07, .6], [.13, .5], [.07, .42], [.26, .3], [.34, .26]], 10);
  const base = lathe([[.42, 0], [.42, .24], [.36, .28], [0, .28]], 4);
  const handles = [-1, 1].flatMap(side => tube(Array.from({ length: 9 }, (_, step): Point => {
    const angle = -PI * .42 + step / 8 * PI * .98;
    return [side * (.5 + .34 * cos(angle)), 1.36 + .29 * sin(angle), 0];
  }), .045, 5));
  return posed({ plain: base, gilt: [...cup, ...stem, ...handles] }, mesh => turned(mesh, .38));
}
