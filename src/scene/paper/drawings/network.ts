import { gem, posed, shifted, tube, turned, type Model, type Point } from '../folding';

const { sin } = Math;

export function network(): Model {
  const layers = [3, 4, 4, 2].map((count, layer) => Array.from({ length: count }, (_, node): Point =>
    [(layer - 1.5) * .86, 1.12 + (node - (count - 1) / 2) * .56, sin(layer * 2.1 + node * 1.7) * .16]));
  const nodes = (points: Point[]) => points.flatMap(([x, y, z]) => shifted(gem(.155), x, y, z));
  const links = layers.slice(1).flatMap((layer, index) => layer.flatMap(to => layers[index].flatMap(from => tube([from, to], .014, 3))));
  return posed({ plain: [...nodes(layers.slice(0, -1).flat()), ...links], gilt: nodes(layers.at(-1)!) }, mesh => turned(mesh, -.35));
}
