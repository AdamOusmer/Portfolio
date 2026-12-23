import { expect, test } from 'bun:test';
import { follow, settle } from './motion';

test('settle starts at rest and never overshoots', () => {
  expect(settle(-1, 3)).toBe(0);
  expect(settle(.001, 3)).toBeLessThan(.0001);
  let previous = 0;
  for (let t = 0; t < 6; t += .01) {
    expect(settle(t, 3)).toBeGreaterThanOrEqual(previous);
    previous = settle(t, 3);
  }
  expect(previous).toBeGreaterThan(.999);
  expect(previous).toBeLessThanOrEqual(1);
});

test('follow lands in the same place at 60 and 120 frames per second', () => {
  const run = (fps: number) => {
    const spring = { value: 0, velocity: 0 };
    for (let i = 0; i < fps / 2; i++) follow(spring, 100, 6, 1 / fps);
    return spring.value;
  };
  expect(run(60)).toBeCloseTo(run(120), 6);
});
