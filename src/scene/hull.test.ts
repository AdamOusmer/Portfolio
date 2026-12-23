import { expect, test } from 'bun:test';
import { createHull } from './hull';

function run(hull: ReturnType<typeof createHull>, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) hull.advance(1 / 60);
}

test('a ring under the boat lifts it and pushes it away', () => {
  const hull = createHull();
  for (let i = 0; i < 20; i++) {
    hull.ride({ side: -.3, lift: .3 }, 1 / 60);
    hull.advance(1 / 60);
  }
  expect(hull.lies().x).toBeLessThan(0);
  expect(hull.lies().y).toBeGreaterThan(0);
  expect(hull.lies().roll).toBeGreaterThan(0);
});

test('only what passes close by carries the boat along', () => {
  const hull = createHull();
  hull.pass(.8, 1.2, .1);
  expect(hull.unrest()).toBe(0);
  hull.pass(.8, .4, .1);
  run(hull, .2);
  expect(hull.lies().x).toBeGreaterThan(0);
});

test('the boat never leaps, and comes back to rest', () => {
  const hull = createHull();
  for (let i = 0; i < 50; i++) hull.pass(9, 0, 1 / 60);
  let farthest = 0;
  for (let i = 0; i < 120; i++) {
    hull.advance(1 / 60);
    farthest = Math.max(farthest, Math.abs(hull.lies().x));
  }
  expect(farthest).toBeLessThan(.02);
  run(hull, 12);
  expect(hull.unrest()).toBeLessThan(.01);
});
