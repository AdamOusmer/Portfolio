import { expect, test } from 'bun:test';
import { createClimb } from './climb';

type Scroll = [pixels: number, now: number];
const steps = (events: Scroll[]) => { const climb = createClimb(); return events.map(([pixels, now]) => climb.take(pixels, now)).filter(Boolean); };
/** A push on a trackpad: quick to rise, then a long glide. */
const push = (strength: number, from = 0): Scroll[] => Array.from({ length: 110 }, (_, i) => [strength * Math.min(1, (i + 1) / 6) * Math.exp(-Math.max(0, i - 8) / 24), from + i * 12]);

test('one push is one step, soft or hard', () => {
  for (const strength of [5, 20, 60, 150, 400]) expect(steps(push(strength))).toEqual([1]);
});
test('one notch of a wheel is one step, and a fast spin is not a race', () => {
  expect(steps([[100, 0]])).toEqual([1]);
  expect(steps([0, 1, 2, 3, 4].map(i => [100, i * 60]))).toEqual([1]);
  expect(steps([[100, 0], [100, 800], [100, 1600]])).toEqual([1, 1, 1]);
});
test('a new push counts while the last one still glides', () => {
  const [first, second] = [push(80), push(80, 750)];
  expect(steps([...first.filter(([, now]) => now < 750), ...second])).toEqual([1, 1]);
});
test('turning back works at once', () => expect(steps([...push(80).slice(0, 25), [-60, 310], [-60, 322]])).toEqual([1, -1]));
test('steady scrolling keeps climbing, slowly', () => {
  const { length } = steps(Array.from({ length: 500 }, (_, i) => [12, i * 12]));
  expect(length).toBeGreaterThanOrEqual(4);
  expect(length).toBeLessThanOrEqual(7);
});
