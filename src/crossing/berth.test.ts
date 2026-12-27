import { expect, test } from 'bun:test';
import { approach, sailed, whereabouts } from './berth';

for (const berth of [.3, .56, .7]) test(`the boat glides to a stop at ${berth}`, () => {
  const path = approach(berth);
  expect(path[0]).toEqual({ time: 0, x: -.22 });
  expect(path.at(-1)!.x).toBe(berth);
  expect(path.at(-1)!.time).toBeLessThan(5);
  const speeds = path.slice(1).map(({ time, x }, index) => (x - path[index].x) / (time - path[index].time));
  expect(Math.min(...speeds)).toBeGreaterThan(0);
  const fastest = speeds.indexOf(Math.max(...speeds));
  speeds.slice(fastest + 1).forEach((speed, index) => {
    expect(speed).toBeLessThanOrEqual(speeds[fastest + index]);
    expect(speed).toBeGreaterThan(speeds[fastest + index] * .7);
  });
});

test('the trail follows the boat to its berth', () => {
  const path = approach(.56);
  for (const { time, x } of path) expect(whereabouts(path, time)).toBeCloseTo(x);
  expect(whereabouts(path, 0)).toBe(-.22);
  expect(whereabouts(path, 60)).toBe(.56);
});

test('a crossing boat starts and ends with its animation', () => {
  expect(sailed(0)).toBeCloseTo(0);
  expect(sailed(1.2)).toBeGreaterThan(.4);
  expect(sailed(2.4)).toBeCloseTo(1);
  expect(sailed(9)).toBeCloseTo(1);
});
