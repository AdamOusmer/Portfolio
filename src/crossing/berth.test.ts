import { expect, test } from 'bun:test';
import { approach } from './berth';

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
