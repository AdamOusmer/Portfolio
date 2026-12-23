import { expect, test } from 'bun:test';
import { createDisc } from './bagel';

test('the sun goes under before the bagel comes up', () => {
  const disc = createDisc();
  expect([disc.bagel, disc.sunk]).toEqual([false, 0]);
  disc.swap();
  disc.advance(.6);
  expect(disc.bagel).toBe(false);
  expect(disc.sunk).toBeGreaterThan(0);
  disc.advance(.55);
  expect(disc.bagel).toBe(true);
  expect(disc.sunk).toBeGreaterThan(.9);
  disc.advance(5);
  expect([disc.bagel, disc.sunk]).toEqual([true, 0]);
});

test('a second press waits for the first, then brings the sun back', () => {
  const disc = createDisc();
  disc.swap();
  disc.advance(.2);
  disc.swap();
  disc.advance(5);
  expect(disc.bagel).toBe(true);
  disc.swap();
  disc.advance(5);
  expect(disc.bagel).toBe(false);
});

test('without motion it changes at once', () => {
  const disc = createDisc();
  disc.swap(true);
  expect([disc.bagel, disc.sunk]).toEqual([true, 0]);
});
