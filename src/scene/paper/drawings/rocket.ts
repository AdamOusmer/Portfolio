import { lathe, posed, rolled, shifted, turned, type Model } from '../folding';

const { PI } = Math;

export function rocket(): Model {
  const body = lathe([[.17, 0], [.13, .1], [.2, .16], [.2, .62], [.2, 1.08], [.2, 1.55]], 8);
  const nose = lathe([[.2, 1.55], [.17, 1.78], [.11, 2], [.045, 2.17], [0, 2.24]], 8);
  const fins = [0, 1, 2, 3].flatMap(index => turned([
    [[.19, .14, .015], [.52, .02, 0], [.52, .3, 0]], [[.19, .14, .015], [.52, .3, 0], [.19, .62, .015]],
    [[.19, .14, -.015], [.52, .3, 0], [.52, .02, 0]], [[.19, .14, -.015], [.19, .62, -.015], [.52, .3, 0]],
  ], index * PI / 2 + .5));
  const canards = [0, 1, 2, 3].flatMap(index => turned([[[.18, 1.36, 0], [.33, 1.38, 0], [.18, 1.56, 0]]], index * PI / 2 + .5));
  return posed({ plain: [...body, ...canards, ...nose], gilt: fins }, mesh => shifted(rolled(shifted(mesh, 0, -1), -.1), 0, 1.06));
}
