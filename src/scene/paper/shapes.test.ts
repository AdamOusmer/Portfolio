import { expect, test } from 'bun:test';
import { cut, pack, shapes, stride, type Shape } from './shapes';

const pieces = 1600;

for (const name of Object.keys(shapes) as Shape[]) {
  test(`${name} cuts into ${pieces} pieces without losing its outline`, () => {
    const model = shapes[name]();
    const mesh = [...model.plain, ...model.gilt ?? []];
    const parts = cut(model, pieces);
    expect(parts).toHaveLength(pieces);
    const packed = pack(parts);
    expect(packed).toHaveLength(pieces * 3 * stride);
    expect(packed.every(Number.isFinite)).toBe(true);
    for (const axis of [0, 1, 2]) {
      const reach = (triangles: typeof mesh) => triangles.flatMap(triangle => triangle.map(point => point[axis]));
      expect(Math.max(...reach(parts.map(part => part.triangle)))).toBeCloseTo(Math.max(...reach(mesh)), 6);
      expect(Math.min(...reach(parts.map(part => part.triangle)))).toBeCloseTo(Math.min(...reach(mesh)), 6);
    }
  });
}

test('a shape with more triangles than pieces is refused', () => {
  expect(() => cut(shapes.bagel(), 10)).toThrow();
});
