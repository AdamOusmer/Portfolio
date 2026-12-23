import { gem, lathe, mix, pitched, posed, rolled, shifted, tube, turned, type Model, type Point } from '../folding';

const { sin, cos } = Math;

export function cap(): Model {
  const crown = lathe([[.5, .5], [.56, .98], [0, .98]], 10);
  const board = turned(lathe([[0, 1], [1.12, 1], [1.12, 1.08], [0, 1.08]], 4), .2);
  const corner: Point = [1.12 * cos(.2), 1.1, -1.12 * sin(.2)];
  const cord = tube([[0, 1.12, 0], mix([0, 1.12, 0], corner, .5), corner, [corner[0] * 1.04, .8, corner[2] * 1.04], [corner[0] * 1.04, .55, corner[2] * 1.04]], .03, 4);
  const tassel = shifted(lathe([[0, .56], [.06, .52], [.11, .2], [0, .2]], 6), corner[0] * 1.04, 0, corner[2] * 1.04);
  return posed({ plain: [...crown, ...board], gilt: [...cord, ...tassel, ...shifted(gem(.08), 0, 1.12, 0)] }, mesh => shifted(rolled(pitched(turned(mesh, -.75), .3), -.08), 0, .05));
}
