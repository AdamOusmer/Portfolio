import { expect, test } from 'bun:test';
import { measure, reachOf, stepOf } from './reach';
import { cut, pack, shapes, stride, type Shape } from './shapes';

const pieces = 1600;
const [away, eye] = [9, .16];
const packed = (name: Shape) => pack(cut(shapes[name](), pieces));

test('at rest, every corner of the paper is inside its room', () => {
  for (const name of Object.keys(shapes) as Shape[]) {
    const [corners, known] = [packed(name), measure(packed(name))];
    const [rest] = reachOf(known, known, away, eye);
    for (let at = 0; at < corners.length; at += stride) {
      const [x, y, z] = [0, 1, 2].map(axis => corners[at + axis] + corners[at + axis + 3]);
      const radius = Math.hypot(x, z);
      expect(radius / Math.sqrt(away ** 2 - radius ** 2)).toBeLessThanOrEqual(rest.across + 1e-6);
      expect((y - eye) / (away - z)).toBeLessThanOrEqual(rest.up + 1e-6);
    }
  }
});

test('the paper needs more room while it folds than at rest', () => {
  const reaches = reachOf(measure(packed('cap')), measure(packed('envelope')), away, eye);
  expect(reaches[stepOf(.5)].across).toBeGreaterThan(reaches[stepOf(0)].across);
  expect(reaches[stepOf(.5)].up).toBeGreaterThan(reaches[stepOf(1)].up);
});

test('a fold passes through every step once', () => {
  expect([0, .001, .1, .101, .999, 1].map(stepOf)).toEqual([0, 1, 1, 2, 10, 11]);
});
