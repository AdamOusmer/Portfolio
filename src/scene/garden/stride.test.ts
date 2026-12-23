import { expect, test } from 'bun:test';
import { createStride } from './stride';

const total = (events: [pixels: number, now: number][]) => { const stride = createStride(); return events.reduce((sum, [pixels, now]) => sum + stride.take(pixels, now), 0); };

test('one notch of a wheel turns by one project, either way', () => {
  expect(total([[100, 0]])).toBe(1);
  expect(total([[-100, 0]])).toBe(-1);
  expect(total([[100, 0], [100, 500], [-100, 900]])).toBe(1);
});
test('a flick on a trackpad turns by a few, and its long tail adds none', () => {
  const flick = Array.from({ length: 70 }, (_, i): [number, number] => [60 * Math.exp(-i / 11), i * 16]);
  expect(total(flick)).toBeGreaterThanOrEqual(1);
  expect(total(flick)).toBeLessThanOrEqual(4);
  expect(total(flick.slice(0, 35))).toBe(total(flick));
});
test('steady scrolling never ends', () => expect(total(Array.from({ length: 600 }, (_, i) => [8, i * 16]))).toBeGreaterThan(15));
