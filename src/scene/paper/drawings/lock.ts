import { gem, lathe, moved, posed, rolled, shifted, tube, turned, type Model, type Point } from '../folding';

const { sin, cos, PI } = Math;

export function lock(): Model {
  const block = turned(lathe([[0, 0], [.72, 0], [.8, .1], [.8, .98], [.72, 1.08], [0, 1.08]], 4), PI / 4);
  const body = moved(block, ([x, y, z]) => [x, y, z * .5]);
  const spine: Point[] = [[-.34, 1.02, 0], ...Array.from({ length: 11 }, (_, step): Point => [-.34 * cos(step / 10 * PI), 1.42 + .36 * sin(step / 10 * PI), 0]), [.34, 1.02, 0]];
  const keyhole = [...shifted(gem(.13), 0, .64, .27), ...shifted(tube([[0, .62, 0], [0, .3, 0]], .05, 4), 0, 0, .28)];
  return posed({ plain: body, gilt: [...tube(spine, .085, 6), ...keyhole] }, mesh => shifted(rolled(turned(mesh, .42), -.06), 0, .1));
}
